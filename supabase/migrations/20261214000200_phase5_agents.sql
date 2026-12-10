-- Phase V: the agent boundary for the lean commercial workforce.
--
-- 1. One new read tool, `outreach.status`: per relationship, how many
--    messages are drafted, approved and sent, when the last was sent and
--    when a follow-up is due. It lets an agent monitor unresolved
--    opportunities and track outcomes without seeing a recipient address,
--    a message body, a member or any money.
-- 2. An agent's calls are serialised with a transaction-level lock, so
--    simultaneous requests cannot overrun its hourly limit.
--
-- Agents stay disabled (`agents_enabled` is false) until the founder turns
-- them on; nothing here enables anything.

create or replace function public.agent_tool_level(p_tool text)
returns text language sql immutable as $$
  select case p_tool
    when 'opportunities.summary' then 'read'
    when 'outreach.status' then 'read'
    when 'relationship.propose_next_step' then 'propose'
    else null
  end
$$;

create or replace function public.agent_call(p_token text, p_tool text, p_args jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  t public.agent_tokens;
  a public.agent_identities;
  level text := public.agent_tool_level(p_tool);
  result jsonb;
  pid uuid;
  proposal text;
  action_id uuid;
begin
  if coalesce((select value = 'true'::jsonb from public.app_settings where key = 'agents_enabled'), false) is not true then
    insert into public.agent_audit (agent_id, tool, outcome) values (null, left(p_tool, 80), 'disabled');
    return jsonb_build_object('ok', false, 'error', 'Agents are disabled.');
  end if;

  select * into t from public.agent_tokens
   where token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
  if t.id is null or t.revoked_at is not null or t.expires_at <= now() then
    insert into public.agent_audit (agent_id, tool, outcome) values (t.agent_id, left(p_tool, 80), 'invalid_token');
    return jsonb_build_object('ok', false, 'error', 'Invalid or expired token.');
  end if;
  select * into a from public.agent_identities where id = t.agent_id;
  if a.status <> 'active' then
    insert into public.agent_audit (agent_id, tool, outcome) values (a.id, left(p_tool, 80), 'agent_' || a.status);
    return jsonb_build_object('ok', false, 'error', 'This agent is ' || a.status || '.');
  end if;
  -- Serialise this agent's calls so simultaneous requests cannot overrun its limit.
  perform pg_advisory_xact_lock(hashtext('biluxr.agent:' || a.id::text));
  if (select count(*) from public.agent_audit where agent_id = a.id and at > now() - interval '1 hour') >= a.rate_limit_per_hour then
    insert into public.agent_audit (agent_id, tool, outcome) values (a.id, left(p_tool, 80), 'rate_limited');
    return jsonb_build_object('ok', false, 'error', 'Rate limit reached.');
  end if;
  if level is null or not (p_tool = any (a.scopes))
     or (level = 'propose' and a.permission_level <> 'propose') then
    insert into public.agent_audit (agent_id, tool, outcome) values (a.id, left(p_tool, 80), 'forbidden');
    return jsonb_build_object('ok', false, 'error', 'This agent may not use that tool.');
  end if;

  if p_tool = 'opportunities.summary' then
    -- Portfolio facts only: no contact details, notes, members or money.
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', p.id, 'organization', p.organization, 'stage', p.stage, 'kind', p.kind,
             'tier', p.tier, 'division', p.division, 'priority', p.priority,
             'research_ref', p.research_ref) order by p.priority, p.organization), '[]'::jsonb)
      into result
      from (select * from public.partnership_prospects
             where (p_args->>'division' is null or division = p_args->>'division')
             order by priority, organization limit 200) p;
  elsif p_tool = 'outreach.status' then
    -- Outcomes per relationship: message counts by status, last sent and the
    -- next follow-up. No recipients, bodies, notes, members or money.
    select coalesce(jsonb_agg(jsonb_build_object(
             'prospect_id', p.id, 'organization', p.organization, 'stage', p.stage,
             'drafts', p.drafts, 'approved', p.approved, 'sent', p.sent,
             'last_sent_at', p.last_sent_at, 'follow_up_due', p.follow_up_due)
             order by p.follow_up_due nulls last, p.organization), '[]'::jsonb)
      into result
      from (select pp.id, pp.organization, pp.stage,
                   count(*) filter (where m.status = 'draft') as drafts,
                   count(*) filter (where m.status = 'approved') as approved,
                   count(*) filter (where m.status = 'sent') as sent,
                   max(m.sent_at) as last_sent_at,
                   min(m.follow_up_due) filter (where m.status = 'sent') as follow_up_due
              from public.partnership_prospects pp
              join public.outreach_messages m on m.prospect_id = pp.id
             group by pp.id, pp.organization, pp.stage
             order by pp.organization
             limit 200) p;
  elsif p_tool = 'relationship.propose_next_step' then
    begin
      pid := (p_args->>'prospect_id')::uuid;
    exception when others then
      pid := null;
    end;
    proposal := btrim(coalesce(p_args->>'next_step', ''));
    if pid is null or not exists (select 1 from public.partnership_prospects where id = pid)
       or char_length(proposal) not between 3 and 500 then
      insert into public.agent_audit (agent_id, tool, outcome) values (a.id, p_tool, 'invalid_request');
      return jsonb_build_object('ok', false, 'error', 'prospect_id and a next_step of 3–500 characters are required.');
    end if;
    insert into public.agent_actions (agent_id, tool, prospect_id, proposal)
    values (a.id, p_tool, pid, proposal) returning id into action_id;
    result := jsonb_build_object('action_id', action_id, 'status', 'pending',
      'note', 'A person must approve this before anything changes.');
  end if;

  insert into public.agent_audit (agent_id, tool, outcome) values (a.id, p_tool, 'ok');
  return jsonb_build_object('ok', true, 'data', result);
end $$;
