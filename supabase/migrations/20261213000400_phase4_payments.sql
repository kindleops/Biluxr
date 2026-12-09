-- Phase IV: payments, in test mode only until a founder authorizes live mode.
--
-- Biluxr never sees card numbers: a member pays on the processor's hosted
-- checkout and the processor tells us, by a signed webhook, what happened. An
-- invoice is marked paid only by that webhook (or by an administrator with a
-- bank reference). Live mode is refused until `payments_live_authorized` is
-- set, which needs the business, contract and regulatory steps on the
-- Activation Desk to be done first.
--
-- Merchant of record: Biluxr collects only its own fees (initiation, annual,
-- service fees). Supplier costs (hotel, aircraft, villa) are paid by the
-- member to the supplier or to the host agency, which is merchant of record;
-- Biluxr's share of those arrives as a commission, recorded separately below.

create or replace function public.payments_live_authorized()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select (value #>> '{}')::boolean from public.app_settings where key = 'payments_live_authorized'), false);
$$;

create table public.membership_invoices (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles (id) on delete restrict,
  kind text not null check (kind in ('initiation', 'annual', 'service_fee')),
  description text not null check (char_length(description) between 3 and 300),
  request_id uuid references public.requests (id) on delete set null,
  amount_minor bigint not null check (amount_minor > 0),
  currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'draft' check (status in ('draft', 'open', 'paid', 'partially_refunded', 'refunded', 'void')),
  processor text not null default 'stripe' check (processor in ('stripe', 'bank_transfer')),
  processor_mode text not null default 'test' check (processor_mode in ('test', 'live')),
  checkout_session_id text check (checkout_session_id is null or char_length(checkout_session_id) <= 200),
  payment_reference text check (payment_reference is null or char_length(payment_reference) <= 200),
  refunded_minor bigint not null default 0 check (refunded_minor >= 0),
  due_on date,
  issued_at timestamptz,
  paid_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (refunded_minor <= amount_minor),
  check (kind <> 'service_fee' or request_id is not null)
);
create index membership_invoices_member_idx on public.membership_invoices (member_id, created_at desc);
create unique index membership_invoices_checkout_idx on public.membership_invoices (checkout_session_id) where checkout_session_id is not null;
create trigger membership_invoices_touch before update on public.membership_invoices
  for each row execute function public.touch_updated_at();

-- Runs as the caller (not security definer) so is_trusted_context() tells the
-- processor's webhook apart from a signed-in person.
create or replace function public.membership_invoices_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  trusted boolean := public.is_trusted_context();
begin
  if not (trusted or public.is_staff()) then
    raise exception 'only the Biluxr team issues invoices' using errcode = 'insufficient_privilege';
  end if;
  if new.processor_mode = 'live' and not public.payments_live_authorized() then
    raise exception 'live payments are not authorized yet; invoices stay in test mode' using errcode = 'check_violation';
  end if;

  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'open') then
      raise exception 'a new invoice starts as a draft or open' using errcode = 'check_violation';
    end if;
    if new.status = 'open' then new.issued_at := coalesce(new.issued_at, now()); end if;
    new.paid_at := null;
    new.payment_reference := null;
    new.refunded_minor := 0;
    return new;
  end if;

  if new.member_id <> old.member_id or new.kind <> old.kind or new.processor_mode <> old.processor_mode then
    raise exception 'member, kind and mode are fixed once an invoice exists' using errcode = 'check_violation';
  end if;
  if old.status <> 'draft' and (new.amount_minor <> old.amount_minor or new.currency <> old.currency) then
    raise exception 'the amount is fixed once an invoice is issued' using errcode = 'check_violation';
  end if;

  if new.status is distinct from old.status then
    if not (
      (old.status = 'draft' and new.status in ('open', 'void')) or
      (old.status = 'open' and new.status in ('paid', 'void')) or
      (old.status = 'paid' and new.status in ('partially_refunded', 'refunded')) or
      (old.status = 'partially_refunded' and new.status = 'refunded')
    ) then
      raise exception 'an invoice cannot move from % to %', old.status, new.status using errcode = 'check_violation';
    end if;
    if new.status = 'open' then new.issued_at := now(); end if;
    if new.status = 'paid' then
      -- Card payments are confirmed by the processor's webhook only. An
      -- administrator may record a bank transfer with its reference.
      if not (trusted or (public.is_admin() and new.processor = 'bank_transfer')) then
        raise exception 'a card payment is confirmed only by the processor' using errcode = 'insufficient_privilege';
      end if;
      if new.payment_reference is null then
        raise exception 'a paid invoice needs the payment reference' using errcode = 'check_violation';
      end if;
      new.paid_at := now();
    end if;
    if new.status in ('partially_refunded', 'refunded') then
      if not (trusted or public.is_admin()) then
        raise exception 'refunds are recorded by an administrator or the processor' using errcode = 'insufficient_privilege';
      end if;
      if new.status = 'refunded' then new.refunded_minor := new.amount_minor; end if;
      if new.status = 'partially_refunded' and (new.refunded_minor <= 0 or new.refunded_minor >= new.amount_minor) then
        raise exception 'a partial refund is more than nothing and less than the whole' using errcode = 'check_violation';
      end if;
    end if;
    if new.status = 'void' and not public.is_admin() and not trusted then
      raise exception 'only an administrator voids an invoice' using errcode = 'insufficient_privilege';
    end if;
  elsif new.payment_reference is distinct from old.payment_reference or new.paid_at is distinct from old.paid_at
        or new.refunded_minor is distinct from old.refunded_minor then
    raise exception 'payment details change only with the invoice status' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
create trigger membership_invoices_guard before insert or update on public.membership_invoices
  for each row execute function public.membership_invoices_guard();

-- Every webhook delivery, once. The unique event id makes processing idempotent.
create table public.payment_events (
  id bigint generated always as identity primary key,
  processor text not null check (processor in ('stripe')),
  event_id text not null,
  type text not null check (char_length(type) <= 120),
  mode text not null check (mode in ('test', 'live')),
  invoice_id uuid references public.membership_invoices (id) on delete set null,
  amount_minor bigint,
  currency char(3),
  outcome text not null check (outcome in ('applied', 'ignored', 'mismatch', 'duplicate')),
  received_at timestamptz not null default now(),
  unique (processor, event_id)
);

-- Called by the webhook route with the service role, after it has verified
-- the processor's signature. Applies a completed checkout to its invoice only
-- when the amount, currency and mode all match.
create or replace function public.apply_payment_event(
  p_processor text, p_event_id text, p_type text, p_mode text,
  p_invoice uuid, p_amount_minor bigint, p_currency text, p_reference text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv public.membership_invoices;
  result text;
begin
  if not public.is_trusted_context() then
    raise exception 'payment events come from the processor only' using errcode = 'insufficient_privilege';
  end if;
  if exists (select 1 from public.payment_events where processor = p_processor and event_id = p_event_id) then
    return 'duplicate';
  end if;
  select * into inv from public.membership_invoices where id = p_invoice for update;
  if p_type <> 'checkout.session.completed' or inv.id is null then
    result := 'ignored';
  elsif inv.status <> 'open' or inv.processor_mode <> p_mode or inv.amount_minor <> p_amount_minor
        or inv.currency <> upper(p_currency) then
    result := 'mismatch';
  else
    update public.membership_invoices
      set status = 'paid', payment_reference = p_reference
      where id = inv.id;
    result := 'applied';
  end if;
  insert into public.payment_events (processor, event_id, type, mode, invoice_id, amount_minor, currency, outcome)
  values (p_processor, p_event_id, p_type, p_mode, inv.id, p_amount_minor, upper(p_currency), result);
  return result;
end;
$$;

-- Supplier commissions: what a supplier or host agency owes Biluxr for a
-- fulfilled request. Expected is a forecast; received needs a reference.
create table public.supplier_commissions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.requests (id) on delete set null,
  prospect_id uuid references public.partnership_prospects (id) on delete set null,
  payer text not null check (char_length(payer) between 2 and 200),
  basis text not null check (char_length(basis) between 3 and 300),
  expected_minor bigint not null check (expected_minor >= 0),
  received_minor bigint check (received_minor is null or received_minor >= 0),
  currency char(3) not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  status text not null default 'expected' check (status in ('expected', 'invoiced', 'received', 'disputed', 'written_off')),
  reference text check (reference is null or char_length(reference) <= 200),
  received_on date,
  note text check (note is null or char_length(note) <= 1000),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'received' or (reference is not null and received_minor is not null and received_on is not null))
);
create trigger supplier_commissions_touch before update on public.supplier_commissions
  for each row execute function public.touch_updated_at();

-- Reconciliation in one place: cash actually collected, by month. Expected
-- commissions and open invoices are reported separately and never summed in.
create or replace function public.payments_reconciliation()
returns table (month date, source text, mode text, currency text, collected_minor bigint, items integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select date_trunc('month', paid_at)::date as month, 'membership_fee'::text as source, processor_mode as mode,
         currency, sum(amount_minor - refunded_minor)::bigint as collected_minor, count(*)::integer as items
  from public.membership_invoices where status in ('paid', 'partially_refunded', 'refunded') and paid_at is not null
  group by 1, 2, 3, 4
  union all
  select date_trunc('month', received_on)::date, 'supplier_commission', 'live', currency,
         sum(received_minor)::bigint, count(*)::integer
  from public.supplier_commissions where status = 'received'
  group by 1, 2, 3, 4;
$$;

alter table public.membership_invoices enable row level security;
alter table public.payment_events enable row level security;
alter table public.supplier_commissions enable row level security;
create policy "members see their invoices" on public.membership_invoices for select
  using (member_id = auth.uid() and status <> 'draft');
create policy "staff see invoices" on public.membership_invoices for select using (public.is_staff());
create policy "staff write invoices" on public.membership_invoices for insert with check (public.is_staff());
create policy "staff update invoices" on public.membership_invoices for update using (public.is_staff()) with check (public.is_staff());
create policy "staff see payment events" on public.payment_events for select using (public.is_staff());
create policy "staff see commissions" on public.supplier_commissions for select using (public.is_staff());
create policy "staff write commissions" on public.supplier_commissions for insert with check (public.is_staff());
create policy "staff update commissions" on public.supplier_commissions for update using (public.is_staff()) with check (public.is_staff());
grant select, insert, update on public.membership_invoices, public.supplier_commissions to authenticated;
grant select on public.payment_events to authenticated;
revoke all on function public.payments_reconciliation() from public, anon;
grant execute on function public.payments_reconciliation() to authenticated;

revoke all on function public.apply_payment_event(text, text, text, text, uuid, bigint, text, text) from public, anon, authenticated;
grant execute on function public.apply_payment_event(text, text, text, text, uuid, bigint, text, text) to service_role;
grant select, update on public.membership_invoices to service_role;
grant select, insert on public.payment_events to service_role;
revoke all on function public.payments_live_authorized() from public, anon;
grant execute on function public.payments_live_authorized() to authenticated;
