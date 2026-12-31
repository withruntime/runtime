# A client for Runtime's durable workflows. A workflow is a block that receives a `step`. The result of each `step.run`
# is saved in a Postgres database before the workflow continues, so if a worker crashes, another one continues the run
# without repeating completed steps. The TypeScript, Python and Go clients use the same engine, so workers in all of these
# languages can share one database. The engine (workflows.sql) is installed on the first connection. Requires the pg gem,
# which the SDK doesn't install: add `gem "pg"`.
#
#   wf = Withruntime::WorkflowEngine.new("my-workflows")   # the engine's name, or a postgresql:// URL
#   wf.workflow("order") do |step, id|
#     paid = step.run("charge") { charge(id) }         # saved, so it runs once
#     step.sleep(3600)                                 # durable: the run is suspended meanwhile
#     step.run("ship") { ship(id, paid) }
#   end
#   wf.start("order-42", "order", "42")                 # starting the same ID again has no effect
#   wf.result("order-42", 60)                           # waits for the result
#   wf.serve                                            # runs a worker with up to 64 runs at a time
begin
  require "pg"
rescue LoadError => e
  raise LoadError, "Runtime's workflows client needs the pg gem: add gem \"pg\" (#{e.message})"
end
require "json"
require "securerandom"
require "socket"

module Withruntime
  # A client for a workflow engine. To create or list the engines themselves, use Withruntime::Workflows.
  class WorkflowEngine
    # How long a run's claim lasts unrenewed: a worker gone for good, its runs are taken on after it.
    LEASE = 30.0
    # The longest sleep held in the worker; a longer one is set down in the database.
    PARK_S = 5.0
    # A wait with no deadline, 9999-12-31 (Postgres before 17 takes no arithmetic on infinity).
    FOREVER = 253_402_300_799
    ENGINE = File.read(File.join(__dir__, "workflows.sql"))

    # The run failed because its workflow raised an error. Use `rerun` to continue it after you fix the code.
    class Failed < StandardError
      attr_reader :run, :error

      def initialize(run, error)
        @run = run
        @error = error
        super("workflow run #{run} failed: #{error["message"]}")
      end
    end

    # Raise this from a step when retrying can't help, such as a declined card. The step fails immediately.
    class FatalError < StandardError; end

    # The saved error of a failed step, when its original class can't be created. `name` is that class.
    class StepError < StandardError
      attr_reader :name

      def initialize(error)
        @name = error["name"]
        super(error["message"].to_s)
      end
    end

    # This worker should stop working on the run: another worker has taken it over, or the run was suspended.
    class Stopped < StandardError; end

    def self.described(e)
      e.is_a?(StepError) ? { "name" => e.name, "message" => e.message } : { "name" => e.class.name, "message" => e.message }
    end

    # Creates a saved error again with its original class and message, so `rescue` works the same on a replay. Returns
    # a StepError if the class isn't found or can't be created from a message.
    def self.failure(error)
      cls = Object.const_get(error["name"].to_s)
      return cls.new(error["message"].to_s) if cls.is_a?(Class) && cls <= StandardError
      StepError.new(error)
    rescue StandardError
      StepError.new(error)
    end

    # The object passed to a workflow's block. Its steps are saved, so they run only once.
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

      # Saves the result or the error of step `k`.
      def keep(k, res, fail, name, kind)
        raise @stopped if @stopped
        kept = @wf.q("select wf.step($1, $2, $3, $4, $5, $6, $7, $8)", [@id, @who, k, JSON.generate(res), LEASE, fail, name, kind], keep: true)[0][0]
        raise(@stopped = Stopped.new("lost")) if kept.nil?
        JSON.parse(kept)
      end

      # Runs the block once and saves its result. If it raises, it is retried up to `retries` times, first after
      # `delay` seconds, then doubling. A FatalError isn't retried. If all attempts fail, the last error is saved and
      # raised in the workflow. When the workflow is replayed, the saved result or error is returned and the block
      # doesn't run again. Steps are matched by their order in the workflow, as in Temporal and DBOS; the name is a
      # label.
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

      # A durable sleep. After 5 seconds the run is suspended, and any worker can continue it when the time is up.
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

      # Waits for the event `name`, sent with `WorkflowEngine#send_event`, and returns its payload. Events are received
      # in order, each one once. Returns nil after `timeout` seconds (nil: waits forever). The run is suspended while
      # it waits, and continues as soon as the event arrives.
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

    # `url`: the engine's name on a private network that this machine is also on, or a postgresql:// URL (default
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

    # Connects to the database. A broken connection makes a call fail after 3 seconds.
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

    # Runs a query, and retries while the database can't be reached: for as long as a run's lease lasts or, with
    # `keep`, until it succeeds. Returns the rows as arrays.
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

    # Defines the workflow `name`. The block receives the steps and the arguments the run was started with. Arguments
    # and results are stored as JSON.
    def workflow(name, &fn)
      @fns[name] = fn
      name
    end

    # Starts the run `run` of the workflow `name`. Starting the same ID again has no effect.
    def start(run, name, *args) = q("select wf.start($1, $2, $3)", [run, name, JSON.generate(args)])

    # Continues a failed run, without repeating its completed steps. Returns false if the run hadn't failed.
    def rerun(run) = q("select wf.rerun($1)", [run])[0][0] == true

    # The status of the run `run`. Nil if it was never started.
    def status(run)
      row = q("select done, result, error from wf.runs where id = $1", [run])[0]
      row && { done: row[0], result: row[1] && JSON.parse(row[1]), error: row[2] && JSON.parse(row[2]) }
    end

    # Sends the event `name` to the run `run`, where `step.wait_for_event(name)` receives it. Sending it again with the
    # same `key` has no effect. Returns false if the run doesn't exist or has ended.
    def send_event(run, name, payload = nil, key: SecureRandom.hex(16))
      q("select wf.send($1, $2, $3, $4)", [run, name, JSON.generate(payload), key], keep: true)[0][0] == true
    end

    # Creates or replaces the schedule `id`, which starts a run of the workflow `name` with `args` at each time in
    # `cron` (five fields: minute, hour, day of month, month, day of week) in `timezone`. The run's ID is `<id>@<time
    # in epoch seconds>`, and each run starts once, however many workers there are. Times that pass while no worker
    # runs are skipped. Returns the time of the first run. Raises an error if `cron` never matches.
    def schedule(id, name, cron, *args, timezone: "UTC")
      Time.at(q("select extract(epoch from wf.schedule($1, $2, $3, $4, $5))", [id, name, cron, JSON.generate(args), timezone])[0][0].to_f)
    end

    # Deletes the schedule `id`. Runs that have already started continue. Returns whether it existed.
    def unschedule(id) = q("select wf.unschedule($1)", [id])[0][0] == true

    # Lists runs, newest first. Filter by `state` (queued, running, waiting, completed, failed) and `workflow`. `after`
    # is the last run of the previous page, and `limit` is the page size.
    def runs(state: nil, workflow: nil, limit: 50, after: nil)
      q("select id, name, state, extract(epoch from created), extract(epoch from due), steps, result, error from wf.list($1, $2, $3, $4)",
        [state, workflow, limit, after]).map do |r|
        { id: r[0], workflow: r[1], state: r[2], created: Time.at(r[3].to_f), due: Time.at(r[4].to_f), steps: r[5].to_i,
          result: r[6] && JSON.parse(r[6]), error: r[7] && JSON.parse(r[7]) }
      end
    end

    # Waits up to `seconds` for several runs. Returns {run => result} for the ones that ended; a failed run's result is
    # a Failed.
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

    # Counts the notifications received on `ch`. One background thread listens for runs that start or end.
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

    # Closes all connections. The listening thread stops within 1 second.
    def close = (@lock.synchronize { @listener = nil }; @idle.size.times { @idle.pop.close })

    # Waits up to `seconds` for the run's result. Returns nil if it hasn't ended. Raises Failed if it failed.
    def result(run, seconds = 60)
      res = results([run], seconds)[run]
      raise res if res.is_a?(Failed)
      res
    end

    # Runs a worker: executes all of its workflows that are due, up to `slots` at a time, forever.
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
