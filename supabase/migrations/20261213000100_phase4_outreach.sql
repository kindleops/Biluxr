-- Phase IV: the founder authorizes outreach as a clearly defined batch.
--
-- A batch is a named set of individually written messages (distribution
-- candidates, priority providers, referral organizations). Each message keeps
-- its own second-person approval; the founder then authorizes the batch as a
-- whole, which is what allows a person to record those messages as sent.
-- Nothing here sends email.

create table public.outreach_batches (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 3 and 120),
  purpose text check (purpose is null or char_length(purpose) <= 1000),
  status text not null default 'assembling'
    check (status in ('assembling', 'ready', 'authorized', 'closed')),
  message_count integer,
  authorized_by uuid references public.profiles (id) on delete set null,
  authorized_at timestamptz,
  authorization_note text check (authorization_note is null or char_length(authorization_note) <= 1000),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create unique index outreach_batches_name_key on public.outreach_batches (lower(name));

alter table public.outreach_messages
  add column batch_id uuid references public.outreach_batches (id) on delete set null,
  add column queue text check (queue is null or queue in ('distribution', 'provider', 'referral')),
  add column objective text check (objective is null or char_length(objective) <= 1000),
  add column research_summary text check (research_summary is null or char_length(research_summary) <= 2000),
  add column follow_up_plan text check (follow_up_plan is null or char_length(follow_up_plan) <= 500),
  add column owner_label text check (owner_label is null or char_length(owner_label) <= 120),
  add column rank smallint,
  -- Proposed structure, member benefits, negotiation objectives, qualification
  -- questions, evidence and risks, as prepared for this organization.
  add column brief jsonb not null default '{}'::jsonb check (jsonb_typeof(brief) = 'object');
create index outreach_messages_batch_idx on public.outreach_messages (batch_id, rank);

create or replace function public.outreach_batch_authorized(p_batch uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select status = 'authorized' from public.outreach_batches where id = p_batch), false);
$$;

-- Replaces the Phase III guard: adds batch rules; everything else is unchanged.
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
  batch_status text;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'outreach starts as a draft' using errcode = 'check_violation';
    end if;
    if new.batch_id is not null then
      select status into batch_status from public.outreach_batches where id = new.batch_id;
      if batch_status <> 'assembling' then
        raise exception 'messages join a batch only while it is being assembled' using errcode = 'check_violation';
      end if;
    end if;
    new.created_by := coalesce(new.created_by, auth.uid());
    return new;
  end if;

  if old.status in ('sent', 'cancelled') then
    raise exception 'this message is closed' using errcode = 'check_violation';
  end if;
  if new.batch_id is distinct from old.batch_id then
    if old.batch_id is not null
       and (select status from public.outreach_batches where id = old.batch_id) <> 'assembling' then
      raise exception 'a message leaves a batch only while it is being assembled' using errcode = 'check_violation';
    end if;
    if new.batch_id is not null
       and (select status from public.outreach_batches where id = new.batch_id) <> 'assembling' then
      raise exception 'messages join a batch only while it is being assembled' using errcode = 'check_violation';
    end if;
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
    if new.subject ~ '\{\{' or new.body ~ '\{\{' then
      raise exception 'resolve the sender placeholders before approving' using errcode = 'check_violation';
    end if;
    if new.batch_id is not null and new.body !~* '(rather not hear|unsubscribe|opt out|not write again)' then
      raise exception 'a message in a batch needs an opt-out line' using errcode = 'check_violation';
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
    if not (public.outreach_authorized()
            or (new.batch_id is not null and public.outreach_batch_authorized(new.batch_id))) then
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
  elsif new.status = 'draft' and old.status = 'approved' then
    raise exception 'outreach cannot move from approved to draft' using errcode = 'check_violation';
  elsif new.status is distinct from old.status then
    raise exception 'outreach cannot move from % to %', old.status, new.status using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create or replace function public.outreach_batches_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  total integer;
  unapproved integer;
  blocked text;
begin
  if tg_op = 'INSERT' then
    if new.status <> 'assembling' then
      raise exception 'a batch starts while being assembled' using errcode = 'check_violation';
    end if;
    new.authorized_by := null;
    new.authorized_at := null;
    new.message_count := null;
    return new;
  end if;

  if new.status is not distinct from old.status then
    if (new.name, new.purpose) is distinct from (old.name, old.purpose) and old.status in ('authorized', 'closed') then
      raise exception 'an authorized batch cannot be renamed' using errcode = 'check_violation';
    end if;
    if (new.authorized_by, new.authorized_at, new.message_count, new.authorization_note)
       is distinct from (old.authorized_by, old.authorized_at, old.message_count, old.authorization_note) then
      raise exception 'authorization is recorded only by authorizing the batch' using errcode = 'check_violation';
    end if;
    return new;
  end if;

  if not ((old.status = 'assembling' and new.status = 'ready')
       or (old.status = 'ready' and new.status in ('assembling', 'authorized'))
       or (old.status = 'authorized' and new.status = 'closed')
       or (old.status in ('assembling', 'ready') and new.status = 'closed')) then
    raise exception 'a batch cannot move from % to %', old.status, new.status using errcode = 'check_violation';
  end if;

  select count(*), count(*) filter (where m.status <> 'approved')
    into total, unapproved
  from public.outreach_messages m
  where m.batch_id = new.id and m.status <> 'cancelled';

  if new.status = 'ready' then
    if total = 0 then
      raise exception 'a batch needs at least one message' using errcode = 'check_violation';
    end if;
    if unapproved > 0 then
      raise exception '% message(s) still need a second person''s approval', unapproved using errcode = 'check_violation';
    end if;
  elsif new.status = 'authorized' then
    if not public.is_admin() then
      raise exception 'only the founder (an administrator) authorizes an outreach batch' using errcode = 'insufficient_privilege';
    end if;
    if coalesce(btrim(new.authorization_note), '') = '' then
      raise exception 'authorizing a batch needs a note of what is authorized' using errcode = 'check_violation';
    end if;
    if unapproved > 0 or total = 0 then
      raise exception 'every message in the batch must be approved first' using errcode = 'check_violation';
    end if;
    select string_agg(p.organization, ', ') into blocked
    from public.outreach_messages m
    join public.partnership_prospects p on p.id = m.prospect_id
    left join public.sender_identities s on s.id = m.sender_id
    where m.batch_id = new.id and m.status = 'approved'
      and (s.status is distinct from 'approved' or public.outreach_suppressed(m.prospect_id, m.recipient_email) is not null);
    if blocked is not null then
      raise exception 'not authorizable — sender revoked or recipient suppressed: %', blocked using errcode = 'check_violation';
    end if;
    new.authorized_by := auth.uid();
    new.authorized_at := now();
    new.message_count := total;
  end if;
  return new;
end;
$$;
create trigger outreach_batches_guard before insert or update on public.outreach_batches
  for each row execute function public.outreach_batches_guard();

-- Assigns an approved sender to every draft in a batch and resolves the
-- signature placeholders the drafts were prepared with.
create or replace function public.staff_assign_batch_sender(p_batch uuid, p_sender uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.sender_identities;
  n integer;
begin
  if not public.is_staff() then
    raise exception 'not permitted' using errcode = 'insufficient_privilege';
  end if;
  if (select status from public.outreach_batches where id = p_batch) is distinct from 'assembling' then
    raise exception 'a sender is assigned while the batch is being assembled' using errcode = 'check_violation';
  end if;
  select * into s from public.sender_identities where id = p_sender;
  if s.id is null or s.status <> 'approved' then
    raise exception 'choose an approved sender identity' using errcode = 'check_violation';
  end if;
  update public.outreach_messages m
  set sender_id = s.id,
      subject = replace(replace(m.subject, '{{sender_name}}', s.display_name), '{{sender_title}}', coalesce(s.title, 'Biluxr')),
      body = replace(replace(m.body, '{{sender_name}}', s.display_name), '{{sender_title}}', coalesce(s.title, 'Biluxr'))
  where m.batch_id = p_batch and m.status = 'draft';
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.staff_assign_batch_sender(uuid, uuid) from public, anon;
grant execute on function public.staff_assign_batch_sender(uuid, uuid) to authenticated;

alter table public.outreach_batches enable row level security;
create policy "staff read batches" on public.outreach_batches for select using (public.is_staff());
create policy "staff assemble batches" on public.outreach_batches for insert with check (public.is_staff());
create policy "staff move batches" on public.outreach_batches for update using (public.is_staff()) with check (public.is_staff());
grant select, insert, update on public.outreach_batches to authenticated;
