// Fluxo de ativação: quem comprou o kit e ainda não criou a senha recebe lembretes para fazer o primeiro acesso.
// Roda nos mesmos horários do remarketing (crons do vercel.json). Para sozinho quando a pessoa cria a conta.
// Na rodada em que a pessoa recebe um lembrete de ativação, ela não recebe oferta (no máximo 1 e-mail por horário).
import { APP_URL, MARCA, FRONT_ID, COR } from './produtos.js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Transporter } from 'nodemailer';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

interface Etapa { horas: number; assunto: string; titulo: string; texto: string[]; botao: string }

// Horas depois da compra a partir das quais cada lembrete pode sair (sai na rodada seguinte a esse ponto)
export const ETAPAS: Etapa[] = [
  {
    horas: 12,
    assunto: 'Seu kit está esperando por você',
    titulo: 'Falta só criar a sua senha',
    texto: [
      `Seu acesso ao ${MARCA} já está liberado, mas você ainda não entrou no aplicativo.`,
      'Leva 1 minuto: toque no botão, confirme o e-mail da compra e crie sua senha. O kit e os 3 bônus aparecem na hora.',
    ],
    botao: 'Criar minha senha',
  },
  {
    horas: 36,
    assunto: 'Você ainda não abriu o seu kit',
    titulo: 'Seu material está pronto, só falta você',
    texto: [
      'A história social, o painel, o quadro de incentivo, os cartões e os bônus já estão na sua conta. Para ver, basta fazer o primeiro acesso.',
      'Não precisa instalar nada: o aplicativo abre direto no navegador do celular, tablet ou computador.',
    ],
    botao: 'Fazer meu primeiro acesso',
  },
  {
    horas: 72,
    assunto: 'Teve algum problema para entrar?',
    titulo: 'Se travou em algum passo, a gente ajuda',
    texto: [
      'Notamos que você ainda não criou sua senha. Se apareceu alguma mensagem estranha ou você não achou o link, é só responder este e-mail que a gente resolve.',
      'Dica: use exatamente o mesmo e-mail da compra. O botão abaixo já abre a tela certa com ele preenchido.',
    ],
    botao: 'Entrar no aplicativo',
  },
  {
    horas: 120,
    assunto: 'Comece hoje: imprima o painel',
    titulo: 'O primeiro passo leva 10 minutos',
    texto: [
      'Comece pelo painel passo a passo: imprima, plastifique e cole na parede do banheiro, na altura da criança. Depois leia a história social com ela.',
      'Para baixar, falta só criar sua senha no botão abaixo.',
    ],
    botao: 'Criar senha e começar',
  },
  {
    horas: 192,
    assunto: 'Lembrete: sua garantia está correndo',
    titulo: 'Use antes de decidir',
    texto: [
      'Você tem 7 dias de garantia a partir da compra. O melhor jeito de saber se o kit serve para você é usar.',
      'Crie sua senha, imprima o material e tire suas conclusões com ele na mão.',
    ],
    botao: 'Acessar agora',
  },
  {
    horas: 288,
    assunto: 'Seu acesso continua liberado',
    titulo: 'Quando quiser, ele está lá',
    texto: [
      `Este é o último lembrete: seu acesso ao ${MARCA} segue ativo e todo o material que você comprou está guardado na sua conta.`,
      'No dia em que for começar o desfralde, é só criar a senha pelo botão abaixo.',
    ],
    botao: 'Criar minha senha',
  },
];
export const DIAS_ATIVACAO = 15;

export function montarAtivacao(email: string, nome: string | null, e: Etapa) {
  const primeiro = (nome || '').trim().split(/\s+/)[0] || '';
  const u = new URL(APP_URL + '/');
  u.searchParams.set('primeiro', '1');
  u.searchParams.set('email', email);
  u.searchParams.set('utm_source', 'email');
  u.searchParams.set('utm_medium', 'ativacao');
  u.searchParams.set('utm_campaign', 'pvs-ativacao');
  const link = u.toString();
  const paragrafos = e.texto.map((t) => `<p style="margin:0 0 12px">${esc(t)}</p>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:${COR.fundo};font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:${COR.fundo};padding:24px 12px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${COR.borda};border-radius:6px">
<tr><td style="background:${COR.topo};padding:18px 24px;border-radius:6px 6px 0 0;color:#ffffff;font-size:18px;font-weight:bold">${MARCA}</td></tr>
<tr><td style="padding:0"><a href="${link}" style="display:block"><img src="${APP_URL}/img/email/banner-pvs-front-v1.jpg" width="560" alt="${MARCA}" style="display:block;width:100%;max-width:560px;height:auto;border:0"></a></td></tr>
<tr><td style="padding:26px 24px 6px;color:${COR.texto};font-size:15px;line-height:1.6">
<p style="margin:0 0 14px;font-size:20px;font-weight:bold;color:${COR.titulo};line-height:1.3">${esc(e.titulo)}</p>
${primeiro ? `<p style="margin:0 0 12px">Olá, ${esc(primeiro)}!</p>` : ''}
${paragrafos}
<p style="margin:0 0 12px;font-size:14px;color:${COR.suave}">E-mail da compra: <b style="color:${COR.titulo}">${esc(email)}</b></p>
</td></tr>
<tr><td align="center" style="padding:10px 24px 26px">
<a href="${link}" style="display:inline-block;background:${COR.botao};border-bottom:3px solid ${COR.botaoBorda};color:${COR.botaoTexto};text-decoration:none;font-weight:bold;font-size:15px;padding:14px 28px;border-radius:4px">${esc(e.botao.toUpperCase())}</a>
<p style="margin:14px 0 0;font-size:12px;color:${COR.suave}">Se o botão não abrir, copie este endereço no navegador:<br><span style="color:${COR.link}">${esc(APP_URL)}</span></p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid ${COR.borda};font-size:12px;color:${COR.suave};line-height:1.5">
Você recebe este lembrete porque comprou o ${MARCA} e ainda não fez o primeiro acesso. Ele para assim que você criar sua senha. Dúvidas? É só responder.
</td></tr></table></td></tr></table></body></html>`;
  const texto = `${primeiro ? 'Olá, ' + primeiro + '!\n\n' : ''}${e.titulo}\n\n${e.texto.join('\n\n')}\n\nE-mail da compra: ${email}\n\n${e.botao}: ${link}\n\nDúvidas? É só responder este e-mail.`;
  return { assunto: e.assunto, html, texto };
}

/** Próxima etapa devida para quem comprou em `compra` e já recebeu `feitas` etapas. */
export function etapaDevida(compra: Date, agora: Date, feitas: number[]) {
  const horas = (agora.getTime() - compra.getTime()) / 3600000;
  if (horas > DIAS_ATIVACAO * 24) return null;
  // a etapa mais avançada já vencida que ainda não foi enviada (pula as atrasadas para não mandar várias seguidas)
  let devida: number | null = null;
  ETAPAS.forEach((e, i) => { if (horas >= e.horas && !feitas.includes(i)) devida = i; });
  if (devida === null) return null;
  const ultimaFeita = feitas.length ? Math.max(...feitas) : -1;
  return devida > ultimaFeita ? devida : null;
}

/** Envia os lembretes de ativação devidos nesta rodada. Devolve os e-mails que receberam algo. */
export async function rodarAtivacao(db: SupabaseClient, tr: { user: string; t: Transporter }, agora: Date, limite: number) {
  const recebeu = new Set<string>();
  const resumo = { candidatos: 0, enviados: 0, erros: 0 };
  const inicio = new Date(agora.getTime() - DIAS_ATIVACAO * 86400000).toISOString();
  const { data: fronts } = await db
    .from('entitlements')
    .select('email, created_at')
    .eq('product_id', FRONT_ID)
    .eq('status', 'active')
    .gte('created_at', inicio);
  for (const f of fronts || []) {
    if (resumo.enviados >= limite) break;
    const email = f.email as string;
    const { data: membro } = await db.from('members').select('name, user_id, blocked').eq('email', email).maybeSingle();
    if (!membro || membro.user_id || membro.blocked) continue;
    resumo.candidatos++;
    const { data: feitas } = await db.from('ativacao_envios').select('etapa').eq('email', email);
    const etapa = etapaDevida(new Date(f.created_at as string), agora, (feitas || []).map((x) => x.etapa as number));
    if (etapa === null) continue;
    const { error: dup } = await db.from('ativacao_envios').insert({ email, etapa });
    if (dup) continue;
    const m = montarAtivacao(email, (membro.name as string) || null, ETAPAS[etapa]);
    try {
      await tr.t.sendMail({ from: `${MARCA} <${tr.user}>`, to: email, replyTo: tr.user, subject: m.assunto, html: m.html, text: m.texto });
      await db.from('ativacao_envios').update({ status: 'enviado' }).eq('email', email).eq('etapa', etapa);
      resumo.enviados++;
      recebeu.add(email);
    } catch (e: any) {
      await db.from('ativacao_envios').update({ status: 'erro', erro: String(e?.message || e).slice(0, 300) }).eq('email', email).eq('etapa', etapa);
      resumo.erros++;
    }
  }
  return { recebeu, resumo };
}
