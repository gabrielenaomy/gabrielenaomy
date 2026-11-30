-- =========================================================
-- Gabriel & Naomy — avisos no celular (Web Push)
-- Cole tudo no SQL Editor do Supabase e clique em "Run".
-- Pode rodar de novo sem problema.
-- =========================================================

-- Cada celular que ativou os avisos vira uma linha aqui.
-- data = { sub: {endpoint, keys}, who: "gabriel" | "naomy", ua }
create table if not exists public.push_subscriptions (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "casal gerencia avisos" on public.push_subscriptions;
create policy "casal gerencia avisos" on public.push_subscriptions
  for all to authenticated using (true) with check (true);

revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- Extensões para o aviso diário (aniversários e cartinhas que abrem).
-- O agendamento em si (cron.schedule) está no arquivo segredos-supabase.txt,
-- porque leva uma senha que não pode ir para o GitHub.
create extension if not exists pg_cron;
create extension if not exists pg_net;
