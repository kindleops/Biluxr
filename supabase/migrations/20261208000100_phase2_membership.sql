-- Phase II · Membership architecture, founding programme, invitations,
-- application workflow and the card credential system.
--
-- Principles carried forward: business assumptions live in configuration;
-- every state change is recorded; members act through RPCs that validate
-- ownership and state; nothing claims a status the data does not hold.

-- ---------------------------------------------------------------------------
-- Public commitments: first-response targets are a promise, so anyone may read them.
-- ---------------------------------------------------------------------------
drop policy if exists sla_read on public.service_level_targets;
create policy sla_read on public.service_level_targets for select using (true);

-- ---------------------------------------------------------------------------
-- Tiers: service depth, household limits, and internal pricing hypotheses.
-- ---------------------------------------------------------------------------
alter table public.membership_tiers
  add column positioning text not null default '',
  add column is_public boolean not null default true,
  add column is_hypothesis boolean not null default false,
  add column service_depth jsonb not null default '[]'::jsonb check (jsonb_typeof(service_depth) = 'array'),
  add column max_household_members integer not null default 0 check (max_household_members >= 0),
  add column max_delegates integer not null default 0 check (max_delegates >= 0),
  add column dedicated_lifestyle_manager boolean not null default false,
  add column response_priority public.request_priority not null default 'standard',
  add constraint tier_hypothesis_never_public check (not (is_hypothesis and is_public));

comment on column public.membership_tiers.is_hypothesis is
  'Internal pricing model for business planning. Never published, never assignable as a default tier.';

-- Members can always read their own tier, even when it is not public.
drop policy if exists tiers_read on public.membership_tiers;
create policy tiers_read on public.membership_tiers for select using (
  (is_active and is_public)
  or public.is_staff()
  or exists (select 1 from public.memberships m where m.member_id = auth.uid() and m.tier_id = membership_tiers.id)
);

-- ---------------------------------------------------------------------------
-- Memberships: kind, negotiated pricing, founding numbers, lifecycle fields.
-- ---------------------------------------------------------------------------
create type public.membership_kind as enum ('individual', 'household', 'family', 'private_office');

alter table public.memberships
  add column kind public.membership_kind not null default 'individual',
  add column annual_fee_minor bigint check (annual_fee_minor is null or annual_fee_minor >= 0),
  add column initiation_fee_minor bigint check (initiation_fee_minor is null or initiation_fee_minor >= 0),
  add column pricing_note text check (pricing_note is null or char_length(pricing_note) <= 2000),
  add column invitation_allowance integer check (invitation_allowance is null or invitation_allowance >= 0),
  add column founding_number integer unique check (founding_number is null or founding_number > 0),
  add column auto_renew boolean not null default true,
  add column suspended_at timestamptz,
  add column suspension_reason text,
  add column terminated_at timestamptz,
  add column termination_reason text;

comment on column public.memberships.annual_fee_minor is 'Negotiated annual fee for this membership. Null means the tier fee applies.';

create type public.membership_event_kind as enum (
  'created', 'activated', 'renewed', 'tier_changed', 'kind_changed', 'pricing_changed',
  'suspended', 'reinstated', 'terminated', 'owner_assigned', 'founding_assigned', 'note'
);

create table public.membership_events (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id) on delete cascade,
  kind public.membership_event_kind not null,
  detail jsonb not null default '{}'::jsonb,
  note text check (note is null or char_length(note) <= 2000),
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index membership_events_idx on public.membership_events (membership_id, created_at desc);

create or replace function public.membership_transition_allowed(from_status public.membership_status, to_status public.membership_status)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case from_status
    when 'pending_activation' then to_status in ('active', 'cancelled')
    when 'active' then to_status in ('paused', 'lapsed', 'cancelled')
    when 'paused' then to_status in ('active', 'cancelled')
    when 'lapsed' then to_status in ('active', 'cancelled')
    else false
  end;
$$;

create or replace function public.memberships_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.member_id is distinct from old.member_id or new.member_number is distinct from old.member_number then
    raise exception 'membership holder and number are immutable' using errcode = '42501';
  end if;
  if new.status is distinct from old.status then
    if not public.membership_transition_allowed(old.status, new.status) then
      raise exception 'invalid membership transition: % -> %', old.status, new.status using errcode = 'P0001';
    end if;
    if new.status = 'active' then
      new.started_at := coalesce(new.started_at, now());
      new.renews_at := coalesce(new.renews_at, now() + interval '1 year');
      new.suspended_at := null;
      new.suspension_reason := null;
    elsif new.status = 'paused' then
      new.suspended_at := now();
    elsif new.status = 'cancelled' then
      new.terminated_at := now();
    end if;
  end if;
  if old.founding_number is not null and new.founding_number is distinct from old.founding_number then
    raise exception 'a founding number, once given, is permanent' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger memberships_before_update before update on public.memberships
  for each row execute function public.memberships_before_update();

create or replace function public.memberships_log_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    insert into public.membership_events (membership_id, kind, actor_id, detail)
    values (new.id, 'created', actor, jsonb_build_object('tier_id', new.tier_id, 'kind', new.kind));
    return null;
  end if;
  if new.status is distinct from old.status then
    insert into public.membership_events (membership_id, kind, actor_id, note, detail)
    values (
      new.id,
      case
        when new.status = 'active' and old.status = 'pending_activation' then 'activated'
        when new.status = 'active' then 'reinstated'
        when new.status = 'paused' then 'suspended'
        when new.status = 'cancelled' then 'terminated'
        else 'note'
      end::public.membership_event_kind,
      actor,
      coalesce(case when new.status = 'paused' then new.suspension_reason when new.status = 'cancelled' then new.termination_reason end, null),
      jsonb_build_object('from', old.status, 'to', new.status)
    );
  end if;
  if new.renews_at is distinct from old.renews_at and old.renews_at is not null and new.status = old.status then
    insert into public.membership_events (membership_id, kind, actor_id, detail)
    values (new.id, 'renewed', actor, jsonb_build_object('from', old.renews_at, 'to', new.renews_at));
  end if;
  if new.tier_id is distinct from old.tier_id then
    insert into public.membership_events (membership_id, kind, actor_id, detail)
    values (new.id, 'tier_changed', actor, jsonb_build_object('from', old.tier_id, 'to', new.tier_id));
  end if;
  if new.kind is distinct from old.kind then
    insert into public.membership_events (membership_id, kind, actor_id, detail)
    values (new.id, 'kind_changed', actor, jsonb_build_object('from', old.kind, 'to', new.kind));
  end if;
  if new.annual_fee_minor is distinct from old.annual_fee_minor
     or new.initiation_fee_minor is distinct from old.initiation_fee_minor then
    insert into public.membership_events (membership_id, kind, actor_id, note, detail)
    values (new.id, 'pricing_changed', actor, new.pricing_note, jsonb_build_object(
      'annual_from', old.annual_fee_minor, 'annual_to', new.annual_fee_minor,
      'initiation_from', old.initiation_fee_minor, 'initiation_to', new.initiation_fee_minor));
  end if;
  if new.relationship_owner_id is distinct from old.relationship_owner_id then
    insert into public.membership_events (membership_id, kind, actor_id, detail)
    values (new.id, 'owner_assigned', actor, jsonb_build_object('owner_id', new.relationship_owner_id));
  end if;
  if new.founding_number is distinct from old.founding_number then
    insert into public.membership_events (membership_id, kind, actor_id, detail)
    values (new.id, 'founding_assigned', actor, jsonb_build_object('number', new.founding_number));
  end if;
  -- Ending a membership ends its credentials.
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.member_cards
       set status = 'revoked', revoked_at = now(), revocation_reason = 'Membership ended'
     where member_id = new.member_id and status not in ('replaced', 'revoked', 'expired');
  end if;
  return null;
end;
$$;
create trigger memberships_log_events after insert or update on public.memberships
  for each row execute function public.memberships_log_events();

-- Approved applicants are never given a hypothetical tier.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  approved public.applications%rowtype;
  default_tier uuid;
begin
  select * into approved
  from public.applications a
  where lower(a.email) = lower(new.email) and a.status = 'approved'
  order by a.decided_at desc nulls last
  limit 1;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(approved.full_name, new.raw_user_meta_data ->> 'full_name', ''),
    case when approved.id is not null then 'member'::public.app_role else 'applicant'::public.app_role end
  );

  if approved.id is not null then
    update public.applications set user_id = new.id where id = approved.id;

    select t.id into default_tier
    from public.membership_tiers t
    where t.is_active and not t.is_hypothesis
    order by t.sort_order
    limit 1;

    if default_tier is not null then
      insert into public.memberships (member_id, tier_id, status, relationship_owner_id)
      values (new.id, default_tier, 'pending_activation', approved.owner_id);
    end if;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Household and delegated access (foundation for Biluxr Private).
-- ---------------------------------------------------------------------------
create type public.membership_person_role as enum ('household', 'delegate', 'assistant', 'representative');
create type public.membership_person_status as enum ('invited', 'active', 'revoked');

create table public.membership_people (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete set null,
  full_name text not null check (char_length(full_name) between 1 and 160),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  relationship text check (relationship is null or char_length(relationship) <= 80),
  role public.membership_person_role not null,
  status public.membership_person_status not null default 'invited',
  can_request boolean not null default false,
  can_view_requests boolean not null default false,
  can_view_journeys boolean not null default false,
  can_approve boolean not null default false,
  approval_limit_minor bigint not null default 0 check (approval_limit_minor >= 0),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (membership_id, profile_id)
);
create index membership_people_profile_idx on public.membership_people (profile_id) where status = 'active';

create or replace function public.membership_people_enforce()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tier public.membership_tiers%rowtype;
  in_household integer;
  delegates integer;
begin
  -- Authorize before revealing anything about the membership (this trigger
  -- runs before row-level security is checked).
  if auth.uid() is not null and not public.is_staff() and not exists (
    select 1 from public.memberships m where m.id = new.membership_id and m.member_id = auth.uid()
  ) then
    raise exception 'not permitted' using errcode = '42501';
  end if;
  if new.status = 'revoked' then
    new.revoked_at := coalesce(new.revoked_at, now());
    return new;
  end if;
  -- Approval rights never exceed what was granted explicitly.
  if not new.can_approve then
    new.approval_limit_minor := 0;
  end if;
  select t.* into tier
  from public.memberships m join public.membership_tiers t on t.id = m.tier_id
  where m.id = new.membership_id;
  select count(*) filter (where role = 'household'), count(*) filter (where role <> 'household')
    into in_household, delegates
  from public.membership_people
  where membership_id = new.membership_id and status <> 'revoked' and id <> new.id;
  if new.role = 'household' and in_household + 1 > tier.max_household_members then
    raise exception 'this membership includes % household member(s)', tier.max_household_members using errcode = 'P0001';
  end if;
  if new.role <> 'household' and delegates + 1 > tier.max_delegates then
    raise exception 'this membership includes % delegate(s)', tier.max_delegates using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger membership_people_enforce before insert or update on public.membership_people
  for each row execute function public.membership_people_enforce();

-- Does the signed-in person hold a capability on behalf of `principal`?
create or replace function public.delegate_can(principal uuid, capability text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.membership_people mp
    join public.memberships m on m.id = mp.membership_id
    where m.member_id = principal
      and m.status = 'active'
      and mp.profile_id = auth.uid()
      and mp.status = 'active'
      and case capability
        when 'request' then mp.can_request
        when 'view_requests' then mp.can_view_requests
        when 'view_journeys' then mp.can_view_journeys
        when 'approve' then mp.can_approve
        else false
      end
  );
$$;

-- ---------------------------------------------------------------------------
-- Founding programme: the capacity is an operating limit, set in configuration.
-- ---------------------------------------------------------------------------
create or replace function public.founding_capacity()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select (value ->> 'members')::integer from public.app_settings where key = 'founding_cohort_target'), 0);
$$;

-- Public description of the programme: capacity and market. No counts, no names.
create or replace function public.public_founding_programme()
returns table (capacity integer, market_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select public.founding_capacity(),
         (select m.name from public.markets m
           where m.slug = (select s.value #>> '{}' from public.app_settings s where s.key = 'launch_market'));
$$;

-- Give a membership the next founding number, within the configured capacity.
create or replace function public.staff_designate_founding(target uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.memberships%rowtype;
  next_number integer;
  taken integer;
begin
  if not public.is_staff() then
    raise exception 'staff only' using errcode = '42501';
  end if;
  select * into m from public.memberships where id = target for update;
  if not found then
    raise exception 'membership not found' using errcode = 'P0002';
  end if;
  if m.founding_number is not null then
    return m.founding_number;
  end if;
  perform pg_advisory_xact_lock(hashtext('biluxr_founding_numbers'));
  select count(*) into taken from public.memberships where founding_number is not null;
  if taken >= public.founding_capacity() then
    raise exception 'the founding membership is complete (% of %)', taken, public.founding_capacity() using errcode = 'P0001';
  end if;
  select coalesce(max(founding_number), 0) + 1 into next_number from public.memberships;
  update public.memberships set founding_number = next_number, is_founding = true where id = target;
  return next_number;
end;
$$;

-- ---------------------------------------------------------------------------
-- Invitations as private correspondence.
-- ---------------------------------------------------------------------------
alter table public.invitations
  add column kind text not null default 'member' check (kind in ('member', 'founder', 'staff')),
  add column personal_message text check (personal_message is null or char_length(personal_message) <= 1200),
  add column sender_display text check (sender_display is null or char_length(sender_display) <= 160),
  add column opened_at timestamptz,
  add column accepted_at timestamptz,
  add column revoked_at timestamptz;

create or replace function public.new_invitation_code()
returns text
language sql
volatile
set search_path = ''
as $$
  -- 24 hex characters (96 bits). Only the hash is stored.
  select upper(substr(encode(public.gen_random_bytes_compat(), 'hex'), 1, 24));
$$;

create or replace function public.member_issue_invitation(invitee_email text, invitee_name text)
returns table (invitation_id uuid, code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  allowance integer;
  used integer;
  new_code text;
  new_id uuid;
  sender text;
begin
  if me is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  select coalesce(m.invitation_allowance, t.invitation_allowance) into allowance
  from public.memberships m
  join public.membership_tiers t on t.id = m.tier_id
  where m.member_id = me and m.status = 'active';

  if allowance is null then
    raise exception 'an active membership is required to invite' using errcode = '42501';
  end if;

  select count(*) into used
  from public.invitations i
  where i.inviter_id = me and i.status in ('issued', 'accepted');

  if used >= allowance then
    raise exception 'invitation allowance reached' using errcode = 'P0001';
  end if;

  select coalesce(nullif(p.preferred_name, ''), split_part(p.full_name, ' ', 1)) into sender
  from public.profiles p where p.id = me;

  new_code := public.new_invitation_code();

  insert into public.invitations (inviter_id, email, invitee_name, code_hash, code_hint, kind, sender_display)
  values (me, nullif(trim(invitee_email), ''), nullif(trim(invitee_name), ''),
          public.hash_invitation_code(new_code), right(new_code, 4), 'member', sender)
  returning id into new_id;

  return query select new_id, new_code;
end;
$$;

-- Staff issue founding and staff invitations, with an optional personal note.
create or replace function public.staff_issue_invitation(
  invitee_email text,
  invitee_name text,
  personal_message text default null,
  invitation_kind text default 'founder',
  valid_days integer default 30
)
returns table (invitation_id uuid, code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_code text;
  new_id uuid;
  sender text;
begin
  if not public.is_staff() then
    raise exception 'staff only' using errcode = '42501';
  end if;
  if invitation_kind not in ('founder', 'staff') then
    raise exception 'invitation kind must be founder or staff' using errcode = '22023';
  end if;
  if valid_days < 1 or valid_days > 120 then
    raise exception 'an invitation is valid for 1 to 120 days' using errcode = '22023';
  end if;
  select coalesce(nullif(p.preferred_name, ''), p.full_name) into sender from public.profiles p where p.id = auth.uid();
  new_code := public.new_invitation_code();
  insert into public.invitations (inviter_id, email, invitee_name, code_hash, code_hint, kind,
                                  personal_message, sender_display, expires_at)
  values (auth.uid(), nullif(trim(invitee_email), ''), nullif(trim(invitee_name), ''),
          public.hash_invitation_code(new_code), right(new_code, 4), invitation_kind,
          nullif(trim(personal_message), ''), sender, now() + make_interval(days => valid_days))
  returning id into new_id;
  return query select new_id, new_code;
end;
$$;

-- What the invitation page may show: only for a valid code, and only what the
-- sender chose to write. Opening it is recorded once.
create or replace function public.invitation_preview(code text)
returns table (valid boolean, invitee_name text, sender_display text, personal_message text, kind text, expires_at timestamptz)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  inv public.invitations%rowtype;
begin
  select * into inv from public.invitations i where i.code_hash = public.hash_invitation_code(code);
  if not found or inv.status <> 'issued' or inv.expires_at <= now() then
    if found and inv.status = 'issued' and inv.expires_at <= now() then
      update public.invitations set status = 'expired' where id = inv.id;
    end if;
    return query select false, null::text, null::text, null::text, null::text, null::timestamptz;
    return;
  end if;
  update public.invitations set opened_at = coalesce(opened_at, now()) where id = inv.id;
  return query select true, inv.invitee_name, inv.sender_display, inv.personal_message, inv.kind, inv.expires_at;
end;
$$;

-- ---------------------------------------------------------------------------
-- Applications: richer, quieter questions; a staff workflow with history.
-- ---------------------------------------------------------------------------
alter table public.applications
  add column destinations text[] not null default '{}' check (cardinality(destinations) <= 20),
  add column interests text[] not null default '{}' check (cardinality(interests) <= 20),
  add column membership_intent text check (membership_intent is null or membership_intent in ('individual', 'household', 'family', 'private_office')),
  add column preferred_contact text check (preferred_contact is null or preferred_contact in ('email', 'phone', 'message', 'in_person')),
  add column introduction text check (introduction is null or char_length(introduction) <= 2000),
  add column referral_name text check (referral_name is null or char_length(referral_name) <= 160),
  add column owner_id uuid references public.profiles (id) on delete set null,
  add column introduction_at timestamptz,
  add column info_request text check (info_request is null or char_length(info_request) <= 2000),
  add column founding_candidate boolean not null default false;

drop policy if exists applications_submit on public.applications;
create policy applications_submit on public.applications for insert to anon, authenticated
  with check (
    status = 'submitted' and reviewer_id is null and decision_note is null and decided_at is null
    and user_id is null and owner_id is null and introduction_at is null and info_request is null
    and founding_candidate = false
  );

create or replace function public.application_transition_allowed(from_status public.application_status, to_status public.application_status)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case from_status
    when 'submitted' then to_status in ('in_review', 'declined', 'withdrawn')
    when 'in_review' then to_status in ('info_requested', 'introduction_scheduled', 'conversation', 'approved', 'waitlisted', 'declined', 'withdrawn')
    when 'info_requested' then to_status in ('in_review', 'declined', 'withdrawn')
    when 'introduction_scheduled' then to_status in ('in_review', 'approved', 'waitlisted', 'declined', 'withdrawn')
    when 'conversation' then to_status in ('in_review', 'approved', 'waitlisted', 'declined', 'withdrawn')
    when 'waitlisted' then to_status in ('in_review', 'approved', 'declined', 'withdrawn')
    else false
  end;
$$;

create table public.application_notes (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index application_notes_idx on public.application_notes (application_id, created_at);

create table public.application_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.applications (id) on delete cascade,
  kind text not null check (kind in ('submitted', 'status_changed', 'owner_assigned', 'introduction_scheduled', 'info_requested', 'invitation_linked')),
  from_status public.application_status,
  to_status public.application_status,
  note text,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index application_events_idx on public.application_events (application_id, created_at);

create or replace function public.applications_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.email is distinct from old.email or new.submitted_at is distinct from old.submitted_at then
    raise exception 'an application''s identity and submission time are immutable' using errcode = '42501';
  end if;
  if new.status is distinct from old.status then
    if not public.application_transition_allowed(old.status, new.status) then
      raise exception 'invalid application transition: % -> %', old.status, new.status using errcode = 'P0001';
    end if;
    if new.status in ('approved', 'waitlisted', 'declined') then
      new.decided_at := now();
    end if;
    if new.status = 'info_requested' and coalesce(trim(new.info_request), '') = '' then
      raise exception 'say what information is needed' using errcode = '22023';
    end if;
    if new.status = 'introduction_scheduled' and new.introduction_at is null then
      raise exception 'an introduction needs a date and time' using errcode = '22023';
    end if;
  end if;
  return new;
end;
$$;
create trigger applications_before_update before update on public.applications
  for each row execute function public.applications_before_update();

create or replace function public.applications_log_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv public.invitations%rowtype;
begin
  if tg_op = 'INSERT' then
    insert into public.application_events (application_id, kind, to_status) values (new.id, 'submitted', new.status);
    if new.invitation_code is not null then
      select * into inv from public.invitations i
       where i.code_hash = public.hash_invitation_code(new.invitation_code)
         and i.status = 'issued' and i.expires_at > now()
       for update;
      if found then
        update public.invitations
           set status = 'accepted', accepted_at = now(), application_id = new.id
         where id = inv.id;
        if inv.kind = 'founder' then
          update public.applications set founding_candidate = true where id = new.id;
        end if;
        insert into public.application_events (application_id, kind, note)
        values (new.id, 'invitation_linked', inv.kind);
      end if;
    end if;
    return null;
  end if;
  if new.status is distinct from old.status then
    insert into public.application_events (application_id, kind, from_status, to_status, actor_id, note)
    values (new.id,
            case new.status when 'info_requested' then 'info_requested' when 'introduction_scheduled' then 'introduction_scheduled' else 'status_changed' end,
            old.status, new.status, auth.uid(),
            case new.status when 'info_requested' then new.info_request when 'introduction_scheduled' then new.introduction_at::text else new.decision_note end);
  end if;
  if new.owner_id is distinct from old.owner_id then
    insert into public.application_events (application_id, kind, actor_id, note)
    values (new.id, 'owner_assigned', auth.uid(), new.owner_id::text);
  end if;
  return null;
end;
$$;
create trigger applications_log_events after insert or update on public.applications
  for each row execute function public.applications_log_events();

-- ---------------------------------------------------------------------------
-- The card: a membership credential. Not a payment instrument.
-- ---------------------------------------------------------------------------
alter table public.member_cards drop constraint if exists member_cards_member_id_program_id_key;
alter table public.member_cards
  add column serial text unique check (serial is null or serial ~ '^BX-[0-9]{4}-[A-Z0-9]{4}$'),
  add column finish text not null default 'obsidian' check (finish in ('obsidian', 'titanium', 'ivory')),
  add column activated_at timestamptz,
  add column shipping_carrier text check (shipping_carrier is null or char_length(shipping_carrier) <= 80),
  add column tracking_reference text check (tracking_reference is null or char_length(tracking_reference) <= 120),
  add column shipped_at timestamptz,
  add column delivered_at timestamptz,
  add column expires_at timestamptz,
  add column revoked_at timestamptz,
  add column revocation_reason text,
  add column replaces_card_id uuid references public.member_cards (id) on delete set null,
  add column created_at timestamptz not null default now();
comment on table public.member_cards is 'Physical membership credentials. Never a payment card: no account numbers, no financial function.';

create unique index member_cards_one_live on public.member_cards (member_id, program_id)
  where status not in ('replaced', 'revoked', 'expired');

create table public.card_events (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.member_cards (id) on delete cascade,
  from_status public.card_status,
  to_status public.card_status not null,
  note text,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index card_events_idx on public.card_events (card_id, created_at);

create or replace function public.card_transition_allowed(from_status public.card_status, to_status public.card_status)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case from_status
    when 'not_issued' then to_status in ('requested', 'in_production')
    when 'requested' then to_status in ('in_production', 'revoked')
    when 'in_production' then to_status in ('shipped', 'revoked')
    when 'issued' then to_status in ('shipped', 'active', 'revoked')
    when 'shipped' then to_status in ('delivered', 'active', 'revoked', 'replaced')
    when 'delivered' then to_status in ('active', 'revoked', 'replaced')
    when 'active' then to_status in ('suspended', 'replaced', 'revoked', 'expired')
    when 'suspended' then to_status in ('active', 'replaced', 'revoked')
    else false
  end;
$$;

create or replace function public.member_cards_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.member_id is distinct from old.member_id or new.serial is distinct from old.serial and old.serial is not null then
      raise exception 'a card''s holder and serial are permanent' using errcode = '42501';
    end if;
    if new.status is distinct from old.status then
      if not public.card_transition_allowed(old.status, new.status) then
        raise exception 'invalid card transition: % -> %', old.status, new.status using errcode = 'P0001';
      end if;
      case new.status
        when 'shipped' then new.shipped_at := coalesce(new.shipped_at, now());
        when 'delivered' then new.delivered_at := coalesce(new.delivered_at, now());
        when 'active' then new.activated_at := coalesce(new.activated_at, now());
        when 'revoked' then new.revoked_at := coalesce(new.revoked_at, now());
        else null;
      end case;
    end if;
  end if;
  return new;
end;
$$;
create trigger member_cards_before_write before insert or update on public.member_cards
  for each row execute function public.member_cards_before_write();

create or replace function public.member_cards_log_events()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.card_events (card_id, to_status, actor_id) values (new.id, new.status, auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.card_events (card_id, from_status, to_status, actor_id, note)
    values (new.id, old.status, new.status, auth.uid(), new.revocation_reason);
  end if;
  return null;
end;
$$;
create trigger member_cards_log_events after insert or update on public.member_cards
  for each row execute function public.member_cards_log_events();

-- Staff issue a card into production for an active member.
create or replace function public.staff_issue_card(member uuid, card_finish text default 'obsidian', replaces uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.memberships%rowtype;
  program uuid;
  new_id uuid;
  new_serial text;
begin
  if not public.is_staff() then
    raise exception 'staff only' using errcode = '42501';
  end if;
  select * into m from public.memberships where member_id = member;
  if not found or m.status <> 'active' then
    raise exception 'cards are issued only to active memberships' using errcode = 'P0001';
  end if;
  select id into program from public.card_programs order by created_at limit 1;
  if program is null then
    raise exception 'no card programme is configured' using errcode = 'P0001';
  end if;
  if replaces is not null then
    update public.member_cards set status = 'replaced', revocation_reason = 'Replaced'
     where id = replaces and member_id = member;
  end if;
  loop
    new_serial := 'BX-' || m.member_number || '-' || upper(substr(encode(public.gen_random_bytes_compat(), 'hex'), 1, 4));
    exit when not exists (select 1 from public.member_cards where serial = new_serial);
  end loop;
  insert into public.member_cards (member_id, program_id, status, serial, finish, requested_at, replaces_card_id, expires_at)
  values (member, program, 'in_production', new_serial, card_finish, now(), replaces, now() + interval '5 years')
  returning id into new_id;
  return new_id;
end;
$$;

-- A member activates the card in hand by confirming its serial.
create or replace function public.member_activate_card(card_serial text)
returns public.card_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.member_cards%rowtype;
begin
  select * into c from public.member_cards
   where serial = upper(trim(card_serial)) and member_id = auth.uid()
   for update;
  if not found then
    raise exception 'that serial does not match a card issued to you' using errcode = 'P0002';
  end if;
  if c.status not in ('shipped', 'delivered', 'issued') then
    raise exception 'this card cannot be activated in its current state' using errcode = 'P0001';
  end if;
  update public.member_cards set status = 'active' where id = c.id;
  return 'active';
end;
$$;

-- Anyone may check whether a credential is genuine and current. No identity is
-- returned: only validity, designation and the year membership began.
create or replace function public.verify_credential(card_serial text)
returns table (valid boolean, designation text, member_since integer)
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(bool_or(true), false),
         max(case when m.founding_number is not null then 'Founding member' else 'Member' end),
         max(extract(year from m.started_at)::integer)
  from public.member_cards c
  join public.memberships m on m.member_id = c.member_id
  where c.serial = upper(trim(card_serial))
    and c.status = 'active'
    and (c.expires_at is null or c.expires_at > now())
    and m.status = 'active';
$$;

-- ---------------------------------------------------------------------------
-- Row level security for the new tables
-- ---------------------------------------------------------------------------
alter table public.membership_events enable row level security;
alter table public.membership_people enable row level security;
alter table public.application_notes enable row level security;
alter table public.application_events enable row level security;
alter table public.card_events enable row level security;

create policy membership_events_read on public.membership_events for select using (
  public.is_staff()
  or exists (select 1 from public.memberships m where m.id = membership_id and m.member_id = auth.uid())
);

create policy membership_people_read on public.membership_people for select using (
  public.is_staff()
  or profile_id = auth.uid()
  or exists (select 1 from public.memberships m where m.id = membership_id and m.member_id = auth.uid())
);
create policy membership_people_principal_write on public.membership_people for insert to authenticated with check (
  public.is_staff()
  or exists (select 1 from public.memberships m where m.id = membership_id and m.member_id = auth.uid() and m.status = 'active')
);
create policy membership_people_principal_update on public.membership_people for update using (
  public.is_staff()
  or exists (select 1 from public.memberships m where m.id = membership_id and m.member_id = auth.uid() and m.status = 'active')
) with check (
  public.is_staff()
  or exists (select 1 from public.memberships m where m.id = membership_id and m.member_id = auth.uid() and m.status = 'active')
);

create policy application_notes_staff on public.application_notes for all using (public.is_staff()) with check (public.is_staff() and author_id = auth.uid());
create policy application_events_staff on public.application_events for select using (public.is_staff());

create policy card_events_read on public.card_events for select using (
  public.is_staff()
  or exists (select 1 from public.member_cards c where c.id = card_id and c.member_id = auth.uid())
);

-- Delegated access: delegates read the requests and journeys they were granted.
drop policy if exists requests_member_read on public.requests;
create policy requests_member_read on public.requests for select using (
  member_id = auth.uid() or public.is_staff() or public.delegate_can(member_id, 'view_requests')
);
drop policy if exists journeys_member_read on public.journeys;
create policy journeys_member_read on public.journeys for select using (
  member_id = auth.uid() or public.is_staff() or public.delegate_can(member_id, 'view_journeys')
);

grant select on public.membership_events, public.membership_people, public.application_notes,
  public.application_events, public.card_events to authenticated;
grant insert, update on public.membership_people to authenticated;
grant insert, update, delete on public.application_notes to authenticated;

grant execute on function public.delegate_can(uuid, text) to authenticated;
grant execute on function public.public_founding_programme() to anon, authenticated;
grant execute on function public.founding_capacity() to authenticated;
grant execute on function public.staff_designate_founding(uuid) to authenticated;
grant execute on function public.staff_issue_invitation(text, text, text, text, integer) to authenticated;
grant execute on function public.invitation_preview(text) to anon, authenticated;
grant execute on function public.staff_issue_card(uuid, text, uuid) to authenticated;
grant execute on function public.member_activate_card(text) to authenticated;
grant execute on function public.verify_credential(text) to anon, authenticated;
grant execute on function public.membership_transition_allowed(public.membership_status, public.membership_status) to anon, authenticated;
grant execute on function public.application_transition_allowed(public.application_status, public.application_status) to anon, authenticated;
grant execute on function public.card_transition_allowed(public.card_status, public.card_status) to anon, authenticated;
grant execute on function public.memberships_before_update() to anon, authenticated;
grant execute on function public.applications_before_update() to anon, authenticated;
grant execute on function public.member_cards_before_write() to anon, authenticated;
