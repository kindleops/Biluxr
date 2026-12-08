-- Phase II enum extensions. Kept in their own migration: a new enum value
-- cannot be used in the same transaction that adds it.

alter type public.application_status add value if not exists 'info_requested' after 'in_review';
alter type public.application_status add value if not exists 'introduction_scheduled' after 'info_requested';

alter type public.card_status add value if not exists 'shipped' after 'issued';
alter type public.card_status add value if not exists 'delivered' after 'shipped';
alter type public.card_status add value if not exists 'active' after 'delivered';
alter type public.card_status add value if not exists 'replaced';
alter type public.card_status add value if not exists 'revoked';
alter type public.card_status add value if not exists 'expired';
