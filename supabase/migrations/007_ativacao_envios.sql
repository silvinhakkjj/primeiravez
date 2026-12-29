-- Lembretes de primeiro acesso (api/_lib/ativacao.ts): uma linha por pessoa e etapa
create table if not exists public.ativacao_envios (
  email text not null,
  etapa smallint not null,
  status text not null default 'enviando',
  erro text,
  sent_at timestamptz not null default now(),
  primary key (email, etapa)
);
alter table public.ativacao_envios enable row level security;
