# Durable workflows (`wfengine`), the customer's side in Ruby: a workflow is a block of a `step`; each `step.run`'s
# result is kept in the customer's workflows machine (its engine, workflows.sql beside this file, installed by the
# first connect) before the run goes on, so a run replayed after any crash skips every step already kept. The same
# engine and rules as the TypeScript, Python and Go clients, so workers of each share one database. Its one dependency
# is the pg gem, which the SDK does not install: add `gem "pg"` to use it.
#
#   wf = Withruntime::WorkflowEngine.new("my-workflows")   # the machine's name, or a postgresql:// URL
#   wf.workflow("order") do |step, id|
#     paid = step.run("charge") { charge(id) }         # kept once done
#     step.sleep(3600)                                 # durable: past 5 s, set down, taken on when due
#     step.run("ship") { ship(id, paid) }
#   end
#   wf.start("order-42", "order", "42")                 # once per id: starting it again is the same run
#   wf.result("order-42", 60)                           # its result, waited for
#   wf.serve                                            # a worker: every run due of its workflows, 64 at once
begin
  require "pg"
rescue LoadError => e
  raise LoadError, "Runtime's workflows client needs the pg gem: add gem \"pg\" (#{e.message})"
end
require "json"
require "securerandom"
require "socket"

module Withruntime
  # Beside Withruntime::Workflows, which makes and lists the workflows machines themselves.
  class WorkflowEngine
    # How long a run's claim lasts unrenewed: a worker gone for good, its runs are taken on after it.
    LEASE = 30.0
    # The longest sleep held in the worker; a longer one is set down in the database.
    PARK_S = 5.0
    # A wait with no deadline, 9999-12-31 (Postgres before 17 takes no arithmetic on infinity).
    FOREVER = 253_402_300_799
    ENGINE = File.read(File.join(__dir__, "workflows.sql"))

    # A run its workflow's error ended; `rerun` takes it on again once its code is fixed.
    class Failed < StandardError
      attr_reader :run, :error

      def initialize(run, error)
        @run = run
        @error = error
        super("workflow run #{run} failed: #{error["message"]}")
      end
    end

    # A step's error never tried again.
    class FatalError < StandardError; end

    # A step's error made again from what was kept when its class can't be: `name` the class it was raised as.
    class StepError < StandardError
      attr_reader :name

      def initialize(error)
        @name = error["name"]
        super(error["message"].to_s)
      end
    end

    # This replay stopped: its run's lease went to another claim (that one goes on), or it was set down.
    class Stopped < StandardError; end

    def self.described(e)
      e.is_a?(StepError) ? { "name" => e.name, "message" => e.message } : { "name" => e.class.name, "message" => e.message }
    end

    # A kept error made again as its own class with its message, so a replay's `rescue` takes the path the first run
    # took; a StepError when its class is not found or is not made from a message alone.
    def self.failure(error)
      cls = Object.const_get(error["name"].to_s)
      return cls.new(error["message"].to_s) if cls.is_a?(Class) && cls <= StandardError
      StepError.new(error)
    rescue StandardError
      StepError.new(error)
    end

    # What a workflow's block is handed: its steps, kept.
    class Step
      attr_reader :id
      attr_accessor :stopped

      def initialize(wf, id, who, kept, failed)
        @wf = wf
        @id = id
        @who = who
        @kept = kept
        @failed = failed
        @k = 0
        @stopped = nil
      end

      # Step `k`'s result, or with `fail` its error, kept: what was kept.
      def keep(k, res, fail, name, kind)
        raise @stopped if @stopped
        kept = @wf.q("select wf.step($1, $2, $3, $4, $5, $6, $7, $8)", [@id, @who, k, JSON.generate(res), LEASE, fail, name, kind], keep: true)[0][0]
        raise(@stopped = Stopped.new("lost")) if kept.nil?
        JSON.parse(kept)
      end

      # The block's result, kept: run once, tried again `retries` times after `delay` seconds, doubling, while it
      # raises (a FatalError is not tried again); its last error kept and raised into the workflow, and raised again by
      # every replay, never run again. A step is known by its place in the workflow, as in Temporal and DBOS: the name
      # labels it.
      def run(name = nil, retries: 4, delay: 1.0)
        k = @k
        @k += 1
        return @kept[k.to_s] if @kept.key?(k.to_s)
        raise WorkflowEngine.failure(@failed[k.to_s]) if @failed.key?(k.to_s)
        raise @stopped if @stopped
        attempt = 0
        begin
          res = yield
        rescue Stopped
          raise
        rescue StandardError => e
          raise @stopped if @stopped
          if attempt < retries && !e.is_a?(FatalError)
            Kernel.sleep(delay * (2**attempt))
            attempt += 1
            retry
          end
          kept = keep(k, WorkflowEngine.described(e), true, name, "run")
          raise e if kept["failed"]
          return kept["result"]
        end
        kept = keep(k, res, false, name, "run")
        raise WorkflowEngine.failure(kept["result"]) if kept["failed"]
        kept["result"]
      end

      # A durable sleep: past 5 s, the run is set down and any worker takes it on when it is due.
      def sleep(seconds)
        k = @k
        @k += 1
        wake = @kept.key?(k.to_s) ? @kept[k.to_s] : keep(k, Time.now.to_f + seconds, false, nil, "sleep")["result"]
        left = wake - Time.now.to_f
        if left > PARK_S
          @wf.q("select wf.park($1, $2, to_timestamp($3))", [@id, @who, wake], keep: true)
          raise(@stopped = Stopped.new("parked"))
        end
        Kernel.sleep(left) if left.positive?
      end

      def sleep_until(at) = sleep(at.to_f - Time.now.to_f)

      # Event `name` sent to this run (`WorkflowEngine#send_event`), oldest first, each taken once: its payload, or nil once
      # `timeout` seconds pass (nil: it waits for ever). Meanwhile the run is set down, and the event wakes it at once.
      def wait_for_event(name, timeout: nil)
        # Two steps: its deadline (nil: none), kept so every replay waits to the same one, then the event or timeout.
        d = @k
        k = @k + 1
        @k += 2
        until_at = @kept.key?(d.to_s) ? @kept[d.to_s] : keep(d, timeout && Time.now.to_f + timeout, false, name, "deadline")["result"]
        got = @kept[k.to_s]
        if got.nil?
          raise @stopped if @stopped
          r = @wf.q("select wf.take($1, $2, $3, $4, to_timestamp($5), $6)", [@id, @who, k, name, until_at || FOREVER, LEASE], keep: true)[0][0]
          raise(@stopped = Stopped.new("lost")) if r.nil?
          r = JSON.parse(r)
          raise(@stopped = Stopped.new("parked")) unless r.key?("result")
          got = r["result"]
        end
        got["timeout"] ? nil : got["event"]
      end
    end

    # `url`: the workflows machine's name, on one of this machine's private networks, or a postgresql:// URL (default
    # RUNTIME_WORKFLOWS_URL).
    def initialize(url = ENV["RUNTIME_WORKFLOWS_URL"], connections: 16)
      raise ArgumentError, "Withruntime::WorkflowEngine.new(url): the workflows machine's name, or set RUNTIME_WORKFLOWS_URL" if url.nil? || url.empty?
      # A bare name is a workflows machine on one of this machine's private networks, reached with no password.
      @url = url.include?("://") || url.include?("=") ? url : "postgresql://postgres@#{url}:5432/postgres"
      @fns = {}
      @idle = Queue.new
      @slots = SizedQueue.new(connections)
      connections.times { @slots << true }
      @lock, @woken, @heard = Mutex.new, ConditionVariable.new, { "wf" => 0, "wf_done" => 0 } # the listener's (`listening`)
      # The engine installed in one transaction, one install at a time, tried again as every call is.
      q("select pg_advisory_xact_lock(7233);\n#{ENGINE}")
    end

    # A cut link fails a call in 3 s (unacknowledged bytes), never hangs it on TCP's own minutes of retrying.
    def connect
      c = PG.connect(@url, connect_timeout: 3, tcp_user_timeout: 3000, keepalives_idle: 2, keepalives_interval: 1, keepalives_count: 2)
      c.set_notice_processor { |_| } # the engine's install says "already exists" of each table: not the customer's to read
      c
    end

    def retried?(e)
      return true if e.is_a?(PG::ConnectionBad) || e.is_a?(PG::UnableToSend) || e.is_a?(PG::LostCopyState)
      code = e.respond_to?(:result) && e.result ? e.result.error_field(PG::Result::PG_DIAG_SQLSTATE).to_s : ""
      code.match?(/\A(08|53|57|58)/) || %w[40001 40P01].include?(code)
    end

    # One call, tried again while the database is unreached: for as long as a lease lasts, or with `keep`, until it
    # answers (what a worker that lives must not drop: a step's result, a run's end). Rows as arrays, JSON parsed by
    # the caller, booleans as true and false.
    def q(sql, params = nil, keep: false)
      deadline = keep ? Float::INFINITY : Time.now.to_f + LEASE
      loop do
        @slots.pop
        c = nil
        begin
          c = @idle.pop(true) rescue nil
          c = connect if c.nil? || c.finished?
          r = params ? c.exec_params(sql, params) : c.exec(sql)
          rows = r.values.map { |row| row.each_with_index.map { |v, i| r.ftype(i) == 16 ? v == "t" : v } }
          @idle << c
          return rows
        rescue PG::Error => e
          c&.close rescue nil
          raise unless retried?(e)
          raise if Time.now.to_f > deadline
        ensure
          @slots << true
        end
        Kernel.sleep(0.2)
      end
    end

    # A workflow named `name`: the block of its steps and the arguments it was started with, which and whose result
    # JSON keeps.
    def workflow(name, &fn)
      @fns[name] = fn
      name
    end

    # Starts run `run` of workflow `name`, once: starting it again is the same run.
    def start(run, name, *args) = q("select wf.start($1, $2, $3)", [run, name, JSON.generate(args)])

    # A failed run taken on again, its kept steps skipped: true when it was a failed run.
    def rerun(run) = q("select wf.rerun($1)", [run])[0][0] == true

    # Run `run` as it stands: nil if never started.
    def status(run)
      row = q("select done, result, error from wf.runs where id = $1", [run])[0]
      row && { done: row[0], result: row[1] && JSON.parse(row[1]), error: row[2] && JSON.parse(row[2]) }
    end

    # Event `name` with `payload` sent to `run` (its `step.wait_for_event(name)` takes it), kept once by `key` (a send
    # tried again is the same event), and the run woken if it waits: false when no such run is going.
    def send_event(run, name, payload = nil, key: SecureRandom.hex(16))
      q("select wf.send($1, $2, $3, $4)", [run, name, JSON.generate(payload), key], keep: true)[0][0] == true
    end

    # Schedule `id`: a run of workflow `name` started with `args` at each time five-field `cron` names (minute hour
    # day-of-month month day-of-week) in `timezone`, as run `<id>@<its time in epoch seconds>`, once whichever workers
    # serve it; times missed while none ran are skipped. Set again, it is replaced. When the first will be (a Time); a
    # cron that names no time is refused.
    def schedule(id, name, cron, *args, timezone: "UTC")
      Time.at(q("select extract(epoch from wf.schedule($1, $2, $3, $4, $5))", [id, name, cron, JSON.generate(args), timezone])[0][0].to_f)
    end

    # Schedule `id` ended, its runs already started kept: true when there was one.
    def unschedule(id) = q("select wf.unschedule($1)", [id])[0][0] == true

    # Runs as they stand, newest first (Temporal's list of executions): in `state` (queued, running, waiting,
    # completed, failed), of `workflow`, listed after run `after` (the last one of the page before), `limit` of them.
    def runs(state: nil, workflow: nil, limit: 50, after: nil)
      q("select id, name, state, extract(epoch from created), extract(epoch from due), steps, result, error from wf.list($1, $2, $3, $4)",
        [state, workflow, limit, after]).map do |r|
        { id: r[0], workflow: r[1], state: r[2], created: Time.at(r[3].to_f), due: Time.at(r[4].to_f), steps: r[5].to_i,
          result: r[6] && JSON.parse(r[6]), error: r[7] && JSON.parse(r[7]) }
      end
    end

    # Each run's result once ended, waited for `seconds` at most: {run => result}, a failed run's a Failed.
    def results(runs, seconds)
      out = {}
      deadline = Time.now.to_f + seconds
      while out.size < runs.size && Time.now.to_f < deadline
        begin
          seen = listening("wf_done")
          q("select id, result, error from wf.runs where done and id = any($1::text[])", [PG::TextEncoder::Array.new.encode(runs - out.keys)]).each do |id, res, err|
            out[id] = err ? Failed.new(id, JSON.parse(err)) : JSON.parse(res)
          end
          # 1 s at most: a run's end heard by no listener while it was opened again is read then.
          at = [deadline, Time.now.to_f + 1].min
          @lock.synchronize { @woken.wait(@lock, at - Time.now.to_f) while @heard["wf_done"] == seen && at > Time.now.to_f && out.size < runs.size }
        rescue PG::Error
          Kernel.sleep(0.3)
        end
      end
      out
    end

    # Notifications on `ch` heard so far by the one listener of runs started and ended, kept, opened first if it is not:
    # `results` and `serve` read through the pool and wait on it, a thread of its own hearing each.
    def listening(ch)
      @lock.synchronize do
        unless @listener
          c = @listener = connect
          (c.exec("listen wf_done; listen wf") rescue (@listener = nil; c.close; raise))
          Thread.new do
            while @listener.equal?(c) && (got = (c.wait_for_notify(1.0) rescue :gone)) != :gone
              @lock.synchronize { (@heard[got] += 1; @woken.broadcast) } if got
            end
            @lock.synchronize { (@listener = nil if @listener.equal?(c); @heard.transform_values!(&:succ); @woken.broadcast) }
            c.close rescue nil
          end
        end
        @heard[ch]
      end
    end

    # Every connection closed, the listener's by its thread within 1 s.
    def close = (@lock.synchronize { @listener = nil }; @idle.size.times { @idle.pop.close })

    # The run's result, waited for `seconds` at most (nil if it has not ended); Failed raised if it failed.
    def result(run, seconds = 60)
      res = results([run], seconds)[run]
      raise res if res.is_a?(Failed)
      res
    end

    # A worker: runs every run due of its workflows, `slots` at once, for ever.
    def serve(slots: 64)
      host = Socket.gethostname
      active = {}
      lock = Mutex.new
      free = SizedQueue.new(slots)
      slots.times { free << true }
      arr = PG::TextEncoder::Array.new
      Thread.new do
        loop do
          Kernel.sleep(LEASE / 3)
          whos = lock.synchronize { active.values }
          next if whos.empty?
          q("update wf.runs set lease = now() + make_interval(secs => $1) where owner = any($2::text[]) and not done", [LEASE, arr.encode(whos)]) rescue nil
        end
      end
      # This machine's own runs from before its restart are free at once, not after their leases.
      q("update wf.runs set lease = null where owner like $1 and not done", ["#{host}:%"])
      loop do
        free.pop
        who = "#{host}:#{SecureRandom.hex(6)}" # each claim its own owner: a run claimed again fences the last
        busy = lock.synchronize { active.keys }
        row = begin
          q("select * from wf.claim($1, $2, $3::text[], $4::text[])", [who, LEASE, arr.encode(busy), arr.encode(@fns.keys)])[0]
        rescue StandardError
          nil
        end
        if row
          run, name, args, kept, failed = row
          lock.synchronize { active[run] = who }
          Thread.new do
            step = Step.new(self, run, who, JSON.parse(kept), JSON.parse(failed || "{}"))
            begin
              res = @fns[name].call(step, *JSON.parse(args))
              q("select wf.finish($1, $2, $3)", [run, who, JSON.generate(res)], keep: true) unless step.stopped
            rescue Stopped
              nil
            rescue StandardError => e
              q("select wf.fail($1, $2, $3)", [run, who, JSON.generate(WorkflowEngine.described(e))], keep: true) unless step.stopped
            ensure
              lock.synchronize { active.delete(run) }
              free << true
            end
          end
          next
        end
        free << true
        # Until a run is started or the next one falls due, 5 s at most.
        begin
          seen = listening("wf")
          nxt = q("select wf.next_due($1::text[])", [arr.encode(@fns.keys)])[0][0]
          at = Time.now.to_f + (nxt.nil? ? PARK_S : nxt.to_f.clamp(0.0, PARK_S))
          @lock.synchronize { @woken.wait(@lock, at - Time.now.to_f) while @heard["wf"] == seen && at > Time.now.to_f }
        rescue PG::Error
          Kernel.sleep(0.5)
        end
      end
    end
  end
end
