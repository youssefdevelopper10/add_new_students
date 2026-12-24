-- ============================================================
-- Fiches.ma — Réponses des utilisateurs aux messages de l'admin
-- ============================================================

alter table public.notifications add column if not exists reply text not null default '';
alter table public.notifications add column if not exists replied_at timestamptz;
