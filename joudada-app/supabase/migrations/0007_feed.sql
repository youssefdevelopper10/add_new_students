-- ============================================================
-- Fiches.ma — Feed : news admin + réactions emoji + commentaires
-- ============================================================

create table if not exists public.feed_posts (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null,
  author_name text not null default '',
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.feed_reactions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  user_id uuid not null,
  emoji text not null,
  created_at timestamptz not null default now(),
  unique (post_id, user_id, emoji)
);

create table if not exists public.feed_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.feed_posts(id) on delete cascade,
  user_id uuid not null,
  author_name text not null default '',
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists feed_posts_created_idx on public.feed_posts (created_at desc);
create index if not exists feed_reactions_post_idx on public.feed_reactions (post_id);
create index if not exists feed_comments_post_idx on public.feed_comments (post_id);

alter table public.feed_posts enable row level security;
alter table public.feed_reactions enable row level security;
alter table public.feed_comments enable row level security;

grant select, insert, update, delete on public.feed_posts to service_role;
grant select, insert, update, delete on public.feed_reactions to service_role;
grant select, insert, update, delete on public.feed_comments to service_role;

-- Premier message de bienvenue (si le feed est vide et qu'un admin existe)
insert into public.feed_posts (admin_id, author_name, content)
select p.id, coalesce(nullif(p.full_name, ''), 'Ousstadi'),
  'Bienvenue sur le Feed de Fiches.ma ! Retrouvez ici les nouveautés, les mises à jour et les conseils pour préparer vos joudadas.'
from public.profiles p
where p.role = 'admin'
  and not exists (select 1 from public.feed_posts)
limit 1;
