# Arquitetura do app (contexto completo para quem for codar)

> **Este repositório é o app do Primeira Vez Sozinho**, clonado do Atlas Medicine. Diferenças: sem questões, flashcards nem glossário (só materiais em PDF e ofertas). Produtos: `pvs-front` (libera `pvs-kit`, `pvs-guia`, `pvs-cartaz`, `pvs-checklist`), bumps `pvs-bump-1` Higiene e Autocuidado, `pvs-bump-2` Cartões Ampliados, `pvs-bump-3` Quadro de Incentivo Extra e upsell `pvs-reforco-casa`. Nomes e ordem do servidor ficam em `api/_lib/produtos.ts`; no app, em `src/data/offers.ts` e `src/data/content.json`. Onde este documento citar ids ou telas do Atlas, vale a lógica, não o nome. Comece por `PRIMEIROS-PASSOS.md`.


Leia este arquivo inteiro antes de mexer. Ele descreve o app como está hoje (base do Atlas Medicine, copiada para outras ofertas). Complementos: `COMO-REUSAR.md` (passo a passo para uma oferta nova), `FUNIL.md` (funil, plataformas, e-mails), `BACKEND.md` (configuração inicial do Supabase).

## 1. O que é

Área de membros de um infoproduto digital (PWA web, sem instalação). O cliente compra num checkout externo (GG Checkout ou Zuptos), o webhook libera o acesso, ele cria a senha no "primeiro acesso" e passa a ler os PDFs dentro do app, treinar com questões e flashcards e ver ofertas de produtos extras (order bumps e upsell) até comprar tudo. O app também manda e-mails automáticos (acesso, lembretes de primeiro acesso, remarketing) e tem painel admin.

## 2. Stack

| Camada | Tecnologia |
|---|---|
| Front | Vite 6 + React 19 + TypeScript + Tailwind CSS 4 (`@tailwindcss/vite`), ícones `lucide-react` |
| Leitura de PDF | `pdfjs-dist` (carregado sob demanda em `src/lib/pdf.ts`) |
| Backend | Funções serverless da Vercel em `/api/*.ts` (formato Web: `export default { fetch(req) }`) |
| Banco, login e arquivos | Supabase: Postgres com RLS, Auth (e-mail e senha), Storage (bucket privado `pdfs`) |
| E-mail | `nodemailer` via SMTP do Gmail (senha de app) |
| Agendamento | Crons da Vercel (`vercel.json`) |
| Deploy | Vercel, a cada push na `main` do GitHub |

Comandos: `npm install`, `npm run dev` (porta 3000), `npm run build`, `npm run lint` (= `tsc --noEmit`). Não há testes automatizados; valide com `tsc --noEmit` e `npm run build`.

Importante nas funções `/api`: os imports entre arquivos usam extensão `.js` (ex: `import { admin } from './_lib/base.js'`), mesmo o arquivo sendo `.ts`. Sem isso o deploy quebra.

## 3. Pastas

```
api/                    funções serverless (cada arquivo = uma rota /api/<nome>)
  _lib/                 código compartilhado (não vira rota por começar com _)
    base.ts             cliente Supabase service_role, json(), normEmail(), quemEsta(req) (usuário pelo token), msg() pt/en
    venda.ts            leitor genérico de webhook (GG, Zuptos, Hotmart) e liberação/revogação
    entrega.ts          liberar() e revogar() acessos (tabela entitlements)
    email.ts            e-mail de acesso pós-compra (montarEmail, enviarAcesso, enviarTeste)
    ativacao.ts         lembretes para quem não criou a senha (ETAPAS, rodarAtivacao)
    remarketing.ts      e-mails de oferta 3x por dia (rodar, escolher, montarRemarketing, transporte)
    remarketing-copy.ts textos das ofertas por produto (COPY, PRODUTO_NOME)
    emails-admin.ts     modelos, prévia, envio manual e histórico (aba E-mails do admin)
  admin.ts              todas as ações do painel admin (POST { action, ... })
  register.ts           primeiro acesso: cria a conta se o e-mail tiver compra
  pdf.ts                link assinado do PDF para quem tem o produto
  gg-webhook.ts         webhook GG Checkout
  zuptos-webhook.ts     webhook Zuptos
  hotmart-webhook.ts    webhook Hotmart (legado, mesmo leitor)
  remarketing.ts        rota chamada pelos crons + link de descadastro (?sair=)
src/
  main.tsx, App.tsx     entrada e roteador (hash), pop-ups de oferta
  types.ts              tipos de conteúdo e de rota
  i18n.ts               t('pt', 'en'); idioma por VITE_LOCALE (padrão pt)
  index.css             tema (classes am-*), fontes, animações
  data/
    content.json        marca, módulos, produtos/volumes, glossário (content.en.json = inglês)
    treino.json         { quiz: QuizItem[], flashcards: FlashcardItem[] } (240 questões, 40 cartas)
    offers.ts           produtos extras vendidos no app (bumps e upsell), textos dos cards e pop-ups
  lib/
    supabase.ts         cliente público (anon). Sem VITE_SUPABASE_* = modo demonstração
    acesso.ts           login, primeiro acesso, senha, carregarAcesso(), linkCompra(), PDFs, adminApi
    useAcesso.ts        hook React do acesso (recarrega ao voltar para a aba)
    pdf.ts              abre PDF assinado com pdf.js (cache por produto)
  views/                Home, Library, Reader, PdfReader, Quiz, Flashcards, Glossary, Login, Admin
  components/           Header, MobileTabBar, Footer, Offers (cards, LockedOffer, OfferPopup), PdfPageImage, BookCover, AccountModal...
public/
  brand/                ícones e símbolo
  img/ofertas/          mockups dos produtos extras (<id>-v2.webp)
  img/email/            JPGs dos e-mails e do pop-up diário (banner-<id>-v1.jpg 1200x640, <id>-v1.jpg)
supabase/
  schema.sql            tabelas base, RLS, admin inicial, bucket pdfs
  migrations/           001..008 (rodar em ordem depois do schema)
vercel.json             crons e maxDuration da rota de remarketing
```

## 4. Roteamento e telas (front)

Roteamento por hash em `src/App.tsx` (`#/library`, `#/read/<id>`, etc.). Tipo `Route` em `src/types.ts`:

| Rota | Tela | O que faz |
|---|---|---|
| `#/` | HomeView | "Continue estudando", cards dos produtos e das ofertas |
| `#/library` | LibraryView | Biblioteca: "Complete seu atlas" (ofertas) e os volumes |
| `#/read/<productId>` | ReaderView | Página do volume; se não tem acesso, mostra LockedOffer |
| `#/pdf/<productId>/<página>` | PdfReaderView | Leitor em formato livro, zoom, tela cheia, lembra a última página (localStorage) |
| `#/quiz` e `#/quiz?sample=true` | QuizView | Treino; sem compra só a demonstração (5 questões) |
| `#/flashcards` e `?sample=true` | FlashcardsView | Cartas com "lembrei, quase, não lembrei" |
| `#/glossary` | GlossaryView | Glossário com busca |
| `#/admin` | AdminView | Só para role admin |
| `#/nova-senha` | tela de nova senha | Volta do link de "esqueci a senha" |

Login (`LoginView`): entrar, primeiro acesso, esqueci a senha. Aceita `?primeiro=1&email=x` na URL (abre o primeiro acesso com o e-mail preenchido; é o link dos e-mails).

Questões e cartas não têm imagem própria: cada item tem `source: { product, page }` e o componente `PdfPageImage` desenha aquela página do PDF (link assinado de `/api/pdf?mode=pages`).

Modo demonstração: sem `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` o app roda com `ACESSO_DEMO` (logado, sem extras), útil para ver o visual localmente.

## 5. Acesso e produtos

`carregarAcesso()` (src/lib/acesso.ts) lê do Supabase com o token do usuário (RLS):
- `members` (role, blocked), `entitlements` do próprio e-mail, `app_products` e `checkout_tags`.
- `ownedIds` = produtos com entitlement `active`, expandidos pelo campo `includes` (ex: `atlas-front` libera os 6 volumes), menos os produtos com `locked = true`. Admin vê tudo; bloqueado não vê nada.

`linkCompra(acesso, productId, origem)`: link do checkout do produto. Usa `checkout_urls[plataforma do cliente]` (tag gg ou zuptos) e cai para `checkout_url`. Acrescenta `email` e UTMs `utm_source=app&utm_medium=<origem>&utm_campaign=atlas-medicina-app&utm_content=<produto>`.

Produtos (tabela `app_products`, editáveis em Admin > Produtos):
- `id` (o mesmo usado no código e em `offers.ts`), `title`, `kind` (bundle, book, pdf, tool), `funnel_step` (front, bump, upsell, included), `includes` (ids liberados junto), `sort`, `locked`, `pdf_path` (arquivo no bucket), `checkout_url`, `checkout_urls` jsonb `{ gg, zuptos }`, `hotmart_product_ids` text[] (apesar do nome, guarda os ids do produto e da oferta de QUALQUER plataforma, usados para casar o webhook).

Produtos atuais: `atlas-front` (pacote do front, inclui `visual-atlas`, `recognition-atlas`, `guided-studies`, `study-guide`, `glossary`, `visual-pitfalls`), bumps `quiz-240`, `flashcards-160`, `mind-maps`, upsell `pathology-atlas`.

`src/data/offers.ts` descreve como cada extra aparece no app (título, bullets, se tem demo, chamadas dos pop-ups, mockup). O `id` precisa existir em `app_products`.

## 6. Banco (Supabase)

| Tabela | Para quê | RLS |
|---|---|---|
| `app_products` | catálogo (ver seção 5) | logado lê |
| `members` | email (pk), user_id (auth), name, role (member/admin), blocked | lê só o próprio |
| `entitlements` | email + product_id (único), status active/revoked/blocked, source (gg, zuptos, admin...), transaction, note | lê só os próprios |
| `webhook_events` | log de todo webhook recebido (event, email, ids, transaction, result, payload jsonb) | só servidor |
| `app_settings` | key/value: `gg_token`, `zuptos_token`, `checkout_plataforma` | só servidor |
| `checkout_tags` | email (pk), plataforma gg/zuptos, motivo | lê só a própria |
| `access_emails` | e-mail de acesso enviado (email + transaction, evita duplicar) | só servidor |
| `remarketing_envios` | email + dia + slot (1 manhã, 2 tarde, 3 noite), product_id, variante, status | só servidor |
| `remarketing_optout` | quem clicou em "não quero mais receber ofertas" | só servidor |
| `ativacao_envios` | email + etapa do lembrete de primeiro acesso | só servidor |
| `emails_manuais` | e-mails enviados pelo painel (template, assunto, status, enviado_por) | só servidor |

Storage: bucket privado `pdfs`. Ninguém lê direto; `/api/pdf` confere o acesso e devolve link assinado (60 s para baixar, 2 h para ler no app).

Auth: cadastro público DESLIGADO no Supabase. A única porta de entrada é `/api/register` (aceita o e-mail se tiver entitlement ou cadastro do admin e não estiver bloqueado).

Regras: tudo que escreve no banco passa pelas funções `/api` com a chave `service_role` (nunca no navegador, nunca com prefixo `VITE_`). O front só lê com a chave anon, limitado pela RLS.

## 7. Webhooks de venda (`api/_lib/venda.ts`)

URLs: `/api/gg-webhook?token=...` e `/api/zuptos-webhook?token=...`. O token esperado vem da variável (`GG_TOKEN`/`ZUPTOS_TOKEN`) ou de `app_settings`. Token errado: registra a tentativa em `webhook_events` com "recusado" e devolve 401.

Leitor genérico `lerVenda(body)`: varre o JSON inteiro procurando e-mail, nome, status/evento, transação e itens. O nome do evento tem prioridade sobre o status. Regex:
- APROVADO (approved, paid, pago...) libera.
- CANCELADO (refund, chargeback, cancel...) revoga.
- RECUSADO (refused, expired...) não libera e troca a tag de checkout do cliente para a outra plataforma.
- PENDENTE (pix gerado, aguardando) só registra.

Como acha o produto: 1) ids recebidos contra `app_products.hotmart_product_ids`; 2) `vincularPorNome` (título do item casa com regras em `REGRAS`, e o id novo é gravado no produto); 3) `produtosSemId` procura códigos de checkout no texto do payload ou nomes (`NOMES`). Para um produto novo, ajuste `REGRAS` e `NOMES` ou cadastre os ids no admin.

Na aprovação: `liberar()` (cria member e entitlements; nunca reativa um acesso travado pelo admin), marca a tag da plataforma, envia o e-mail de acesso (`enviarAcesso`) e registra o resultado.

Zuptos: payload com `event` (pix_generated, pix_paid...), `status`, `products[]` (`id`, `name`, `offer_id` = código do checkout, `is_order_bump`), `sale_id`, `customer.email`. A Zuptos não tem id de produto igual ao da GG; os dois tipos de id ficam em `hotmart_product_ids`.

## 8. E-mails

Todos saem do Gmail configurado em `GMAIL_USER`/`GMAIL_APP_PASSWORD` (limite prático ~500/dia). HTML em tabelas com estilos inline (compatível com Gmail, Outlook, iPhone), imagens hospedadas em `public/img/email/` (JPG, nunca WebP), sem travessão nos textos.

| Fluxo | Arquivo | Quando | Para |
|---|---|---|---|
| Acesso liberado | `email.ts` | na hora da aprovação, 1 por (email, transação) | todo comprador |
| Lembrete de primeiro acesso | `ativacao.ts` | 12 h, 36 h, 3, 5, 8, 12 dias após a compra, na rodada seguinte | quem tem `atlas-front` ativo e `members.user_id` vazio; para ao criar a conta |
| Remarketing | `remarketing.ts` + `remarketing-copy.ts` | 3 rodadas por dia por 15 dias | quem comprou o front pela Zuptos; rodízio entre os produtos que ainda não tem (`ORDEM`), variações em sequência; para ao comprar tudo, reembolso, bloqueio ou descadastro |
| Manual | `emails-admin.ts` | quando o admin envia | qualquer e-mail |

Rodadas: `vercel.json` tem 3 crons (12:00, 17:30, 23:00 UTC = 9h, 14h30, 20h de Brasília) chamando `GET /api/remarketing`. A rota aceita só o cron (header `user-agent: vercel-cron` ou `Authorization: Bearer CRON_SECRET` se definido). Cada rodada roda primeiro a ativação e depois as ofertas; quem recebeu lembrete não recebe oferta no mesmo horário. Duplicidade evitada por chave primária (insere antes de enviar). Plano Hobby da Vercel: cada cron roda 1 vez por dia, com horário aproximado dentro da hora.

Descadastro: link `/api/remarketing?sair=<email>&t=<hmac>` grava em `remarketing_optout`. Cabeçalho `List-Unsubscribe` incluso.

UTMs dos e-mails: `utm_source=email`, `utm_medium=remarketing|ativacao|manual`, `utm_campaign=atlas-remarketing|atlas-ativacao`, `utm_content=<produto>-d<dia>-s<horário>`.

## 9. Ofertas dentro do app

- Cards: `OfferCard` e `LockedOffer` em `components/Offers.tsx` (Home e Biblioteca).
- Pop-up por tempo (`App.tsx`): primeiro aos 45 s, no máximo 1 a cada 4 min, só nas telas home, library e glossary, rodízio entre os não comprados (localStorage `am-popup`).
- Pop-up diário (`App.tsx`): 1 vez por dia por aparelho (horário de Brasília, chave `am-popup-diario:<email>`), 2,5 s após entrar, com banner (`/img/email/banner-<id>-v1.jpg`). Ordem: `pathology-atlas`, `quiz-240`, `flashcards-160`, `mind-maps`, pulando o que já foi comprado. Segura o pop-up por tempo por 4 min.
- Nenhum pop-up aparece para admin, nem dentro da leitura ou do treino.
- O clique chama `handleUnlock(id, origem)`, que abre `linkCompra()` com `utm_medium` = origem (`popup`, `popup-diario`, nome da tela...).

## 10. Painel admin (`#/admin`, `api/admin.ts`)

Front chama `adminApi.*` (src/lib/acesso.ts), que faz `POST /api/admin { action, ... }` com o token. O servidor exige `members.role = 'admin'`.

Ações: `overview`, `events`, `add-member`, `remove-member`, `set-blocked`, `set-role`, `set-entitlement`, `set-checkout`, `save-product`, `delete-product`, `pdf-upload-url`, `page-upload-urls`, `test-email`, `test-remarketing`, `remarketing-stats`, `email-templates`, `email-preview`, `email-send`, `email-history`.

Abas:
- **Membros**: busca, adicionar, liberar, tirar ou travar produto, bloquear, tornar admin, tag GG/Zuptos.
- **Produtos**: editar catálogo, ids das plataformas, checkouts, enviar PDF.
- **Vendas (webhook)**: log com payload expandível, testes de e-mail e contador do remarketing.
- **E-mails**: enviar modelo pronto para um e-mail digitado ou escolhido, prévia, histórico unificado com data e hora.

## 11. Variáveis de ambiente (Vercel)

`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (públicas), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (secreta), `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `APP_URL` (endereço do app; usado nos links dos e-mails), opcionais `CRON_SECRET`, `GG_TOKEN`, `ZUPTOS_TOKEN`, `HOTMART_HOTTOK`, `VITE_LOCALE=en`, `APP_LOCALE=en`. Depois de mudar variável: Redeploy. Atenção: vários arquivos têm o endereço do Atlas como padrão de `APP_URL`; numa oferta nova, defina `APP_URL`.

## 12. Regras do projeto (não quebrar)

1. Chave `service_role`, senha do Gmail e tokens de webhook nunca no código, no front ou no chat. Só na Vercel ou em `app_settings`.
2. Commits sem linha `Co-Authored-By` (a Vercel bloqueia o deploy quando o autor não é o dono da conta). Autor: a conta do GitHub do dono.
3. Imagem trocada sempre com nome novo (`-v2`), por causa do cache longo da Vercel.
4. Textos em português do Brasil, sem travessão. Nada de depoimento, número ou prazo inventado; contador regressivo só com prazo real.
5. Campo novo no banco precisa de padrão, para os dados antigos continuarem funcionando. Mudança de banco vira arquivo novo em `supabase/migrations/`.
6. Imports das funções `/api` com extensão `.js`.
7. Visual: cantos pequenos, cores sólidas, sem gradiente borrado nem glassmorphism. Paleta atual: #0E1A3A (escuro), #1D4C9E e #2F6FE4 (azuis), #EEF4FF (fundo claro).

## 13. Como adaptar para outra oferta (resumo)

1. Supabase novo (schema + migrações), Vercel nova, Gmail novo, variáveis.
2. Trocar marca e conteúdo: `index.html`, `public/brand`, `src/index.css`, `src/data/content.json`.
3. Trocar produtos: `app_products` (admin), `src/data/offers.ts` (ids e textos), `api/_lib/venda.ts` (`REGRAS`, `NOMES`), `ORDEM` em `remarketing.ts` e no pop-up diário de `App.tsx`, `NOMES` de `email.ts` e `emails-admin.ts`, `PRODUTO_NOME`/`COPY` de `remarketing-copy.ts`, `ETAPAS` de `ativacao.ts`.
4. Trocar `treino.json` (questões e cartas apontando para páginas dos novos PDFs).
5. Trocar imagens: `public/img/ofertas/`, `public/img/email/`.
6. Subir os PDFs no admin, ligar os webhooks nas plataformas, fazer uma compra de teste e conferir em Admin > Vendas.
