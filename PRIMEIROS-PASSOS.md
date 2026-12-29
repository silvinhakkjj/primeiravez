# Primeira Vez Sozinho: app de entrega (o que falta para ligar)

App de membros do kit (mesma base do Atlas Medicine): login, materiais em PDF (ler online e baixar), ofertas dos extras (cards e pop-ups), webhooks GG e Zuptos, e-mails automáticos (acesso, lembretes de primeiro acesso, remarketing) e painel admin.

## O que já está pronto
- Código adaptado: marca, paleta pastel, fontes Baloo 2 e Nunito, telas Início e Materiais, capas e mockups.
- Produtos: `pvs-front` (kit + 3 bônus), `pvs-bump-1..3`, `pvs-reforco-casa`.
- Webhooks: `/api/gg-webhook?token=...` e `/api/zuptos-webhook?token=...` reconhecem a venda por id cadastrado no admin ou pelo nome (`api/_lib/venda.ts`, `REGRAS` e `NOMES`).
- E-mails reescritos para o kit (acesso, 6 lembretes de primeiro acesso, remarketing do Reforço para Casa).
- Banco: `supabase/setup-completo.sql` (tudo em um arquivo).

## Checklist para ligar
1. **Supabase** (projeto "Primeira Vez Sozinho", ref `lzatkictkwaptiqvivkj`): rodar `supabase/setup-completo.sql` no SQL Editor se ainda não foi rodado. Em Authentication > Sign In / Providers, desligar "Allow new users to sign up" (a única porta de entrada é o primeiro acesso do app). Em Authentication > URL Configuration, colocar o endereço do app em Site URL.
2. **GitHub**: criar o repositório e subir esta pasta.
3. **Vercel**: projeto novo (Framework Vite) com as variáveis de `.env.example`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (secreta, só na Vercel), `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `APP_URL`.
4. **Gmail**: um Gmail para o produto, verificação em duas etapas ligada e senha de app.
5. **Bumps**: definir nome e conteúdo dos 3 extras e trocar em `src/data/offers.ts`, `api/_lib/produtos.ts`, `api/_lib/remarketing-copy.ts` (textos provisórios) e `REGRAS`/`NOMES` em `api/_lib/venda.ts`.
6. **Mockups**: trocar os provisórios em `public/img/ofertas/pvs-*-v1.webp` e os banners `public/img/email/banner-pvs-*-v1.jpg` (1200 x 640, JPG). Arquivo novo sempre com nome novo (`-v2`).
7. **Admin > Produtos**: colar os links de checkout (GG e Zuptos) e os ids dos produtos/ofertas das plataformas; enviar o PDF de cada material (kit, 3 bônus, extras, Reforço para Casa).
8. **Webhooks**: definir os tokens em `app_settings` (`gg_token`, `zuptos_token`) e cadastrar as URLs nas plataformas.
9. **Teste**: Admin > Vendas > "Testar e-mail de acesso"; uma compra de teste em cada checkout e conferir se liberou.
