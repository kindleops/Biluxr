-- Phase IV: the Founder Activation Desk's status. The items themselves (what
-- is required, why, the next action, links, costs, dependencies) are defined
-- in code (src/lib/launch/activation.ts) so they are reviewed like code; the
-- database records only what the founder has actually done, with a history.

create table public.activation_status (
  item_id text primary key check (item_id ~ '^[a-z0-9][a-z0-9-]{1,80}$'),
  status text not null check (status in ('not_started', 'in_progress', 'waiting_external', 'done', 'not_applicable')),
  note text check (note is null or char_length(note) <= 1000),
  evidence text check (evidence is null or char_length(evidence) <= 500),
  updated_by uuid references public.profiles (id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now(),
  -- "Done" is a claim about the real world: say what proves it.
  check (status <> 'done' or evidence is not null)
);

create table public.activation_events (
  id bigint generated always as identity primary key,
  item_id text not null,
  from_status text,
  to_status text not null,
  note text,
  evidence text,
  actor_id uuid references public.profiles (id) on delete set null,
  at timestamptz not null default now()
);
create index activation_events_item_idx on public.activation_events (item_id, at desc);

create or replace function public.activation_status_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_by := auth.uid();
  new.updated_at := now();
  insert into public.activation_events (item_id, from_status, to_status, note, evidence, actor_id)
  values (new.item_id, case when tg_op = 'UPDATE' then old.status end, new.status, new.note, new.evidence, auth.uid());
  return new;
end;
$$;
create trigger activation_status_log before insert or update on public.activation_status
  for each row execute function public.activation_status_log();

alter table public.activation_status enable row level security;
alter table public.activation_events enable row level security;
create policy "staff read activation" on public.activation_status for select using (public.is_staff());
create policy "founder records activation" on public.activation_status for insert with check (public.is_admin());
create policy "founder updates activation" on public.activation_status for update using (public.is_admin()) with check (public.is_admin());
create policy "staff read activation history" on public.activation_events for select using (public.is_staff());
grant select, insert, update on public.activation_status to authenticated;
grant select on public.activation_events to authenticated;
