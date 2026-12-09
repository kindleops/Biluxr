-- Phase III-G: the member experience behind the commercial layer.
--
-- 1. Request plans: a request becomes a set of dependent steps (flight,
--    transfer, hotel, dinner). Staff draft; the member approves each step;
--    nothing is requested before approval and confirmed dependencies; nothing
--    is confirmed without the supplier's reference. A change to a step flags
--    the steps that depend on it for review.
-- 2. Member value: what a membership returned, verified only with a document.
-- 3. Discovery: curated opportunities, each labelled with how reliable it is.
--    Nothing can be published as bookable (no supplier connection exists), and
--    verified availability expires.
-- 4. Proactive preferences: members choose whether Biluxr may bring them
--    opportunities at all, which kinds, and how often. Off by default.

-- ---------------------------------------------------------------------------
-- 1. Request plans
-- ---------------------------------------------------------------------------
create table public.request_plan_steps (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  category text not null check (category in (
    'hotel', 'aviation', 'yacht', 'residence', 'mobility', 'experience', 'dining', 'wellness')),
  title text not null check (char_length(title) between 2 and 200),
  detail text check (detail is null or char_length(detail) <= 2000),
  starts_at timestamptz,
  ends_at timestamptz,
  depends_on uuid[] not null default '{}',
  state text not null default 'proposed' check (state in (
    'proposed', 'awaiting_member', 'approved', 'requested', 'confirmed', 'declined', 'cancelled')),
  availability_class text not null default 'request' check (availability_class in (
    'editorial', 'request', 'indicative', 'verified', 'member_benefit', 'bookable')),
  provider_label text check (provider_label is null or char_length(provider_label) <= 200),
  estimate_minor bigint check (estimate_minor is null or estimate_minor >= 0),
  currency char(3) check (currency is null or currency ~ '^[A-Z]{3}$'),
  confirmation_number text check (confirmation_number is null or char_length(confirmation_number) <= 120),
  member_approved_at timestamptz,
  member_approved_by uuid references public.profiles (id) on delete set null,
  shown_at timestamptz,
  needs_review boolean not null default false,
  review_reason text check (review_reason is null or char_length(review_reason) <= 300),
  position smallint not null default 0,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at >= starts_at),
  check (estimate_minor is null or currency is not null)
);
create index request_plan_steps_request_idx on public.request_plan_steps (request_id, position);

create table public.request_plan_events (
  id uuid primary key default gen_random_uuid(),
  step_id uuid not null references public.request_plan_steps (id) on delete cascade,
  request_id uuid not null references public.requests (id) on delete cascade,
  from_state text,
  to_state text not null,
  actor_id uuid references public.profiles (id) on delete set null,
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now()
);
create index request_plan_events_request_idx on public.request_plan_events (request_id, created_at);

-- Mirrors STEP_TRANSITIONS in src/lib/orchestration/plan.ts (a unit test
-- keeps them identical).
create or replace function public.plan_step_transition_allowed(from_state text, to_state text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case from_state
    when 'proposed' then to_state in ('awaiting_member', 'cancelled')
    when 'awaiting_member' then to_state in ('approved', 'proposed', 'cancelled')
    when 'approved' then to_state in ('requested', 'cancelled')
    when 'requested' then to_state in ('confirmed', 'declined', 'cancelled')
    when 'confirmed' then to_state in ('cancelled')
    when 'declined' then to_state in ('proposed', 'cancelled')
    else false
  end;
$$;

create or replace function public.request_plan_steps_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner uuid;
  waiting text;
  is_member boolean;
begin
  select r.member_id into owner from public.requests r where r.id = new.request_id;
  is_member := owner is not distinct from auth.uid() and not public.is_staff();

  -- Dependencies stay within the request, and a step never depends on itself.
  if new.id = any (new.depends_on) then
    raise exception 'a step cannot depend on itself' using errcode = 'check_violation';
  end if;
  if exists (
    select 1 from unnest(new.depends_on) d
    where not exists (select 1 from public.request_plan_steps s where s.id = d and s.request_id = new.request_id)
  ) then
    raise exception 'a step can depend only on steps of the same request' using errcode = 'check_violation';
  end if;

  if tg_op = 'INSERT' then
    if not (public.is_staff() or public.is_trusted_context()) then
      raise exception 'only the concierge team drafts a plan' using errcode = 'insufficient_privilege';
    end if;
    if new.state <> 'proposed' then
      raise exception 'a new step starts as a proposal' using errcode = 'check_violation';
    end if;
    if new.availability_class in ('verified', 'bookable') then
      raise exception 'availability is verified only by a supplier confirmation' using errcode = 'check_violation';
    end if;
    new.member_approved_at := null;
    new.member_approved_by := null;
    new.confirmation_number := null;
    new.shown_at := null;
    return new;
  end if;

  if new.request_id is distinct from old.request_id then
    raise exception 'a step cannot move to another request' using errcode = 'check_violation';
  end if;

  -- Members may only decide (approve, or ask for changes) through
  -- member_decide_plan_step, which runs as the trusted definer below.
  if is_member and not coalesce(current_setting('biluxr.member_decision', true), '') = 'on' then
    raise exception 'members decide on a step through member_decide_plan_step' using errcode = 'insufficient_privilege';
  end if;

  -- What the member approved is what gets booked: details change only while
  -- the step is a proposal (or was declined by the supplier).
  if (new.category, new.title, new.detail, new.starts_at, new.ends_at, new.depends_on,
      new.provider_label, new.estimate_minor, new.currency)
     is distinct from
     (old.category, old.title, old.detail, old.starts_at, old.ends_at, old.depends_on,
      old.provider_label, old.estimate_minor, old.currency)
     and old.state not in ('proposed', 'declined') then
    raise exception 'return the step to a proposal before changing it' using errcode = 'check_violation';
  end if;

  if new.state is distinct from old.state then
    if not public.plan_step_transition_allowed(old.state, new.state) then
      raise exception 'a step cannot move from % to %', old.state, new.state using errcode = 'check_violation';
    end if;
    if new.state = 'approved' then
      if not is_member then
        raise exception 'only the member approves a step' using errcode = 'insufficient_privilege';
      end if;
      new.member_approved_at := now();
      new.member_approved_by := auth.uid();
    elsif new.state = 'proposed' then
      new.member_approved_at := null;
      new.member_approved_by := null;
    elsif new.state = 'awaiting_member' and new.shown_at is null then
      new.shown_at := now();
    elsif new.state = 'requested' then
      if old.member_approved_at is null then
        raise exception 'the member has not approved this step' using errcode = 'check_violation';
      end if;
      select string_agg(s.title, ', ') into waiting
      from public.request_plan_steps s
      where s.id = any (new.depends_on) and s.state <> 'confirmed';
      if waiting is not null then
        raise exception 'confirm % first', waiting using errcode = 'check_violation';
      end if;
    elsif new.state = 'confirmed' then
      if coalesce(btrim(new.confirmation_number), '') = '' then
        raise exception 'a confirmation needs the supplier''s reference' using errcode = 'check_violation';
      end if;
      new.confirmation_number := btrim(new.confirmation_number);
      new.availability_class := 'verified';
    end if;
  elsif new.confirmation_number is distinct from old.confirmation_number then
    raise exception 'a confirmation number is recorded only when the step is confirmed' using errcode = 'check_violation';
  end if;

  if new.state <> 'confirmed' and new.availability_class in ('verified', 'bookable')
     and new.availability_class is distinct from old.availability_class then
    raise exception 'availability is verified only by a supplier confirmation' using errcode = 'check_violation';
  end if;
  if new.member_approved_at is distinct from old.member_approved_at
     and new.state is not distinct from old.state then
    raise exception 'approval is recorded only by the member' using errcode = 'insufficient_privilege';
  end if;

  new.updated_at := now();
  return new;
end;
$$;
create trigger request_plan_steps_guard before insert or update on public.request_plan_steps
  for each row execute function public.request_plan_steps_guard();

-- Record each move, and flag dependent steps when something they rely on
-- changes, is cancelled or is declined.
create or replace function public.request_plan_steps_after()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  reason text;
begin
  if tg_op = 'INSERT' then
    insert into public.request_plan_events (step_id, request_id, from_state, to_state, actor_id)
    values (new.id, new.request_id, null, new.state, auth.uid());
    return null;
  end if;
  if new.state is distinct from old.state then
    insert into public.request_plan_events (step_id, request_id, from_state, to_state, actor_id)
    values (new.id, new.request_id, old.state, new.state, auth.uid());
  end if;
  if new.state in ('cancelled', 'declined') and old.state is distinct from new.state then
    reason := format('%s was %s', new.title, new.state);
  elsif (new.starts_at, new.ends_at, new.provider_label) is distinct from (old.starts_at, old.ends_at, old.provider_label) then
    reason := format('%s changed', new.title);
  end if;
  if reason is not null then
    update public.request_plan_steps s
    set needs_review = true, review_reason = left(reason, 300)
    where new.id = any (s.depends_on) and s.state not in ('cancelled');
  end if;
  return null;
end;
$$;
create trigger request_plan_steps_after after insert or update on public.request_plan_steps
  for each row execute function public.request_plan_steps_after();

-- The member's decision on a step shown to them: approve it, or ask for
-- changes (it returns to the concierge as a proposal).
create or replace function public.member_decide_plan_step(step uuid, decision text, decision_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.request_plan_steps;
  owner uuid;
begin
  select * into s from public.request_plan_steps where id = step;
  select r.member_id into owner from public.requests r where r.id = s.request_id;
  if s.id is null or owner is distinct from auth.uid() then
    raise exception 'step not found' using errcode = 'no_data_found';
  end if;
  if s.state <> 'awaiting_member' then
    raise exception 'this step is not waiting for you' using errcode = 'check_violation';
  end if;
  if decision not in ('approve', 'revise') then
    raise exception 'unknown decision' using errcode = 'invalid_parameter_value';
  end if;
  perform set_config('biluxr.member_decision', 'on', true);
  update public.request_plan_steps
  set state = case decision when 'approve' then 'approved' else 'proposed' end
  where id = step;
  perform set_config('biluxr.member_decision', '', true);
  if decision_note is not null and btrim(decision_note) <> '' then
    update public.request_plan_events e set note = left(btrim(decision_note), 1000)
    where e.id = (select id from public.request_plan_events where step_id = step order by created_at desc limit 1);
  end if;
end;
$$;
revoke all on function public.member_decide_plan_step(uuid, text, text) from public, anon;
grant execute on function public.member_decide_plan_step(uuid, text, text) to authenticated;

alter table public.request_plan_steps enable row level security;
alter table public.request_plan_events enable row level security;

create policy "staff read plan steps" on public.request_plan_steps for select using (public.is_staff());
create policy "staff draft plan steps" on public.request_plan_steps for insert with check (public.is_staff());
create policy "staff move plan steps" on public.request_plan_steps for update using (public.is_staff()) with check (public.is_staff());
-- Members see a step once it has been shown to them; drafts stay internal.
create policy "members read their shown steps" on public.request_plan_steps for select using (
  shown_at is not null
  and exists (select 1 from public.requests r where r.id = request_id and r.member_id = auth.uid())
);
create policy "staff read plan events" on public.request_plan_events for select using (public.is_staff());
create policy "members read their plan events" on public.request_plan_events for select using (
  exists (
    select 1 from public.request_plan_steps s join public.requests r on r.id = s.request_id
    where s.id = step_id and s.shown_at is not null and r.member_id = auth.uid()
  )
);
grant select, insert, update on public.request_plan_steps to authenticated;
grant select on public.request_plan_events to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Member value
-- ---------------------------------------------------------------------------
create table public.member_value_entries (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id) on delete cascade,
  request_id uuid references public.requests (id) on delete set null,
  occurred_on date not null,
  kind text not null check (kind in ('rate_saving', 'included_benefit', 'upgrade', 'credit', 'fee_waived')),
  description text not null check (char_length(description) between 3 and 300),
  amount_minor bigint not null check (amount_minor > 0),
  currency char(3) not null check (currency ~ '^[A-Z]{3}$'),
  basis text not null check (basis in ('verified', 'estimated')),
  evidence_ref text check (evidence_ref is null or char_length(evidence_ref) between 3 and 300),
  comparison text check (comparison is null or char_length(comparison) <= 500),
  availability_dependent boolean not null default false,
  recorded_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  -- A verified value needs the document behind it, and never depends on the day.
  check (basis = 'estimated' or (evidence_ref is not null and not availability_dependent)),
  -- A saving is a comparison: say what it was compared with.
  check (kind <> 'rate_saving' or comparison is not null)
);
create index member_value_entries_member_idx on public.member_value_entries (member_id, occurred_on desc);

alter table public.member_value_entries enable row level security;
create policy "staff read value" on public.member_value_entries for select using (public.is_staff());
create policy "staff record value" on public.member_value_entries for insert with check (public.is_staff());
create policy "admins correct value" on public.member_value_entries for update using (public.is_admin()) with check (public.is_admin());
create policy "admins remove value" on public.member_value_entries for delete using (public.is_admin());
create policy "members read their value" on public.member_value_entries for select using (member_id = auth.uid());
grant select, insert, update, delete on public.member_value_entries to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Discovery
-- ---------------------------------------------------------------------------
create table public.discovery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 140),
  summary text not null check (char_length(summary) between 10 and 1200),
  division text not null check (division in (
    'hospitality', 'aviation', 'residences', 'yachts', 'mobility', 'experiences',
    'dining', 'wellness', 'private')),
  place text check (place is null or char_length(place) <= 120),
  availability_class text not null check (availability_class in (
    'editorial', 'request', 'indicative', 'verified', 'member_benefit', 'bookable')),
  starts_on date,
  ends_on date,
  source_label text check (source_label is null or char_length(source_label) <= 200),
  verified_at timestamptz,
  expires_at timestamptz,
  benefit_id uuid references public.member_benefits (id) on delete set null,
  eligibility text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published', 'retired')),
  published_at timestamptz,
  published_by uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create index discovery_items_live_idx on public.discovery_items (status, ends_on);

create or replace function public.discovery_items_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.availability_class = 'bookable' then
    raise exception 'nothing is bookable: no supplier booking connection exists' using errcode = 'check_violation';
  end if;
  if new.availability_class = 'verified'
     and (new.verified_at is null or new.expires_at is null or new.expires_at <= new.verified_at
          or new.source_label is null) then
    raise exception 'verified availability needs its source, when it was checked and when it expires' using errcode = 'check_violation';
  end if;
  if new.availability_class = 'indicative' and new.source_label is null then
    raise exception 'indicative inventory needs its source' using errcode = 'check_violation';
  end if;
  if new.availability_class = 'member_benefit' and new.benefit_id is null then
    raise exception 'a member benefit opportunity must name the benefit' using errcode = 'check_violation';
  end if;
  if new.status = 'published' and (tg_op = 'INSERT' or old.status <> 'published') then
    if new.availability_class = 'verified' and new.expires_at <= now() then
      raise exception 'this availability has already expired' using errcode = 'check_violation';
    end if;
    if new.availability_class = 'member_benefit' and not exists (
      select 1 from public.member_benefits b
      join public.partner_agreements a on a.id = b.agreement_id
      where b.id = new.benefit_id and b.status = 'active' and a.status = 'signed'
        and (a.expires_on is null or a.expires_on >= current_date)
    ) then
      raise exception 'the benefit is not live under a signed agreement' using errcode = 'check_violation';
    end if;
    new.published_at := now();
    new.published_by := auth.uid();
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger discovery_items_guard before insert or update on public.discovery_items
  for each row execute function public.discovery_items_guard();

alter table public.discovery_items enable row level security;
create policy "staff manage discovery" on public.discovery_items for all using (public.is_staff()) with check (public.is_staff());
grant select, insert, update on public.discovery_items to authenticated;

-- The member's view: published, still current, for their tier; verified
-- availability disappears when it expires; benefits only while live.
create or replace function public.my_discovery()
returns table (
  id uuid, title text, summary text, division text, place text, availability_class text,
  starts_on date, ends_on date, source_label text, verified_at timestamptz, expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.title, d.summary, d.division, d.place, d.availability_class,
         d.starts_on, d.ends_on, d.source_label, d.verified_at, d.expires_at
  from public.discovery_items d
  join public.memberships m on m.member_id = auth.uid() and m.status = 'active'
  join public.membership_tiers t on t.id = m.tier_id
  where d.status = 'published'
    and (d.ends_on is null or d.ends_on >= current_date)
    and (d.availability_class <> 'verified' or d.expires_at > now())
    and (cardinality(d.eligibility) = 0 or t.slug = any (d.eligibility))
    and (d.availability_class <> 'member_benefit' or exists (
      select 1 from public.member_benefits b
      join public.partner_agreements a on a.id = b.agreement_id
      where b.id = d.benefit_id and b.status = 'active' and a.status = 'signed'
        and (a.expires_on is null or a.expires_on >= current_date)
        and (b.valid_until is null or b.valid_until >= current_date)
        and (cardinality(b.eligibility) = 0 or t.slug = any (b.eligibility))))
  order by coalesce(d.starts_on, d.published_at::date), d.title;
$$;
revoke all on function public.my_discovery() from public, anon;
grant execute on function public.my_discovery() to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Proactive preferences
-- ---------------------------------------------------------------------------
create table public.member_proactive_preferences (
  member_id uuid primary key references public.profiles (id) on delete cascade,
  proactive_enabled boolean not null default false,
  empty_legs_enabled boolean not null default false,
  divisions text[] not null default '{}',
  home_airports text[] not null default '{}',
  max_per_month smallint not null default 2 check (max_per_month between 1 and 8),
  channel text not null default 'in_app' check (channel in ('in_app', 'email')),
  updated_at timestamptz not null default now(),
  check (divisions <@ array['hospitality', 'aviation', 'residences', 'yachts', 'mobility',
                             'experiences', 'dining', 'wellness', 'private']),
  check (cardinality(home_airports) <= 6),
  check (array_to_string(home_airports, ',') ~ '^([A-Z]{3}(,[A-Z]{3})*)?$'),
  -- Empty-leg suggestions are a kind of proactive suggestion, never on their own.
  check (proactive_enabled or not empty_legs_enabled)
);
create trigger member_proactive_preferences_touch before update on public.member_proactive_preferences
  for each row execute function public.touch_updated_at();

alter table public.member_proactive_preferences enable row level security;
create policy "members own their proactive preferences" on public.member_proactive_preferences
  for all using (member_id = auth.uid()) with check (member_id = auth.uid());
create policy "staff read proactive preferences" on public.member_proactive_preferences
  for select using (public.is_staff());
grant select, insert, update on public.member_proactive_preferences to authenticated;
