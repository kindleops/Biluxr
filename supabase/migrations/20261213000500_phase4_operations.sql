-- Phase IV: operational checks that keep fulfilment honest.
--
-- 1. Aviation: Biluxr does not operate aircraft. Before a flight is requested
--    from anyone, the plan step names the operator that will fly it, its air
--    carrier certificate, and when a person checked that certificate.
-- 2. Quotes expire. An expired quote cannot be approved or requested.
-- 3. Benefits carry the evidence that supports them and how to redeem them.
-- 4. AI spending is recorded so a monthly cap can be enforced.

-- 1 + 2 ----------------------------------------------------------------------
alter table public.request_plan_steps
  add column operator_name text check (operator_name is null or char_length(operator_name) between 2 and 200),
  add column operator_certificate text check (operator_certificate is null or char_length(operator_certificate) between 3 and 60),
  add column operator_verified_at timestamptz,
  add column operator_verified_by uuid references public.profiles (id) on delete set null,
  add column quote_expires_at timestamptz;

create or replace function public.request_plan_steps_sourcing()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    -- What the member approves includes the operator and the quote's life.
    if (new.operator_name, new.operator_certificate, new.operator_verified_at, new.quote_expires_at)
       is distinct from (old.operator_name, old.operator_certificate, old.operator_verified_at, old.quote_expires_at)
       and old.state not in ('proposed', 'declined') then
      raise exception 'return the step to a proposal before changing the operator or quote' using errcode = 'check_violation';
    end if;
  end if;

  if new.operator_verified_at is distinct from (case when tg_op = 'UPDATE' then old.operator_verified_at end) then
    if new.operator_verified_at is not null then
      if not public.is_staff() then
        raise exception 'only the concierge team verifies an operator' using errcode = 'insufficient_privilege';
      end if;
      if new.operator_name is null or new.operator_certificate is null then
        raise exception 'name the operator and its certificate before verifying it' using errcode = 'check_violation';
      end if;
      if new.operator_verified_at > now() then
        raise exception 'a verification cannot be in the future' using errcode = 'check_violation';
      end if;
      new.operator_verified_by := auth.uid();
    else
      new.operator_verified_by := null;
    end if;
  end if;
  if tg_op = 'UPDATE' and (new.operator_name, new.operator_certificate) is distinct from (old.operator_name, old.operator_certificate)
     and new.operator_verified_at is not distinct from old.operator_verified_at and new.operator_verified_at is not null then
    -- Changing the operator voids the earlier check.
    new.operator_verified_at := null;
    new.operator_verified_by := null;
  end if;

  if tg_op = 'UPDATE' and new.state is distinct from old.state then
    if new.state in ('awaiting_member', 'approved', 'requested') and new.quote_expires_at is not null
       and new.quote_expires_at <= now() then
      raise exception 'this quote expired; ask the supplier for a fresh one' using errcode = 'check_violation';
    end if;
    if new.category = 'aviation' and new.state in ('awaiting_member', 'requested', 'confirmed')
       and (new.operator_name is null or new.operator_certificate is null or new.operator_verified_at is null) then
      raise exception 'name and verify the operating carrier before this flight goes further' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;
-- Fires after request_plan_steps_guard (triggers run in name order).
create trigger request_plan_steps_sourcing before insert or update on public.request_plan_steps
  for each row execute function public.request_plan_steps_sourcing();

-- 3 --------------------------------------------------------------------------
alter table public.member_benefits
  add column redemption_instructions text check (redemption_instructions is null or char_length(redemption_instructions) <= 1000),
  add column evidence_ref text check (evidence_ref is null or char_length(evidence_ref) <= 500),
  add column verified_at timestamptz,
  add column verified_by uuid references public.profiles (id) on delete set null;

create or replace function public.member_benefits_evidence()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status <> 'active') then
    if coalesce(btrim(new.evidence_ref), '') = '' then
      raise exception 'a benefit becomes active only with evidence: the agreement clause or written confirmation'
        using errcode = 'check_violation';
    end if;
    if coalesce(btrim(new.redemption_instructions), '') = '' then
      raise exception 'tell members how to redeem the benefit before it goes live' using errcode = 'check_violation';
    end if;
    new.verified_at := now();
    new.verified_by := auth.uid();
  end if;
  return new;
end;
$$;
create trigger member_benefits_evidence before insert or update on public.member_benefits
  for each row execute function public.member_benefits_evidence();

drop function public.my_benefits();
create function public.my_benefits()
returns table (
  id uuid, partner text, division text, title text, description text, restrictions text,
  valid_until date, availability_dependent boolean, confirmation_required boolean,
  redemption_instructions text, verified_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select b.id, p.organization, p.division, b.title, b.description, b.restrictions,
         b.valid_until, b.availability_dependent, b.confirmation_required,
         b.redemption_instructions, b.verified_at
  from public.member_benefits b
  join public.partnership_prospects p on p.id = b.prospect_id
  join public.partner_agreements a on a.id = b.agreement_id
  where b.status = 'active'
    and a.status = 'signed' and (a.expires_on is null or a.expires_on >= current_date)
    and (b.valid_from is null or b.valid_from <= current_date)
    and (b.valid_until is null or b.valid_until >= current_date)
    and exists (
      select 1 from public.memberships m
      join public.membership_tiers t on t.id = m.tier_id
      where m.member_id = auth.uid() and m.status = 'active'
        and (cardinality(b.eligibility) = 0 or t.slug = any (b.eligibility))
    )
  order by p.organization, b.title;
$$;
revoke execute on function public.my_benefits() from public, anon;
grant execute on function public.my_benefits() to authenticated;

-- 4 --------------------------------------------------------------------------
create table public.ai_usage (
  id bigint generated always as identity primary key,
  feature text not null check (char_length(feature) between 2 and 60),
  model text not null check (char_length(model) between 2 and 80),
  input_tokens integer not null check (input_tokens >= 0),
  output_tokens integer not null check (output_tokens >= 0),
  cost_micros bigint not null check (cost_micros >= 0),
  outcome text not null check (outcome in ('ok', 'error', 'refused_budget')),
  actor_id uuid references public.profiles (id) on delete set null default auth.uid(),
  at timestamptz not null default now()
);
create index ai_usage_at_idx on public.ai_usage (at desc);

create or replace function public.record_ai_usage(
  p_feature text, p_model text, p_input integer, p_output integer, p_cost_micros bigint, p_outcome text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.ai_usage (feature, model, input_tokens, output_tokens, cost_micros, outcome, actor_id)
  values (p_feature, p_model, greatest(p_input, 0), greatest(p_output, 0), greatest(p_cost_micros, 0), p_outcome, auth.uid());
$$;

-- Spend this calendar month (UTC) against the cap in app_settings
-- (`ai_monthly_budget_usd`, default 50). Callable by any signed-in person so the
-- server can refuse a call before making it; it reveals totals only.
create or replace function public.ai_budget_status()
returns table (spent_micros bigint, cap_micros bigint, calls integer)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(u.cost_micros), 0)::bigint,
         (coalesce((select (value #>> '{}')::numeric from public.app_settings where key = 'ai_monthly_budget_usd'), 50) * 1000000)::bigint,
         count(*) filter (where u.outcome = 'ok')::integer
  from public.ai_usage u
  where u.at >= date_trunc('month', now() at time zone 'utc') at time zone 'utc';
$$;

alter table public.ai_usage enable row level security;
create policy "staff see ai usage" on public.ai_usage for select using (public.is_staff());
grant select on public.ai_usage to authenticated;
revoke all on function public.record_ai_usage(text, text, integer, integer, bigint, text) from public, anon;
revoke all on function public.ai_budget_status() from public, anon;
grant execute on function public.record_ai_usage(text, text, integer, integer, bigint, text) to authenticated;
grant execute on function public.ai_budget_status() to authenticated;
