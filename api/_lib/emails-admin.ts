// Painel admin > E-mails: modelos prontos, prévia, envio manual e histórico de tudo o que saiu.
import { APP_URL, MARCA, NOMES as NOMES_PRODUTO, FRONT_ID } from './produtos.js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { montarEmail } from './email.js';
import { COPY, PRODUTO_NOME } from './remarketing-copy.js';
import { comUtm, montarRemarketing, ORDEM, transporte } from './remarketing.js';
import { ETAPAS, montarAtivacao } from './ativacao.js';

const NOMES_ACESSO = NOMES_PRODUTO;

export interface Modelo { id: string; grupo: string; nome: string }

export function modelos(): Modelo[] {
  const lista: Modelo[] = [{ id: 'acesso', grupo: 'Acesso', nome: 'Acesso liberado (com o que a pessoa comprou)' }];
  ETAPAS.forEach((e, i) => lista.push({ id: `ativacao-${i}`, grupo: 'Lembrete de primeiro acesso', nome: `${i + 1}. ${e.assunto}` }));
  for (const p of ORDEM) COPY[p].forEach((v, i) => lista.push({ id: `rmk:${p}:${i}`, grupo: `Oferta: ${PRODUTO_NOME[p]}`, nome: `${i + 1}. ${v.assunto}` }));
  return lista;
}

/** Monta o e-mail de um modelo para um destinatário, com os dados dele no banco (nome, compras, conta). */
export async function montar(db: SupabaseClient, modelo: string, email: string) {
  const { data: membro } = await db.from('members').select('name, user_id').eq('email', email).maybeSingle();
  const nome = (membro?.name as string) || null;
  if (modelo === 'acesso') {
    const { data: ents } = await db.from('entitlements').select('product_id').eq('email', email).eq('status', 'active');
    const ids = (ents || []).map((e) => e.product_id as string).filter((p) => NOMES_ACESSO[p]);
    const titulos = (ids.length ? ids : [FRONT_ID]).map((p) => NOMES_ACESSO[p]);
    return montarEmail(email, nome, titulos, !!membro?.user_id);
  }
  const at = /^ativacao-(\d)$/.exec(modelo);
  if (at) {
    const e = ETAPAS[Number(at[1])];
    if (!e) throw new Error('Modelo não existe');
    return montarAtivacao(email, nome, e);
  }
  const rm = /^rmk:([\w-]+):(\d+)$/.exec(modelo);
  if (rm) {
    const v = COPY[rm[1]]?.[Number(rm[2])];
    if (!v) throw new Error('Modelo não existe');
    const { data: prod } = await db.from('app_products').select('checkout_url, checkout_urls').eq('id', rm[1]).maybeSingle();
    const { data: tag } = await db.from('checkout_tags').select('plataforma').eq('email', email).maybeSingle();
    const urls = (prod?.checkout_urls as Record<string, string>) || {};
    const base = urls[(tag?.plataforma as string) || 'zuptos'] || urls.zuptos || (prod?.checkout_url as string) || APP_URL;
    const m = montarRemarketing(email, nome, rm[1], v, comUtm(base, rm[1], 0, 0).replace('utm_medium=remarketing', 'utm_medium=manual'));
    return { assunto: m.assunto, html: m.html, texto: m.texto };
  }
  throw new Error('Modelo não existe');
}

export async function enviar(db: SupabaseClient, modelo: string, email: string, quem: string | null) {
  const tr = transporte();
  if (!tr) throw new Error('Faltam GMAIL_USER e GMAIL_APP_PASSWORD na Vercel.');
  const m = await montar(db, modelo, email);
  const { data: linha } = await db.from('emails_manuais').insert({ email, template: modelo, assunto: m.assunto, enviado_por: quem }).select('id').single();
  try {
    await tr.t.sendMail({ from: `${MARCA} <${tr.user}>`, to: email, replyTo: tr.user, subject: m.assunto, html: m.html, text: m.texto });
    if (linha) await db.from('emails_manuais').update({ status: 'enviado' }).eq('id', linha.id);
  } catch (e: any) {
    if (linha) await db.from('emails_manuais').update({ status: 'erro', erro: String(e?.message || e).slice(0, 300) }).eq('id', linha.id);
    throw e;
  } finally {
    tr.t.close();
  }
  return m.assunto;
}

export interface Envio { quando: string; email: string; tipo: string; detalhe: string; status: string; erro: string | null }

/** Tudo o que saiu, de todas as origens, do mais recente para o mais antigo. */
export async function historico(db: SupabaseClient, filtro: string | null, limite = 300): Promise<Envio[]> {
  const f = (q: any) => (filtro ? q.ilike('email', `%${filtro}%`) : q);
  const [a, r, t, m] = await Promise.all([
    f(db.from('access_emails').select('email, products, status, erro, sent_at')).order('sent_at', { ascending: false }).limit(limite),
    f(db.from('remarketing_envios').select('email, product_id, variante, slot, status, erro, sent_at')).order('sent_at', { ascending: false }).limit(limite),
    f(db.from('ativacao_envios').select('email, etapa, status, erro, sent_at')).order('sent_at', { ascending: false }).limit(limite),
    f(db.from('emails_manuais').select('email, template, assunto, status, erro, sent_at, enviado_por')).order('sent_at', { ascending: false }).limit(limite),
  ]);
  const lista: Envio[] = [];
  for (const x of a.data || []) lista.push({ quando: x.sent_at, email: x.email, tipo: 'Acesso (automático)', detalhe: (x.products || []).map((p: string) => PRODUTO_NOME[p] || (p === FRONT_ID ? MARCA : p)).join(', '), status: x.status, erro: x.erro });
  for (const x of r.data || []) lista.push({ quando: x.sent_at, email: x.email, tipo: 'Oferta (remarketing)', detalhe: `${PRODUTO_NOME[x.product_id] || x.product_id}: ${COPY[x.product_id]?.[x.variante]?.assunto || ''}`, status: x.status, erro: x.erro });
  for (const x of t.data || []) lista.push({ quando: x.sent_at, email: x.email, tipo: 'Lembrete de primeiro acesso', detalhe: `${x.etapa + 1}. ${ETAPAS[x.etapa]?.assunto || ''}`, status: x.status, erro: x.erro });
  for (const x of m.data || []) lista.push({ quando: x.sent_at, email: x.email, tipo: 'Manual (painel)', detalhe: x.assunto || x.template, status: x.status, erro: x.erro });
  return lista.sort((x, y) => (x.quando < y.quando ? 1 : -1)).slice(0, limite);
}
