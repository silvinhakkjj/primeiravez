-- E-mail de acesso enviado depois da compra aprovada (um por e-mail + transação, evita duplicar quando o webhook repete)
create table if not exists public.access_emails (
  email text not null,
  transaction text not null,
  products text[] not null default '{}',
  status text not null default 'enviando',
  erro text,
  sent_at timestamptz not null default now(),
  primary key (email, transaction)
);
alter table public.access_emails enable row level security;
