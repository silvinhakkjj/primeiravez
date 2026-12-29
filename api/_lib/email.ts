// E-mail de acesso enviado logo depois que a compra é aprovada.
// Sai pelo Gmail do produto (SMTP). Variáveis na Vercel: GMAIL_USER e GMAIL_APP_PASSWORD (senha de app do Google).
// Sem as variáveis, não envia nada e o webhook segue normal.
import type { SupabaseClient } from '@supabase/supabase-js';
import { APP_URL, MARCA, NOMES as NOMES_PRODUTO, FRONT_ID, COR } from './produtos.js';
import nodemailer from 'nodemailer';

const NOMES = NOMES_PRODUTO;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function montarEmail(email: string, nome: string | null, titulos: string[], temConta: boolean) {
  const primeiroNome = (nome || '').trim().split(/\s+/)[0] || '';
  const link = temConta ? APP_URL : `${APP_URL}/?primeiro=1&email=${encodeURIComponent(email)}`;
  const so_adicional = !titulos.some((t) => t.startsWith(MARCA));
  const assunto = so_adicional ? `Liberado no seu app: ${titulos.join(', ')}` : `Seu acesso ao ${MARCA} está liberado`;
  const passos = temConta
    ? `<p style="margin:0 0 6px">Entre no aplicativo com o e-mail <b>${esc(email)}</b> e a senha que você já criou. O material novo já aparece na sua conta.</p>`
    : `<p style="margin:0 0 10px"><b>Como entrar (leva 1 minuto):</b></p>
       <p style="margin:0 0 6px">1. Toque no botão abaixo.</p>
       <p style="margin:0 0 6px">2. Na tela de primeiro acesso, use o e-mail <b>${esc(email)}</b>.</p>
       <p style="margin:0 0 6px">3. Crie sua senha. Pronto: o kit e tudo o que você comprou já estarão lá.</p>`;
  const itens = titulos.map((t) => `<tr><td style="padding:6px 0;font-size:15px;color:${COR.titulo}">&#10003;&nbsp; ${esc(t)}</td></tr>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:${COR.fundo};font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:${COR.fundo};padding:24px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${COR.borda};border-radius:6px">
<tr><td style="background:${COR.topo};padding:18px 24px;border-radius:6px 6px 0 0;color:#ffffff;font-size:18px;font-weight:bold">${MARCA}</td></tr>
<tr><td style="padding:26px 24px 8px;color:${COR.texto};font-size:15px;line-height:1.55">
<p style="margin:0 0 14px;font-size:20px;font-weight:bold;color:${COR.titulo}">${primeiroNome ? `Olá, ${esc(primeiroNome)}! ` : ''}Sua compra foi aprovada.</p>
<p style="margin:0 0 10px">Já liberamos no aplicativo:</p>
${so_adicional ? '' : `<a href="${link}" style="display:block;margin:0 0 16px"><img src="${APP_URL}/img/email/banner-pvs-front-v1.jpg" width="510" alt="${MARCA}" style="display:block;width:100%;max-width:510px;height:auto;border:0;border-radius:4px"></a>`}
<table cellpadding="0" cellspacing="0" style="margin:0 0 18px">${itens}</table>
${passos}
</td></tr>
<tr><td align="center" style="padding:16px 24px 26px">
<a href="${link}" style="display:inline-block;background:${COR.botao};border-bottom:3px solid ${COR.botaoBorda};color:${COR.botaoTexto};text-decoration:none;font-weight:bold;font-size:15px;padding:14px 28px;border-radius:4px">ACESSAR O APLICATIVO</a>
<p style="margin:14px 0 0;font-size:12px;color:${COR.suave}">Se o botão não abrir, copie este endereço no navegador:<br><span style="color:${COR.link}">${link}</span></p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid ${COR.borda};font-size:13px;color:${COR.suave};line-height:1.5">
Abre no celular, tablet ou computador, direto no navegador, sem instalar nada. Dúvidas? É só responder este e-mail.<br>Equipe ${MARCA}
</td></tr></table></td></tr></table></body></html>`;
  const texto = `${primeiroNome ? `Olá, ${primeiroNome}! ` : ''}Sua compra foi aprovada.\n\nJá liberamos no aplicativo:\n${titulos.map((t) => '- ' + t).join('\n')}\n\n${temConta ? `Entre com o e-mail ${email} e a senha que você já criou.` : `Como entrar:\n1. Abra ${link}\n2. Na tela de primeiro acesso, use o e-mail ${email}\n3. Crie sua senha.`}\n\nAcesse: ${link}\n\nDúvidas? É só responder este e-mail.\nEquipe ${MARCA}`;
  return { assunto, html, texto };
}

/** Envio direto (lança erro). Usado pelo teste do painel admin. */
export async function enviarTeste(para: string) {
  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass) throw new Error('Faltam GMAIL_USER e/ou GMAIL_APP_PASSWORD na Vercel (ou falta o Redeploy depois de salvar).');
  const { assunto, html, texto } = montarEmail(para, 'Teste', [NOMES[FRONT_ID], NOMES['pvs-reforco-casa']], false);
  const t = nodemailer.createTransport({ service: 'gmail', auth: { user, pass: pass.replace(/\s/g, '') } });
  await t.sendMail({ from: `${MARCA} <${user}>`, to: para, replyTo: user, subject: '[TESTE] ' + assunto, html, text: texto });
}

/** Envia o e-mail de acesso uma vez por (e-mail, transação). Nunca lança erro: falha fica registrada em access_emails. */
export async function enviarAcesso(db: SupabaseClient, email: string, nome: string | null, produtos: string[], transaction: string | null) {
  const user = process.env.GMAIL_USER, pass = process.env.GMAIL_APP_PASSWORD;
  if (!user || !pass || !produtos.length) return 'sem envio';
  const tx = transaction || 'sem-transacao-' + produtos.sort().join('+');
  try {
    const { error: dup } = await db.from('access_emails').insert({ email, transaction: tx, products: produtos });
    if (dup) return 'já enviado';
    const { data: membro } = await db.from('members').select('user_id').eq('email', email).maybeSingle();
    const titulos = produtos.map((p) => NOMES[p] || p);
    const { assunto, html, texto } = montarEmail(email, nome, titulos, !!membro?.user_id);
    const t = nodemailer.createTransport({ service: 'gmail', auth: { user, pass: pass.replace(/\s/g, '') } });
    await t.sendMail({ from: `${MARCA} <${user}>`, to: email, replyTo: user, subject: assunto, html, text: texto });
    await db.from('access_emails').update({ status: 'enviado' }).eq('email', email).eq('transaction', tx);
    return 'e-mail enviado';
  } catch (e: any) {
    await db.from('access_emails').update({ status: 'erro', erro: String(e?.message || e).slice(0, 300) }).eq('email', email).eq('transaction', tx);
    return 'e-mail falhou';
  }
}
