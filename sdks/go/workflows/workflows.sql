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
declare f text[] := regexp_split_to_array(trim(c), '\s+'); mi int[]; hr int[]; dm int[]; mo int[]; dw int[];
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
