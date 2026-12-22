-- ============================================================
-- Fiches.ma — schéma Supabase (comptes + fiches par utilisateur)
-- À exécuter dans : Supabase Dashboard > SQL Editor > New query
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- Profils (miroir de auth.users) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  school text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Création automatique du profil à l'inscription
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, school)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'school', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Fiches générées (une fiche appartient à un compte) ----------
create table if not exists public.fiches (
  id text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  author text not null default '',
  author_email text not null default '',
  status text not null default 'published',
  visibility text not null default 'private',
  provider text not null default '',
  design text not null default 'classic',
  color text not null default '#6A3D9A',
  content jsonb not null,
  usage jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists fiches_user_idx
  on public.fiches (user_id, updated_at desc);

alter table public.fiches enable row level security;

drop policy if exists "fiches_select_own" on public.fiches;
create policy "fiches_select_own" on public.fiches
  for select using (auth.uid() = user_id);

drop policy if exists "fiches_insert_own" on public.fiches;
create policy "fiches_insert_own" on public.fiches
  for insert with check (auth.uid() = user_id);

drop policy if exists "fiches_update_own" on public.fiches;
create policy "fiches_update_own" on public.fiches
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "fiches_delete_own" on public.fiches;
create policy "fiches_delete_own" on public.fiches
  for delete using (auth.uid() = user_id);

-- ---------- updated_at automatique ----------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists fiches_touch on public.fiches;
create trigger fiches_touch
  before update on public.fiches
  for each row execute function public.touch_updated_at();

-- ---------- Droits d'accès (API Supabase) ----------
-- Le backend Flask utilise la clé secrète (service_role) pour les comptes et
-- les fiches ; les comptes connectés (authenticated) passent par les policies RLS.
grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.fiches to authenticated;

grant all privileges on table public.profiles to service_role;
grant all privileges on table public.fiches to service_role;
