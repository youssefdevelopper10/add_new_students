-- ============================================================
-- Fiches.ma — Photo / avatar de profil
-- ============================================================

alter table public.profiles add column if not exists avatar text not null default '';
