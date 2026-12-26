-- ============================================================
-- Fiches.ma — Administration : rôles, suspension, générations, réglages
-- ============================================================

alter table public.profiles add column if not exists role text not null default 'teacher';
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('teacher', 'admin'));
alter table public.profiles add column if not exists suspended boolean not null default false;

create table if not exists public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  provider text not null default 'deepseek',
  model text not null default '',
  status text not null default 'ok',
  prompt_tokens int not null default 0,
  completion_tokens int not null default 0,
  total_tokens int not null default 0,
  cached_tokens int not null default 0,
  reasoning_tokens int not null default 0,
  duration_ms int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists generations_created_idx on public.generations (created_at desc);
create index if not exists generations_user_idx on public.generations (user_id, created_at desc);

alter table public.generations enable row level security;
grant all privileges on table public.generations to service_role;

create table if not exists public.settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.settings enable row level security;
grant all privileges on table public.settings to service_role;

insert into public.settings (key, value) values
  ('ai_enabled', 'true'::jsonb),
  ('generate_limit_per_hour', '30'::jsonb),
  ('default_design', '"classic"'::jsonb),
  ('default_color', '"#6A3D9A"'::jsonb),
  ('announcement', '""'::jsonb)
on conflict (key) do nothing;

drop trigger if exists settings_touch on public.settings;
create trigger settings_touch
  before update on public.settings
  for each row execute function public.touch_updated_at();

-- Le propriétaire du site devient administrateur
update public.profiles
set role = 'admin'
where id in (select id from auth.users where lower(email) = lower('youssefcontact13@gmail.com'));
