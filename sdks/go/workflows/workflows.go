// Package workflows is a client for Runtime's durable workflows. A workflow is a function that receives a *Step. The
// result of each step is saved in a Postgres database before the workflow continues, so if a worker crashes, another one
// continues the run without repeating completed steps. The TypeScript, Python and Ruby clients use the same engine, so
// workers in all of these languages can share one database. The engine (workflows.sql) is installed by the first Open.
// The package depends on pgx, the Postgres driver for Go; programs that don't import it don't build it.
//
//	wf, err := workflows.Open(ctx, "my-workflows")       // the engine's name, or a postgresql:// URL
//	order := workflows.Register(wf, "order", func(s *workflows.Step, id string) (string, error) {
//		paid, err := workflows.Run(s, "charge", func() (string, error) { return charge(id) }) // saved, so it runs once
//		if err != nil {
//			return "", err
//		}
//		if err := s.Sleep(time.Hour); err != nil {   // durable: past 5 s, set down, taken on when due
//			return "", err
//		}
//		return workflows.Run(s, "ship", func() (string, error) { return ship(id, paid) })
//	})
//	err = order.Start(ctx, "order-42", "42")              // starting the same ID again has no effect
//	res, err := order.Result(ctx, "order-42", time.Minute) // waits for the result
//	err = wf.Serve(ctx, 64)                               // runs a worker with up to 64 runs at a time
package workflows

import (
	"context"
	"crypto/rand"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"os"
	"slices"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

//go:embed workflows.sql
var engine string

const (
	// lease is how long a run's claim lasts unrenewed: a worker gone for good, its runs are taken on after it.
	lease = 30 * time.Second
	// callTimeout bounds one call: unanswered this long, its connection is taken for cut and the call tried again.
	callTimeout = 10 * time.Second
	// parkAfter is the longest sleep held in the worker; a longer one is set down in the database.
	parkAfter = 5 * time.Second
	// forever is a wait with no deadline, 9999-12-31 (Postgres before 17 takes no arithmetic on infinity).
	forever = 253402300799
)

// ErrStopped is returned by a step when this worker should stop working on the run: another worker has taken it over,
// or the run was suspended to sleep or wait. Return it from your workflow unchanged.
var ErrStopped = errors.New("workflows: this replay stopped")

// FatalError is an error that isn't retried. Return it from a step when retrying can't help, such as a declined card.
type FatalError struct{ Message string }

func (e *FatalError) Error() string { return e.Message }

// StepError is the saved error of a failed step. It is returned on every replay, without running the step again.
type StepError struct{ Name, Message string }

func (e *StepError) Error() string { return e.Message }

// Failed means the run failed because its workflow returned an error. Use Rerun to continue it after you fix the code.
type Failed struct{ Run, Name, Message string }

func (e *Failed) Error() string { return fmt.Sprintf("workflow run %s failed: %s", e.Run, e.Message) }

// ErrPending is returned by Result when the run didn't end within the time you waited.
var ErrPending = errors.New("workflows: the run has not ended")

type failure struct {
	Name    string `json:"name"`
	Message string `json:"message"`
}

func described(err error) failure {
	var fatal *FatalError
	var kept *StepError
	switch {
	case errors.As(err, &fatal):
		return failure{"FatalError", fatal.Message}
	case errors.As(err, &kept):
		return failure{kept.Name, kept.Message}
	}
	return failure{"Error", err.Error()}
}

func (f failure) err() error {
	if f.Name == "FatalError" {
		return &FatalError{f.Message}
	}
	return &StepError{f.Name, f.Message}
}

// retryable is an error a call is tried again after: its link or its database gone a while, never a refusal.
func retryable(err error) bool {
	var pg *pgconn.PgError
	if errors.As(err, &pg) {
		c := pg.Code
		return strings.HasPrefix(c, "08") || strings.HasPrefix(c, "53") || strings.HasPrefix(c, "57") || strings.HasPrefix(c, "58") || c == "40001" || c == "40P01"
	}
	var ne net.Error
	var ce *pgconn.ConnectError
	return pgconn.SafeToRetry(err) || errors.As(err, &ne) || errors.As(err, &ce) || errors.Is(err, context.DeadlineExceeded) || pgconn.Timeout(err)
}

// Client is a client for a workflow engine. Call Serve to also run a worker.
type Client struct {
	pool *pgxpool.Pool
	mu   sync.Mutex
	fns  map[string]func(*Step, json.RawMessage) (any, error)
	// One listener of runs started and ended, kept (listening): Results and Serve read through the pool and wait on it.
	lmu   sync.Mutex
	heard map[string]chan struct{} // by channel: closed at its next notification, or the listener's end (then nil)
	done  context.Context          // ended by Close, and the listener with it
	stop  context.CancelFunc
}

// Open connects to a workflow engine by its name on a private network that this machine is also on (no password
// needed), or by a postgresql:// URL. The default is RUNTIME_WORKFLOWS_URL. It installs the engine if needed.
func Open(ctx context.Context, url string) (*Client, error) {
	if url == "" {
		url = os.Getenv("RUNTIME_WORKFLOWS_URL")
	}
	if url == "" {
		return nil, errors.New("workflows.Open: the workflows machine's name, or set RUNTIME_WORKFLOWS_URL")
	}
	if !strings.Contains(url, "://") && !strings.Contains(url, "=") {
		url = "postgresql://postgres@" + url + ":5432/postgres"
	}
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, err
	}
	cfg.ConnConfig.ConnectTimeout = 3 * time.Second
	if cfg.MaxConns < 16 {
		cfg.MaxConns = 16
	}
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, err
	}
	done, stop := context.WithCancel(context.Background())
	c := &Client{pool: pool, fns: map[string]func(*Step, json.RawMessage) (any, error){}, done: done, stop: stop}
	// The engine installed in one transaction, one install at a time; no arguments, so its statements go as one.
	if err := c.call(ctx, false, func(ctx context.Context) error {
		_, err := pool.Exec(ctx, "select pg_advisory_xact_lock(7233);\n"+engine)
		return err
	}); err != nil {
		pool.Close()
		return nil, err
	}
	return c, nil
}

// Close closes all connections.
func (c *Client) Close() {
	c.stop()
	c.pool.Close()
}

// listening is the channel closed at the next notification on ch ("wf": a run started, "wf_done": one ended) heard by
// the client's one listener, opened first if it is not: nil if it cannot be.
func (c *Client) listening(ctx context.Context, ch string) <-chan struct{} {
	c.lmu.Lock()
	defer c.lmu.Unlock()
	if c.heard != nil || c.done.Err() != nil {
		return c.heard[ch]
	}
	conn, err := pgx.ConnectConfig(ctx, c.pool.Config().ConnConfig)
	if err != nil {
		return nil
	}
	if _, err := conn.Exec(ctx, "listen wf_done; listen wf"); err != nil {
		conn.Close(context.Background())
		return nil
	}
	c.heard = map[string]chan struct{}{"wf": make(chan struct{}), "wf_done": make(chan struct{})}
	go func() {
		defer conn.Close(context.Background())
		for err := error(nil); err == nil; {
			var n *pgconn.Notification
			n, err = conn.WaitForNotification(c.done)
			c.lmu.Lock()
			for k, h := range c.heard {
				if err != nil || n.Channel == k {
					close(h)
					c.heard[k] = make(chan struct{})
				}
			}
			if err != nil {
				c.heard = nil
			}
			c.lmu.Unlock()
		}
	}()
	return c.heard[ch]
}

// call runs fn, each try bounded, tried again while the database is unreached: for as long as a lease lasts, or with
// keep until it answers (what a worker that lives must not drop: a step's result, a run's end).
func (c *Client) call(ctx context.Context, keep bool, fn func(context.Context) error) error {
	until := time.Now().Add(lease)
	for {
		cctx, cancel := context.WithTimeout(ctx, callTimeout)
		err := fn(cctx)
		cancel()
		if err == nil || !retryable(err) || ctx.Err() != nil || (!keep && time.Now().After(until)) {
			return err
		}
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(200 * time.Millisecond):
		}
	}
}

func (c *Client) row(ctx context.Context, keep bool, sql string, args []any, dest ...any) error {
	return c.call(ctx, keep, func(ctx context.Context) error { return c.pool.QueryRow(ctx, sql, args...).Scan(dest...) })
}

func jsonOf(v any) (string, error) {
	b, err := json.Marshal(v)
	return string(b), err
}

// Workflow is a registered workflow. Start runs by ID and wait for their results.
type Workflow[A, R any] struct {
	c    *Client
	Name string
}

// Register defines the workflow `name`. fn receives the steps and the argument the run was started with. Arguments and
// results are stored as JSON. If a run was started from another language with several arguments, fn receives the
// first.
func Register[A, R any](c *Client, name string, fn func(*Step, A) (R, error)) *Workflow[A, R] {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.fns[name] = func(s *Step, raw json.RawMessage) (any, error) {
		var args []json.RawMessage
		var a A
		if err := json.Unmarshal(raw, &args); err == nil && len(args) > 0 {
			if err := json.Unmarshal(args[0], &a); err != nil {
				return nil, &FatalError{fmt.Sprintf("workflow %s: its argument: %v", name, err)}
			}
		}
		return fn(s, a)
	}
	return &Workflow[A, R]{c, name}
}

// Start starts the run id. Starting the same ID again has no effect.
func (w *Workflow[A, R]) Start(ctx context.Context, id string, arg A) error {
	return w.c.Start(ctx, id, w.Name, arg)
}

// Status returns the status of the run id. ok is false if it was never started.
func (w *Workflow[A, R]) Status(ctx context.Context, id string) (done bool, result R, failed *Failed, ok bool, err error) {
	done, raw, failed, ok, err := w.c.Status(ctx, id)
	if raw != nil {
		err = json.Unmarshal(raw, &result)
	}
	return done, result, failed, ok, err
}

// Result waits up to `wait` for the result of the run id. It returns a *Failed if the run failed, or ErrPending if it
// hasn't ended.
func (w *Workflow[A, R]) Result(ctx context.Context, id string, wait time.Duration) (R, error) {
	var r R
	raw, err := w.c.Result(ctx, id, wait)
	if err == nil {
		err = json.Unmarshal(raw, &r)
	}
	return r, err
}

// Schedule starts a run on a cron schedule (see Client.Schedule). It returns the time of the first run.
func (w *Workflow[A, R]) Schedule(ctx context.Context, id, cron, timezone string, arg A) (time.Time, error) {
	return w.c.Schedule(ctx, id, w.Name, cron, timezone, arg)
}

// Start starts the run id of the workflow `name` with args. Starting the same ID again has no effect.
func (c *Client) Start(ctx context.Context, id, name string, args ...any) error {
	if args == nil {
		args = []any{}
	}
	a, err := jsonOf(args)
	if err != nil {
		return err
	}
	return c.call(ctx, false, func(ctx context.Context) error {
		_, err := c.pool.Exec(ctx, "select wf.start($1, $2, $3)", id, name, a)
		return err
	})
}

// Status returns the status of the run id. ok is false if it was never started.
func (c *Client) Status(ctx context.Context, id string) (done bool, result json.RawMessage, failed *Failed, ok bool, err error) {
	var res, fail []byte
	err = c.row(ctx, false, "select done, result, error from wf.runs where id = $1", []any{id}, &done, &res, &fail)
	if errors.Is(err, pgx.ErrNoRows) {
		return false, nil, nil, false, nil
	}
	if err != nil {
		return false, nil, nil, false, err
	}
	if fail != nil {
		var f failure
		_ = json.Unmarshal(fail, &f)
		failed = &Failed{id, f.Name, f.Message}
	}
	return done, res, failed, true, nil
}

// Rerun continues a failed run, without repeating its completed steps. It returns false if the run hadn't failed.
func (c *Client) Rerun(ctx context.Context, id string) (bool, error) {
	var ok bool
	err := c.row(ctx, false, "select wf.rerun($1)", []any{id}, &ok)
	return ok, err
}

// Send sends the event `name` to the run id, where WaitForEvent(name) receives it. Sending it again with the same
// `key` has no effect; an empty key means a new event. It returns false if the run doesn't exist or has ended.
func (c *Client) Send(ctx context.Context, id, name string, payload any, key string) (bool, error) {
	if key == "" {
		key = newID(16)
	}
	p, err := jsonOf(payload)
	if err != nil {
		return false, err
	}
	var ok bool
	err = c.row(ctx, true, "select wf.send($1, $2, $3, $4)", []any{id, name, p, key}, &ok)
	return ok, err
}

// Schedule creates or replaces the schedule id, which starts a run of the workflow `name` with args at each time in
// cron (five fields: minute, hour, day of month, month, day of week) in timezone (empty: UTC). The run's ID is
// `<id>@<time in epoch seconds>`, and each run starts once, however many workers there are. Times that pass while no
// worker runs are skipped. It returns the time of the first run, or an error if cron never matches.
func (c *Client) Schedule(ctx context.Context, id, name, cron, timezone string, args ...any) (time.Time, error) {
	if timezone == "" {
		timezone = "UTC"
	}
	if args == nil {
		args = []any{}
	}
	a, err := jsonOf(args)
	if err != nil {
		return time.Time{}, err
	}
	var next time.Time
	err = c.row(ctx, false, "select wf.schedule($1, $2, $3, $4, $5)", []any{id, name, cron, a, timezone}, &next)
	return next, err
}

// Unschedule deletes the schedule id. Runs that have already started continue. It returns whether the schedule
// existed.
func (c *Client) Unschedule(ctx context.Context, id string) (bool, error) {
	var ok bool
	err := c.row(ctx, false, "select wf.unschedule($1)", []any{id}, &ok)
	return ok, err
}

// RunInfo is a run returned by Runs. State is queued, running, waiting (sleeping or waiting for an event), completed
// or failed.
type RunInfo struct {
	ID, Workflow, State string
	Created, Due        time.Time
	Steps               int
	Result              json.RawMessage
	Error               *Failed
}

// RunsQuery filters the runs to list, by State and Workflow. After is the last run of the previous page, and Limit is
// the page size (0: 50).
type RunsQuery struct {
	State, Workflow, After string
	Limit                  int
}

// Runs lists runs, newest first.
func (c *Client) Runs(ctx context.Context, q RunsQuery) ([]RunInfo, error) {
	if q.Limit == 0 {
		q.Limit = 50
	}
	null := func(s string) any {
		if s == "" {
			return nil
		}
		return s
	}
	var out []RunInfo
	err := c.call(ctx, false, func(ctx context.Context) error {
		out = out[:0]
		rows, err := c.pool.Query(ctx, "select id, name, state, created, due, steps, result, error from wf.list($1, $2, $3, $4)",
			null(q.State), null(q.Workflow), q.Limit, null(q.After))
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var r RunInfo
			var steps int32
			var fail []byte
			if err := rows.Scan(&r.ID, &r.Workflow, &r.State, &r.Created, &r.Due, &steps, &r.Result, &fail); err != nil {
				return err
			}
			r.Steps = int(steps)
			if fail != nil {
				var f failure
				_ = json.Unmarshal(fail, &f)
				r.Error = &Failed{r.ID, f.Name, f.Message}
			}
			out = append(out, r)
		}
		return rows.Err()
	})
	return out, err
}

// Results waits up to `wait` for several runs. For each run that ended, it returns the result as JSON, or a *Failed.
func (c *Client) Results(ctx context.Context, ids []string, wait time.Duration) (map[string]any, error) {
	out := map[string]any{}
	until := time.Now().Add(wait)
	for len(out) < len(ids) && time.Now().Before(until) && ctx.Err() == nil {
		heard := c.listening(ctx, "wf_done") // nil: its 1 s is the wait
		left := slices.DeleteFunc(slices.Clone(ids), func(id string) bool { _, ok := out[id]; return ok })
		_ = c.call(ctx, false, func(ctx context.Context) error {
			var id string
			var res, fail []byte
			rows, _ := c.pool.Query(ctx, "select id, result, error from wf.runs where done and id = any($1)", left)
			_, err := pgx.ForEachRow(rows, []any{&id, &res, &fail}, func() error {
				if out[id] = json.RawMessage(res); fail != nil {
					var f failure
					_ = json.Unmarshal(fail, &f)
					out[id] = &Failed{id, f.Name, f.Message}
				}
				return nil
			})
			return err
		})
		if len(out) < len(ids) {
			// 1 s at most: a run's end heard by no listener while it was opened again is read then.
			select {
			case <-heard:
			case <-ctx.Done():
			case <-time.After(min(time.Second, time.Until(until))):
			}
		}
	}
	return out, ctx.Err()
}

// Result waits up to `wait` for the result of the run id. It returns a *Failed if the run failed, or ErrPending if it
// hasn't ended.
func (c *Client) Result(ctx context.Context, id string, wait time.Duration) (json.RawMessage, error) {
	out, err := c.Results(ctx, []string{id}, wait)
	switch r := out[id].(type) {
	case json.RawMessage:
		return r, nil
	case *Failed:
		return nil, r
	}
	if err != nil {
		return nil, err
	}
	return nil, ErrPending
}

// Step is the object passed to a workflow's function. Its steps are saved, so they run only once.
type Step struct {
	ctx     context.Context
	c       *Client
	ID      string
	who     string
	k       int
	kept    map[string]json.RawMessage
	failed  map[string]failure
	stopped bool
}

type keptStep struct {
	Result json.RawMessage `json:"result"`
	Failed bool            `json:"failed"`
}

// keep keeps step k's result, or with fail its error: what was kept.
func (s *Step) keep(k int, res any, fail bool, name *string, kind string) (keptStep, error) {
	var out keptStep
	if s.stopped {
		return out, ErrStopped
	}
	js, err := jsonOf(res)
	if err != nil {
		return out, &FatalError{fmt.Sprintf("a step's result as JSON: %v", err)}
	}
	var raw []byte
	if err := s.c.row(s.ctx, true, "select wf.step($1, $2, $3, $4, $5, $6, $7, $8)", []any{s.ID, s.who, k, js, lease.Seconds(), fail, name, kind}, &raw); err != nil {
		return out, err
	}
	if raw == nil {
		s.stopped = true
		return out, ErrStopped
	}
	err = json.Unmarshal(raw, &out)
	return out, err
}

// Option sets how a step is retried.
type Option func(*options)

type options struct {
	retries int
	delay   time.Duration
}

// Retries sets how many times a failing step is retried (default 4).
func Retries(n int) Option { return func(o *options) { o.retries = n } }

// Delay sets the wait before a step's first retry (default 1 s). It doubles for each further retry.
func Delay(d time.Duration) Option { return func(o *options) { o.delay = d } }

// Run runs fn once and saves its result. If it fails, it is retried after a delay that doubles each time. A
// *FatalError isn't retried. If all attempts fail, the last error is saved and returned to the workflow. When the
// workflow is replayed, the saved result or error is returned and fn doesn't run again. Steps are matched by their
// order in the workflow, as in Temporal and DBOS; the name is a label.
func Run[T any](s *Step, name string, fn func() (T, error), opts ...Option) (T, error) {
	var zero T
	o := options{retries: 4, delay: time.Second}
	for _, f := range opts {
		f(&o)
	}
	k := s.k
	s.k++
	if raw, ok := s.kept[fmt.Sprint(k)]; ok {
		var v T
		err := json.Unmarshal(raw, &v)
		return v, err
	}
	if f, ok := s.failed[fmt.Sprint(k)]; ok {
		return zero, f.err()
	}
	if s.stopped {
		return zero, ErrStopped
	}
	for attempt := 0; ; attempt++ {
		res, err := fn()
		if s.stopped || errors.Is(err, ErrStopped) {
			return zero, ErrStopped
		}
		if err != nil {
			var fatal *FatalError
			if attempt < o.retries && !errors.As(err, &fatal) {
				select {
				case <-s.ctx.Done():
					return zero, s.ctx.Err()
				case <-time.After(o.delay << attempt):
				}
				continue
			}
			kept, kerr := s.keep(k, described(err), true, &name, "run")
			if kerr != nil {
				return zero, kerr
			}
			if kept.Failed {
				return zero, err
			}
			var v T
			return v, json.Unmarshal(kept.Result, &v)
		}
		kept, kerr := s.keep(k, res, false, &name, "run")
		if kerr != nil {
			return zero, kerr
		}
		if kept.Failed {
			var f failure
			_ = json.Unmarshal(kept.Result, &f)
			return zero, f.err()
		}
		var v T
		return v, json.Unmarshal(kept.Result, &v)
	}
}

func epoch(t time.Time) float64 { return float64(t.UnixNano()) / 1e9 }

// Sleep is a durable sleep. After 5 seconds the run is suspended (Sleep returns ErrStopped), and any worker can
// continue it when the time is up.
func (s *Step) Sleep(d time.Duration) error {
	k := s.k
	s.k++
	var wake float64
	if raw, ok := s.kept[fmt.Sprint(k)]; ok {
		if err := json.Unmarshal(raw, &wake); err != nil {
			return err
		}
	} else {
		kept, err := s.keep(k, epoch(time.Now().Add(d)), false, nil, "sleep")
		if err != nil {
			return err
		}
		if err := json.Unmarshal(kept.Result, &wake); err != nil {
			return err
		}
	}
	left := time.Duration((wake - epoch(time.Now())) * float64(time.Second))
	if left > parkAfter {
		if err := s.c.call(s.ctx, true, func(ctx context.Context) error {
			_, err := s.c.pool.Exec(ctx, "select wf.park($1, $2, to_timestamp($3))", s.ID, s.who, wake)
			return err
		}); err != nil {
			return err
		}
		s.stopped = true
		return ErrStopped
	}
	if left > 0 {
		select {
		case <-s.ctx.Done():
			return s.ctx.Err()
		case <-time.After(left):
		}
	}
	return nil
}

// SleepUntil sleeps durably until the given time.
func (s *Step) SleepUntil(at time.Time) error { return s.Sleep(time.Until(at)) }

// WaitForEvent waits for the event `name`, sent with Client.Send, and returns its payload and true. Events are
// received in order, each one once. It returns false after `timeout` (0: it waits forever). The run is suspended while
// it waits (WaitForEvent returns ErrStopped), and continues as soon as the event arrives.
func WaitForEvent[T any](s *Step, name string, timeout time.Duration) (T, bool, error) {
	var zero T
	// Two steps: its deadline (null: none), kept so every replay waits to the same one, then the event or the timeout.
	d := s.k
	s.k++
	var until *float64
	if raw, ok := s.kept[fmt.Sprint(d)]; ok {
		if err := json.Unmarshal(raw, &until); err != nil {
			return zero, false, err
		}
	} else {
		var deadline any
		if timeout > 0 {
			deadline = epoch(time.Now().Add(timeout))
		}
		kept, err := s.keep(d, deadline, false, &name, "deadline")
		if err != nil {
			return zero, false, err
		}
		if err := json.Unmarshal(kept.Result, &until); err != nil {
			return zero, false, err
		}
	}
	k := s.k
	s.k++
	var got struct {
		Event   json.RawMessage `json:"event"`
		Timeout bool            `json:"timeout"`
	}
	if raw, ok := s.kept[fmt.Sprint(k)]; ok {
		if err := json.Unmarshal(raw, &got); err != nil {
			return zero, false, err
		}
	} else {
		if s.stopped {
			return zero, false, ErrStopped
		}
		at := float64(forever)
		if until != nil {
			at = *until
		}
		var raw []byte
		if err := s.c.row(s.ctx, true, "select wf.take($1, $2, $3, $4, to_timestamp($5), $6)", []any{s.ID, s.who, k, name, at, lease.Seconds()}, &raw); err != nil {
			return zero, false, err
		}
		if raw == nil {
			s.stopped = true
			return zero, false, ErrStopped
		}
		var r struct {
			Result *json.RawMessage `json:"result"`
		}
		if err := json.Unmarshal(raw, &r); err != nil {
			return zero, false, err
		}
		if r.Result == nil {
			s.stopped = true
			return zero, false, ErrStopped
		}
		if err := json.Unmarshal(*r.Result, &got); err != nil {
			return zero, false, err
		}
	}
	if got.Timeout {
		return zero, false, nil
	}
	var v T
	if len(got.Event) > 0 {
		if err := json.Unmarshal(got.Event, &v); err != nil {
			return zero, false, err
		}
	}
	return v, true, nil
}

func newID(n int) string {
	b := make([]byte, n)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

// Serve runs a worker: it executes all registered workflows that are due, up to `slots` (0: 64) at a time, until ctx
// ends.
func (c *Client) Serve(ctx context.Context, slots int) error {
	if slots <= 0 {
		slots = 64
	}
	host, _ := os.Hostname()
	var mu sync.Mutex
	active := map[string]string{}
	var running sync.WaitGroup
	free := make(chan struct{}, slots)
	names := func() []string {
		c.mu.Lock()
		defer c.mu.Unlock()
		out := make([]string, 0, len(c.fns))
		for n := range c.fns {
			out = append(out, n)
		}
		return out
	}
	one := func(run, name string, args json.RawMessage, kept map[string]json.RawMessage, failed map[string]failure, who string) {
		defer func() {
			mu.Lock()
			delete(active, run)
			mu.Unlock()
			<-free
			running.Done()
		}()
		s := &Step{ctx: ctx, c: c, ID: run, who: who, kept: kept, failed: failed}
		c.mu.Lock()
		fn := c.fns[name]
		c.mu.Unlock()
		res, err := func() (res any, err error) {
			defer func() {
				if p := recover(); p != nil {
					err = fmt.Errorf("panic: %v", p)
				}
			}()
			return fn(s, args)
		}()
		if s.stopped || errors.Is(err, ErrStopped) || ctx.Err() != nil {
			return
		}
		bg := context.WithoutCancel(ctx)
		if err == nil {
			js, jerr := jsonOf(res)
			if jerr != nil {
				err = jerr
			} else {
				_ = c.call(bg, true, func(ctx context.Context) error {
					_, err := c.pool.Exec(ctx, "select wf.finish($1, $2, $3)", run, who, js)
					return err
				})
				return
			}
		}
		js, _ := jsonOf(described(err))
		_ = c.call(bg, true, func(ctx context.Context) error {
			_, err := c.pool.Exec(ctx, "select wf.fail($1, $2, $3)", run, who, js)
			return err
		})
	}
	// Each held run's lease renewed while it runs.
	go func() {
		t := time.NewTicker(lease / 3)
		defer t.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-t.C:
			}
			mu.Lock()
			whos := make([]string, 0, len(active))
			for _, w := range active {
				whos = append(whos, w)
			}
			mu.Unlock()
			if len(whos) > 0 {
				cctx, cancel := context.WithTimeout(ctx, callTimeout)
				_, _ = c.pool.Exec(cctx, "update wf.runs set lease = now() + make_interval(secs => $1) where owner = any($2) and not done", lease.Seconds(), whos)
				cancel()
			}
		}
	}()
	// This machine's own runs from before its restart are free at once, not after their leases.
	_ = c.call(ctx, false, func(ctx context.Context) error {
		_, err := c.pool.Exec(ctx, "update wf.runs set lease = null where owner like $1 and not done", host+":%")
		return err
	})
	defer running.Wait()
	for ctx.Err() == nil {
		select {
		case free <- struct{}{}:
		case <-ctx.Done():
			continue
		}
		who := host + ":" + newID(6) // each claim its own owner: a run claimed again fences the last
		mu.Lock()
		busy := make([]string, 0, len(active))
		for r := range active {
			busy = append(busy, r)
		}
		mu.Unlock()
		var run, name string
		var args, keptRaw, failedRaw []byte
		err := c.row(ctx, false, "select * from wf.claim($1, $2, $3, $4)", []any{who, lease.Seconds(), busy, names()}, &run, &name, &args, &keptRaw, &failedRaw)
		if err == nil {
			kept := map[string]json.RawMessage{}
			failed := map[string]failure{}
			_ = json.Unmarshal(keptRaw, &kept)
			_ = json.Unmarshal(failedRaw, &failed)
			mu.Lock()
			active[run] = who
			mu.Unlock()
			running.Add(1)
			go one(run, name, args, kept, failed, who)
			continue
		}
		<-free
		// Until a run is started or the next one falls due, 5 s at most.
		heard := c.listening(ctx, "wf")
		wait := parkAfter
		var next *float64
		if c.row(ctx, false, "select wf.next_due($1)", []any{names()}, &next) == nil && next != nil {
			wait = min(parkAfter, max(0, time.Duration(*next*float64(time.Second))))
		}
		select {
		case <-heard:
		case <-ctx.Done():
		case <-time.After(wait):
		}
	}
	return nil
}
