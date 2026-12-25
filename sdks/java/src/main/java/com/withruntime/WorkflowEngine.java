package com.withruntime;

import com.withruntime.generated.KitJson;
import java.lang.reflect.Array;
import java.lang.reflect.Method;
import java.net.InetAddress;
import java.security.SecureRandom;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Properties;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.LinkedBlockingDeque;
import java.util.concurrent.Phaser;
import java.util.concurrent.Semaphore;

/**
 * Durable workflows ({@code wfengine}), the customer's side in Java (beside {@code generated.Workflows}, which makes
 * and lists the workflows machines themselves): a workflow is a function of a {@link Step}; each
 * {@code step.run}'s result is kept in the customer's workflows machine (its engine, installed by the first call)
 * before the run goes on, so a run replayed after any crash skips every step already kept. The same engine and rules
 * as the TypeScript, Python, Go and Ruby clients, so workers of each share one database. It needs the Postgres JDBC
 * driver on the class path ({@code org.postgresql:postgresql}), which the SDK does not bring.
 *
 * <pre>{@code
 * var wf = new WorkflowEngine("my-workflows");                 // the machine's name, or a postgresql:// URL
 * wf.workflow("order", (step, args) -> {
 *   var paid = step.run("charge", () -> charge((String) args.get(0))); // kept once done
 *   step.sleep(Duration.ofHours(1));                      // durable: past 5 s, set down, taken on when due
 *   return step.run("ship", () -> ship(paid));
 * });
 * wf.start("order-42", "order", "42");                    // once per id: starting it again is the same run
 * wf.result("order-42", Duration.ofMinutes(1));           // its result, waited for
 * wf.serve(64);                                           // a worker: every run due of its workflows, 64 at once
 * }</pre>
 */
public final class WorkflowEngine implements AutoCloseable {
  /** How long a run's claim lasts unrenewed: a worker gone for good, its runs are taken on after it. */
  static final double LEASE = 30;
  /** The longest sleep held in the worker; a longer one is set down in the database. */
  static final double PARK_S = 5;
  /** A wait with no deadline, 9999-12-31 (Postgres before 17 takes no arithmetic on infinity). */
  static final double FOREVER = 253402300799.0;
  static final String ENGINE = """
-- Durable workflows, the engine (`wfengine`): functions in the customer's own Postgres, no process of ours. A run is a
-- row; each step's result a row beside it. A worker leases a run, replays its function over the results kept and keeps
-- the next; a worker gone for good loses its lease and any worker takes the run on. Made again whole at every install:
-- a newer engine replaces each function in place, the tables are kept, and every function an older client calls stays,
-- so workers of two client versions share one database through a deploy.
create schema if not exists wf;
create table if not exists wf.runs (id text primary key, name text not null, args jsonb not null,
  done boolean not null default false, result jsonb, due timestamptz not null default now(), lease timestamptz, owner text,
  error jsonb);
create index if not exists runs_due on wf.runs (due) where not done;
-- A step kept: its result, or with `failed` the error it raised after its retries, which a replay raises again and
-- never runs it again (a declined card charged once, however often its run is replayed).
create table if not exists wf.steps (run text not null, n int not null, result jsonb not null, primary key (run, n),
  failed boolean not null default false);
-- A run ended by its function's error (`error` set, `result` null), and a step's error kept: added to an engine made
-- before them.
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'wf' and table_name = 'runs' and column_name = 'error') then
    alter table wf.runs add column error jsonb;
  end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'wf' and table_name = 'steps' and column_name = 'failed') then
    alter table wf.steps add column failed boolean not null default false;
  end if;
  -- When each run was started, for its listing (`wf.list`): a run started before this column reads as started now.
  if not exists (select 1 from information_schema.columns where table_schema = 'wf' and table_name = 'runs' and column_name = 'created') then
    alter table wf.runs add column created timestamptz not null default now();
  end if;
  -- When each step was kept, and the event a run set down waits for (`wf.take`), for a run's page (`wf.page`): a step
  -- kept before this column has no time.
  if not exists (select 1 from information_schema.columns where table_schema = 'wf' and table_name = 'steps' and column_name = 'at') then
    alter table wf.steps add column at timestamptz;
    alter table wf.steps alter column at set default now();
  end if;
  -- Each step's name, as its code names it, and its kind: run (a step's function), sleep (its wake time), deadline
  -- (an event wait's), event (what the wait took). A step kept before these columns has neither.
  if not exists (select 1 from information_schema.columns where table_schema = 'wf' and table_name = 'steps' and column_name = 'name') then
    alter table wf.steps add column name text, add column kind text;
  end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'wf' and table_name = 'runs' and column_name = 'waits') then
    alter table wf.runs add column waits text;
  end if;
end $$;
create index if not exists runs_created on wf.runs (created desc);

-- Schedules (Temporal's Schedules, Inngest's cron): a workflow started at each time a cron expression names, in its
-- time zone. Each time is fired once, as run `<schedule>@<time in epoch seconds>`, by whichever worker claims first;
-- times missed while no worker ran are skipped, the next one fired.
create table if not exists wf.schedules (id text primary key, name text not null, cron text not null, args jsonb not null,
  tz text not null, next timestamptz not null);

-- The values of one cron field from `lo` to `hi`: `*`, `n`, `a-b`, any with `/step`, comma-separated.
create or replace function wf.cron_field(f text, lo int, hi int) returns int[] language plpgsql immutable as $$
declare part text; r text; st int; a int; b int; out int[] := '{}';
begin
  foreach part in array string_to_array(f, ',') loop
    r := split_part(part, '/', 1);
    st := coalesce(nullif(split_part(part, '/', 2), '')::int, 1);
    if r = '*' then a := lo; b := hi;
    elsif r like '%-%' then a := split_part(r, '-', 1)::int; b := split_part(r, '-', 2)::int;
    else a := r::int; b := case when part like '%/%' then hi else a end;
    end if;
    if a < lo or b > hi or a > b or st < 1 then raise exception 'cron field % out of %-%', part, lo, hi; end if;
    out := out || array(select generate_series(a, b, st));
  end loop;
  return out;
end $$;

-- The first time after `after` that five-field cron `c` (minute hour day-of-month month day-of-week, Sunday 0 or 7)
-- names, read in time zone `tz`. As cron reads them, a day matches either day field when both are set.
create or replace function wf.cron_next(c text, after timestamptz, tz text) returns timestamptz language plpgsql stable as $$
declare f text[] := regexp_split_to_array(trim(c), '\\s+'); mi int[]; hr int[]; dm int[]; mo int[]; dw int[];
  t timestamp := date_trunc('minute', after at time zone tz) + interval '1 minute'; day_ok boolean; n int := 0;
begin
  if array_length(f, 1) <> 5 then raise exception 'cron needs five fields: %', c; end if;
  mi := wf.cron_field(f[1], 0, 59); hr := wf.cron_field(f[2], 0, 23); dm := wf.cron_field(f[3], 1, 31);
  mo := wf.cron_field(f[4], 1, 12); dw := array(select d % 7 from unnest(wf.cron_field(f[5], 0, 7)) d);
  loop
    n := n + 1;
    if n > 100000 then raise exception 'cron % names no time', c; end if;
    if not extract(month from t)::int = any(mo) then t := date_trunc('month', t) + interval '1 month'; continue; end if;
    day_ok := case when f[3] <> '*' and f[5] <> '*' then extract(day from t)::int = any(dm) or extract(dow from t)::int = any(dw)
                   else extract(day from t)::int = any(dm) and extract(dow from t)::int = any(dw) end;
    if not day_ok then t := date_trunc('day', t) + interval '1 day'; continue; end if;
    if not extract(hour from t)::int = any(hr) then t := date_trunc('hour', t) + interval '1 hour'; continue; end if;
    if not extract(minute from t)::int = any(mi) then t := t + interval '1 minute'; continue; end if;
    return t at time zone tz;
  end loop;
end $$;

-- Schedule `i`: workflow `nm` started with `a` at each time `c` names in `tz`; made again whole when set again.
create or replace function wf.schedule(i text, nm text, c text, a jsonb, tz text) returns timestamptz language sql as $$
  insert into wf.schedules (id, name, cron, args, tz, next) values (i, nm, c, a, tz, wf.cron_next(c, now(), tz))
  on conflict (id) do update set name = excluded.name, cron = excluded.cron, args = excluded.args, tz = excluded.tz, next = excluded.next;
  select pg_notify('wf', '');
  select next from wf.schedules where id = i;
$$;
create or replace function wf.unschedule(i text) returns boolean language sql as $$
  with d as (delete from wf.schedules where id = i returning 1) select exists (select 1 from d);
$$;

-- Every schedule due, of a workflow in `names`, fired once: its run started, its next time set.
create or replace function wf.fire(names text[]) returns void language sql as $$
  with due as (
    select id, name, args, next from wf.schedules where next <= now() and name = any(names) for update skip locked),
  moved as (
    update wf.schedules s set next = wf.cron_next(s.cron, greatest(now(), due.next), s.tz) from due where s.id = due.id)
  insert into wf.runs (id, name, args)
  select id || '@' || extract(epoch from next)::bigint, name, args from due on conflict do nothing;
$$;

-- Seconds till the next run or schedule of a workflow in `names` falls due (or a held run's lease runs out): a
-- worker's longest wait.
create or replace function wf.next_due(names text[]) returns float language sql stable as $$
  select extract(epoch from least(
    (select min(greatest(due, coalesce(lease, due))) from wf.runs where not done and name = any(names)),
    (select min(next) from wf.schedules where name = any(names))) - now())::float;
$$;

-- A run started once per id: starting it again is the same run.
create or replace function wf.start(i text, nm text, a jsonb) returns void language sql as $$
  insert into wf.runs (id, name, args) values (i, nm, a) on conflict do nothing;
  select pg_notify('wf', '');
$$;

-- The next run due and free of a workflow in `names` (those the claiming worker has: a worker deployed before a
-- workflow was written never takes its runs), but none of `busy` (the runs the claiming worker is running: its lease
-- may have run out while its database was gone), leased to `who` for `secs`, with every result it has kept and every
-- step's error kept (`failed`). A claim tried again after its answer was lost gets the run it took: `who` is each
-- claim's own.
create or replace function wf.claim(who text, secs float, busy text[], names text[])
returns table (id text, name text, args jsonb, kept jsonb, failed jsonb) language sql as $$
  select wf.fire(names);
  with r as (
    update wf.runs r set lease = now() + make_interval(secs => secs), owner = who
    where r.id = (select id from wf.runs where not done and due <= now() and (lease is null or lease < now() or owner = who)
                  and id <> all(busy) and name = any(names) order by due limit 1 for update skip locked)
    returning r.id, r.name, r.args)
  select r.id, r.name, r.args,
    coalesce((select jsonb_object_agg(n, result) from wf.steps s where s.run = r.id and not s.failed), '{}'),
    coalesce((select jsonb_object_agg(n, result) from wf.steps s where s.run = r.id and s.failed), '{}') from r;
$$;
-- The first engine's claim, of any workflow, for its clients.
create or replace function wf.claim(who text, secs float, busy text[]) returns table (id text, name text, args jsonb, kept jsonb)
language sql as $$
  select c.id, c.name, c.args, c.kept from wf.claim(who, secs, busy, array(select distinct name from wf.runs where not done)) c;
$$;

-- Step `k`'s result, or with `failed` its error, kept once while `who` holds the lease, with its name `nm` and kind
-- `kd`, and the lease renewed: what is kept ({"result", "failed"}), or null when the lease went to another claim (that
-- one goes on; this one stops).
create or replace function wf.step(i text, who text, k int, res jsonb, secs float, fail boolean, nm text, kd text)
returns jsonb language plpgsql as $$
declare kept jsonb;
begin
  update wf.runs set lease = now() + make_interval(secs => secs) where id = i and owner = who and not done;
  if not found then return null; end if;
  insert into wf.steps (run, n, result, failed, name, kind) values (i, k, res, fail, nm, kd) on conflict do nothing;
  select jsonb_build_object('result', s.result, 'failed', s.failed) into kept from wf.steps s where s.run = i and s.n = k;
  return kept;
end $$;
-- A client before step names: its steps kept unnamed.
create or replace function wf.step(i text, who text, k int, res jsonb, secs float, fail boolean) returns jsonb language sql as $$
  select wf.step(i, who, k, res, secs, fail, null, null);
$$;
-- The first engine's: a result alone, the kept result answered.
create or replace function wf.step(i text, who text, k int, res jsonb, secs float) returns jsonb language sql as $$
  select (wf.step(i, who, k, res, secs, false))->'result';
$$;

-- A run set down until `at` (a long sleep), or ended: with its result, or by its function's error.
create or replace function wf.park(i text, who text, at timestamptz) returns void language sql as $$
  update wf.runs set due = at, lease = null where id = i and owner = who and not done;
$$;
create or replace function wf.finish(i text, who text, res jsonb) returns void language sql as $$
  update wf.runs set done = true, result = res, lease = null where id = i and owner = who and not done;
  select pg_notify('wf_done', i);
$$;
create or replace function wf.fail(i text, who text, err jsonb) returns void language sql as $$
  update wf.runs set done = true, error = err, lease = null where id = i and owner = who and not done;
  select pg_notify('wf_done', i);
$$;

-- Events into a run (Temporal's signals): each kept once by its key (a send tried again after its answer was lost is the
-- same event) and taken by one step, oldest first, so a run reads every event sent it, in order, each once.
create table if not exists wf.events (run text not null, seq bigserial, key text not null, name text not null,
  payload jsonb not null, taken int, primary key (run, seq), unique (run, key));

-- Event `nm` sent to run `i`, kept once by `k`, and the run woken if set down: false when no such run is going. The
-- run's row is locked first, so a send and a step setting the run down to wait (`wf.take`) take turns: the event is
-- either seen by the step or wakes the run it set down, never missed till the deadline.
create or replace function wf.send(i text, nm text, p jsonb, k text) returns boolean language plpgsql as $$
begin
  perform 1 from wf.runs where id = i and not done for update;
  if not found then return false; end if;
  insert into wf.events (run, key, name, payload) values (i, k, nm, p) on conflict do nothing;
  update wf.runs set due = now() where id = i and not done and due > now();
  perform pg_notify('wf', '');
  return true;
end $$;

-- Step `k` of run `i`, waiting for event `nm`, while `who` holds the lease: kept already, it; else the oldest event
-- `nm` not taken, taken by this step and kept ({"event": payload}); else, past its deadline `until`, kept as timed out
-- ({"timeout": true}); else nothing yet ({}), and the run set down till `until` or an event. Null when the lease is
-- lost.
create or replace function wf.take(i text, who text, k int, nm text, until timestamptz, secs float) returns jsonb language plpgsql as $$
declare e bigint;
begin
  update wf.runs set lease = now() + make_interval(secs => secs), waits = null where id = i and owner = who and not done;
  if not found then return null; end if;
  if not exists (select 1 from wf.steps where run = i and n = k) then
    select seq into e from wf.events where run = i and name = nm and taken is null order by seq limit 1 for update;
    if e is not null then
      update wf.events set taken = k where run = i and seq = e;
      insert into wf.steps (run, n, result, name, kind) select i, k, jsonb_build_object('event', payload), nm, 'event' from wf.events where run = i and seq = e;
    elsif until <= now() then
      insert into wf.steps (run, n, result, name, kind) values (i, k, '{"timeout": true}', nm, 'event');
    else
      -- Its owner cleared too, so its worker's lease beat never holds it again.
      update wf.runs set due = until, lease = null, owner = null, waits = nm where id = i;
      return '{}';
    end if;
  end if;
  return (select jsonb_build_object('result', s.result, 'failed', s.failed) from wf.steps s where s.run = i and s.n = k);
end $$;

-- Where a run stands: queued, running, waiting (set down: asleep, or awaiting an event), completed or failed.
create or replace function wf.state(done boolean, error jsonb, lease timestamptz, due timestamptz) returns text
language sql stable as $$
  select case when done and error is not null then 'failed' when done then 'completed' when lease > now() then 'running'
              when due > now() then 'waiting' else 'queued' end;
$$;

-- Runs as they stand, newest first (Temporal's list of executions): those in state `st` (queued, running, waiting,
-- completed, failed; null for every one), of workflow `nm` (null: every one), listed after run `past` (the last one
-- of the page before; null: from the newest), `lim` of them. Paged by when each started and its id, so runs started in
-- one instant are never skipped. Waiting is set down: asleep, or awaiting an event.
create or replace function wf.list(st text, nm text, lim int, past text)
returns table (id text, name text, state text, created timestamptz, due timestamptz, steps int, result jsonb, error jsonb)
language sql stable as $$
  select * from (
    select r.id, r.name,
      wf.state(r.done, r.error, r.lease, r.due),
      r.created, r.due, (select count(*)::int from wf.steps s where s.run = r.id), r.result, r.error
    from wf.runs r where (nm is null or r.name = nm)
      and (past is null or (r.created, r.id) < (select p.created, p.id from wf.runs p where p.id = past))) x (id, name, state, created, due, steps, result, error)
  where st is null or x.state = st order by x.created desc, x.id desc limit lim;
$$;

-- The console's page of runs, in one call: how many stand in each state (of workflow `nm`, or every one), the page
-- `wf.list` gives with what each waiting run waits for, and run `opened` whole with its last 200 steps, each with its
-- name, its kind and when it was kept. Values past 2,000 characters are cut, so a page stays small however large a
-- run's arguments or results.
create or replace function wf.page(st text, nm text, lim int, past text, opened text) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'counts', coalesce((select jsonb_object_agg(s, c) from (select wf.state(r.done, r.error, r.lease, r.due) s, count(*) c
      from wf.runs r where nm is null or r.name = nm group by 1) x), '{}'),
    'runs', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name, 'state', l.state, 'created', l.created,
      'due', l.due, 'steps', l.steps, 'error', l.error, 'waits', r.waits) order by l.created desc, l.id desc)
      from wf.list(st, nm, lim, past) l join wf.runs r on r.id = l.id), '[]'),
    'run', (select jsonb_build_object('id', r.id, 'name', r.name, 'state', wf.state(r.done, r.error, r.lease, r.due),
      'created', r.created, 'due', r.due, 'waits', r.waits, 'args', left(r.args::text, 2000),
      'result', left(r.result::text, 2000), 'error', r.error, 'kept', (select count(*) from wf.steps where run = r.id),
      'steps', coalesce((select jsonb_agg(jsonb_build_object('n', s.n, 'at', s.at, 'name', s.name, 'kind', s.kind,
        'result', left(s.result::text, 2000), 'failed', s.failed) order by s.n) from (select * from wf.steps where run = r.id order by n desc limit 200) s), '[]'))
      from wf.runs r where r.id = opened));
$$;

-- A run its function's error ended, taken on again (its code fixed): every step it kept is skipped but its last when
-- that one failed (the error that ended it), which runs again. True when it was such a run.
create or replace function wf.rerun(i text) returns boolean language plpgsql as $$
begin
  update wf.runs set done = false, error = null, due = now(), lease = null, owner = null where id = i and done and error is not null;
  if not found then return false; end if;
  delete from wf.steps s where s.run = i and s.failed and s.n = (select max(n) from wf.steps where run = i);
  perform pg_notify('wf', '');
  return true;
end $$;
""";
  private static final SecureRandom RANDOM = new SecureRandom();

  /** A run its workflow's error ended; {@link #rerun} takes it on again once its code is fixed. */
  public static final class Failed extends RuntimeException {
    private static final long serialVersionUID = 1L;

    public final String run;
    public final String name;

    Failed(String run, Map<String, Object> error) {
      super("workflow run " + run + " failed: " + error.get("message"));
      this.run = run;
      this.name = String.valueOf(error.get("name"));
    }
  }

  /** A step's error never tried again. */
  public static class FatalError extends RuntimeException {
    private static final long serialVersionUID = 1L;

    public FatalError(String message) {
      super(message);
    }
  }

  /** A step's error as it was kept, thrown again by each replay without running the step again. */
  public static final class StepError extends RuntimeException {
    private static final long serialVersionUID = 1L;

    public final String name;

    StepError(String name, String message) {
      super(message);
      this.name = name;
    }
  }

  /** This replay stopped: its run's lease went to another claim (that one goes on), or it was set down. */
  static final class Stopped extends RuntimeException {
    private static final long serialVersionUID = 1L;

    Stopped(String why) {
      super(why, null, false, false);
    }
  }

  /** A step's work. */
  @FunctionalInterface
  public interface Work<T> {
    T call() throws Exception;
  }

  /** A workflow's function: its steps and the arguments it was started with, which and whose result JSON keeps. */
  @FunctionalInterface
  public interface Fn {
    Object call(Step step, List<Object> args) throws Exception;
  }

  static Map<String, Object> described(Throwable e) {
    var m = new LinkedHashMap<String, Object>();
    m.put("name", e instanceof StepError s ? s.name : e instanceof FatalError ? "FatalError" : e.getClass().getSimpleName());
    m.put("message", String.valueOf(e.getMessage()));
    return m;
  }

  static RuntimeException failure(Object kept) {
    var e = KitJson.object(kept);
    var name = String.valueOf(e.get("name"));
    var message = String.valueOf(e.get("message"));
    return "FatalError".equals(name) ? new FatalError(message) : new StepError(name, message);
  }

  static Object plain(Object v) {
    return v == KitJson.NULL ? null : v;
  }

  /** What a workflow's function is handed: its steps, kept. */
  public static final class Step {
    public final String id;
    private final WorkflowEngine wf;
    private final String who;
    private final Map<String, Object> kept;
    private final Map<String, Object> failed;
    private int k;
    Stopped stopped;

    Step(WorkflowEngine wf, String id, String who, Map<String, Object> kept, Map<String, Object> failed) {
      this.wf = wf;
      this.id = id;
      this.who = who;
      this.kept = kept;
      this.failed = failed;
    }

    /** Step {@code k}'s result, or with {@code fail} its error, kept: what was kept. */
    private Map<String, Object> keep(int k, Object res, boolean fail, String name, String kind) {
      if (stopped != null) throw stopped;
      var row = wf.q("select wf.step(?, ?, ?, ?::jsonb, ?, ?, ?, ?)::text", true, id, who, k, KitJson.write(res), LEASE, fail, name, kind);
      if (row.get(0).get(0) == null) throw (stopped = new Stopped("lost"));
      return KitJson.object(KitJson.parse((String) row.get(0).get(0)));
    }

    /** {@link #run(String, Work, int, Duration)} tried again 4 times after 1 s, doubling. */
    public Object run(String name, Work<?> work) {
      return run(name, work, 4, Duration.ofSeconds(1));
    }

    /**
     * {@code work}'s result, kept: run once, tried again {@code retries} times after {@code delay}, doubling, while it
     * throws (a FatalError is not tried again); its last error kept and thrown into the workflow, and thrown again by
     * every replay, never run again. A step is known by its place in the workflow, as in Temporal and DBOS: the name
     * labels it. Its result as JSON reads it back: maps, lists, strings, longs, doubles, booleans and null.
     */
    public Object run(String name, Work<?> work, int retries, Duration delay) {
      int k = this.k++;
      if (kept.containsKey(String.valueOf(k))) return plain(kept.get(String.valueOf(k)));
      if (failed.containsKey(String.valueOf(k))) throw failure(failed.get(String.valueOf(k)));
      if (stopped != null) throw stopped;
      for (int attempt = 0; ; attempt++) {
        Object res;
        try {
          res = work.call();
        } catch (Stopped e) {
          throw e;
        } catch (Exception e) {
          if (stopped != null) throw stopped;
          if (attempt < retries && !(e instanceof FatalError)) {
            pause(delay.toMillis() << attempt);
            continue;
          }
          var kept = keep(k, described(e), true, name, "run");
          if (Boolean.TRUE.equals(kept.get("failed"))) throw e instanceof RuntimeException r ? r : new StepError(e.getClass().getSimpleName(), e.getMessage());
          return plain(kept.get("result"));
        }
        var kept = keep(k, KitJson.parse(KitJson.write(res)), false, name, "run");
        if (Boolean.TRUE.equals(kept.get("failed"))) throw failure(kept.get("result"));
        return plain(kept.get("result"));
      }
    }

    /** A durable sleep: past 5 s, the run is set down and any worker takes it on when it is due. */
    public void sleep(Duration d) {
      int k = this.k++;
      double wake = kept.containsKey(String.valueOf(k))
          ? KitJson.asDouble(kept.get(String.valueOf(k)))
          : KitJson.asDouble(keep(k, now() + d.toMillis() / 1000.0, false, null, "sleep").get("result"));
      double left = wake - now();
      if (left > PARK_S) {
        wf.q("select wf.park(?, ?, to_timestamp(?))", true, id, who, wake);
        throw (stopped = new Stopped("parked"));
      }
      if (left > 0) pause((long) (left * 1000));
    }

    /**
     * Event {@code name} sent to this run ({@link WorkflowEngine#send}), oldest first, each taken once: its payload, or empty
     * once {@code timeout} passes (null: it waits for ever). Meanwhile the run is set down, and the event wakes it at
     * once. A null payload reads as empty too.
     */
    public Optional<Object> waitForEvent(String name, Duration timeout) {
      // Two steps: its deadline (null: none), kept so every replay waits to the same one, then the event or timeout.
      int d = this.k++;
      Object until = kept.containsKey(String.valueOf(d))
          ? plain(kept.get(String.valueOf(d)))
          : plain(keep(d, timeout == null ? null : now() + timeout.toMillis() / 1000.0, false, name, "deadline").get("result"));
      int k = this.k++;
      Object got = kept.get(String.valueOf(k));
      if (got == null) {
        if (stopped != null) throw stopped;
        var row = wf.q("select wf.take(?, ?, ?, ?, to_timestamp(?), ?)::text", true, id, who, k, name,
            until == null ? FOREVER : KitJson.asDouble(until), LEASE);
        if (row.get(0).get(0) == null) throw (stopped = new Stopped("lost"));
        var r = KitJson.object(KitJson.parse((String) row.get(0).get(0)));
        if (!r.containsKey("result")) throw (stopped = new Stopped("parked"));
        got = r.get("result");
      }
      var g = KitJson.object(got);
      if (Boolean.TRUE.equals(g.get("timeout"))) return Optional.empty();
      return Optional.ofNullable(plain(g.get("event")));
    }
  }

  private final String url;
  private final Properties props = new Properties();
  private final Map<String, Fn> fns = new ConcurrentHashMap<>();
  private final LinkedBlockingDeque<Connection> idle = new LinkedBlockingDeque<>();
  private final Semaphore conns;

  /** {@code url}: the workflows machine's name, on one of this machine's private networks, or a postgresql:// URL. */
  public WorkflowEngine(String url) {
    this(url, 16);
  }

  public WorkflowEngine(String url, int connections) {
    if (url == null || url.isEmpty()) url = System.getenv("RUNTIME_WORKFLOWS_URL");
    if (url == null || url.isEmpty()) throw new IllegalArgumentException("new WorkflowEngine(url): the workflows machine's name, or set RUNTIME_WORKFLOWS_URL");
    // A bare name is a workflows machine on one of this machine's private networks, reached with no password.
    if (!url.contains("://")) url = "postgresql://postgres@" + url + ":5432/postgres";
    var at = url.replaceFirst("^postgres(ql)?://", "");
    var cred = at.contains("@") ? at.substring(0, at.indexOf('@')) : "";
    var rest = at.contains("@") ? at.substring(at.indexOf('@') + 1) : at;
    if (!cred.isEmpty()) {
      var user = cred.contains(":") ? cred.substring(0, cred.indexOf(':')) : cred;
      props.setProperty("user", java.net.URLDecoder.decode(user, java.nio.charset.StandardCharsets.UTF_8));
      if (cred.contains(":")) props.setProperty("password", java.net.URLDecoder.decode(cred.substring(cred.indexOf(':') + 1), java.nio.charset.StandardCharsets.UTF_8));
    }
    // A cut link fails a call in seconds, never hangs it on TCP's own minutes of retrying.
    props.setProperty("connectTimeout", "3");
    props.setProperty("socketTimeout", "10");
    props.setProperty("tcpKeepAlive", "true");
    this.url = "jdbc:postgresql://" + rest;
    this.conns = new Semaphore(connections);
    // The engine installed in one transaction, one install at a time, tried again as every call is.
    q("begin; select pg_advisory_xact_lock(7233);\n" + ENGINE + "\ncommit;", false);
  }

  private Connection connect() throws SQLException {
    var c = DriverManager.getConnection(url, props);
    c.setAutoCommit(true);
    return c;
  }

  static boolean retried(SQLException e) {
    var code = e.getSQLState() == null ? "08000" : e.getSQLState();
    return code.matches("(08|53|57|58).*") || code.equals("40001") || code.equals("40P01");
  }

  /**
   * One call, tried again while the database is unreached: for as long as a lease lasts, or with {@code keep}, until
   * it answers (what a worker that lives must not drop: a step's result, a run's end). Its rows' values as JDBC reads
   * them.
   */
  List<List<Object>> q(String sql, boolean keep, Object... args) {
    long until = keep ? Long.MAX_VALUE : System.currentTimeMillis() + (long) (LEASE * 1000);
    for (;;) {
      conns.acquireUninterruptibly();
      Connection c = idle.pollFirst();
      try {
        if (c == null || c.isClosed()) c = connect();
        var out = new ArrayList<List<Object>>();
        if (args.length == 0) {
          try (Statement s = c.createStatement()) {
            boolean rows = s.execute(sql);
            while (true) {
              if (rows) read(s.getResultSet(), out);
              else if (s.getUpdateCount() == -1) break;
              rows = s.getMoreResults();
            }
          }
        } else {
          try (PreparedStatement p = c.prepareStatement(sql)) {
            for (int i = 0; i < args.length; i++) p.setObject(i + 1, args[i]);
            if (p.execute()) read(p.getResultSet(), out);
          }
        }
        idle.addFirst(c);
        return out;
      } catch (SQLException e) {
        try {
          if (c != null) c.close();
        } catch (SQLException ignored) {
        }
        if (!retried(e) || System.currentTimeMillis() > until) throw new RuntimeException(e);
      } finally {
        conns.release();
      }
      pause(200);
    }
  }

  private static void read(ResultSet r, List<List<Object>> out) throws SQLException {
    int n = r.getMetaData().getColumnCount();
    while (r.next()) {
      var row = new ArrayList<Object>(n);
      for (int i = 1; i <= n; i++) row.add(r.getObject(i));
      out.add(row);
    }
  }

  private Object textArray(List<String> xs) {
    var b = new StringBuilder("{");
    for (int i = 0; i < xs.size(); i++) b.append(i == 0 ? "" : ",").append('"').append(xs.get(i).replace("\\", "\\\\").replace("\"", "\\\"")).append('"');
    return b.append('}').toString();
  }

  static double now() {
    return System.currentTimeMillis() / 1000.0;
  }

  static void pause(long ms) {
    try {
      Thread.sleep(ms);
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
      throw new RuntimeException(e);
    }
  }

  /** Workflow {@code name}: {@code fn} of its steps and the arguments it was started with. */
  public String workflow(String name, Fn fn) {
    fns.put(name, fn);
    return name;
  }

  /** Starts run {@code run} of workflow {@code name}, once: starting it again is the same run. */
  public void start(String run, String name, Object... args) {
    q("select wf.start(?, ?, ?::jsonb)", false, run, name, KitJson.write(List.of(args)));
  }

  /** A failed run taken on again, its kept steps skipped: true when it was a failed run. */
  public boolean rerun(String run) {
    return Boolean.TRUE.equals(q("select wf.rerun(?)", false, run).get(0).get(0));
  }

  /**
   * Event {@code name} with {@code payload} sent to run {@code run} (its {@code waitForEvent(name)} takes it), kept once
   * by {@code key} (a send tried again is the same event), and the run woken if it waits: false when no such run is
   * going.
   */
  public boolean send(String run, String name, Object payload, String key) {
    var k = key != null ? key : HexFormat.of().formatHex(RANDOM.generateSeed(16));
    return Boolean.TRUE.equals(q("select wf.send(?, ?, ?::jsonb, ?)", true, run, name, KitJson.write(payload), k).get(0).get(0));
  }

  public boolean send(String run, String name, Object payload) {
    return send(run, name, payload, null);
  }

  /**
   * Schedule {@code id}: a run of workflow {@code name} started with {@code args} at each time five-field {@code cron}
   * names (minute hour day-of-month month day-of-week) in {@code timezone} (null: UTC), as run {@code <id>@<its time in
   * epoch seconds>}, once whichever workers serve it; times missed while none ran are skipped. Set again, it is
   * replaced. When the first will be; a cron that names no time is refused.
   */
  public Instant schedule(String id, String name, String cron, String timezone, Object... args) {
    var r = q("select extract(epoch from wf.schedule(?, ?, ?, ?::jsonb, ?))::float8", false, id, name, cron, KitJson.write(List.of(args)), timezone == null ? "UTC" : timezone);
    return Instant.ofEpochMilli((long) (((Number) r.get(0).get(0)).doubleValue() * 1000));
  }

  /** Schedule {@code id} ended, its runs already started kept: true when there was one. */
  public boolean unschedule(String id) {
    return Boolean.TRUE.equals(q("select wf.unschedule(?)", false, id).get(0).get(0));
  }

  /** A run as {@link #runs} lists it: state is queued, running, waiting (set down), completed or failed. */
  public record RunInfo(String id, String workflow, String state, Instant created, Instant due, int steps, Object result, Map<String, Object> error) {}

  /**
   * Runs as they stand, newest first (Temporal's list of executions): in {@code state}, of {@code workflow}, listed after
   * run {@code after} (the last one of the page before), {@code limit} of them; null for any.
   */
  public List<RunInfo> runs(String state, String workflow, int limit, String after) {
    var out = new ArrayList<RunInfo>();
    for (var r : q("select id, name, state, extract(epoch from created)::float8, extract(epoch from due)::float8, steps, result::text, error::text from wf.list(?, ?, ?, ?)", false, state, workflow, limit, after)) {
      out.add(new RunInfo((String) r.get(0), (String) r.get(1), (String) r.get(2),
          Instant.ofEpochMilli((long) (((Number) r.get(3)).doubleValue() * 1000)), Instant.ofEpochMilli((long) (((Number) r.get(4)).doubleValue() * 1000)),
          ((Number) r.get(5)).intValue(), r.get(6) == null ? null : plain(KitJson.parse((String) r.get(6))),
          r.get(7) == null ? null : KitJson.object(KitJson.parse((String) r.get(7)))));
    }
    return out;
  }

  /** Each run's result once ended, waited for {@code wait} at most: a run's result, or a {@link Failed}. */
  public Map<String, Object> results(List<String> runs, Duration wait) {
    var out = new HashMap<String, Object>();
    long until = System.currentTimeMillis() + wait.toMillis();
    while (out.size() < runs.size() && System.currentTimeMillis() < until && !Thread.currentThread().isInterrupted()) {
      try {
        int seen = listening("wf_done");
        for (var r : q("select id, result::text, error::text from wf.runs where done and id = any(?::text[])", false, textArray(runs.stream().filter(id -> !out.containsKey(id)).toList()))) {
          var id = (String) r.get(0);
          out.put(id, r.get(2) != null ? new Failed(id, KitJson.object(KitJson.parse((String) r.get(2)))) : plain(KitJson.parse((String) r.get(1))));
        }
        // 1 s at most: a run's end heard by no listener while it was opened again is read then.
        if (out.size() < runs.size()) await("wf_done", seen, Math.min(1000, until - System.currentTimeMillis()));
      } catch (SQLException | RuntimeException e) {
        pause(300);
      }
    }
    return out;
  }

  /** The one listener of runs started and ended, kept: {@link #results} and {@link #serve} read through the pool and wait on it. */
  private volatile Connection listener;
  /** Each channel's notifications heard by it, its phase moved at each and at the listener's end. */
  private final Map<String, Phaser> heard = Map.of("wf", new Phaser(1), "wf_done", new Phaser(1));

  /** Notifications heard on {@code ch} so far, the listener opened first if it is not: a thread of its own hears each. */
  private synchronized int listening(String ch) throws SQLException {
    if (listener == null) {
      var c = connect();
      try (Statement s = c.createStatement()) {
        s.execute("listen wf_done; listen wf");
      } catch (SQLException e) {
        c.close();
        throw e;
      }
      var t = new Thread(() -> {
        try (c) {
          while (listener == c) for (var n : notifications(c, 1000)) heard.get(n).arrive();
        } catch (SQLException ignored) {
        }
        listener = listener == c ? null : listener;
        heard.values().forEach(Phaser::arrive);
      });
      listener = c;
      t.setDaemon(true);
      t.start();
    }
    return heard.get(ch).getPhase();
  }

  /** Until a notification on {@code ch} past phase {@code seen} is heard, {@code ms} at most. */
  private void await(String ch, int seen, long ms) {
    try {
      heard.get(ch).awaitAdvanceInterruptibly(seen, ms, java.util.concurrent.TimeUnit.MILLISECONDS);
    } catch (java.util.concurrent.TimeoutException ignored) {
    } catch (InterruptedException e) {
      Thread.currentThread().interrupt();
    }
  }

  /** A run as {@link #status} reads it: its result once it completed, its error once it failed. */
  public record Status(boolean done, Object result, Map<String, Object> error) {}

  /** The run as it stands: null if never started. */
  public Status status(String run) {
    for (var r : q("select done, result::text, error::text from wf.runs where id = ?", false, run)) {
      return new Status(Boolean.TRUE.equals(r.get(0)), r.get(1) == null ? null : plain(KitJson.parse((String) r.get(1))),
          r.get(2) == null ? null : KitJson.object(KitJson.parse((String) r.get(2))));
    }
    return null;
  }

  /** The run's result, waited for 60 seconds at most: {@link #result(String, Duration)}. */
  public Object result(String run) {
    return result(run, Duration.ofSeconds(60));
  }

  /** The run's result, waited for {@code wait} at most (null if it has not ended); {@link Failed} thrown if it failed. */
  public Object result(String run, Duration wait) {
    var r = results(List.of(run), wait).get(run);
    if (r instanceof Failed f) throw f;
    return r;
  }

  /** The channels of the notifications {@code c} hears within {@code ms}, by pgjdbc's own call, which JDBC itself lacks. */
  private static List<String> notifications(Connection c, int ms) throws SQLException {
    var out = new ArrayList<String>();
    try {
      Class<?> pg = Class.forName("org.postgresql.PGConnection", true, c.getClass().getClassLoader());
      Object got = pg.getMethod("getNotifications", int.class).invoke(c.unwrap(pg), ms);
      Method name = Class.forName("org.postgresql.PGNotification", true, pg.getClassLoader()).getMethod("getName");
      for (int i = 0; got != null && i < Array.getLength(got); i++) out.add((String) name.invoke(Array.get(got, i)));
    } catch (ReflectiveOperationException e) {
      if (e.getCause() instanceof SQLException s) throw s;
      pause(ms);
    }
    return out;
  }

  /** A worker: runs every run due of its workflows, {@code slots} at once, until its thread is interrupted. */
  public void serve(int slots) {
    String host;
    try {
      host = InetAddress.getLocalHost().getHostName();
    } catch (Exception e) {
      host = "worker";
    }
    var active = new ConcurrentHashMap<String, String>();
    var free = new Semaphore(slots);
    ExecutorService pool = Executors.newCachedThreadPool();
    var beat = Executors.newSingleThreadScheduledExecutor();
    beat.scheduleAtFixedRate(() -> {
      var whos = new ArrayList<>(active.values());
      if (whos.isEmpty()) return;
      try {
        q("update wf.runs set lease = now() + make_interval(secs => ?) where owner = any(?::text[]) and not done", false, LEASE, textArray(whos));
      } catch (RuntimeException ignored) {
      }
    }, (long) (LEASE / 3), (long) (LEASE / 3), java.util.concurrent.TimeUnit.SECONDS);
    // This machine's own runs from before its restart are free at once, not after their leases.
    q("update wf.runs set lease = null where owner like ? and not done", false, host + ":%");
    try {
      while (!Thread.currentThread().isInterrupted()) {
        free.acquireUninterruptibly();
        String who = host + ":" + HexFormat.of().formatHex(RANDOM.generateSeed(6)); // each claim its own owner
        List<List<Object>> rows;
        try {
          rows = q("select id, name, args::text, kept::text, failed::text from wf.claim(?, ?, ?::text[], ?::text[])", false,
              who, LEASE, textArray(new ArrayList<>(active.keySet())), textArray(new ArrayList<>(fns.keySet())));
        } catch (RuntimeException e) {
          rows = List.of();
        }
        if (!rows.isEmpty()) {
          var row = rows.get(0);
          String run = (String) row.get(0), name = (String) row.get(1);
          active.put(run, who);
          pool.submit(() -> {
            var step = new Step(this, run, who, KitJson.object(KitJson.parse((String) row.get(3))),
                row.get(4) == null ? Map.of() : KitJson.object(KitJson.parse((String) row.get(4))));
            try {
              var res = fns.get(name).call(step, KitJson.array(KitJson.parse((String) row.get(2))));
              if (step.stopped == null) q("select wf.finish(?, ?, ?::jsonb)", true, run, who, KitJson.write(res));
            } catch (Stopped e) {
              // set down, or its lease taken: another replay goes on
            } catch (Exception e) {
              if (step.stopped == null) q("select wf.fail(?, ?, ?::jsonb)", true, run, who, KitJson.write(described(e)));
            } finally {
              active.remove(run);
              free.release();
            }
          });
          continue;
        }
        free.release();
        // Until a run is started or the next one falls due, 5 s at most.
        try {
          int seen = listening("wf");
          var nxt = q("select wf.next_due(?::text[])", false, textArray(new ArrayList<>(fns.keySet()))).get(0).get(0);
          double t = nxt == null ? PARK_S : Math.max(0, Math.min(PARK_S, ((Number) nxt).doubleValue()));
          await("wf", seen, (long) (t * 1000));
        } catch (SQLException | RuntimeException e) {
          pause(500);
        }
      }
    } finally {
      beat.shutdownNow();
      pool.shutdown();
    }
  }

  /** Every connection closed. */
  @Override
  public void close() {
    listener = null; // its thread closes it within 1 s
    for (Connection c; (c = idle.pollFirst()) != null; ) {
      try {
        c.close();
      } catch (SQLException ignored) {
      }
    }
  }
}
