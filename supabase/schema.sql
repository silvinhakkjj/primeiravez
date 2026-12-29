-- Primeira Vez Sozinho: banco de dados (Supabase / Postgres). Projeto Supabase próprio da oferta (não usar o do Atlas).
-- Como usar: Supabase > SQL Editor > New query > cole este arquivo inteiro > Run.
-- Pode rodar de novo sem quebrar nada (usa "if not exists" e "on conflict").

-- 1) Produtos do app (cada volume / bump / upsell / downsell)
create table if not exists public.app_products (
  id text primary key,                         -- mesmo id do src/data/content.json e de offers.ts (ex: pvs-kit)
  title text not null,
  kind text not null default 'book',
  funnel_step text not null default 'front'    -- front | bump | upsell | downsell | backend | included (vem dentro de um pacote)
    check (funnel_step in ('front','bump','upsell','downsell','backend','included')),
  includes text[] not null default '{}',       -- pacote: ids dos volumes que ele libera
  hotmart_product_ids text[] not null default '{}', -- ids do produto na Hotmart que liberam este volume
  checkout_url text,                           -- link do checkout Hotmart para comprar dentro do app
  pdf_path text,                               -- caminho do PDF no bucket privado "pdfs" (ex: main-265.pdf)
  locked boolean not null default false,       -- true = bloqueado para todos (ex: ainda não lançado)
  sort int not null default 0,
  created_at timestamptz not null default now()
);

-- 2) Membros (quem pode entrar). Admin = role 'admin'.
create table if not exists public.members (
  email text primary key,                      -- sempre minúsculo
  user_id uuid unique,                         -- id do auth.users depois que a pessoa cria a senha
  name text,
  role text not null default 'member' check (role in ('member','admin')),
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3) Acessos: qual e-mail tem qual produto
create table if not exists public.entitlements (
  id bigint generated always as identity primary key,
  email text not null,
  product_id text not null references public.app_products(id) on update cascade on delete cascade,
  status text not null default 'active' check (status in ('active','revoked','blocked')),
  source text not null default 'hotmart',      -- hotmart | admin
  transaction text,                            -- código da transação Hotmart
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (email, product_id)
);
create index if not exists entitlements_email_idx on public.entitlements (email);

-- 4) Registro de todo webhook recebido (para conferir vendas e erros)
create table if not exists public.webhook_events (
  id bigint generated always as identity primary key,
  received_at timestamptz not null default now(),
  event text,
  email text,
  hotmart_product_id text,
  transaction text,
  result text,
  payload jsonb
);

-- 5) Configurações do servidor (tokens dos webhooks, plataforma de checkout). Só o servidor lê.
create table if not exists public.app_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

-- Segurança (RLS): o app só LÊ. Toda escrita passa pelas funções /api com a chave de serviço.
alter table public.app_products enable row level security;
alter table public.members enable row level security;
alter table public.entitlements enable row level security;
alter table public.webhook_events enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists "produtos visiveis para logados" on public.app_products;
create policy "produtos visiveis para logados" on public.app_products
  for select to authenticated using (true);

drop policy if exists "membro ve o proprio cadastro" on public.members;
create policy "membro ve o proprio cadastro" on public.members
  for select to authenticated using (email = lower(auth.jwt() ->> 'email'));

drop policy if exists "membro ve os proprios acessos" on public.entitlements;
create policy "membro ve os proprios acessos" on public.entitlements
  for select to authenticated using (
    email = lower(auth.jwt() ->> 'email')
    and not exists (select 1 from public.members m where m.email = entitlements.email and m.blocked)
  );
-- webhook_events: sem política = ninguém lê pelo app (só o painel admin via /api).

-- Produtos iniciais (mesmos ids do content.json). Ajuste hotmart_product_ids e checkout_url no painel admin.
insert into public.app_products (id, title, kind, funnel_step, includes, sort) values
  ('pvs-front', 'Primeira Vez Sozinho (front: kit + 3 bônus)', 'bundle', 'front',
     array['pvs-kit','pvs-guia','pvs-cartaz','pvs-checklist'], 1),
  ('pvs-bump-1', 'Extra 1 (order bump, nome a definir)', 'pdf', 'bump', '{}', 2),
  ('pvs-bump-2', 'Extra 2 (order bump, nome a definir)', 'pdf', 'bump', '{}', 3),
  ('pvs-bump-3', 'Extra 3 (order bump, nome a definir)', 'pdf', 'bump', '{}', 4),
  ('pvs-reforco-casa', 'Reforço para Casa (upsell)', 'pdf', 'upsell', '{}', 5),
  ('pvs-kit', 'Kit Primeira Vez Sozinho (PDF principal)', 'book', 'included', '{}', 11),
  ('pvs-guia', 'Bônus 1: Guia Rápido do Professor', 'book', 'included', '{}', 12),
  ('pvs-cartaz', 'Bônus 2: Cartaz de Rotina do Banheiro', 'book', 'included', '{}', 13),
  ('pvs-checklist', 'Bônus 3: Checklist de Sinais de Prontidão', 'book', 'included', '{}', 14)
on conflict (id) do nothing;

-- Admin do app
insert into public.members (email, role) values ('nkzindo7@gmail.com', 'admin')
on conflict (email) do update set role = 'admin', blocked = false;

-- Bucket privado para os PDFs (o download sai por link assinado de 60s, só para quem comprou)
insert into storage.buckets (id, name, public) values ('pdfs', 'pdfs', false)
on conflict (id) do nothing;
