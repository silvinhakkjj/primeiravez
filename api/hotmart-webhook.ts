// Webhook da Hotmart (versão 2.0.0).
// URL para cadastrar na Hotmart: https://SEU-DOMINIO/api/hotmart-webhook
// Cada produto do funil (principal, order bump, upsell, downsell) chega como um evento separado,
// com o id do produto na Hotmart. O app procura em app_products.hotmart_product_ids qual volume liberar.
import { admin, json, normEmail } from './_lib/base.js';

const LIBERA = new Set(['PURCHASE_APPROVED', 'PURCHASE_COMPLETE']);
const REVOGA = new Set(['PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_CANCELED', 'PURCHASE_PROTEST']);

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== 'POST') return json(405, { erro: 'Use POST' });

    let body: any;
    try {
      body = await req.json();
    } catch {
      return json(400, { erro: 'JSON inválido' });
    }

    const esperado = process.env.HOTMART_HOTTOK;
    const recebido = req.headers.get('x-hotmart-hottok') || body?.hottok;
    if (!esperado || recebido !== esperado) return json(401, { erro: 'hottok inválido' });

    const event = String(body?.event || '');
    const data = body?.data || {};
    const email = normEmail(data?.buyer?.email);
    const nome = data?.buyer?.name || null;
    const hotmartId = String(data?.product?.id ?? '');
    const transaction = data?.purchase?.transaction || null;

    const db = admin();
    const log = (result: string) =>
      db.from('webhook_events').insert({ event, email, hotmart_product_id: hotmartId, transaction, result, payload: body });

    if (!email || !hotmartId) {
      await log('ignorado: sem e-mail ou produto');
      return json(200, { ok: true, ignorado: true });
    }

    if (!LIBERA.has(event) && !REVOGA.has(event)) {
      await log('ignorado: evento não tratado');
      return json(200, { ok: true, ignorado: true });
    }

    const { data: produtos, error } = await db
      .from('app_products')
      .select('id')
      .contains('hotmart_product_ids', [hotmartId]);
    if (error) {
      await log('erro: ' + error.message);
      return json(500, { erro: error.message });
    }
    if (!produtos?.length) {
      await log('sem produto ligado ao id ' + hotmartId + ' (configure no painel admin)');
      return json(200, { ok: true, semProduto: true });
    }

    if (LIBERA.has(event)) {
      await db.from('members').upsert({ email, name: nome }, { onConflict: 'email', ignoreDuplicates: true });
      for (const p of produtos) {
        // Não reativa acesso bloqueado manualmente pelo admin.
        const { data: atual } = await db
          .from('entitlements')
          .select('status')
          .eq('email', email)
          .eq('product_id', p.id)
          .maybeSingle();
        if (atual?.status === 'blocked') continue;
        await db.from('entitlements').upsert(
          { email, product_id: p.id, status: 'active', source: 'hotmart', transaction, updated_at: new Date().toISOString() },
          { onConflict: 'email,product_id' }
        );
      }
      await log('liberado: ' + produtos.map((p) => p.id).join(', '));
    } else {
      for (const p of produtos) {
        let q = db
          .from('entitlements')
          .update({ status: 'revoked', note: event, updated_at: new Date().toISOString() })
          .eq('email', email)
          .eq('product_id', p.id);
        if (transaction) q = q.eq('transaction', transaction);
        await q;
      }
      await log('revogado: ' + produtos.map((p) => p.id).join(', '));
    }

    return json(200, { ok: true });
  },
};
