-- Phase V: security hardening.
--
-- 1. Shared rate limits. The app's in-memory limiter is per server instance,
--    so on serverless hosting it is only a speed bump. `rate_limit_take` keeps
--    the counters in the database, where every instance sees the same count.
--    Keys arrive already hashed by the server (no emails or addresses stored).
--    Only the service role may call it: a signed-in or anonymous caller must
--    not be able to spend someone else's allowance.
--
-- 2. AI spend that cannot be raced. Phase IV checked the cap and recorded the
--    cost afterwards, so ten simultaneous calls could all pass the check
--    before any of them recorded. Now a call first reserves its worst-case
--    cost under a transaction-level lock; the reservation counts against the
--    cap at once and is settled to the real cost when the answer arrives.
--    A reservation that is never settled keeps counting at its worst case
--    (the cap fails closed). Each person is limited to 60 reservations an
--    hour and $2 per call, so one account cannot exhaust the month alone.
--    Direct ledger writes are now reserved to the service role.

-- 1 --------------------------------------------------------------------------
create table public.rate_limit_buckets (
  key text not null check (char_length(key) between 1 and 200),
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limit_buckets enable row level security;
-- No policies: nobody reads or writes the table except through the function.
revoke all on public.rate_limit_buckets from public, anon, authenticated;

create or replace function public.rate_limit_take(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  w timestamptz;
  n integer;
begin
  if p_key is null or char_length(p_key) not between 1 and 200 then
    raise exception 'rate limit key required';
  end if;
  if p_limit is null or p_limit < 1 or p_window_seconds is null or p_window_seconds not between 1 and 86400 then
    raise exception 'rate limit must be positive and at most a day';
  end if;
  w := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.rate_limit_buckets as b (key, window_start, hits)
  values (p_key, w, 1)
  on conflict (key, window_start) do update set hits = b.hits + 1
  returning hits into n;
  -- Opportunistic cleanup; windows are at most a day long.
  if random() < 0.01 then
    delete from public.rate_limit_buckets where window_start < now() - interval '2 days';
  end if;
  return n <= p_limit;
end;
$$;
revoke all on function public.rate_limit_take(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_limit_take(text, integer, integer) to service_role;

-- 2 --------------------------------------------------------------------------
alter table public.ai_usage drop constraint ai_usage_outcome_check;
alter table public.ai_usage
  add constraint ai_usage_outcome_check
  check (outcome in ('ok', 'error', 'refused_budget', 'refused_rate', 'reserved'));
alter table public.ai_usage add column reserved_micros bigint check (reserved_micros is null or reserved_micros >= 0);
alter table public.ai_usage add column settled_at timestamptz;
create index ai_usage_actor_at_idx on public.ai_usage (actor_id, at desc);

-- Returns a reservation id, or null when the call must not be made (the
-- refusal is recorded with its reason).
create or replace function public.reserve_ai_budget(p_feature text, p_model text, p_worst_micros bigint)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  spent bigint;
  cap bigint;
  recent integer;
  rid bigint;
begin
  if me is null then
    raise exception 'sign in required';
  end if;
  if p_worst_micros is null or p_worst_micros <= 0 then
    raise exception 'worst-case cost required';
  end if;
  -- Serialise every reservation: the next caller sees this one's row.
  perform pg_advisory_xact_lock(hashtext('biluxr.ai_budget'));

  select count(*) into recent from public.ai_usage
   where actor_id = me and outcome <> 'refused_rate' and at > now() - interval '1 hour';
  if recent >= 60 or p_worst_micros > 2000000 then
    insert into public.ai_usage (feature, model, input_tokens, output_tokens, cost_micros, outcome, actor_id)
    values (left(p_feature, 60), left(p_model, 80), 0, 0, 0, 'refused_rate', me);
    return null;
  end if;

  select s.spent_micros, s.cap_micros into spent, cap from public.ai_budget_status() s;
  if spent + p_worst_micros > cap then
    insert into public.ai_usage (feature, model, input_tokens, output_tokens, cost_micros, outcome, actor_id)
    values (left(p_feature, 60), left(p_model, 80), 0, 0, 0, 'refused_budget', me);
    return null;
  end if;

  insert into public.ai_usage (feature, model, input_tokens, output_tokens, cost_micros, outcome, actor_id, reserved_micros)
  values (left(p_feature, 60), left(p_model, 80), 0, 0, p_worst_micros, 'reserved', me, p_worst_micros)
  returning id into rid;
  return rid;
end;
$$;

-- Replace a reservation with what the call actually cost. Only the person
-- who reserved it, and only once.
create or replace function public.settle_ai_usage(
  p_id bigint, p_model text, p_input integer, p_output integer, p_cost_micros bigint, p_outcome text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_outcome not in ('ok', 'error') then
    raise exception 'a reservation settles as ok or error';
  end if;
  update public.ai_usage
     set model = left(p_model, 80),
         input_tokens = greatest(coalesce(p_input, 0), 0),
         output_tokens = greatest(coalesce(p_output, 0), 0),
         cost_micros = greatest(coalesce(p_cost_micros, 0), 0),
         outcome = p_outcome,
         settled_at = now()
   where id = p_id and outcome = 'reserved' and actor_id = auth.uid();
  if not found then
    raise exception 'no open reservation';
  end if;
end;
$$;

revoke all on function public.reserve_ai_budget(text, text, bigint) from public, anon;
revoke all on function public.settle_ai_usage(bigint, text, integer, integer, bigint, text) from public, anon;
grant execute on function public.reserve_ai_budget(text, text, bigint) to authenticated;
grant execute on function public.settle_ai_usage(bigint, text, integer, integer, bigint, text) to authenticated;

-- A signed-in caller could previously write any cost into the ledger and
-- exhaust the month for everyone. Unreserved writes are now service-only.
revoke execute on function public.record_ai_usage(text, text, integer, integer, bigint, text) from authenticated;
grant execute on function public.record_ai_usage(text, text, integer, integer, bigint, text) to service_role;
