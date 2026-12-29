# Como reaproveitar este app em outra oferta

App de entrega de infoproduto: área de membros com login, biblioteca de PDFs em formato de livro, treino de questões, flashcards, ofertas dentro do app (cards, pop-ups e pop-up diário), webhooks da GG Checkout e da Zuptos, e-mails automáticos (acesso, lembrete de primeiro acesso, remarketing) e painel admin.

## 1. Copiar o projeto
1. No GitHub, crie um repositório novo e suba esta pasta (ou use "Use this template" se marcar este repositório como template em Settings).
2. Na Vercel, crie um projeto novo a partir do repositório (Framework: Vite).
3. No Supabase, crie um projeto novo e rode `supabase/schema.sql` e depois as migrações de `supabase/migrations/` em ordem (001 a 008). Crie o bucket privado `pdfs`.

## 2. Variáveis na Vercel (Settings > Environment Variables)
| Variável | De onde vem |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Supabase > Project Settings > API |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Supabase > Project Settings > API (service_role é secreta) |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Gmail do produto + senha de app (myaccount.google.com/apppasswords) |
| `APP_URL` | Endereço publicado do app (ex: https://novo-app.vercel.app) |
| `CRON_SECRET` (opcional) | Qualquer texto longo; protege a rota dos e-mails agendados |

Os tokens dos webhooks (GG e Zuptos) ficam na tabela `app_settings` do banco, não no código.

## 3. O que trocar para o novo produto
| O quê | Onde |
|---|---|
| Nome, cores, logo, ícone | `index.html`, `public/brand/`, `src/index.css`, `src/i18n.ts` |
| Textos e estrutura dos módulos | `src/data/content.json` |
| Ofertas (bumps, upsell), chamadas dos pop-ups, mockups | `src/data/offers.ts`, `public/img/ofertas/` (nome novo a cada troca de imagem: `-v2`) |
| Questões e flashcards | `src/data/treino.json` (cada item aponta para produto e página do PDF) |
| Produtos, checkouts e IDs das plataformas | tabela `app_products` (painel admin > Produtos) |
| PDFs | bucket `pdfs` no Supabase (painel admin > Produtos > enviar PDF) |
| Regras de nome de produto no webhook | `api/_lib/venda.ts` (`REGRAS` e `NOMES`) |
| E-mail de acesso | `api/_lib/email.ts` |
| Lembretes de primeiro acesso | `api/_lib/ativacao.ts` (`ETAPAS`) |
| Remarketing (textos e ordem dos produtos) | `api/_lib/remarketing-copy.ts`, `api/_lib/remarketing.ts` (`ORDEM`, `DIAS`) |
| Banners dos e-mails e do pop-up diário | `public/img/email/banner-<produto>-v1.jpg` (1200 x 640) |
| Horários dos e-mails | `vercel.json` (`crons`, em UTC: 12 = 9h de Brasília) |
| Ordem do pop-up diário | `src/App.tsx` (`ORDEM` no bloco do pop-up diário) |

## 4. Webhooks
- GG Checkout: `https://<app>/api/gg-webhook?token=<gg_token>`
- Zuptos: `https://<app>/api/zuptos-webhook?token=<zuptos_token>`

Detalhes do funil, das tags GG/Zuptos e dos e-mails: `FUNIL.md`. Backend e banco: `BACKEND.md`.

## 5. Testar antes de vender
1. `npm install` e `npm run build` sem erro.
2. Painel admin > E-mails > enviar "Acesso liberado" para você.
3. Compra de teste em cada checkout e conferir em Vendas (webhook) se liberou.
