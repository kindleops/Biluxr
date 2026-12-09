-- Phase III-F: the agent workforce boundary.
--
-- Agents are software clients with their own identity, never a staff login.
-- Each holds a scoped, expiring token (only its SHA-256 is stored) and a
-- permission level: "read" tools return non-personal portfolio data; "propose"
-- tools create an action that a person must approve before anything changes.
-- No tool reads member, contact or financial records. Every call is audited
-- and rate-limited. The whole workforce is off until an administrator turns
-- it on (app_settings.agents_enabled), and any identity or token can be
-- revoked at once.

insert into public.app_settings (key, value, description) values
  ('agents_enabled', 'false', 'Emergency control: when false, every agent call is refused.')
on conflict (key) do nothing;

create table public.agent_identities (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80),
  purpose text not null check (char_length(purpose) between 5 and 500),
  permission_level text not null default 'read' check (permission_level in ('read', 'propose')),
  scopes text[] not null default '{}',
  status text not null default 'active' check (status in ('active', 'suspended', 'revoked')),
  rate_limit_per_hour integer not null default 120 check (rate_limit_per_hour between 1 and 5000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_reason text,
  check (status <> 'revoked' or (revoked_at is not null and revoked_reason is not null))
);

create table public.agent_tokens (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_identities (id) on delete cascade,
  token_hash text not null unique,
  prefix text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  check (expires_at > created_at and expires_at <= created_at + interval '90 days')
);

create table public.agent_actions (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_identities (id) on delete cascade,
  tool text not null,
  prospect_id uuid references public.partnership_prospects (id) on delete cascade,
  proposal text not null check (char_length(proposal) between 3 and 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_by uuid references public.profiles (id) on delete set null,
  decided_at timestamptz,
  decision_note text
);
create index agent_actions_pending on public.agent_actions (created_at) where status = 'pending';

create table public.agent_audit (
  id bigserial primary key,
  agent_id uuid references public.agent_identities (id) on delete set null,
  tool text,
  outcome text not null,
  at timestamptz not null default now()
);
create index agent_audit_agent_at on public.agent_audit (agent_id, at desc);

-- The tool registry, in one place. Mirrored by AGENT_TOOLS in
-- src/lib/agents/tools.ts (a unit test keeps them identical).
create or replace function public.agent_tool_level(p_tool text)
returns text language sql immutable as $$
  select case p_tool
    when 'opportunities.summary' then 'read'
    when 'relationship.propose_next_step' then 'propose'
    else null
  end
$$;

-- Admin: issue a token. The raw token is returned once and never stored.
create or replace function public.admin_issue_agent_token(p_agent uuid, p_days integer default 30)
returns text language plpgsql security definer set search_path = public as $$
declare
  raw text;
begin
  if not public.is_admin() then
    raise exception 'Only an administrator can issue agent tokens.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.agent_identities where id = p_agent and status = 'active') then
    raise exception 'That agent is not active.' using errcode = 'P0001';
  end if;
  if p_days is null or p_days < 1 or p_days > 90 then
    raise exception 'Tokens last between 1 and 90 days.' using errcode = '22023';
  end if;
  raw := 'bxa_' || encode(public.gen_random_bytes_compat(), 'hex');
  insert into public.agent_tokens (agent_id, token_hash, prefix, created_by, expires_at)
  values (p_agent, encode(sha256(convert_to(raw, 'UTF8')), 'hex'), substr(raw, 1, 10), auth.uid(),
          now() + make_interval(days => p_days));
  return raw;
end $$;

-- The only door an agent has. Callable without a session; the token is the
-- credential. Returns {ok, data} or {ok:false, error}; never raises, so every
-- attempt is audited.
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

-- Staff decide an agent's proposal; approval applies it.
create or replace function public.staff_decide_agent_action(p_action uuid, p_decision text, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  act public.agent_actions;
begin
  if not public.is_staff() then
    raise exception 'Only staff decide agent proposals.' using errcode = '42501';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decide approved or rejected.' using errcode = '22023';
  end if;
  select * into act from public.agent_actions where id = p_action for update;
  if act.id is null then
    raise exception 'Unknown proposal.' using errcode = 'P0001';
  end if;
  if act.status <> 'pending' then
    raise exception 'This proposal has already been decided.' using errcode = 'P0001';
  end if;
  update public.agent_actions
     set status = p_decision, decided_by = auth.uid(), decided_at = now(), decision_note = nullif(btrim(p_note), '')
   where id = p_action;
  if p_decision = 'approved' and act.tool = 'relationship.propose_next_step' then
    update public.partnership_prospects set next_step = act.proposal where id = act.prospect_id;
  end if;
end $$;

-- Identities: a revoked identity stays revoked; revoking one revokes its tokens.
create or replace function public.agent_identities_before_update()
returns trigger language plpgsql as $$
begin
  if old.status = 'revoked' and new.status <> 'revoked' then
    raise exception 'A revoked agent cannot be reinstated; create a new identity.' using errcode = 'P0001';
  end if;
  if new.status = 'revoked' and old.status <> 'revoked' then
    new.revoked_at := coalesce(new.revoked_at, now());
    if new.revoked_reason is null or btrim(new.revoked_reason) = '' then
      raise exception 'Revoking an agent needs a reason.' using errcode = 'P0001';
    end if;
    update public.agent_tokens set revoked_at = now() where agent_id = new.id and revoked_at is null;
  end if;
  if exists (select 1 from unnest(new.scopes) s where public.agent_tool_level(s) is null) then
    raise exception 'Unknown tool in scopes.' using errcode = '22023';
  end if;
  return new;
end $$;
create trigger agent_identities_before_update before insert or update on public.agent_identities
  for each row execute function public.agent_identities_before_update();

alter table public.agent_identities enable row level security;
alter table public.agent_tokens enable row level security;
alter table public.agent_actions enable row level security;
alter table public.agent_audit enable row level security;

create policy agent_identities_read on public.agent_identities for select using (public.is_staff());
create policy agent_identities_admin on public.agent_identities for all using (public.is_admin()) with check (public.is_admin());
create policy agent_tokens_admin on public.agent_tokens for all using (public.is_admin()) with check (public.is_admin());
create policy agent_actions_read on public.agent_actions for select using (public.is_staff());
create policy agent_audit_read on public.agent_audit for select using (public.is_staff());

grant select, insert, update on public.agent_identities to authenticated;
grant select, update on public.agent_tokens to authenticated;
grant select on public.agent_actions, public.agent_audit to authenticated;

revoke execute on function public.admin_issue_agent_token(uuid, integer) from public, anon;
revoke execute on function public.staff_decide_agent_action(uuid, text, text) from public, anon;
revoke execute on function public.agent_call(text, text, jsonb) from public;
grant execute on function public.admin_issue_agent_token(uuid, integer), public.staff_decide_agent_action(uuid, text, text) to authenticated;
grant execute on function public.agent_call(text, text, jsonb) to anon, authenticated;
