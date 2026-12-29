// Painel admin: POST /api/admin com "Authorization: Bearer <token>" e { action, ... }.
// Só funciona para members.role = 'admin'.
import { admin, json, normEmail, quemEsta, usuarioPorEmail } from './_lib/base.js';
import { enviarTeste } from './_lib/email.js';
import { testar as testarRemarketing } from './_lib/remarketing.js';
import { enviar as enviarModelo, historico as historicoEmails, modelos, montar as montarModelo } from './_lib/emails-admin.js';

const CAMPOS_PRODUTO = ['title', 'funnel_step', 'hotmart_product_ids', 'checkout_url', 'checkout_urls', 'pdf_path', 'locked', 'sort', 'kind', 'includes'];
const agora = () => new Date().toISOString();

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== 'POST') return json(405, { erro: 'Use POST' });
    const quem = await quemEsta(req);
    if (!quem) return json(401, { erro: 'Faça login' });
    if (quem.role !== 'admin' || quem.blocked) return json(403, { erro: 'Só para admin' });

    let b: any;
    try {
      b = await req.json();
    } catch {
      return json(400, { erro: 'JSON inválido' });
    }
    const db = admin();
    const email = normEmail(b?.email);
    const precisaEmail = () => (!email ? json(400, { erro: 'Informe o e-mail' }) : null);

    switch (b?.action) {
      // Tudo que o painel precisa numa chamada
      case 'overview': {
        const [m, e, p, tg] = await Promise.all([
          db.from('members').select('*').order('created_at', { ascending: false }),
          db.from('entitlements').select('*').order('created_at', { ascending: false }),
          db.from('app_products').select('*').order('sort'),
          db.from('checkout_tags').select('email, plataforma'),
        ]);
        const erro = m.error || e.error || p.error;
        if (erro) return json(500, { erro: erro.message });
        const tags = new Map((tg.data || []).map((x) => [x.email, x.plataforma]));
        const members = (m.data || []).map((x) => ({ ...x, checkout: tags.get(x.email) || null }));
        return json(200, { members, entitlements: e.data, products: p.data });
      }

      case 'events': {
        const { data, error } = await db
          .from('webhook_events')
          .select('id, received_at, event, email, hotmart_product_id, transaction, result, payload')
          .order('received_at', { ascending: false })
          .limit(Math.min(Number(b?.limit) || 100, 200));
        if (error) return json(500, { erro: error.message });
        return json(200, { events: data });
      }

      // Adiciona membro (com ou sem produtos). Ele cria a senha no "Primeiro acesso".
      case 'add-member': {
        const falta = precisaEmail();
        if (falta) return falta;
        const role = b?.role === 'admin' ? 'admin' : 'member';
        const { error } = await db
          .from('members')
          .upsert({ email, name: b?.name || null, role, blocked: false }, { onConflict: 'email' });
        if (error) return json(500, { erro: error.message });
        for (const pid of Array.isArray(b?.products) ? b.products : []) {
          await db
            .from('entitlements')
            .upsert({ email, product_id: pid, status: 'active', source: 'admin', updated_at: agora() }, { onConflict: 'email,product_id' });
        }
        return json(200, { ok: true });
      }

      // Remove de vez: acessos, cadastro e login
      case 'remove-member': {
        const falta = precisaEmail();
        if (falta) return falta;
        if (email === quem.email) return json(400, { erro: 'Você não pode remover a si mesmo' });
        await db.from('entitlements').delete().eq('email', email);
        await db.from('members').delete().eq('email', email);
        const u = await usuarioPorEmail(email);
        if (u) await db.auth.admin.deleteUser(u.id);
        return json(200, { ok: true });
      }

      // Bloqueia/desbloqueia o membro inteiro (some todo o acesso, mas mantém histórico)
      case 'set-checkout': {
        const falta = precisaEmail();
        if (falta) return falta;
        const plataforma = b?.plataforma === 'zuptos' ? 'zuptos' : 'gg';
        const { error } = await db.from('checkout_tags').upsert({ email, plataforma, motivo: 'definido no painel', updated_at: new Date().toISOString() }, { onConflict: 'email' });
        if (error) return json(500, { erro: error.message });
        return json(200, { ok: true });
      }

      case 'test-email': {
        const falta = precisaEmail();
        if (falta) return falta;
        try {
          await enviarTeste(email);
          return json(200, { ok: true });
        } catch (e: any) {
          return json(500, { erro: 'Falhou: ' + String(e?.message || e).slice(0, 300) });
        }
      }

      case 'test-remarketing': {
        const falta = precisaEmail();
        if (falta) return falta;
        try {
          await testarRemarketing(db, email);
          return json(200, { ok: true });
        } catch (e: any) {
          return json(500, { erro: 'Falhou: ' + String(e?.message || e).slice(0, 300) });
        }
      }

      case 'remarketing-stats': {
        const { data } = await db.from('remarketing_envios').select('email, product_id, status, sent_at').order('sent_at', { ascending: false }).limit(500);
        const { count: saidas } = await db.from('remarketing_optout').select('email', { count: 'exact', head: true });
        const { count: ativacao } = await db.from('ativacao_envios').select('email', { count: 'exact', head: true }).eq('status', 'enviado');
        return json(200, { envios: data || [], saidas: saidas || 0, ativacao: ativacao || 0 });
      }

      case 'email-templates':
        return json(200, { modelos: modelos() });

      case 'email-preview': {
        const falta = precisaEmail();
        if (falta) return falta;
        try {
          const m = await montarModelo(db, String(b?.template || ''), email);
          return json(200, { assunto: m.assunto, html: m.html });
        } catch (e: any) {
          return json(400, { erro: String(e?.message || e) });
        }
      }

      case 'email-send': {
        const falta = precisaEmail();
        if (falta) return falta;
        try {
          const assunto = await enviarModelo(db, String(b?.template || ''), email, quem?.email || null);
          return json(200, { ok: true, assunto });
        } catch (e: any) {
          return json(500, { erro: 'Falhou: ' + String(e?.message || e).slice(0, 300) });
        }
      }

      case 'email-history': {
        const filtro = typeof b?.filtro === 'string' && b.filtro.trim() ? b.filtro.trim().toLowerCase() : null;
        return json(200, { envios: await historicoEmails(db, filtro) });
      }

      case 'set-blocked': {
        const falta = precisaEmail();
        if (falta) return falta;
        if (email === quem.email) return json(400, { erro: 'Você não pode bloquear a si mesmo' });
        const blocked = !!b?.blocked;
        const { error } = await db.from('members').upsert({ email, blocked }, { onConflict: 'email' });
        if (error) return json(500, { erro: error.message });
        const u = await usuarioPorEmail(email);
        if (u) await db.auth.admin.updateUserById(u.id, { ban_duration: blocked ? '876000h' : 'none' });
        return json(200, { ok: true });
      }

      case 'set-role': {
        const falta = precisaEmail();
        if (falta) return falta;
        if (email === quem.email) return json(400, { erro: 'Você não pode mudar o próprio cargo' });
        const role = b?.role === 'admin' ? 'admin' : 'member';
        const { error } = await db.from('members').upsert({ email, role }, { onConflict: 'email' });
        if (error) return json(500, { erro: error.message });
        return json(200, { ok: true });
      }

      // Produto de um membro: active (liberar), revoked (tirar), blocked (travar mesmo se ele comprar de novo)
      case 'set-entitlement': {
        const falta = precisaEmail();
        if (falta) return falta;
        const status = ['active', 'revoked', 'blocked'].includes(b?.status) ? b.status : 'active';
        if (!b?.product_id) return json(400, { erro: 'Informe product_id' });
        await db.from('members').upsert({ email }, { onConflict: 'email', ignoreDuplicates: true });
        const { error } = await db
          .from('entitlements')
          .upsert(
            { email, product_id: b.product_id, status, source: 'admin', note: b?.note || null, updated_at: agora() },
            { onConflict: 'email,product_id' }
          );
        if (error) return json(500, { erro: error.message });
        return json(200, { ok: true });
      }

      // Cria ou edita produto (ids da Hotmart, link do checkout, PDF, bloqueado para todos...)
      case 'save-product': {
        const p = b?.product || {};
        if (!p.id || !p.title) return json(400, { erro: 'Produto precisa de id e title' });
        const linha: Record<string, unknown> = { id: String(p.id) };
        for (const k of CAMPOS_PRODUTO) if (k in p) linha[k] = p[k];
        if (typeof linha.hotmart_product_ids === 'string') {
          linha.hotmart_product_ids = String(linha.hotmart_product_ids).split(/[\s,;]+/).filter(Boolean);
        }
        const { error } = await db.from('app_products').upsert(linha, { onConflict: 'id' });
        if (error) return json(500, { erro: error.message });
        return json(200, { ok: true });
      }

      case 'delete-product': {
        if (!b?.id) return json(400, { erro: 'Informe id' });
        const { error } = await db.from('app_products').delete().eq('id', b.id);
        if (error) return json(500, { erro: error.message });
        return json(200, { ok: true });
      }

      // Link de upload para mandar o PDF direto do painel para o bucket privado.
      // Depois do upload, o painel chama save-product com { id, pdf_path: path }.
      case 'pdf-upload-url': {
        if (!b?.id) return json(400, { erro: 'Informe id do produto' });
        const path = `${b.id}-${Date.now()}.pdf`;
        const { data, error } = await db.storage.from('pdfs').createSignedUploadUrl(path);
        if (error || !data) return json(500, { erro: error?.message || 'Falha ao gerar upload' });
        return json(200, { path, token: data.token, signedUrl: data.signedUrl });
      }

      // Links de upload para as imagens das páginas usadas no treino (paginas/<produto>/<pagina>.webp)
      case 'page-upload-urls': {
        const itens: Array<{ product: string; page: number }> = Array.isArray(b?.items) ? b.items.slice(0, 100) : [];
        const out = [];
        for (const it of itens) {
          const path = `paginas/${String(it.product).replace(/[^a-z0-9-]/g, '')}/${Number(it.page)}.webp`;
          const { data, error } = await db.storage.from('pdfs').createSignedUploadUrl(path, { upsert: true });
          if (!error && data) out.push({ product: it.product, page: it.page, path, token: data.token });
        }
        return json(200, { uploads: out });
      }

      default:
        return json(400, { erro: 'Ação desconhecida' });
    }
  },
};
