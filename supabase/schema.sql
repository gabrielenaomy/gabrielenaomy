-- =========================================================
-- Gabriel & Naomy — estrutura do banco no Supabase
-- Cole tudo no SQL Editor do Supabase e clique em "Run".
-- Pode rodar de novo sem problema (não apaga nada).
-- =========================================================

-- Uma tabela por coleção. Cada linha guarda o item inteiro em "data".
create table if not exists public.days     (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.moments  (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.letters  (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.dreams   (id text primary key, data jsonb not null, updated_at timestamptz not null default now());
create table if not exists public.settings (id text primary key, data jsonb not null, updated_at timestamptz not null default now());

-- Segurança: liga o RLS (Row Level Security) em todas as tabelas.
-- Sem uma política, ninguém lê nem escreve nada.
alter table public.days     enable row level security;
alter table public.moments  enable row level security;
alter table public.letters  enable row level security;
alter table public.dreams   enable row level security;
alter table public.settings enable row level security;

-- Só quem fez login (o usuário de vocês) pode ler e escrever.
-- Visitantes anônimos não veem nada, nem com a chave pública do site.
do $$
declare t text;
begin
  foreach t in array array['days','moments','letters','dreams','settings'] loop
    execute format('drop policy if exists "casal pode tudo" on public.%I', t);
    execute format('create policy "casal pode tudo" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- Tira qualquer acesso do papel anônimo, por garantia.
revoke all on public.days, public.moments, public.letters, public.dreams, public.settings from anon;
grant select, insert, update, delete on public.days, public.moments, public.letters, public.dreams, public.settings to authenticated;
