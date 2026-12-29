// GET /api/remarketing
//  - chamado pelo agendamento da Vercel (vercel.json → crons) 3 vezes por dia: envia a rodada do horário
//  - ?sair=<email>&t=<token>: link "Não quero mais receber ofertas" dos e-mails
import { admin, json, normEmail } from './_lib/base.js';
import { rodar, tokenSaida } from './_lib/remarketing.js';

const pagina = (titulo: string, texto: string) =>
  new Response(
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${titulo}</title></head>
<body style="margin:0;background:#EEF4FF;font-family:Arial,Helvetica,sans-serif;color:#0E1A3A"><div style="max-width:460px;margin:60px auto;background:#fff;border:1px solid #D5DFEE;border-radius:6px;padding:28px 24px;text-align:center">
<p style="font-weight:bold;font-size:20px;margin:0 0 10px">${titulo}</p><p style="color:#5B6478;margin:0">${texto}</p></div></body></html>`,
    { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }
  );

export default {
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const db = admin();

    const sair = url.searchParams.get('sair');
    if (sair !== null) {
      const email = normEmail(sair);
      if (!email || url.searchParams.get('t') !== tokenSaida(email)) return pagina('Link inválido', 'Responda o último e-mail que recebeu pedindo para sair, que a gente remove você da lista.');
      await db.from('remarketing_optout').upsert({ email }, { onConflict: 'email' });
      return pagina('Pronto', 'Você não vai mais receber ofertas por e-mail. Seu acesso ao aplicativo continua normal.');
    }

    // Só o agendamento da Vercel dispara a rodada (com CRON_SECRET, se configurado). Repetir não duplica envio.
    const segredo = process.env.CRON_SECRET;
    const auth = req.headers.get('authorization') || '';
    const ehCron = segredo ? auth === `Bearer ${segredo}` : /vercel-cron/i.test(req.headers.get('user-agent') || '');
    if (!ehCron) return json(401, { erro: 'Só o agendamento' });
    const r = await rodar(db);
    return json(200, r);
  },
};
