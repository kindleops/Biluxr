-- Phase VI: commercial email must carry the sender's valid physical postal
-- address (CAN-SPAM, 15 U.S.C. 7704(a)(5)). Batch one's reviewed messages end
-- with {{sender_postal_address}}; assigning a sender fills it from the sender
-- identity. A sender without an address leaves the placeholder in place, and
-- the approval guard already refuses any message with an unresolved
-- placeholder, so nothing can be approved until the address exists.

alter table public.sender_identities
  add column postal_address text
    check (postal_address is null or char_length(btrim(postal_address)) between 10 and 300);

create or replace function public.staff_assign_batch_sender(p_batch uuid, p_sender uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.sender_identities;
  n integer;
  fill_address text;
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
  -- No address: keep the placeholder, which blocks approval.
  fill_address := coalesce(btrim(s.postal_address), '{{sender_postal_address}}');
  update public.outreach_messages m
  set sender_id = s.id,
      subject = replace(replace(m.subject, '{{sender_name}}', s.display_name), '{{sender_title}}', coalesce(s.title, 'Biluxr')),
      body = replace(
        replace(replace(m.body, '{{sender_name}}', s.display_name), '{{sender_title}}', coalesce(s.title, 'Biluxr')),
        '{{sender_postal_address}}', fill_address)
  where m.batch_id = p_batch and m.status = 'draft';
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.staff_assign_batch_sender(uuid, uuid) from public, anon;
grant execute on function public.staff_assign_batch_sender(uuid, uuid) to authenticated;
