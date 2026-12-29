# Backend: login, Hotmart e painel admin

## Como funciona
- **Compra na Hotmart** (principal, order bump, upsell, downsell, ou compra feita dentro do app): a Hotmart chama `/api/hotmart-webhook`. Cada produto chega como um evento separado; o app procura em `app_products.hotmart_product_ids` qual volume liberar e grava em `entitlements` para o e-mail do comprador.
- **Reembolso, chargeback, cancelamento**: o mesmo webhook tira o acesso daquele produto.
- **Primeiro acesso**: o comprador digita o e-mail do checkout e cria a senha (`/api/register` só aceita e-mail com compra ou cadastrado pelo admin).
- **Login**: e-mail + senha (Supabase Auth). "Forgot password" manda link por e-mail e abre `#/nova-senha`.
- **Comprar mais dentro do app**: volume não liberado mostra "Unlock this volume", que abre o checkout Hotmart do produto com o e-mail já preenchido. Ao voltar para a aba, o app recarrega os acessos.
- **PDF protegido**: os PDFs ficam no bucket privado `pdfs` do Supabase; `/api/pdf` só gera link (60s) para quem tem o produto.
- **Admin** (`#/admin`, ou botão "Admin panel" na conta): adicionar, remover, bloquear membros; liberar, tirar ou travar produto de um membro; tornar admin; bloquear produto para todos; editar IDs Hotmart e links de checkout; enviar PDF; ver todos os webhooks recebidos.

O admin inicial é `nkzindo7@gmail.com` (gravado no `supabase/schema.sql`). A senha não fica no código: entre em "First access", digite esse e-mail e crie a senha.

## Configurar (uma vez)
1. **Supabase** (supabase.com, plano grátis): New project.
   - SQL Editor > New query > colar `supabase/schema.sql` > Run.
   - Authentication > Sign In / Providers > Email: deixar **ligado**, e desligar **"Allow new users to sign up"** (a única porta de entrada é o `/api/register`).
   - Authentication > URL Configuration: Site URL = `https://visual-ultrasound-atlas.vercel.app`, e adicionar `https://visual-ultrasound-atlas.vercel.app/**` em Redirect URLs.
   - Project Settings > API: copiar Project URL, a chave `anon public` e a `service_role`.
2. **Vercel** > projeto > Settings > Environment Variables (Production e Preview):
   - `VITE_SUPABASE_URL` e `SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon public
   - `SUPABASE_SERVICE_ROLE_KEY` = service_role (secreta, nunca com VITE_)
   - `HOTMART_HOTTOK` = o hottok da Hotmart (passo 3)
   - Depois: Deployments > Redeploy.
3. **Hotmart** > Ferramentas > Webhook (API e notificações) > Cadastrar webhook:
   - URL: `https://visual-ultrasound-atlas.vercel.app/api/hotmart-webhook`, versão 2.0.0
   - Produtos: todos do funil. Eventos: Compra aprovada, Compra completa, Reembolso, Chargeback, Cancelada, Disputa.
   - Copiar o **hottok** para a variável `HOTMART_HOTTOK`.
4. Entrar no app com `nkzindo7@gmail.com` em "First access", abrir **Admin panel > Produtos** e preencher em cada volume: IDs Hotmart (o código do produto na Hotmart) e link do checkout. Enviar os PDFs pelo mesmo painel.
5. Testar: na Hotmart, "Enviar teste" do webhook e ver a linha em **Admin > Vendas (webhook)**. Depois uma compra real de R$ baixo e reembolso.

## Sem as variáveis
Sem `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` (ex: prévia do AI Studio) o app abre em modo demonstração, sem login, só com o volume principal.

## Arquivos
- `supabase/schema.sql`: tabelas, segurança (RLS), produtos iniciais, admin, bucket.
- `api/hotmart-webhook.ts`, `api/register.ts`, `api/pdf.ts`, `api/admin.ts`, `api/_lib/base.ts`: funções da Vercel.
- `src/lib/acesso.ts`: todas as funções que as telas usam. `src/lib/useAcesso.ts`: hook de login/acessos.
- `src/views/LoginView.tsx`, `src/views/AdminView.tsx`: telas funcionais (o visual pode ser refeito no AI Studio com `PROMPT_AI_STUDIO.md`).

## Zuptos (plataforma atual)
- Webhook: `https://visual-ultrasound-atlas.vercel.app/api/zuptos-webhook?token=SEU_TOKEN`, com o mesmo token na variável `ZUPTOS_TOKEN` da Vercel. Eventos: venda aprovada, reembolso, chargeback.
- No painel admin, em cada produto (atlas-front, quiz-240, flashcards-160, pathology-atlas), coloque em "IDs na plataforma" o ID do produto ou da oferta na Zuptos.
- O leitor procura e-mail, status e ids pelo nome dos campos. Todo webhook fica em Admin > Vendas com o payload completo; se a primeira venda de teste não liberar, o motivo aparece lá.
- O webhook da Hotmart (`/api/hotmart-webhook`) continua disponível.

## Idioma
- Padrão: português (`src/data/content.json`). Para inglês: `VITE_LOCALE=en` e `APP_LOCALE=en` na Vercel (usa `src/data/content.en.json`, que ainda tem flashcards e glossário em português).

## GG Checkout
- Webhook: `https://visual-ultrasound-atlas.vercel.app/api/gg-webhook?token=SEU_TOKEN` (token na tabela app_settings, chave gg_token).
- Mesmo leitor da Zuptos. No painel admin, em "IDs na plataforma", coloque os IDs da Zuptos e do GG no mesmo campo, separados por vírgula.
