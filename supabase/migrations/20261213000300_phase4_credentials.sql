-- Phase IV: one-time credential codes.
--
-- A card serial says only whether a credential is current; it does not prove
-- that the person presenting it is the member, and it never unlocks a benefit.
-- To have a benefit honoured, the member issues a short-lived, single-use code
-- from the app (that act is their consent). A signed-in partner redeems it and
-- learns only: is this a current member, which designation, and — if the code
-- was issued for that partner's benefit — which benefit applies. A name is
-- shared only when the member chose to share it for that code.

create table public.credential_codes (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id) on delete cascade,
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  benefit_id uuid references public.member_benefits (id) on delete set null,
  provider_id uuid references public.providers (id) on delete set null,
  share_name boolean not null default false,
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by_provider uuid references public.providers (id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at <= created_at + interval '15 minutes')
);
create index credential_codes_member_idx on public.credential_codes (member_id, created_at desc);

create table public.credential_verifications (
  id bigint generated always as identity primary key,
  code_id uuid references public.credential_codes (id) on delete set null,
  provider_id uuid references public.providers (id) on delete set null,
  actor_id uuid references public.profiles (id) on delete set null,
  outcome text not null check (outcome in ('valid', 'expired', 'used', 'revoked', 'not_found', 'wrong_partner', 'inactive', 'rate_limited')),
  at timestamptz not null default now()
);
create index credential_verifications_provider_idx on public.credential_verifications (provider_id, at desc);

-- Issued from the member app. Returns the code once; only its hash is kept.
create or replace function public.member_issue_credential_code(
  p_benefit uuid default null,
  p_share_name boolean default false
)
returns table (code text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  raw text;
  live integer;
  prov uuid;
  exp timestamptz := now() + interval '10 minutes';
begin
  if not exists (select 1 from public.memberships m where m.member_id = auth.uid() and m.status = 'active') then
    raise exception 'an active membership is needed' using errcode = 'insufficient_privilege';
  end if;
  select count(*) into live from public.credential_codes c
    where c.member_id = auth.uid() and c.used_at is null and c.revoked_at is null and c.expires_at > now();
  if live >= 3 then
    raise exception 'you already have three codes waiting; use or cancel one first' using errcode = 'check_violation';
  end if;
  if p_benefit is not null then
    if not exists (select 1 from public.my_benefits() b where b.id = p_benefit) then
      raise exception 'that benefit is not available to you' using errcode = 'check_violation';
    end if;
    select pp.provider_id into prov
      from public.member_benefits b join public.partnership_prospects pp on pp.id = b.prospect_id
      where b.id = p_benefit;
  end if;
  -- 40 random bits as 10 hex characters, grouped for reading aloud.
  raw := upper(substr(encode(public.gen_random_bytes_compat(), 'hex'), 1, 10));
  raw := 'BXV-' || substr(raw, 1, 5) || '-' || substr(raw, 6, 5);
  insert into public.credential_codes (member_id, code_hash, benefit_id, provider_id, share_name, expires_at)
  values (auth.uid(), encode(sha256(convert_to(raw, 'UTF8')), 'hex'), p_benefit, prov, p_share_name, exp);
  return query select raw, exp;
end;
$$;

create or replace function public.member_revoke_credential_code(p_code_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.credential_codes set revoked_at = now()
  where id = p_code_id and member_id = auth.uid() and used_at is null and revoked_at is null;
$$;

-- Redeemed by a signed-in partner. Single use; every attempt is recorded; a
-- partner is limited to 30 attempts an hour, which makes guessing hopeless.
create or replace function public.partner_redeem_credential_code(p_code text)
returns table (valid boolean, outcome text, designation text, member_since integer,
               benefit_title text, benefit_restrictions text, member_name text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  mine uuid := public.my_provider_id();
  c public.credential_codes;
  attempts integer;
  result text;
  m record;
  b_title text;
  b_restrictions text;
  person text;
begin
  if mine is null then
    raise exception 'only a signed-in partner can redeem a code' using errcode = 'insufficient_privilege';
  end if;
  select count(*) into attempts from public.credential_verifications v
    where v.provider_id = mine and v.at > now() - interval '1 hour';
  if attempts >= 30 then
    insert into public.credential_verifications (provider_id, actor_id, outcome) values (mine, auth.uid(), 'rate_limited');
    return query select false, 'rate_limited'::text, null::text, null::integer, null::text, null::text, null::text;
    return;
  end if;

  select * into c from public.credential_codes
    where code_hash = encode(sha256(convert_to(upper(btrim(coalesce(p_code, ''))), 'UTF8')), 'hex')
    for update;

  if c.id is null then result := 'not_found';
  elsif c.revoked_at is not null then result := 'revoked';
  elsif c.used_at is not null then result := 'used';
  elsif c.expires_at <= now() then result := 'expired';
  elsif c.provider_id is not null and c.provider_id <> mine then result := 'wrong_partner';
  else
    select ms.is_founding, ms.started_at, ms.status into m
      from public.memberships ms where ms.member_id = c.member_id;
    if m.status is distinct from 'active' then result := 'inactive'; else result := 'valid'; end if;
  end if;

  insert into public.credential_verifications (code_id, provider_id, actor_id, outcome)
  values (c.id, mine, auth.uid(), result);

  if result <> 'valid' then
    return query select false, result, null::text, null::integer, null::text, null::text, null::text;
    return;
  end if;

  update public.credential_codes set used_at = now(), used_by_provider = mine where id = c.id;
  if c.benefit_id is not null then
    select mb.title, mb.restrictions into b_title, b_restrictions from public.member_benefits mb where mb.id = c.benefit_id;
  end if;
  if c.share_name then
    -- First name and last initial only.
    select btrim(coalesce(nullif(p.preferred_name, ''), split_part(p.full_name, ' ', 1)) || ' ' ||
           left(split_part(p.full_name, ' ', 2), 1))
      into person from public.profiles p where p.id = c.member_id;
  end if;
  return query select true, 'valid'::text,
    case when m.is_founding then 'Founding member' else 'Member' end,
    extract(year from m.started_at)::integer,
    b_title, b_restrictions, person;
end;
$$;

alter table public.credential_codes enable row level security;
alter table public.credential_verifications enable row level security;
create policy "members see their codes" on public.credential_codes for select using (member_id = auth.uid());
create policy "staff see codes" on public.credential_codes for select using (public.is_staff());
create policy "members see verifications of their codes" on public.credential_verifications for select using (
  exists (select 1 from public.credential_codes c where c.id = code_id and c.member_id = auth.uid())
);
create policy "staff see verifications" on public.credential_verifications for select using (public.is_staff());
create policy "partners see their verifications" on public.credential_verifications for select using (provider_id = public.my_provider_id());
-- code_hash is never needed by a client, so it is left out of the grant.
grant select (id, member_id, benefit_id, provider_id, share_name, expires_at, used_at, used_by_provider, revoked_at, created_at)
  on public.credential_codes to authenticated;
grant select on public.credential_verifications to authenticated;

-- Policies below call my_provider_id(); it only ever reveals the caller's own partner.
grant execute on function public.my_provider_id() to authenticated;
revoke all on function public.member_issue_credential_code(uuid, boolean) from public, anon;
revoke all on function public.member_revoke_credential_code(uuid) from public, anon;
revoke all on function public.partner_redeem_credential_code(text) from public, anon;
grant execute on function public.member_issue_credential_code(uuid, boolean) to authenticated;
grant execute on function public.member_revoke_credential_code(uuid) to authenticated;
grant execute on function public.partner_redeem_credential_code(text) to authenticated;
