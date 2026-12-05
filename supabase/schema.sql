-- =====================================================================
-- minglr — Applied Supabase Migration (create_minglr_tables)
-- =====================================================================

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.attendees (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null default 'sea-fintech-mixer',
  sort_order integer not null default 0,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table if not exists public.contacts (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists idx_attendees_user_sort on public.attendees (user_id, sort_order);
create index if not exists idx_contacts_user_created on public.contacts (user_id, created_at desc);

revoke all on public.profiles from anon;
revoke all on public.events from anon;
revoke all on public.attendees from anon;
revoke all on public.contacts from anon;

grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.events to authenticated;
grant select, insert, update, delete on public.attendees to authenticated;
grant select, insert, update, delete on public.contacts to authenticated;

alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.attendees enable row level security;
alter table public.contacts enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = user_id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "profiles_delete_own" on public.profiles for delete to authenticated using ((select auth.uid()) = user_id);

create policy "events_select_own" on public.events for select to authenticated using ((select auth.uid()) = user_id);
create policy "events_insert_own" on public.events for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "events_update_own" on public.events for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "events_delete_own" on public.events for delete to authenticated using ((select auth.uid()) = user_id);

create policy "attendees_select_own" on public.attendees for select to authenticated using ((select auth.uid()) = user_id);
create policy "attendees_insert_own" on public.attendees for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "attendees_update_own" on public.attendees for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "attendees_delete_own" on public.attendees for delete to authenticated using ((select auth.uid()) = user_id);

create policy "contacts_select_own" on public.contacts for select to authenticated using ((select auth.uid()) = user_id);
create policy "contacts_insert_own" on public.contacts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "contacts_update_own" on public.contacts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "contacts_delete_own" on public.contacts for delete to authenticated using ((select auth.uid()) = user_id);
