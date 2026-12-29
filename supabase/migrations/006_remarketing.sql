-- Remarketing por e-mail (api/_lib/remarketing.ts): um envio por pessoa, dia e horário (1 manhã, 2 tarde, 3 noite)
create table if not exists public.remarketing_envios (
  email text not null,
  dia date not null,
  slot smallint not null,
  product_id text not null,
  variante smallint not null default 0,
  status text not null default 'enviando',
  erro text,
  sent_at timestamptz not null default now(),
  primary key (email, dia, slot)
);
create index if not exists remarketing_envios_email_idx on public.remarketing_envios (email);
alter table public.remarketing_envios enable row level security;
-- Quem clicou em "Não quero mais receber ofertas"
create table if not exists public.remarketing_optout (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.remarketing_optout enable row level security;
