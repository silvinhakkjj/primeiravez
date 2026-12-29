-- Marcação por cliente: em qual checkout (gg/zuptos) os links do app abrem.
-- Compra aprovada fixa a plataforma da venda; pagamento recusado/expirado inverte para a outra.
create table if not exists public.checkout_tags (
  email text primary key,
  plataforma text not null check (plataforma in ('gg','zuptos')),
  motivo text,
  updated_at timestamptz not null default now()
);
alter table public.checkout_tags enable row level security;
drop policy if exists "le a propria marcacao" on public.checkout_tags;
create policy "le a propria marcacao" on public.checkout_tags for select to authenticated
  using (email = lower(auth.jwt() ->> 'email'));
