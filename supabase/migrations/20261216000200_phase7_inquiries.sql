-- Phase VII §13: the pre-launch site supports consultation requests and
-- introductions through the existing contact form, and staff can see and
-- close what arrives (until now nothing in Command read these rows).

alter table public.contact_inquiries drop constraint if exists contact_inquiries_topic_check;
alter table public.contact_inquiries
  add constraint contact_inquiries_topic_check
  check (topic in ('membership', 'consultation', 'introduction', 'partnership', 'press', 'other'));

comment on column public.contact_inquiries.topic is
  'What the sender asked about. consultation = a conversation with the founder; introduction = someone introducing a prospective member or partner (with that person''s consent).';
