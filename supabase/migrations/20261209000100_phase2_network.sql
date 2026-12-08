-- Phase II · The Biluxr Network.
--
-- 1. Provider records with documents, expiries and category vetting rules:
--    a provider cannot be approved while required evidence is missing,
--    unverified or expired.
-- 2. Partnership acquisition pipeline with evidence rules: a stage cannot be
--    claimed without the record that proves it (an interaction, an agreement
--    reference, a passed test request).
-- 3. Partner intelligence drafts: proposed text with provenance. Nothing here
--    sends anything; a person sends, then logs the interaction.
-- 4. Partner portal isolation: partners reach the database only through
--    SECURITY DEFINER functions that return whitelisted columns. They have no
--    table privileges on providers, requests, members or engagements.

-- ---------------------------------------------------------------------------
-- 1. Provider records and vetting
-- ---------------------------------------------------------------------------
alter table public.providers
  add column legal_name text check (legal_name is null or char_length(legal_name) <= 200),
  add column service_areas text[] not null default '{}',
  add column capabilities text[] not null default '{}',
  add column contracted boolean not null default false,
  add column agreement_reference text check (agreement_reference is null or char_length(agreement_reference) <= 300),
  add column vetted_at timestamptz,
  add column vetted_by uuid references public.profiles (id) on delete set null,
  add column paused_reason text check (paused_reason is null or char_length(paused_reason) <= 500);

create type public.provider_document_kind as enum (
  'insurance', 'operating_certificate', 'license', 'agreement', 'tax_form', 'safety_audit', 'other'
);
create type public.provider_document_status as enum ('pending', 'verified', 'rejected');

create table public.provider_documents (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  kind public.provider_document_kind not null,
  title text not null check (char_length(title) between 1 and 200),
  -- A storage path or an external reference. Never a public URL to the file.
  reference text check (reference is null or char_length(reference) <= 500),
  issuer text check (issuer is null or char_length(issuer) <= 200),
  issued_on date,
  expires_on date,
  status public.provider_document_status not null default 'pending',
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  rejection_reason text check (rejection_reason is null or char_length(rejection_reason) <= 500),
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint provider_documents_verified_has_verifier check (status <> 'verified' or verified_at is not null),
  constraint provider_documents_rejected_has_reason check (status <> 'rejected' or rejection_reason is not null),
  constraint provider_documents_dates check (expires_on is null or issued_on is null or expires_on >= issued_on)
);
create index provider_documents_provider_idx on public.provider_documents (provider_id, kind);
create index provider_documents_expiry_idx on public.provider_documents (expires_on) where status = 'verified';

-- What each category must prove before a provider in it can be approved.
create table public.category_requirements (
  category_slug text not null references public.request_categories (slug) on update cascade on delete cascade,
  document_kind public.provider_document_kind not null,
  note text check (note is null or char_length(note) <= 300),
  primary key (category_slug, document_kind)
);

-- Required document kinds the provider cannot currently evidence (missing,
-- unverified or expired). Invoker rights: callers see only what RLS allows.
create or replace function public.provider_vetting_gaps(p_provider uuid)
returns public.provider_document_kind[]
language sql
stable
set search_path = ''
as $$
  select coalesce(array_agg(r.document_kind order by r.document_kind), '{}')
  from public.category_requirements r
  join public.providers p on p.category_slug = r.category_slug
  where p.id = p_provider
    and not exists (
      select 1 from public.provider_documents d
      where d.provider_id = p.id
        and d.kind = r.document_kind
        and d.status = 'verified'
        and (d.expires_on is null or d.expires_on >= current_date)
    );
$$;

create or replace function public.provider_transition_allowed(
  p_from public.provider_status, p_to public.provider_status
) returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_from
    when 'prospect' then p_to in ('vetting', 'removed')
    when 'vetting'  then p_to in ('approved', 'paused', 'removed')
    when 'approved' then p_to in ('preferred', 'paused', 'removed')
    when 'preferred' then p_to in ('approved', 'paused', 'removed')
    when 'paused'   then p_to in ('vetting', 'approved', 'removed')
    when 'removed'  then false
  end;
$$;

create or replace function public.providers_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  gaps public.provider_document_kind[];
begin
  if new.status is distinct from old.status then
    if not public.provider_transition_allowed(old.status, new.status) then
      raise exception 'provider cannot move from % to %', old.status, new.status
        using errcode = 'check_violation';
    end if;
    if new.status in ('approved', 'preferred') and old.status not in ('approved', 'preferred') then
      gaps := public.provider_vetting_gaps(new.id);
      if cardinality(gaps) > 0 then
        raise exception 'vetting incomplete: %', array_to_string(gaps, ', ')
          using errcode = 'check_violation';
      end if;
      new.vetted_at := now();
      new.vetted_by := auth.uid();
    end if;
    if new.status = 'preferred' and new.test_request_status <> 'passed' then
      raise exception 'a preferred provider needs a passed test request'
        using errcode = 'check_violation';
    end if;
    if new.status = 'paused' and coalesce(new.paused_reason, '') = '' then
      raise exception 'pausing a provider needs a reason' using errcode = 'check_violation';
    end if;
  end if;
  if new.contracted and not old.contracted and coalesce(new.agreement_reference, '') = '' then
    raise exception 'a contracted provider needs an agreement reference'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger providers_before_update before update on public.providers
  for each row execute function public.providers_before_update();

-- Approval is earned through vetting, never written at creation.
create or replace function public.providers_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status not in ('prospect', 'vetting') then
    raise exception 'a new provider starts at prospect or vetting' using errcode = 'check_violation';
  end if;
  if new.contracted and coalesce(new.agreement_reference, '') = '' then
    raise exception 'a contracted provider needs an agreement reference' using errcode = 'check_violation';
  end if;
  new.vetted_at := null;
  new.vetted_by := null;
  return new;
end;
$$;
create trigger providers_before_insert before insert on public.providers
  for each row execute function public.providers_before_insert();

-- Only staff can verify or reject; anyone else's write is held at pending.
create or replace function public.provider_documents_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not public.is_staff() then
    new.status := 'pending';
    new.verified_by := null;
    new.verified_at := null;
    new.rejection_reason := null;
  elsif new.status = 'verified' and (tg_op = 'INSERT' or old.status <> 'verified') then
    new.verified_by := auth.uid();
    new.verified_at := now();
  end if;
  return new;
end;
$$;
create trigger provider_documents_guard before insert or update on public.provider_documents
  for each row execute function public.provider_documents_guard();

-- ---------------------------------------------------------------------------
-- 2. Partnership acquisition pipeline
-- ---------------------------------------------------------------------------
create type public.partnership_stage as enum (
  'identified', 'researching', 'contacted', 'in_conversation', 'proposal', 'negotiating',
  'agreement_sent', 'signed', 'onboarding', 'activated', 'paused', 'declined'
);
create type public.partnership_interaction_kind as enum (
  'note', 'call', 'meeting', 'email_logged', 'proposal_shared', 'agreement_shared', 'site_visit'
);

create table public.partnership_prospects (
  id uuid primary key default gen_random_uuid(),
  organization text not null check (char_length(organization) between 2 and 200),
  category_slug text references public.request_categories (slug) on update cascade on delete set null,
  market_id uuid references public.markets (id) on delete set null,
  stage public.partnership_stage not null default 'identified',
  owner_id uuid references public.profiles (id) on delete set null,
  priority smallint not null default 2 check (priority between 1 and 3),
  source text check (source is null or char_length(source) <= 200),
  website text check (website is null or char_length(website) <= 300),
  contact_name text check (contact_name is null or char_length(contact_name) <= 160),
  contact_role text check (contact_role is null or char_length(contact_role) <= 160),
  contact_email text check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 40),
  value_hypothesis text check (value_hypothesis is null or char_length(value_hypothesis) <= 2000),
  next_step text check (next_step is null or char_length(next_step) <= 500),
  next_step_due date,
  provider_id uuid unique references public.providers (id) on delete set null,
  agreement_reference text check (agreement_reference is null or char_length(agreement_reference) <= 300),
  signed_at timestamptz,
  activated_at timestamptz,
  declined_reason text check (declined_reason is null or char_length(declined_reason) <= 500),
  paused_reason text check (paused_reason is null or char_length(paused_reason) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index partnership_prospects_stage_idx on public.partnership_prospects (stage, market_id);
create trigger partnership_prospects_touch before update on public.partnership_prospects
  for each row execute function public.touch_updated_at();

create table public.partnership_interactions (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.partnership_prospects (id) on delete cascade,
  kind public.partnership_interaction_kind not null,
  summary text not null check (char_length(summary) between 1 and 4000),
  occurred_at timestamptz not null default now(),
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index partnership_interactions_prospect_idx on public.partnership_interactions (prospect_id, occurred_at desc);

create table public.partnership_events (
  id bigint generated always as identity primary key,
  prospect_id uuid not null references public.partnership_prospects (id) on delete cascade,
  from_stage public.partnership_stage,
  to_stage public.partnership_stage not null,
  actor_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index partnership_events_prospect_idx on public.partnership_events (prospect_id, created_at);

create or replace function public.partnership_transition_allowed(
  p_from public.partnership_stage, p_to public.partnership_stage
) returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_from
    when 'identified'      then p_to in ('researching', 'contacted', 'paused', 'declined')
    when 'researching'     then p_to in ('contacted', 'paused', 'declined')
    when 'contacted'       then p_to in ('in_conversation', 'paused', 'declined')
    when 'in_conversation' then p_to in ('proposal', 'paused', 'declined')
    when 'proposal'        then p_to in ('negotiating', 'paused', 'declined')
    when 'negotiating'     then p_to in ('proposal', 'agreement_sent', 'paused', 'declined')
    when 'agreement_sent'  then p_to in ('negotiating', 'signed', 'paused', 'declined')
    when 'signed'          then p_to in ('onboarding', 'paused')
    when 'onboarding'      then p_to in ('activated', 'paused')
    when 'activated'       then p_to in ('paused')
    when 'paused'          then p_to in ('researching', 'contacted', 'in_conversation', 'onboarding', 'activated', 'declined')
    when 'declined'        then p_to in ('identified')
  end;
$$;

create or replace function public.partnership_has_interaction(
  p_prospect uuid, p_kinds public.partnership_interaction_kind[]
) returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.partnership_interactions i
    where i.prospect_id = p_prospect and i.kind = any (p_kinds)
  );
$$;

-- Evidence rules. A stage is a claim; each claim needs its proof on record.
create or replace function public.partnership_prospects_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  prov public.providers;
begin
  if new.stage is not distinct from old.stage then
    return new;
  end if;
  if not public.partnership_transition_allowed(old.stage, new.stage) then
    raise exception 'partnership cannot move from % to %', old.stage, new.stage
      using errcode = 'check_violation';
  end if;
  case new.stage
    when 'contacted' then
      if not public.partnership_has_interaction(new.id, array['call', 'meeting', 'email_logged', 'site_visit']::public.partnership_interaction_kind[]) then
        raise exception 'contacted needs a logged call, meeting, email or visit' using errcode = 'check_violation';
      end if;
    when 'in_conversation' then
      if not public.partnership_has_interaction(new.id, array['call', 'meeting', 'site_visit']::public.partnership_interaction_kind[]) then
        raise exception 'in conversation needs a logged call, meeting or visit' using errcode = 'check_violation';
      end if;
    when 'proposal' then
      if not public.partnership_has_interaction(new.id, array['proposal_shared']::public.partnership_interaction_kind[]) then
        raise exception 'proposal needs a logged proposal' using errcode = 'check_violation';
      end if;
    when 'agreement_sent' then
      if not public.partnership_has_interaction(new.id, array['agreement_shared']::public.partnership_interaction_kind[]) then
        raise exception 'agreement sent needs a logged agreement' using errcode = 'check_violation';
      end if;
    when 'signed' then
      if coalesce(new.agreement_reference, '') = '' then
        raise exception 'signed needs the agreement reference' using errcode = 'check_violation';
      end if;
      new.signed_at := coalesce(new.signed_at, now());
    when 'onboarding' then
      if new.provider_id is null then
        raise exception 'onboarding needs a provider record' using errcode = 'check_violation';
      end if;
    when 'activated' then
      select * into prov from public.providers where id = new.provider_id;
      if prov.id is null or prov.status not in ('approved', 'preferred') or prov.test_request_status <> 'passed' then
        raise exception 'activated needs an approved provider with a passed test request'
          using errcode = 'check_violation';
      end if;
      new.activated_at := coalesce(new.activated_at, now());
    when 'declined' then
      if coalesce(new.declined_reason, '') = '' then
        raise exception 'declining needs a reason' using errcode = 'check_violation';
      end if;
    when 'paused' then
      if coalesce(new.paused_reason, '') = '' then
        raise exception 'pausing needs a reason' using errcode = 'check_violation';
      end if;
    else
      null;
  end case;
  return new;
end;
$$;
create trigger partnership_prospects_before_update before update on public.partnership_prospects
  for each row execute function public.partnership_prospects_before_update();

create or replace function public.partnership_prospects_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.stage <> 'identified' then
      raise exception 'a new prospect starts at identified' using errcode = 'check_violation';
    end if;
    insert into public.partnership_events (prospect_id, from_stage, to_stage, actor_id)
    values (new.id, null, new.stage, auth.uid());
  elsif new.stage is distinct from old.stage then
    insert into public.partnership_events (prospect_id, from_stage, to_stage, actor_id)
    values (new.id, old.stage, new.stage, auth.uid());
  end if;
  return null;
end;
$$;
create trigger partnership_prospects_log after insert or update on public.partnership_prospects
  for each row execute function public.partnership_prospects_log();

-- Create the provider record for a prospect (status vetting) and link it.
create or replace function public.staff_convert_prospect(p_prospect uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  pr public.partnership_prospects;
  new_id uuid;
begin
  if not public.is_staff() then
    raise exception 'not permitted' using errcode = 'insufficient_privilege';
  end if;
  select * into pr from public.partnership_prospects where id = p_prospect for update;
  if pr.id is null then
    raise exception 'prospect not found' using errcode = 'no_data_found';
  end if;
  if pr.provider_id is not null then
    return pr.provider_id;
  end if;
  if pr.stage not in ('signed', 'agreement_sent', 'negotiating') then
    raise exception 'convert a prospect once terms are in negotiation or agreed'
      using errcode = 'check_violation';
  end if;
  insert into public.providers (name, category_slug, market_id, status, website, contact_name, contact_email, contact_phone, agreement_reference)
  values (pr.organization, pr.category_slug, pr.market_id, 'vetting', pr.website, pr.contact_name, pr.contact_email, pr.contact_phone, pr.agreement_reference)
  returning id into new_id;
  update public.partnership_prospects set provider_id = new_id where id = pr.id;
  return new_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Partner intelligence drafts — proposed, never sent
-- ---------------------------------------------------------------------------
create type public.draft_status as enum ('draft', 'approved', 'discarded');

create table public.partnership_drafts (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.partnership_prospects (id) on delete cascade,
  kind text not null check (kind in ('introduction', 'follow_up', 'proposal_outline', 'meeting_brief')),
  body text not null check (char_length(body) between 1 and 8000),
  -- Provenance: every fact the draft relies on, and where it came from.
  sources jsonb not null default '[]'::jsonb check (jsonb_typeof(sources) = 'array'),
  generator text not null check (char_length(generator) between 1 and 80),
  status public.draft_status not null default 'draft',
  created_by uuid references public.profiles (id) on delete set null,
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint partnership_drafts_approval check (status <> 'approved' or (approved_by is not null and approved_at is not null))
);
create index partnership_drafts_prospect_idx on public.partnership_drafts (prospect_id, created_at desc);

-- ---------------------------------------------------------------------------
-- 4. Partner portal: users, engagements and the only doors partners have
-- ---------------------------------------------------------------------------
create table public.provider_users (
  provider_id uuid not null references public.providers (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'staff' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (provider_id, user_id)
);
create index provider_users_user_idx on public.provider_users (user_id) where revoked_at is null;

create or replace function public.my_provider_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select pu.provider_id
  from public.provider_users pu
  join public.profiles p on p.id = pu.user_id
  join public.providers pr on pr.id = pu.provider_id
  where pu.user_id = auth.uid() and pu.revoked_at is null and p.role = 'provider'
    and pr.status <> 'removed'
  order by pu.created_at
  limit 1;
$$;

create type public.engagement_status as enum (
  'requested', 'accepted', 'declined', 'quoted', 'confirmed', 'completed', 'cancelled'
);

create table public.provider_engagements (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete restrict,
  request_id uuid references public.requests (id) on delete set null,
  reference text not null unique default ('EN-' || upper(substr(md5(gen_random_uuid()::text), 1, 6))),
  -- Written by staff for the partner. Contains what the service needs, and no more.
  brief text not null check (char_length(brief) between 1 and 4000),
  service_date date,
  service_window text check (service_window is null or char_length(service_window) <= 120),
  party_size smallint check (party_size is null or party_size between 1 and 500),
  -- What the partner sees as the guest. Staff set a name only when the
  -- service requires it (a check-in, a manifest).
  guest_display text not null default 'A Biluxr member' check (char_length(guest_display) between 1 and 160),
  status public.engagement_status not null default 'requested',
  quote_minor bigint check (quote_minor is null or quote_minor >= 0),
  currency char(3) not null default 'USD',
  partner_note text check (partner_note is null or char_length(partner_note) <= 2000),
  confirmation_reference text check (confirmation_reference is null or char_length(confirmation_reference) <= 120),
  responded_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index provider_engagements_provider_idx on public.provider_engagements (provider_id, status, service_date);
create index provider_engagements_request_idx on public.provider_engagements (request_id);
create trigger provider_engagements_touch before update on public.provider_engagements
  for each row execute function public.touch_updated_at();

create or replace function public.engagement_transition_allowed(
  p_from public.engagement_status, p_to public.engagement_status
) returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_from
    when 'requested' then p_to in ('accepted', 'declined', 'quoted', 'cancelled')
    when 'accepted'  then p_to in ('quoted', 'confirmed', 'cancelled')
    when 'quoted'    then p_to in ('confirmed', 'declined', 'cancelled')
    when 'confirmed' then p_to in ('completed', 'cancelled')
    else false
  end;
$$;

create or replace function public.provider_engagements_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if not public.engagement_transition_allowed(old.status, new.status) then
      raise exception 'engagement cannot move from % to %', old.status, new.status
        using errcode = 'check_violation';
    end if;
    if new.status = 'quoted' and new.quote_minor is null then
      raise exception 'a quote needs an amount' using errcode = 'check_violation';
    end if;
    if new.status = 'confirmed' and coalesce(new.confirmation_reference, '') = '' then
      raise exception 'a confirmation needs the partner''s reference' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;
create trigger provider_engagements_before_update before update on public.provider_engagements
  for each row execute function public.provider_engagements_before_update();

-- What a partner may know about their own provider record.
create or replace function public.partner_profile()
returns table (
  provider_id uuid, name text, category_slug text, market_name text, status public.provider_status,
  contracted boolean, vetting_gaps public.provider_document_kind[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.category_slug, m.name, p.status, p.contracted,
    coalesce((
      select array_agg(r.document_kind order by r.document_kind)
      from public.category_requirements r
      where r.category_slug = p.category_slug
        and not exists (
          select 1 from public.provider_documents d
          where d.provider_id = p.id and d.kind = r.document_kind and d.status = 'verified'
            and (d.expires_on is null or d.expires_on >= current_date)
        )
    ), '{}')
  from public.providers p
  left join public.markets m on m.id = p.market_id
  where p.id = public.my_provider_id();
$$;

create or replace function public.partner_engagements()
returns table (
  id uuid, reference text, brief text, service_date date, service_window text, party_size smallint,
  guest_display text, status public.engagement_status, quote_minor bigint, currency char(3),
  partner_note text, confirmation_reference text, responded_at timestamptz, created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.id, e.reference, e.brief, e.service_date, e.service_window, e.party_size,
    e.guest_display, e.status, e.quote_minor, e.currency, e.partner_note,
    e.confirmation_reference, e.responded_at, e.created_at
  from public.provider_engagements e
  where e.provider_id = public.my_provider_id()
  order by e.service_date nulls last, e.created_at desc;
$$;

create or replace function public.partner_respond(
  p_engagement uuid,
  p_status public.engagement_status,
  p_quote_minor bigint default null,
  p_note text default null,
  p_confirmation text default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  mine uuid := public.my_provider_id();
  e public.provider_engagements;
begin
  if mine is null then
    raise exception 'not permitted' using errcode = 'insufficient_privilege';
  end if;
  select * into e from public.provider_engagements where id = p_engagement for update;
  if e.id is null or e.provider_id <> mine then
    raise exception 'not found' using errcode = 'no_data_found';
  end if;
  -- Partners respond; only Biluxr cancels.
  if p_status not in ('accepted', 'declined', 'quoted', 'confirmed', 'completed') then
    raise exception 'not permitted' using errcode = 'insufficient_privilege';
  end if;
  update public.provider_engagements
     set status = p_status,
         quote_minor = coalesce(p_quote_minor, quote_minor),
         partner_note = coalesce(nullif(trim(p_note), ''), partner_note),
         confirmation_reference = coalesce(nullif(trim(p_confirmation), ''), confirmation_reference),
         responded_at = now()
   where id = e.id;
end;
$$;

create or replace function public.partner_documents()
returns table (
  id uuid, kind public.provider_document_kind, title text, issuer text, issued_on date,
  expires_on date, status public.provider_document_status, rejection_reason text, created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.kind, d.title, d.issuer, d.issued_on, d.expires_on, d.status, d.rejection_reason, d.created_at
  from public.provider_documents d
  where d.provider_id = public.my_provider_id()
  order by d.created_at desc;
$$;

create or replace function public.partner_submit_document(
  p_kind public.provider_document_kind,
  p_title text,
  p_issuer text default null,
  p_issued_on date default null,
  p_expires_on date default null,
  p_reference text default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  mine uuid := public.my_provider_id();
  new_id uuid;
begin
  if mine is null then
    raise exception 'not permitted' using errcode = 'insufficient_privilege';
  end if;
  insert into public.provider_documents (provider_id, kind, title, issuer, issued_on, expires_on, reference, uploaded_by, status)
  values (mine, p_kind, p_title, p_issuer, p_issued_on, p_expires_on, p_reference, auth.uid(), 'pending')
  returning id into new_id;
  return new_id;
end;
$$;

-- Staff grant portal access to an existing account. Never downgrades a
-- member or staff account: a person with another role is refused.
create or replace function public.staff_grant_provider_access(
  p_provider uuid, p_user uuid, p_role text default 'staff'
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_role public.app_role;
begin
  if not public.is_staff() then
    raise exception 'not permitted' using errcode = 'insufficient_privilege';
  end if;
  select role into existing_role from public.profiles where id = p_user;
  if existing_role is null then
    raise exception 'account not found' using errcode = 'no_data_found';
  end if;
  if existing_role not in ('applicant', 'provider') then
    raise exception 'this account already holds another role' using errcode = 'check_violation';
  end if;
  update public.profiles set role = 'provider' where id = p_user;
  insert into public.provider_users (provider_id, user_id, role)
  values (p_provider, p_user, p_role)
  on conflict (provider_id, user_id) do update set revoked_at = null, role = excluded.role;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security: staff only. Partners have no table access at all.
-- ---------------------------------------------------------------------------
alter table public.provider_documents enable row level security;
alter table public.category_requirements enable row level security;
alter table public.partnership_prospects enable row level security;
alter table public.partnership_interactions enable row level security;
alter table public.partnership_events enable row level security;
alter table public.partnership_drafts enable row level security;
alter table public.provider_users enable row level security;
alter table public.provider_engagements enable row level security;

create policy provider_documents_staff on public.provider_documents for all using (public.is_staff()) with check (public.is_staff());
create policy category_requirements_read on public.category_requirements for select using (public.is_staff());
create policy category_requirements_admin on public.category_requirements for all using (public.is_admin()) with check (public.is_admin());
create policy partnership_prospects_staff on public.partnership_prospects for all using (public.is_staff()) with check (public.is_staff());
create policy partnership_interactions_staff on public.partnership_interactions for all using (public.is_staff()) with check (public.is_staff());
create policy partnership_events_staff on public.partnership_events for select using (public.is_staff());
create policy partnership_drafts_staff on public.partnership_drafts for all using (public.is_staff()) with check (public.is_staff());
create policy provider_users_staff on public.provider_users for all using (public.is_staff()) with check (public.is_staff());
create policy provider_engagements_staff on public.provider_engagements for all using (public.is_staff()) with check (public.is_staff());

grant select, insert, update, delete on
  public.provider_documents, public.category_requirements, public.partnership_prospects,
  public.partnership_interactions, public.partnership_drafts, public.provider_users,
  public.provider_engagements
to authenticated;
grant select on public.partnership_events to authenticated;

revoke execute on function public.staff_convert_prospect(uuid) from public, anon;
revoke execute on function public.staff_grant_provider_access(uuid, uuid, text) from public, anon;
revoke execute on function public.partner_profile() from public, anon;
revoke execute on function public.partner_engagements() from public, anon;
revoke execute on function public.partner_respond(uuid, public.engagement_status, bigint, text, text) from public, anon;
revoke execute on function public.partner_documents() from public, anon;
revoke execute on function public.partner_submit_document(public.provider_document_kind, text, text, date, date, text) from public, anon;
revoke execute on function public.my_provider_id() from public, anon;
grant execute on function
  public.staff_convert_prospect(uuid),
  public.staff_grant_provider_access(uuid, uuid, text),
  public.partner_profile(),
  public.partner_engagements(),
  public.partner_respond(uuid, public.engagement_status, bigint, text, text),
  public.partner_documents(),
  public.partner_submit_document(public.provider_document_kind, text, text, date, date, text),
  public.provider_vetting_gaps(uuid)
to authenticated;
