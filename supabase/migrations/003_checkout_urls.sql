-- Links de checkout por plataforma. checkout_url = link da plataforma ativa (app_settings.checkout_plataforma).
alter table app_products add column if not exists checkout_urls jsonb not null default '{}'::jsonb;
insert into app_settings(key, value) values ('checkout_plataforma', 'gg') on conflict (key) do nothing;
