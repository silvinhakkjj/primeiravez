-- E-mails enviados pelo painel admin (aba E-mails)
create table if not exists public.emails_manuais (
  id bigserial primary key,
  email text not null,
  template text not null,
  assunto text,
  status text not null default 'enviando',
  erro text,
  enviado_por text,
  sent_at timestamptz not null default now()
);
create index if not exists emails_manuais_email_idx on public.emails_manuais (email);
alter table public.emails_manuais enable row level security;
