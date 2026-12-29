// Webhook do GG Checkout: https://SEU-DOMINIO/api/gg-webhook?token=SEU_TOKEN
// Token: tabela app_settings (chave gg_token) ou variável GG_TOKEN na Vercel.
// Mesmo leitor da Zuptos: procura e-mail, status e id do produto pelo nome dos campos e salva tudo em Admin > Vendas.
import { receberWebhook } from './_lib/venda.js';

export default {
  fetch: (req: Request) => receberWebhook(req, 'gg', 'gg_token', 'GG_TOKEN'),
};
