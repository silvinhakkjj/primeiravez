// Remarketing por e-mail para quem comprou o front pela Zuptos.
// Três envios por dia (manhã, tarde, noite) durante 15 dias, sempre de um produto que a pessoa ainda não tem.
// Comprou o produto: ele sai da rotação. Comprou tudo, pediu para sair, pediu reembolso ou passaram 15 dias: para.
import type { SupabaseClient } from '@supabase/supabase-js';
import { createHmac } from 'node:crypto';
import { APP_URL, MARCA, FRONT_ID, ORDEM as ORDEM_PRODUTOS, COR } from './produtos.js';
import nodemailer from 'nodemailer';
import { COPY, PRODUTO_NOME, type Variante } from './remarketing-copy.js';
import { rodarAtivacao } from './ativacao.js';

export const DIAS = 15;
export const ORDEM = ORDEM_PRODUTOS;
const LIMITE_POR_RODADA = 150; // o Gmail aceita ~500 por dia, somando o e-mail de acesso
const ESPERA_MIN_HORAS = 2; // não manda nada nas 2 primeiras horas depois da compra

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Data (AAAA-MM-DD) e hora no horário de Brasília. */
export function agoraBrasilia(d = new Date()) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(d);
  const v = (t: string) => p.find((x) => x.type === t)!.value;
  return { dia: `${v('year')}-${v('month')}-${v('day')}`, hora: Number(v('hour')) };
}
export const slotDaHora = (hora: number) => (hora < 12 ? 1 : hora < 18 ? 2 : 3);

export function tokenSaida(email: string) {
  const segredo = process.env.SUPABASE_SERVICE_ROLE_KEY || 'pvs';
  return createHmac('sha256', segredo).update('sair:' + email).digest('hex').slice(0, 24);
}
export const linkSaida = (email: string) => `${APP_URL}/api/remarketing?sair=${encodeURIComponent(email)}&t=${tokenSaida(email)}`;

export function comUtm(url: string, produto: string, dia: number, slot: number) {
  const u = new URL(url);
  u.searchParams.set('utm_source', 'email');
  u.searchParams.set('utm_medium', 'remarketing');
  u.searchParams.set('utm_campaign', 'pvs-remarketing');
  u.searchParams.set('utm_content', `${produto}-d${dia + 1}-s${slot}`);
  return u.toString();
}

export function montarRemarketing(email: string, nome: string | null, produto: string, v: Variante, link: string) {
  const primeiro = (nome || '').trim().split(/\s+/)[0] || '';
  const sair = linkSaida(email);
  const paragrafos = v.texto.map((t) => `<p style="margin:0 0 12px">${esc(t)}</p>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:${COR.fundo};font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:${COR.fundo};padding:24px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${COR.borda};border-radius:6px">
<tr><td style="background:${COR.topo};padding:18px 24px;border-radius:6px 6px 0 0;color:#ffffff;font-size:18px;font-weight:bold">${MARCA}</td></tr>
<tr><td style="padding:0"><a href="${link}" style="display:block"><img src="${APP_URL}/img/email/banner-${produto}-v1.jpg" width="560" alt="${esc(PRODUTO_NOME[produto] || '')}" style="display:block;width:100%;max-width:560px;height:auto;border:0"></a></td></tr>
<tr><td style="padding:26px 24px 6px;color:${COR.texto};font-size:15px;line-height:1.6">
<p style="margin:0 0 6px;font-size:12px;color:${COR.link};font-weight:bold;letter-spacing:1px;text-transform:uppercase">${esc(PRODUTO_NOME[produto] || '')}</p>
<p style="margin:0 0 14px;font-size:20px;font-weight:bold;color:${COR.titulo};line-height:1.3">${esc(v.titulo)}</p>
${primeiro ? `<p style="margin:0 0 12px">Olá, ${esc(primeiro)}!</p>` : ''}
${paragrafos}
</td></tr>
<tr><td align="center" style="padding:10px 24px 28px">
<a href="${link}" style="display:inline-block;background:${COR.botao};border-bottom:3px solid ${COR.botaoBorda};color:${COR.botaoTexto};text-decoration:none;font-weight:bold;font-size:15px;padding:14px 28px;border-radius:4px">${esc(v.botao.toUpperCase())}</a>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid ${COR.borda};font-size:12px;color:${COR.suave};line-height:1.5">
Você recebe este e-mail porque comprou o ${MARCA}. Dúvidas? É só responder.<br>
<a href="${sair}" style="color:${COR.suave}">Não quero mais receber ofertas</a>
</td></tr></table></td></tr></table></body></html>`;
  const texto = `${primeiro ? 'Olá, ' + primeiro + '!\n\n' : ''}${v.titulo}\n\n${v.texto.join('\n\n')}\n\n${v.botao}: ${link}\n\nNão quero mais receber ofertas: ${sair}`;
  return { assunto: v.assunto, html, texto, sair };
}

export function transporte() {
  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) return null;
  return { user, t: nodemailer.createTransport({ service: 'gmail', pool: true, maxConnections: 1, auth: { user, pass: pass.replace(/\s/g, '') } }) };
}

/** Monta o e-mail certo para uma pessoa: produto que falta (em rodízio) e a próxima variação dele. */
export function escolher(faltando: string[], enviados: { product_id: string }[]) {
  const ordem = ORDEM.filter((p) => faltando.includes(p));
  if (!ordem.length) return null;
  const produto = ordem[enviados.length % ordem.length];
  const vezes = enviados.filter((e) => e.product_id === produto).length;
  const lista = COPY[produto];
  return { produto, variante: vezes % lista.length, v: lista[vezes % lista.length] };
}

/** Uma rodada (chamada pelo agendamento da Vercel 3 vezes por dia). */
export async function rodar(db: SupabaseClient, agora = new Date()) {
  const tr = transporte();
  if (!tr) return { ok: false, motivo: 'faltam GMAIL_USER e GMAIL_APP_PASSWORD' };
  const { dia, hora } = agoraBrasilia(agora);
  const slot = slotDaHora(hora);
  const inicio = new Date(agora.getTime() - DIAS * 86400000).toISOString();

  // Compradores do front pela Zuptos nos últimos 15 dias, com acesso ativo
  const { data: fronts, error } = await db
    .from('entitlements')
    .select('email, created_at')
    .eq('product_id', FRONT_ID)
    .eq('status', 'active')
    .eq('source', 'zuptos')
    .gte('created_at', inicio);
  if (error) return { ok: false, motivo: error.message };

  const { data: produtos } = await db.from('app_products').select('id, checkout_url, checkout_urls').in('id', ORDEM);
  const linkDe = (id: string) => {
    const p = (produtos || []).find((x) => x.id === id);
    return (p?.checkout_urls as any)?.zuptos || p?.checkout_url || APP_URL;
  };

  // Primeiro os lembretes de ativação (quem ainda não criou a senha); quem recebe um não recebe oferta nesta rodada
  const ativ = await rodarAtivacao(db, tr, agora, LIMITE_POR_RODADA);
  const resumo = { ok: true, dia, slot, candidatos: fronts?.length || 0, enviados: 0, pulados: 0, erros: 0, ativacao: ativ.resumo };
  for (const f of fronts || []) {
    if (resumo.enviados + ativ.resumo.enviados >= LIMITE_POR_RODADA) break;
    const email = f.email as string;
    if (ativ.recebeu.has(email)) { resumo.pulados++; continue; }
    const compra = new Date(f.created_at as string);
    if (agora.getTime() - compra.getTime() < ESPERA_MIN_HORAS * 3600000) { resumo.pulados++; continue; }
    const diaN = Math.floor((agora.getTime() - compra.getTime()) / 86400000);

    const [{ data: sair }, { data: membro }, { data: tem }, { data: enviados }] = await Promise.all([
      db.from('remarketing_optout').select('email').eq('email', email).maybeSingle(),
      db.from('members').select('name, blocked').eq('email', email).maybeSingle(),
      db.from('entitlements').select('product_id').eq('email', email).eq('status', 'active').in('product_id', ORDEM),
      db.from('remarketing_envios').select('product_id').eq('email', email).order('sent_at'),
    ]);
    if (sair || membro?.blocked) { resumo.pulados++; continue; }
    const possui = new Set((tem || []).map((x) => x.product_id as string));
    const escolha = escolher(ORDEM.filter((p) => !possui.has(p)), enviados || []);
    if (!escolha) { resumo.pulados++; continue; }

    // Reserva o horário antes de enviar: se o agendamento rodar duas vezes, não duplica
    const { error: dup } = await db.from('remarketing_envios').insert({ email, dia, slot, product_id: escolha.produto, variante: escolha.variante });
    if (dup) { resumo.pulados++; continue; }

    const link = comUtm(linkDe(escolha.produto), escolha.produto, diaN, slot);
    const m = montarRemarketing(email, (membro?.name as string) || null, escolha.produto, escolha.v, link);
    try {
      await tr.t.sendMail({
        from: `${MARCA} <${tr.user}>`, to: email, replyTo: tr.user, subject: m.assunto, html: m.html, text: m.texto,
        headers: { 'List-Unsubscribe': `<${m.sair}>, <mailto:${tr.user}?subject=sair>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      });
      await db.from('remarketing_envios').update({ status: 'enviado' }).eq('email', email).eq('dia', dia).eq('slot', slot);
      resumo.enviados++;
    } catch (e: any) {
      await db.from('remarketing_envios').update({ status: 'erro', erro: String(e?.message || e).slice(0, 300) }).eq('email', email).eq('dia', dia).eq('slot', slot);
      resumo.erros++;
    }
  }
  tr.t.close();
  return resumo;
}

/** Teste do painel admin: manda uma variação de cada produto para o e-mail informado. */
export async function testar(db: SupabaseClient, para: string) {
  const tr = transporte();
  if (!tr) throw new Error('Faltam GMAIL_USER e GMAIL_APP_PASSWORD na Vercel.');
  const { data: produtos } = await db.from('app_products').select('id, checkout_url, checkout_urls').in('id', ORDEM);
  for (const id of ORDEM) {
    const p = (produtos || []).find((x) => x.id === id);
    const lista = COPY[id];
    const v = lista[Math.floor(Math.random() * lista.length)];
    const link = comUtm((p?.checkout_urls as any)?.zuptos || p?.checkout_url || APP_URL, id, 0, 0);
    const m = montarRemarketing(para, 'Teste', id, v, link);
    await tr.t.sendMail({ from: `${MARCA} <${tr.user}>`, to: para, replyTo: tr.user, subject: '[TESTE] ' + m.assunto, html: m.html, text: m.texto });
  }
  tr.t.close();
}
