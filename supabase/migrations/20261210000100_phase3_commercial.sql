-- Phase III — commercial infrastructure.
--
-- One relationship system, evolved rather than duplicated: the partnership
-- pipeline becomes the relationship lifecycle for suppliers, distribution
-- programmes and referral relationships alike. Every stage is a claim and each
-- claim needs its evidence on record. Nothing here sends a message, signs an
-- agreement or takes a payment; it records what people did and refuses what
-- they have not done.

-- ---------------------------------------------------------------------------
-- 1. Relationship lifecycle
-- ---------------------------------------------------------------------------
create type public.relationship_stage as enum (
  'discovered', 'researched', 'qualified', 'outreach_prepared', 'contacted', 'discussion',
  'negotiation', 'vetting', 'agreement', 'integration', 'active',
  'inactive', 'paused', 'declined', 'terminated'
);

drop trigger if exists partnership_prospects_before_update on public.partnership_prospects;
drop trigger if exists partnership_prospects_log on public.partnership_prospects;

alter table public.partnership_prospects alter column stage drop default;
alter table public.partnership_prospects alter column stage type public.relationship_stage using (
  case stage::text
    when 'identified' then 'discovered'
    when 'researching' then 'researched'
    when 'in_conversation' then 'discussion'
    when 'proposal' then 'negotiation'
    when 'negotiating' then 'negotiation'
    -- An agreement that was sent is still being negotiated until it is signed.
    when 'agreement_sent' then 'negotiation'
    when 'signed' then 'agreement'
    when 'onboarding' then 'integration'
    when 'activated' then 'active'
    else stage::text
  end
)::public.relationship_stage;
alter table public.partnership_prospects alter column stage set default 'discovered';

alter table public.partnership_events alter column from_stage type public.relationship_stage using (
  case from_stage::text
    when 'identified' then 'discovered' when 'researching' then 'researched'
    when 'in_conversation' then 'discussion' when 'proposal' then 'negotiation'
    when 'negotiating' then 'negotiation' when 'agreement_sent' then 'negotiation'
    when 'signed' then 'agreement' when 'onboarding' then 'integration'
    when 'activated' then 'active' else from_stage::text
  end
)::public.relationship_stage;
alter table public.partnership_events alter column to_stage type public.relationship_stage using (
  case to_stage::text
    when 'identified' then 'discovered' when 'researching' then 'researched'
    when 'in_conversation' then 'discussion' when 'proposal' then 'negotiation'
    when 'negotiating' then 'negotiation' when 'agreement_sent' then 'negotiation'
    when 'signed' then 'agreement' when 'onboarding' then 'integration'
    when 'activated' then 'active' else to_stage::text
  end
)::public.relationship_stage;

drop function if exists public.partnership_transition_allowed(public.partnership_stage, public.partnership_stage);
drop type public.partnership_stage;

-- What kind of relationship, at what tier, in which division.
alter table public.partnership_prospects
  add column kind text not null default 'supplier'
    check (kind in ('supplier', 'distribution', 'referral')),
  add column tier text check (tier is null or tier in ('distribution', 'preferred', 'strategic')),
  add column division text check (division is null or division in (
    'hospitality', 'aviation', 'residences', 'yachts', 'mobility', 'experiences',
    'dining', 'wellness', 'private', 'distribution')),
  add column coverage text check (coverage is null or char_length(coverage) <= 300),
  add column recommended_pathway text check (recommended_pathway is null or char_length(recommended_pathway) <= 1000),
  add column pursue_at text check (pursue_at is null or pursue_at in (
    'corporate', 'regional', 'property', 'advisor_program', 'consortium', 'direct')),
  -- Seven criteria, each {value 0-5, basis evidence|inference, note}. The
  -- weights live in app_settings so the ranking can be reconsidered.
  add column scores jsonb not null default '{}'::jsonb,
  add column inactive_reason text check (inactive_reason is null or char_length(inactive_reason) <= 500),
  add column terminated_reason text check (terminated_reason is null or char_length(terminated_reason) <= 500),
  -- Stable id of the research record this relationship was imported from.
  add column research_ref text unique check (research_ref is null or research_ref ~ '^[a-z0-9-]{2,120}$');

create index partnership_prospects_tier_idx on public.partnership_prospects (kind, tier, division);

create or replace function public.opportunity_scores_valid(p jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(p) = 'object' and not exists (
    select 1 from jsonb_each(p) e
    where e.key not in ('member_value', 'commercial_accessibility', 'brand_alignment', 'coverage',
                        'revenue_potential', 'integration_feasibility', 'operational_reliability')
       or jsonb_typeof(e.value) <> 'object'
       or jsonb_typeof(e.value -> 'value') <> 'number'
       or (e.value ->> 'value')::numeric not between 0 and 5
       or coalesce(e.value ->> 'basis', '') not in ('evidence', 'inference')
  );
$$;
alter table public.partnership_prospects
  add constraint partnership_prospects_scores_valid check (public.opportunity_scores_valid(scores));

create or replace function public.relationship_transition_allowed(
  p_from public.relationship_stage, p_to public.relationship_stage
) returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_from
    when 'discovered'        then p_to in ('researched', 'paused', 'declined')
    when 'researched'        then p_to in ('qualified', 'paused', 'declined')
    when 'qualified'         then p_to in ('outreach_prepared', 'researched', 'paused', 'declined')
    when 'outreach_prepared' then p_to in ('contacted', 'qualified', 'paused', 'declined')
    when 'contacted'         then p_to in ('discussion', 'inactive', 'paused', 'declined')
    when 'discussion'        then p_to in ('negotiation', 'inactive', 'paused', 'declined')
    when 'negotiation'       then p_to in ('vetting', 'agreement', 'discussion', 'paused', 'declined')
    when 'vetting'           then p_to in ('agreement', 'negotiation', 'paused', 'declined')
    when 'agreement'         then p_to in ('integration', 'paused', 'terminated')
    when 'integration'       then p_to in ('active', 'paused', 'terminated')
    when 'active'            then p_to in ('inactive', 'paused', 'terminated')
    when 'inactive'          then p_to in ('contacted', 'discussion', 'terminated')
    when 'paused'            then p_to in ('researched', 'qualified', 'outreach_prepared', 'contacted', 'discussion', 'negotiation', 'vetting', 'agreement', 'integration', 'active', 'declined', 'terminated')
    when 'declined'          then p_to in ('discovered')
    when 'terminated'        then p_to in ('discovered')
  end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Research: evidence and programme terms
-- ---------------------------------------------------------------------------
create table public.research_evidence (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.partnership_prospects (id) on delete cascade,
  claim text not null check (char_length(claim) between 3 and 1000),
  source_url text check (source_url is null or source_url ~* '^https?://'),
  -- stated: the source says it. inferred: our reading of the source.
  basis text not null check (basis in ('stated', 'inferred')),
  retrieved_on date,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint research_evidence_sourced check (basis = 'inferred' or source_url is not null)
);
create index research_evidence_prospect_idx on public.research_evidence (prospect_id, created_at);

-- What a programme offers, as researched. A null field means it requires
-- direct discussion; it is never filled with a guess.
create table public.partner_programs (
  prospect_id uuid primary key references public.partnership_prospects (id) on delete cascade,
  program_name text check (program_name is null or char_length(program_name) <= 200),
  application_url text check (application_url is null or application_url ~* '^https?://'),
  contact_channel text check (contact_channel is null or char_length(contact_channel) <= 400),
  eligibility text check (eligibility is null or char_length(eligibility) <= 2000),
  accreditation text check (accreditation is null or char_length(accreditation) <= 1000),
  minimum_production text check (minimum_production is null or char_length(minimum_production) <= 1000),
  setup_costs text check (setup_costs is null or char_length(setup_costs) <= 1000),
  recurring_costs text check (recurring_costs is null or char_length(recurring_costs) <= 1000),
  commission text check (commission is null or char_length(commission) <= 1000),
  api text check (api is null or api in ('yes', 'no', 'partner_only', 'unknown')),
  sandbox text check (sandbox is null or sandbox in ('yes', 'no', 'unknown')),
  white_label text check (white_label is null or char_length(white_label) <= 1000),
  branding_restrictions text check (branding_restrictions is null or char_length(branding_restrictions) <= 1000),
  merchant_of_record text check (merchant_of_record is null or char_length(merchant_of_record) <= 1000),
  payment_model text check (payment_model is null or char_length(payment_model) <= 1000),
  cancellation_responsibility text check (cancellation_responsibility is null or char_length(cancellation_responsibility) <= 1000),
  customer_ownership text check (customer_ownership is null or char_length(customer_ownership) <= 1000),
  data_ownership text check (data_ownership is null or char_length(data_ownership) <= 1000),
  restrictions text check (restrictions is null or char_length(restrictions) <= 2000),
  integration_complexity text check (integration_complexity is null or integration_complexity in ('low', 'medium', 'high', 'unknown')),
  integration_method text check (integration_method is null or integration_method in ('api', 'webhook', 'feed', 'portal', 'email', 'manual')),
  unresolved_questions text[] not null default '{}',
  verified_on date,
  updated_at timestamptz not null default now()
);
create trigger partner_programs_touch before update on public.partner_programs
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 3. Negotiation: terms proposed and countered, with member value first
-- ---------------------------------------------------------------------------
create table public.partner_terms (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.partnership_prospects (id) on delete cascade,
  version integer not null,
  origin text not null check (origin in ('biluxr', 'partner')),
  status text not null default 'draft'
    check (status in ('draft', 'proposed', 'countered', 'accepted', 'rejected', 'superseded')),
  commission text check (commission is null or char_length(commission) <= 500),
  member_benefits text check (member_benefits is null or char_length(member_benefits) <= 2000),
  pricing text check (pricing is null or char_length(pricing) <= 1000),
  payment_terms text check (payment_terms is null or char_length(payment_terms) <= 1000),
  cancellation text check (cancellation is null or char_length(cancellation) <= 1000),
  exclusivity text check (exclusivity is null or char_length(exclusivity) <= 1000),
  marketing text check (marketing is null or char_length(marketing) <= 1000),
  data_handling text check (data_handling is null or char_length(data_handling) <= 1000),
  term_length text check (term_length is null or char_length(term_length) <= 300),
  -- How much this arrangement does for members, 0-5. The primary criterion.
  member_value smallint not null check (member_value between 0 and 5),
  member_value_note text not null check (char_length(member_value_note) between 3 and 1000),
  notes text check (notes is null or char_length(notes) <= 2000),
  decided_at timestamptz,
  decided_by uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (prospect_id, version)
);

create or replace function public.partner_terms_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    select coalesce(max(version), 0) + 1 into new.version
      from public.partner_terms where prospect_id = new.prospect_id;
    if new.status not in ('draft', 'proposed', 'countered') then
      raise exception 'terms start as a draft, a proposal or a counter' using errcode = 'check_violation';
    end if;
    -- A new version supersedes the open ones before it.
    update public.partner_terms set status = 'superseded'
      where prospect_id = new.prospect_id and status in ('draft', 'proposed', 'countered');
    return new;
  end if;
  if old.status in ('accepted', 'rejected', 'superseded') and new.status is distinct from old.status then
    raise exception 'these terms have already been decided' using errcode = 'check_violation';
  end if;
  if new.status in ('accepted', 'rejected') and old.status is distinct from new.status then
    new.decided_at := now();
    new.decided_by := auth.uid();
  end if;
  return new;
end;
$$;
create trigger partner_terms_before_write before insert or update on public.partner_terms
  for each row execute function public.partner_terms_before_write();

-- ---------------------------------------------------------------------------
-- 4. Agreements: drafted, reviewed, signed only with authorization
-- ---------------------------------------------------------------------------
create table public.partner_agreements (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.partnership_prospects (id) on delete cascade,
  kind text not null check (kind in ('referral', 'commission', 'preferred_partner', 'distribution', 'nda', 'data_processing', 'services')),
  title text not null check (char_length(title) between 3 and 200),
  status text not null default 'draft'
    check (status in ('draft', 'legal_review', 'ready_for_signature', 'signed', 'expired', 'terminated')),
  reference text check (reference is null or char_length(reference) <= 200),
  -- What qualified counsel said, in their words. Required before signature.
  legal_review_note text check (legal_review_note is null or char_length(legal_review_note) <= 2000),
  effective_on date,
  expires_on date,
  signed_on date,
  counterparty_signatory text check (counterparty_signatory is null or char_length(counterparty_signatory) <= 200),
  -- The admin who authorized Biluxr's signature.
  authorized_by uuid references public.profiles (id) on delete set null,
  authorized_at timestamptz,
  terminated_reason text check (terminated_reason is null or char_length(terminated_reason) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint partner_agreements_dates check (expires_on is null or effective_on is null or expires_on >= effective_on)
);
create index partner_agreements_prospect_idx on public.partner_agreements (prospect_id, status);
create trigger partner_agreements_touch before update on public.partner_agreements
  for each row execute function public.touch_updated_at();

create or replace function public.agreement_transition_allowed(p_from text, p_to text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case p_from
    when 'draft'               then p_to in ('legal_review', 'terminated')
    when 'legal_review'        then p_to in ('draft', 'ready_for_signature', 'terminated')
    when 'ready_for_signature' then p_to in ('legal_review', 'signed', 'terminated')
    when 'signed'              then p_to in ('expired', 'terminated')
    when 'expired'             then p_to in ('draft')
    when 'terminated'          then false
  end;
$$;

-- Legacy pipeline rows that were already signed carry their reference here,
-- marked as recorded before authorization was tracked.
insert into public.partner_agreements (prospect_id, kind, title, status, reference, signed_on, legal_review_note)
select p.id, 'services', p.organization || ' agreement', 'signed', p.agreement_reference,
       coalesce(p.signed_at::date, now()::date), 'Recorded before Phase III; authorization not tracked.'
from public.partnership_prospects p
where p.stage in ('agreement', 'integration', 'active') and coalesce(p.agreement_reference, '') <> '';

create or replace function public.partner_agreements_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'an agreement starts as a draft' using errcode = 'check_violation';
    end if;
    return new;
  end if;
  if new.status is not distinct from old.status then
    if old.status in ('signed', 'expired', 'terminated') and (
      new.reference is distinct from old.reference or new.signed_on is distinct from old.signed_on
      or new.kind is distinct from old.kind or new.authorized_by is distinct from old.authorized_by) then
      raise exception 'a signed agreement cannot be rewritten' using errcode = 'check_violation';
    end if;
    return new;
  end if;
  if not public.agreement_transition_allowed(old.status, new.status) then
    raise exception 'agreement cannot move from % to %', old.status, new.status using errcode = 'check_violation';
  end if;
  case new.status
    when 'ready_for_signature' then
      if coalesce(new.legal_review_note, '') = '' then
        raise exception 'record the legal review before signature' using errcode = 'check_violation';
      end if;
    when 'signed' then
      if not public.is_admin() then
        raise exception 'only an administrator can authorize a signature' using errcode = 'insufficient_privilege';
      end if;
      if coalesce(new.reference, '') = '' or new.signed_on is null or coalesce(new.counterparty_signatory, '') = '' then
        raise exception 'signed needs the reference, the signing date and the counterparty signatory'
          using errcode = 'check_violation';
      end if;
      new.authorized_by := auth.uid();
      new.authorized_at := now();
    when 'terminated' then
      if coalesce(new.terminated_reason, '') = '' then
        raise exception 'terminating needs a reason' using errcode = 'check_violation';
      end if;
    else
      null;
  end case;
  return new;
end;
$$;
create trigger partner_agreements_before_write before insert or update on public.partner_agreements
  for each row execute function public.partner_agreements_before_write();

create or replace function public.relationship_has_signed_agreement(p_prospect uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.partner_agreements a
    where a.prospect_id = p_prospect and a.status = 'signed'
      and (a.expires_on is null or a.expires_on >= current_date)
  );
$$;

-- ---------------------------------------------------------------------------
-- 5. Member benefits registry
-- ---------------------------------------------------------------------------
create table public.member_benefits (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.partnership_prospects (id) on delete cascade,
  agreement_id uuid references public.partner_agreements (id) on delete set null,
  title text not null check (char_length(title) between 3 and 160),
  description text not null check (char_length(description) between 3 and 2000),
  -- Membership tier slugs; empty means every tier.
  eligibility text[] not null default '{}',
  restrictions text check (restrictions is null or char_length(restrictions) <= 1000),
  valid_from date,
  valid_until date,
  -- An upgrade or early check-in depends on the day; say so, always.
  availability_dependent boolean not null default true,
  confirmation_required boolean not null default true,
  status text not null default 'draft' check (status in ('draft', 'active', 'suspended', 'expired')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint member_benefits_dates check (valid_until is null or valid_from is null or valid_until >= valid_from)
);
create index member_benefits_status_idx on public.member_benefits (status);
create trigger member_benefits_touch before update on public.member_benefits
  for each row execute function public.touch_updated_at();

create or replace function public.member_benefits_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  ag public.partner_agreements;
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status <> 'active') then
    select * into ag from public.partner_agreements where id = new.agreement_id;
    if ag.id is null or ag.prospect_id <> new.prospect_id or ag.status <> 'signed'
       or (ag.expires_on is not null and ag.expires_on < current_date) then
      raise exception 'a benefit becomes active only under a signed, current agreement with that partner'
        using errcode = 'check_violation';
    end if;
    if new.valid_until is not null and new.valid_until < current_date then
      raise exception 'this benefit has already expired' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;
create trigger member_benefits_before_write before insert or update on public.member_benefits
  for each row execute function public.member_benefits_before_write();

-- The member's view: active benefits their tier is eligible for, without
-- commercial detail. A benefit whose agreement lapsed is not shown.
create or replace function public.my_benefits()
returns table (
  id uuid, partner text, division text, title text, description text, restrictions text,
  valid_until date, availability_dependent boolean, confirmation_required boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select b.id, p.organization, p.division, b.title, b.description, b.restrictions,
         b.valid_until, b.availability_dependent, b.confirmation_required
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

-- ---------------------------------------------------------------------------
-- 6. Outreach: approved identities, suppression, approvals, human sending
-- ---------------------------------------------------------------------------
create table public.sender_identities (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(display_name) between 2 and 120),
  title text check (title is null or char_length(title) <= 120),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  status text not null default 'pending' check (status in ('pending', 'approved', 'revoked')),
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index sender_identities_email_key on public.sender_identities (lower(email));

create or replace function public.sender_identities_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status <> 'approved') then
    if not public.is_admin() then
      raise exception 'only an administrator can approve a sender identity' using errcode = 'insufficient_privilege';
    end if;
    new.approved_by := auth.uid();
    new.approved_at := now();
  end if;
  return new;
end;
$$;
create trigger sender_identities_guard before insert or update on public.sender_identities
  for each row execute function public.sender_identities_guard();

create table public.outreach_suppressions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('email', 'domain', 'organization')),
  value text not null check (char_length(value) between 2 and 200),
  reason text not null check (reason in ('opt_out', 'bounced', 'do_not_contact', 'legal_hold')),
  note text check (note is null or char_length(note) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index outreach_suppressions_key on public.outreach_suppressions (kind, lower(value));

create table public.outreach_messages (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.partnership_prospects (id) on delete cascade,
  draft_id uuid references public.partnership_drafts (id) on delete set null,
  purpose text not null check (purpose in ('introduction', 'follow_up', 'proposal', 'meeting_request')),
  sender_id uuid references public.sender_identities (id) on delete restrict,
  recipient_email text check (recipient_email is null or recipient_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  -- A published business channel (a partnerships form) when there is no address.
  recipient_channel text check (recipient_channel is null or char_length(recipient_channel) <= 400),
  subject text not null check (char_length(subject) between 2 and 200),
  body text not null check (char_length(body) between 10 and 8000),
  status text not null default 'draft' check (status in ('draft', 'approved', 'sent', 'cancelled')),
  approved_by uuid references public.profiles (id) on delete set null,
  approved_at timestamptz,
  sent_at timestamptz,
  sent_by uuid references public.profiles (id) on delete set null,
  follow_up_due date,
  cancelled_reason text check (cancelled_reason is null or char_length(cancelled_reason) <= 500),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint outreach_messages_recipient check (recipient_email is not null or recipient_channel is not null)
);
create index outreach_messages_prospect_idx on public.outreach_messages (prospect_id, created_at desc);
-- One open message per relationship; one introduction, ever, unless cancelled.
create unique index outreach_messages_one_open on public.outreach_messages (prospect_id)
  where status in ('draft', 'approved');
create unique index outreach_messages_one_introduction on public.outreach_messages (prospect_id)
  where purpose = 'introduction' and status in ('approved', 'sent');

create or replace function public.outreach_suppressed(p_prospect uuid, p_email text)
returns text
language sql
stable
set search_path = ''
as $$
  select s.reason from public.outreach_suppressions s
  where (s.kind = 'email' and p_email is not null and lower(s.value) = lower(p_email))
     or (s.kind = 'domain' and p_email is not null and lower(s.value) = lower(split_part(p_email, '@', 2)))
     or (s.kind = 'organization' and lower(s.value) = lower((select organization from public.partnership_prospects where id = p_prospect)))
  limit 1;
$$;

create or replace function public.outreach_authorized()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select (value #>> '{}')::boolean from public.app_settings where key = 'outreach_authorized'), false);
$$;

create or replace function public.outreach_messages_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  sender public.sender_identities;
  suppressed text;
  last_sent timestamptz;
  min_days integer;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'outreach starts as a draft' using errcode = 'check_violation';
    end if;
    new.created_by := coalesce(new.created_by, auth.uid());
    return new;
  end if;

  if old.status in ('sent', 'cancelled') then
    raise exception 'this message is closed' using errcode = 'check_violation';
  end if;
  if old.status = 'approved' and new.status = 'approved' and (
    new.body is distinct from old.body or new.subject is distinct from old.subject
    or new.recipient_email is distinct from old.recipient_email or new.sender_id is distinct from old.sender_id) then
    raise exception 'an approved message cannot be edited; cancel it and draft again' using errcode = 'check_violation';
  end if;

  if new.status = 'approved' and old.status = 'draft' then
    select * into sender from public.sender_identities where id = new.sender_id;
    if sender.id is null or sender.status <> 'approved' then
      raise exception 'choose an approved sender identity' using errcode = 'check_violation';
    end if;
    suppressed := public.outreach_suppressed(new.prospect_id, new.recipient_email);
    if suppressed is not null then
      raise exception 'this recipient is suppressed (%)', suppressed using errcode = 'check_violation';
    end if;
    if old.created_by = auth.uid() and not public.is_admin() then
      raise exception 'a second person approves outreach' using errcode = 'insufficient_privilege';
    end if;
    if new.purpose = 'follow_up' then
      select max(sent_at) into last_sent from public.outreach_messages
        where prospect_id = new.prospect_id and status = 'sent';
      if last_sent is null then
        raise exception 'a follow-up needs an earlier message' using errcode = 'check_violation';
      end if;
      select coalesce((select (value #>> '{}')::integer from public.app_settings where key = 'outreach_follow_up_days'), 5)
        into min_days;
      if last_sent > now() - make_interval(days => min_days) then
        raise exception 'a follow-up waits % days after the last message', min_days using errcode = 'check_violation';
      end if;
    end if;
    new.approved_by := auth.uid();
    new.approved_at := now();
  elsif new.status = 'sent' and old.status = 'approved' then
    if not public.outreach_authorized() then
      raise exception 'outreach has not been authorized by the founder' using errcode = 'check_violation';
    end if;
    suppressed := public.outreach_suppressed(new.prospect_id, new.recipient_email);
    if suppressed is not null then
      raise exception 'this recipient is suppressed (%)', suppressed using errcode = 'check_violation';
    end if;
    new.sent_at := now();
    new.sent_by := auth.uid();
  elsif new.status = 'cancelled' then
    if coalesce(new.cancelled_reason, '') = '' then
      raise exception 'cancelling needs a reason' using errcode = 'check_violation';
    end if;
  elsif new.status is distinct from old.status then
    raise exception 'outreach cannot move from % to %', old.status, new.status using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger outreach_messages_before_write before insert or update on public.outreach_messages
  for each row execute function public.outreach_messages_before_write();

-- A message a person sent is logged against the relationship: that log is
-- what the contacted stage relies on.
create or replace function public.outreach_messages_after_sent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'sent' and old.status <> 'sent' then
    insert into public.partnership_interactions (prospect_id, kind, summary, occurred_at, actor_id)
    values (new.prospect_id, 'email_logged', 'Sent: ' || new.subject, new.sent_at, new.sent_by);
  end if;
  return null;
end;
$$;
create trigger outreach_messages_after_sent after update on public.outreach_messages
  for each row execute function public.outreach_messages_after_sent();

-- An opt-out suppresses the address and closes anything still waiting.
create or replace function public.staff_record_opt_out(p_prospect uuid, p_email text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'not permitted' using errcode = 'insufficient_privilege';
  end if;
  insert into public.outreach_suppressions (kind, value, reason, note, created_by)
  values ('email', lower(p_email), 'opt_out', p_note, auth.uid())
  on conflict (kind, lower(value)) do nothing;
  update public.outreach_messages set status = 'cancelled', cancelled_reason = 'Recipient opted out'
    where prospect_id = p_prospect and status in ('draft', 'approved');
  insert into public.partnership_interactions (prospect_id, kind, summary, actor_id)
  values (p_prospect, 'note', 'Opted out of further outreach: ' || lower(p_email), auth.uid());
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Evidence rules for the lifecycle
-- ---------------------------------------------------------------------------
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
  if not public.relationship_transition_allowed(old.stage, new.stage) then
    raise exception 'relationship cannot move from % to %', old.stage, new.stage
      using errcode = 'check_violation';
  end if;
  case new.stage
    when 'researched' then
      if not exists (select 1 from public.research_evidence e where e.prospect_id = new.id) then
        raise exception 'researched needs at least one piece of recorded evidence' using errcode = 'check_violation';
      end if;
    when 'qualified' then
      if new.tier is null or new.division is null or coalesce(new.recommended_pathway, '') = ''
         or (select count(*) from jsonb_object_keys(new.scores)) < 7 then
        raise exception 'qualified needs a tier, a division, a recommended pathway and all seven scores'
          using errcode = 'check_violation';
      end if;
    when 'outreach_prepared' then
      if not exists (select 1 from public.outreach_messages m where m.prospect_id = new.id and m.status = 'approved') then
        raise exception 'outreach prepared needs an approved message' using errcode = 'check_violation';
      end if;
    when 'contacted' then
      if not public.partnership_has_interaction(new.id, array['call', 'meeting', 'email_logged', 'site_visit']::public.partnership_interaction_kind[]) then
        raise exception 'contacted needs a logged call, meeting, email or visit' using errcode = 'check_violation';
      end if;
    when 'discussion' then
      if not public.partnership_has_interaction(new.id, array['call', 'meeting', 'site_visit']::public.partnership_interaction_kind[]) then
        raise exception 'discussion needs a logged call, meeting or visit' using errcode = 'check_violation';
      end if;
    when 'negotiation' then
      if not exists (select 1 from public.partner_terms t where t.prospect_id = new.id and t.status <> 'draft') then
        raise exception 'negotiation needs terms that have been proposed' using errcode = 'check_violation';
      end if;
    when 'vetting' then
      if new.provider_id is null then
        raise exception 'vetting needs a provider record' using errcode = 'check_violation';
      end if;
    when 'agreement' then
      if not public.relationship_has_signed_agreement(new.id) then
        raise exception 'agreement needs a signed, current agreement on record' using errcode = 'check_violation';
      end if;
      new.signed_at := coalesce(new.signed_at, now());
    when 'integration' then
      if not public.relationship_has_signed_agreement(new.id) then
        raise exception 'integration needs a signed, current agreement on record' using errcode = 'check_violation';
      end if;
      if new.kind = 'supplier' and new.provider_id is null then
        raise exception 'integration needs a provider record' using errcode = 'check_violation';
      end if;
    when 'active' then
      if not public.relationship_has_signed_agreement(new.id) then
        raise exception 'active needs a signed, current agreement on record' using errcode = 'check_violation';
      end if;
      if new.kind = 'supplier' then
        select * into prov from public.providers where id = new.provider_id;
        if prov.id is null or prov.status not in ('approved', 'preferred') or prov.test_request_status <> 'passed' then
          raise exception 'active needs an approved provider with a passed test request'
            using errcode = 'check_violation';
        end if;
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
    when 'inactive' then
      if coalesce(new.inactive_reason, '') = '' then
        raise exception 'marking inactive needs a reason' using errcode = 'check_violation';
      end if;
    when 'terminated' then
      if coalesce(new.terminated_reason, '') = '' then
        raise exception 'terminating needs a reason' using errcode = 'check_violation';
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
    if new.stage <> 'discovered' then
      raise exception 'a new relationship starts at discovered' using errcode = 'check_violation';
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
  if pr.kind <> 'supplier' then
    raise exception 'only a supplier relationship has a provider record' using errcode = 'check_violation';
  end if;
  if pr.stage not in ('negotiation', 'vetting', 'agreement') then
    raise exception 'create the provider record once terms are in negotiation'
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
-- 8. Referral attribution: introductions, not affiliate links
-- ---------------------------------------------------------------------------
create table public.referral_introductions (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.partnership_prospects (id) on delete restrict,
  -- The application this introduction became, if it did.
  application_id uuid references public.applications (id) on delete set null,
  -- How the referrer described the introduction. No financial detail.
  note text check (note is null or char_length(note) <= 1000),
  status text not null default 'introduced'
    check (status in ('introduced', 'applied', 'approved', 'member', 'declined', 'withdrawn')),
  introduced_on date not null default current_date,
  -- A referral arrangement pays only under a signed referral agreement.
  compensation_due boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (application_id)
);
create index referral_introductions_prospect_idx on public.referral_introductions (prospect_id, introduced_on desc);

create or replace function public.referral_introductions_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.compensation_due and not exists (
    select 1 from public.partner_agreements a
    where a.prospect_id = new.prospect_id and a.kind = 'referral' and a.status = 'signed'
      and (a.expires_on is null or a.expires_on >= current_date)
  ) then
    raise exception 'compensation needs a signed referral agreement' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.partnership_prospects p where p.id = new.prospect_id and p.kind = 'referral') then
    raise exception 'introductions belong to referral relationships' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger referral_introductions_guard before insert or update on public.referral_introductions
  for each row execute function public.referral_introductions_guard();

-- ---------------------------------------------------------------------------
-- 9. Row level security
-- ---------------------------------------------------------------------------
alter table public.research_evidence enable row level security;
alter table public.partner_programs enable row level security;
alter table public.partner_terms enable row level security;
alter table public.partner_agreements enable row level security;
alter table public.member_benefits enable row level security;
alter table public.sender_identities enable row level security;
alter table public.outreach_suppressions enable row level security;
alter table public.outreach_messages enable row level security;
alter table public.referral_introductions enable row level security;

create policy research_evidence_staff on public.research_evidence for all using (public.is_staff()) with check (public.is_staff());
create policy partner_programs_staff on public.partner_programs for all using (public.is_staff()) with check (public.is_staff());
create policy partner_terms_staff on public.partner_terms for all using (public.is_staff()) with check (public.is_staff());
create policy partner_agreements_staff on public.partner_agreements for all using (public.is_staff()) with check (public.is_staff());
create policy member_benefits_staff on public.member_benefits for all using (public.is_staff()) with check (public.is_staff());
create policy sender_identities_staff on public.sender_identities for all using (public.is_staff()) with check (public.is_staff());
create policy outreach_suppressions_staff on public.outreach_suppressions for all using (public.is_staff()) with check (public.is_staff());
create policy outreach_messages_staff on public.outreach_messages for all using (public.is_staff()) with check (public.is_staff());
create policy referral_introductions_staff on public.referral_introductions for all using (public.is_staff()) with check (public.is_staff());

grant select, insert, update, delete on
  public.research_evidence, public.partner_programs, public.partner_terms, public.partner_agreements,
  public.member_benefits, public.sender_identities, public.outreach_suppressions,
  public.outreach_messages, public.referral_introductions
to authenticated;

revoke execute on function public.staff_record_opt_out(uuid, text, text) from public, anon;
revoke execute on function public.my_benefits() from public, anon;
revoke execute on function public.outreach_authorized() from public, anon;
grant execute on function
  public.staff_record_opt_out(uuid, text, text),
  public.my_benefits(),
  public.outreach_authorized()
to authenticated;
