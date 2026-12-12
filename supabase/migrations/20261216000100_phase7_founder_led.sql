-- Phase VII: a founder-led route for ordinary informational introductions.
--
-- INERT UNTIL THE FOUNDER ADOPTS IT. Until a row in outreach_policy_decisions
-- adopts 'founder_led_v1', every rule from Phase VI stands unchanged: a second
-- person approves every message, the founder included.
--
-- Once adopted, the founder (an administrator) may approve a message they
-- drafted or imported themselves, one message at a time, only when:
--   * it is an introduction or a meeting request (never a follow-up or proposal);
--   * they signed in within the last 15 minutes (identity re-verified);
--   * they confirm the exact version (SHA-256 of subject and body) they read;
--   * they write a note saying what they authorize;
--   * the sender is approved and carries a postal address that is in the body;
--   * the body has an opt-out line, no placeholders, and the recipient is not
--     suppressed.
-- A founder-led message is recorded as sent only by the founder, with evidence
-- of the send (for example the sent-mail reference). Nothing is ever sent by
-- software. Agent-proposed text, follow-ups and anything not drafted by the
-- founder keep the second-person route. Withdrawing the policy stops
-- founder-led messages that are approved but not yet sent.

create table public.outreach_policy_decisions (
  id uuid primary key default gen_random_uuid(),
  policy text not null check (policy in ('founder_led_v1')),
  decision text not null check (decision in ('adopted', 'withdrawn')),
  note text not null check (char_length(btrim(note)) between 10 and 1000),
  decided_by uuid not null references public.profiles (id) on delete restrict,
  decided_at timestamptz not null default now()
);
create index outreach_policy_decisions_policy_idx on public.outreach_policy_decisions (policy, decided_at desc);
alter table public.outreach_policy_decisions enable row level security;
create policy outreach_policy_decisions_staff_read on public.outreach_policy_decisions
  for select using (public.is_staff());
-- No insert, update or delete policy: decisions are written only through
-- decide_outreach_policy and are never edited.

alter table public.outreach_messages
  add column approval_path text not null default 'second_person'
    check (approval_path in ('second_person', 'founder_led')),
  add column founder_version text check (founder_version is null or founder_version ~ '^[0-9a-f]{64}$'),
  add column founder_authorization_note text
    check (founder_authorization_note is null or char_length(founder_authorization_note) <= 1000),
  add column sent_evidence text
    check (sent_evidence is null or char_length(btrim(sent_evidence)) between 3 and 500);

create or replace function public.founder_led_policy_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select decision = 'adopted' from public.outreach_policy_decisions
    where policy = 'founder_led_v1'
    order by decided_at desc, id desc
    limit 1), false);
$$;

-- The signed-in session authenticated (password, magic link or OTP) within
-- the last p_minutes, read from the token's authentication-method claims.
create or replace function public.recently_authenticated(p_minutes integer)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((
    select max((e ->> 'timestamp')::bigint)
    from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) e
  ) >= extract(epoch from now()) - p_minutes * 60, false);
$$;

create or replace function public.outreach_version(p_subject text, p_body text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(pg_catalog.sha256(convert_to(p_subject || E'\n\n' || p_body, 'UTF8')), 'hex');
$$;

create or replace function public.decide_outreach_policy(p_decision text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'only the founder (an administrator) decides the outreach policy' using errcode = 'insufficient_privilege';
  end if;
  if p_decision not in ('adopted', 'withdrawn') then
    raise exception 'decide adopted or withdrawn' using errcode = 'check_violation';
  end if;
  if coalesce(char_length(btrim(p_note)), 0) < 10 then
    raise exception 'record what you decide, in a sentence' using errcode = 'check_violation';
  end if;
  if p_decision = 'adopted' and not public.recently_authenticated(15) then
    raise exception 'sign in again (within 15 minutes) to adopt the founder-led policy' using errcode = 'insufficient_privilege';
  end if;
  if (p_decision = 'adopted') = public.founder_led_policy_active() then
    raise exception 'the policy is already %', p_decision using errcode = 'check_violation';
  end if;
  insert into public.outreach_policy_decisions (policy, decision, note, decided_by)
  values ('founder_led_v1', p_decision, btrim(p_note), auth.uid());
end;
$$;
revoke all on function public.decide_outreach_policy(text, text) from public, anon;
grant execute on function public.decide_outreach_policy(text, text) to authenticated;

-- The founder approves one message they drafted, for the exact version read.
create or replace function public.founder_authorize_message(p_message uuid, p_version text, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'only the founder (an administrator) uses the founder-led route' using errcode = 'insufficient_privilege';
  end if;
  update public.outreach_messages
  set status = 'approved',
      approval_path = 'founder_led',
      founder_version = lower(btrim(p_version)),
      founder_authorization_note = btrim(p_note)
  where id = p_message and status = 'draft';
  if not found then
    raise exception 'only a draft can be authorized' using errcode = 'check_violation';
  end if;
end;
$$;
revoke all on function public.founder_authorize_message(uuid, text, text) from public, anon;
grant execute on function public.founder_authorize_message(uuid, text, text) to authenticated;

-- Replaces the Phase VI guard. Everything Phase VI enforced is unchanged; the
-- founder-led branch is added, and every rule of that branch is checked here,
-- in the trigger, so a direct table update cannot bypass the function.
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
  founder_led boolean;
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
    new.follow_up_authorized_by := null;
    new.follow_up_authorized_at := null;
    new.follow_up_authorization_note := null;
    new.approval_path := 'second_person';
    new.founder_version := null;
    new.founder_authorization_note := null;
    new.sent_evidence := null;
    return new;
  end if;

  if old.status in ('sent', 'cancelled') then
    raise exception 'this message is closed' using errcode = 'check_violation';
  end if;
  if (new.follow_up_authorized_by, new.follow_up_authorized_at, new.follow_up_authorization_note)
     is distinct from (old.follow_up_authorized_by, old.follow_up_authorized_at, old.follow_up_authorization_note)
     and coalesce(current_setting('biluxr.authorizing_follow_up', true), '') <> 'on' then
    raise exception 'a follow-up is authorized only through authorize_follow_up' using errcode = 'check_violation';
  end if;
  founder_led := new.approval_path = 'founder_led';
  -- The route and the founder's record change only at the moment of approval.
  if (new.approval_path, new.founder_version, new.founder_authorization_note)
     is distinct from (old.approval_path, old.founder_version, old.founder_authorization_note)
     and not (old.status = 'draft' and new.status = 'approved') then
    raise exception 'the approval route is recorded only when a draft is approved' using errcode = 'check_violation';
  end if;
  if new.sent_evidence is distinct from old.sent_evidence and not (old.status = 'approved' and new.status = 'sent') then
    raise exception 'evidence of sending is recorded with the send' using errcode = 'check_violation';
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
    if (new.batch_id is not null or founder_led)
       and new.body !~* '(rather not hear|unsubscribe|opt out|not write again)' then
      raise exception 'this message needs an opt-out line' using errcode = 'check_violation';
    end if;
    suppressed := public.outreach_suppressed(new.prospect_id, new.recipient_email);
    if suppressed is not null then
      raise exception 'this recipient is suppressed (%)', suppressed using errcode = 'check_violation';
    end if;
    if founder_led then
      if not public.founder_led_policy_active() then
        raise exception 'the founder-led policy has not been adopted; a second person approves outreach' using errcode = 'insufficient_privilege';
      end if;
      if not public.is_admin() then
        raise exception 'only the founder uses the founder-led route' using errcode = 'insufficient_privilege';
      end if;
      if old.created_by is distinct from auth.uid() then
        raise exception 'the founder-led route covers only messages the founder drafted or imported' using errcode = 'insufficient_privilege';
      end if;
      if new.purpose not in ('introduction', 'meeting_request') then
        raise exception 'the founder-led route covers introductions and meeting requests only' using errcode = 'check_violation';
      end if;
      if not public.recently_authenticated(15) then
        raise exception 'sign in again (within 15 minutes) to authorize as the founder' using errcode = 'insufficient_privilege';
      end if;
      if coalesce(char_length(btrim(new.founder_authorization_note)), 0) < 3 then
        raise exception 'say what you authorize' using errcode = 'check_violation';
      end if;
      if new.founder_version is distinct from public.outreach_version(new.subject, new.body) then
        raise exception 'the message changed since you read it; read the current version' using errcode = 'check_violation';
      end if;
      if sender.postal_address is null or position(btrim(sender.postal_address) in new.body) = 0 then
        raise exception 'the sender''s postal address must appear in the message' using errcode = 'check_violation';
      end if;
    elsif old.created_by is not distinct from auth.uid() then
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
    if founder_led then
      if not public.founder_led_policy_active() then
        raise exception 'the founder-led policy was withdrawn; this message needs a second person' using errcode = 'check_violation';
      end if;
      if new.approved_by is distinct from auth.uid() then
        raise exception 'the founder who authorized it records it as sent' using errcode = 'insufficient_privilege';
      end if;
      if coalesce(char_length(btrim(new.sent_evidence)), 0) < 3 then
        raise exception 'record evidence of the send (for example the sent-mail reference)' using errcode = 'check_violation';
      end if;
    elsif new.purpose = 'follow_up' then
      if new.follow_up_authorized_at is null then
        raise exception 'the founder has not authorized this follow-up' using errcode = 'check_violation';
      end if;
    elsif not (public.outreach_authorized()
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
