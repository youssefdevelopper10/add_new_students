-- ============================================================
-- Fiches.ma — V2 : blocage, notifications, audit, bibliothèque,
-- réglages avancés
-- ============================================================

alter table public.profiles add column if not exists blocked_message text not null default '';
alter table public.profiles add column if not exists suspended_at timestamptz;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default '',
  body text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists notifications_user_idx on public.notifications (user_id, read_at, created_at desc);
alter table public.notifications enable row level security;
grant all privileges on table public.notifications to service_role;

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id) on delete set null,
  admin_email text not null default '',
  action text not null default '',
  target text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_log_created_idx on public.audit_log (created_at desc);
alter table public.audit_log enable row level security;
grant all privileges on table public.audit_log to service_role;

create table if not exists public.library_fiches (
  id text primary key,
  title text not null default '',
  level text not null default 'ce2',
  subject text not null default 'francais',
  unit text not null default '',
  content jsonb not null,
  design text not null default 'classic',
  color text not null default '#6A3D9A',
  author text not null default 'Fiches.ma',
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.library_fiches enable row level security;
grant all privileges on table public.library_fiches to service_role;

drop trigger if exists library_fiches_touch on public.library_fiches;
create trigger library_fiches_touch
  before update on public.library_fiches
  for each row execute function public.touch_updated_at();

insert into public.settings (key, value) values
  ('signups_enabled', 'true'::jsonb),
  ('maintenance_mode', 'false'::jsonb),
  ('maintenance_message', '"Le site est momentanément en maintenance. Revenez dans quelques minutes."'::jsonb),
  ('user_limit_per_hour', '20'::jsonb),
  ('ai_model', '"deepseek-chat"'::jsonb),
  ('allow_local_fallback', 'true'::jsonb),
  ('site_name', '"Fiches.ma"'::jsonb),
  ('site_color', '"#6A3D9A"'::jsonb),
  ('site_tagline', '"Des fiches pédagogiques pour le primaire, le collège et le lycée."'::jsonb)
on conflict (key) do nothing;
