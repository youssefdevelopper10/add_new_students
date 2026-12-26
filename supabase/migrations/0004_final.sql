-- ============================================================
-- Fiches.ma — Finalisation : partage, quota durable, analytics,
-- école sur les fiches, anti-spam
-- ============================================================

alter table public.fiches add column if not exists share_slug text;
alter table public.fiches add column if not exists school text not null default '';
create unique index if not exists fiches_share_slug_idx on public.fiches (share_slug) where share_slug is not null;

alter table public.generations add column if not exists ip text not null default '';
create index if not exists generations_hour_idx on public.generations (created_at);
create index if not exists generations_ip_idx on public.generations (ip, created_at desc);

create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  path text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists page_views_created_idx on public.page_views (created_at desc);
alter table public.page_views enable row level security;
grant all privileges on table public.page_views to service_role;

insert into public.settings (key, value) values
  ('turnstile_site_key', '""'::jsonb),
  ('turnstile_secret', '""'::jsonb),
  ('analytics_enabled', 'true'::jsonb),
  ('site_url', '"https://youssefdevelopper10.github.io/add_new_students"'::jsonb)
on conflict (key) do nothing;
