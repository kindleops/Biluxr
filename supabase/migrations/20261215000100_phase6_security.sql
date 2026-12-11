-- Phase VI security corrections.
--
-- 1. AI budget: reservations and settlements are made by the server (service
--    role) on behalf of a verified person. Previously any signed-in member
--    could call reserve_ai_budget directly and hold the month's budget (a
--    denial of service for every AI feature), or settle a server-made
--    reservation at zero cost before the server did (a cap bypass).
--    Abandoned reservations expire after 15 minutes and keep counting at
--    their worst case, because the provider may still have billed them.
-- 2. Outreach: the drafter of a message never approves it, administrators
--    included; a follow-up needs its own founder authorization.

-- ── 1. AI budget ──────────────────────────────────────────────────────────

alter table public.ai_usage drop constraint ai_usage_outcome_check;
alter table public.ai_usage
  add constraint ai_usage_outcome_check
  check (outcome in ('ok', 'error', 'refused_budget', 'refused_rate', 'reserved', 'expired'));

drop function if exists public.reserve_ai_budget(text, text, bigint);
drop function if exists public.settle_ai_usage(bigint, text, integer, integer, bigint, text);

create or replace function public.reserve_ai_budget(
  p_actor uuid, p_feature text, p_model text, p_worst_micros bigint
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  spent bigint;
  cap bigint;
  recent integer;
  rid bigint;
begin
  if p_actor is null or not exists (select 1 from public.profiles where id = p_actor) then
    raise exception 'a known person is required';
  end if;
  if p_worst_micros is null or p_worst_micros <= 0 then
    raise exception 'worst-case cost required';
  end if;
  -- Serialise every reservation: the next caller sees this one's row.
  perform pg_advisory_xact_lock(hashtext('biluxr.ai_budget'));

  -- A reservation never settled (the server stopped mid-call) closes here.
  -- It keeps its worst-case cost: the provider may have billed it.
  update public.ai_usage
     set outcome = 'expired', settled_at = now()
   where outcome = 'reserved' and at < now() - interval '15 minutes';

  select count(*) into recent from public.ai_usage
   where actor_id = p_actor and outcome <> 'refused_rate' and at > now() - interval '1 hour';
  if recent >= 60 or p_worst_micros > 2000000 then
    insert into public.ai_usage (feature, model, input_tokens, output_tokens, cost_micros, outcome, actor_id)
    values (left(p_feature, 60), left(p_model, 80), 0, 0, 0, 'refused_rate', p_actor);
    return null;
  end if;

  select s.spent_micros, s.cap_micros into spent, cap from public.ai_budget_status() s;
  if spent + p_worst_micros > cap then
    insert into public.ai_usage (feature, model, input_tokens, output_tokens, cost_micros, outcome, actor_id)
    values (left(p_feature, 60), left(p_model, 80), 0, 0, 0, 'refused_budget', p_actor);
    return null;
  end if;

  insert into public.ai_usage (feature, model, input_tokens, output_tokens, cost_micros, outcome, actor_id, reserved_micros)
  values (left(p_feature, 60), left(p_model, 80), 0, 0, p_worst_micros, 'reserved', p_actor, p_worst_micros)
  returning id into rid;
  return rid;
end;
$$;

-- Replace an open reservation with what the call actually cost, once.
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
   where id = p_id and outcome = 'reserved';
  if not found then
    raise exception 'no open reservation';
  end if;
end;
$$;

revoke all on function public.reserve_ai_budget(uuid, text, text, bigint) from public, anon, authenticated;
revoke all on function public.settle_ai_usage(bigint, text, integer, integer, bigint, text) from public, anon, authenticated;
grant execute on function public.reserve_ai_budget(uuid, text, text, bigint) to service_role;
grant execute on function public.settle_ai_usage(bigint, text, integer, integer, bigint, text) to service_role;

-- ── 2. Outreach approvals and follow-up authorization ─────────────────────

alter table public.outreach_messages
  add column follow_up_authorized_by uuid references public.profiles (id) on delete set null,
  add column follow_up_authorized_at timestamptz,
  add column follow_up_authorization_note text
    check (follow_up_authorization_note is null or char_length(follow_up_authorization_note) <= 1000);

-- Replaces the Phase IV guard. Two changes:
--  1. No administrator exemption: the person who drafted a message never approves it.
--  2. A follow-up is recorded as sent only after the founder authorizes that follow-up.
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
    new.follow_up_authorized_by := null;
    new.follow_up_authorized_at := null;
    new.follow_up_authorization_note := null;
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
    if old.created_by is not distinct from auth.uid() then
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
    if new.purpose = 'follow_up' then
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



-- The founder authorizes one approved follow-up, with a note. Sending it is
-- still a separate step, recorded by a person.
create or replace function public.authorize_follow_up(p_message uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.outreach_messages;
begin
  if not public.is_admin() then
    raise exception 'only the founder (an administrator) authorizes a follow-up' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(btrim(p_note), '') = '' then
    raise exception 'authorizing a follow-up needs a note of what is authorized' using errcode = 'check_violation';
  end if;
  select * into m from public.outreach_messages where id = p_message for update;
  if m.id is null then
    raise exception 'message not found' using errcode = 'no_data_found';
  end if;
  if m.purpose <> 'follow_up' then
    raise exception 'only a follow-up is authorized this way' using errcode = 'check_violation';
  end if;
  if m.status <> 'approved' then
    raise exception 'a second person approves the follow-up first' using errcode = 'check_violation';
  end if;
  if m.follow_up_authorized_at is not null then
    raise exception 'this follow-up is already authorized' using errcode = 'check_violation';
  end if;
  perform set_config('biluxr.authorizing_follow_up', 'on', true);
  update public.outreach_messages
     set follow_up_authorized_by = auth.uid(),
         follow_up_authorized_at = now(),
         follow_up_authorization_note = left(btrim(p_note), 1000)
   where id = p_message;
  perform set_config('biluxr.authorizing_follow_up', 'off', true);
end;
$$;
revoke all on function public.authorize_follow_up(uuid, text) from public, anon;
grant execute on function public.authorize_follow_up(uuid, text) to authenticated;
