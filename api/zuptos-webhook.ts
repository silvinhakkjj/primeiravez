// Webhook da Zuptos: https://SEU-DOMINIO/api/zuptos-webhook?token=SEU_TOKEN
// Token: tabela app_settings (chave zuptos_token) ou variável ZUPTOS_TOKEN na Vercel.
import { receberWebhook } from './_lib/venda.js';

export default {
  fetch: (req: Request) => receberWebhook(req, 'zuptos', 'zuptos_token', 'ZUPTOS_TOKEN'),
};
