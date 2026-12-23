-- ============================================================
-- Fiches.ma — Accès payant / activé par l'admin
-- ============================================================

alter table public.profiles add column if not exists paid boolean not null default false;
update public.profiles set paid = true where role = 'admin';
update public.profiles set paid = true
where id in (select id from auth.users where lower(email) = lower('youssefcontact13@gmail.com'));

insert into public.settings (key, value) values
  ('payment_required', 'true'::jsonb),
  ('payment_url', '""'::jsonb),
  ('payment_message', '"Votre compte n''est pas encore activé. Pour générer des fiches, contactez l''administrateur afin de régler votre accès."'::jsonb)
on conflict (key) do nothing;
