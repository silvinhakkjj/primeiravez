// Leitura genérica de avisos de venda (Zuptos, GG Checkout e outras plataformas sem formato público).
// Procura e-mail do comprador, status, id do produto/oferta e id do pedido pelo nome dos campos,
// em qualquer nível do JSON, e libera ou tira o acesso. Todo aviso fica salvo em webhook_events.
import { admin, json, normEmail } from './base.js';
import { liberar, produtosDaVenda, revogar } from './entrega.js';
import { enviarAcesso } from './email.js';

const APROVADO = /(approv|aprovad|paid|pago|complet|succeed|confirm|sale_approved|purchase_approved)/i;
const PENDENTE = /(unpaid|not_paid|waiting|pending|aguard|pendente|refused|recusad|expired|expirad|abandon|gerado|created)/i;
const RECUSADO = /(refus|recusad|declin|denied|negad|fail|falh|expired|expirad|rejeit|reject)/i;
const CANCELADO = /(refund|reembols|chargeback|estorn|cancel|disput|contest|revers)/i;

type J = Record<string, any>;

/** Percorre o JSON e devolve [caminho, chave, valor] de cada campo simples. */
function campos(obj: any, caminho = ''): Array<[string, string, any]> {
  const out: Array<[string, string, any]> = [];
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      const c = caminho ? `${caminho}.${k}` : k;
      if (v && typeof v === 'object') out.push(...campos(v, c));
      else out.push([c.toLowerCase(), k.toLowerCase(), v]);
    }
  }
  return out;
}

/** Itens da venda com id, tipo (main, orderbump, upsell...) e título, quando a plataforma manda. */
function lerItens(body: J): Array<{ id: string; type: string; title: string }> {
  const out = new Map<string, { id: string; type: string; title: string }>();
  const visitar = (o: any, dentro: boolean) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) return o.forEach((x) => visitar(x, dentro));
    if (dentro && (o.id || o.code || o.hash) && (o.title || o.name || o.type)) {
      const id = String(o.id ?? o.code ?? o.hash);
      // Zuptos não manda "type": usa is_order_bump (false = produto principal da venda)
      const tipo = o.type ?? (o.is_order_bump === true ? 'orderbump' : o.is_order_bump === false ? 'main' : '');
      if (!out.has(id)) out.set(id, { id, type: String(tipo), title: String(o.title ?? o.name ?? '') });
    }
    for (const [k, v] of Object.entries(o)) visitar(v, dentro || /^(product|products|produto|produtos|items|itens|offer|offers|oferta)$/i.test(k));
  };
  visitar(body, false);
  return [...out.values()];
}

export function lerVenda(body: J) {
  const fs = campos(body);
  const valor = (pred: (c: string, k: string) => boolean) => fs.find(([c, k, v]) => v !== null && v !== '' && pred(c, k))?.[2];

  const email = normEmail(
    valor((c, k) => k === 'email' && /(customer|buyer|client|comprador|cliente|user|payer)/.test(c)) ?? valor((_c, k) => k === 'email')
  );
  const nome =
    valor((c, k) => (k === 'name' || k === 'nome' || k === 'full_name') && /(customer|buyer|client|comprador|cliente)/.test(c)) ?? null;

  // Nome do evento (ex: "pix.paid", "card_paid") pesa mais que campos de status soltos no payload
  const evento = fs
    .filter(([c, k]) => ['event', 'event_type', 'type', 'trigger', 'event_name'].includes(k) && !c.includes('.'))
    .map(([, , v]) => String(v))
    .join(' ');
  const status = [
    evento,
    ...fs
      .filter(([, k]) => ['event', 'type', 'status', 'event_type', 'payment_status', 'order_status', 'situacao', 'situation', 'trigger'].includes(k))
      .map(([, , v]) => String(v)),
  ].join(' ');

  const idsProduto = fs
    .filter(([c, k]) => {
      const dentroDeProduto = /(product|produto|offer|oferta|item|plan|plano)/.test(c);
      const chaveDeId = ['id', 'code', 'hash', 'uuid', 'codigo', 'sku'].includes(k);
      const chaveDireta = /^(product|produto|offer|oferta|plan)_?(id|code|hash|uuid|codigo)$/.test(k);
      return (dentroDeProduto && chaveDeId) || chaveDireta;
    })
    .map(([, , v]) => String(v));

  const transaction =
    valor((c, k) => ['transaction', 'transaction_id', 'order_id', 'sale_id', 'pedido_id', 'order_code', 'sale_code'].includes(k)) ??
    valor((c, k) => k === 'id' && /^(data\.)?(order|sale|pedido|transaction|venda)\.id$/.test(c)) ??
    valor((c) => c === 'payment.id' || c === 'data.payment.id' || c === 'order.id') ??
    valor((c, k) => c === 'id' || c === 'data.id') ??
    null;

  return { email, nome: nome ? String(nome) : null, status, evento, itens: lerItens(body), idsProduto, transaction: transaction ? String(transaction) : null };
}


// Primeira venda de um produto ainda sem id ligado: reconhece pelo tipo e pelo título e grava o id
// no produto do app (as próximas vendas já casam direto pelo id).
const REGRAS: Array<{ produto: string; teste: (it: { type: string; title: string }) => boolean }> = [
  { produto: 'pvs-reforco-casa', teste: (it) => /(refor[cç]o|para casa|upsell)/i.test(it.title) },
  { produto: 'pvs-bump-1', teste: (it) => /higiene|autocuidado/i.test(it.title) },
  { produto: 'pvs-bump-2', teste: (it) => /ampliad/i.test(it.title) },
  { produto: 'pvs-bump-3', teste: (it) => /incentivo extra|quadro.*extra|adesivo/i.test(it.title) },
  // Principal: tipo main (GG) / is_order_bump false (Zuptos), ou o nome do kit. Fica por último: bumps e upsell são testados antes.
  { produto: 'pvs-front', teste: (it) => /^main$/i.test(it.type) || /(primeira vez sozinho|desfralde|uso do banheiro|kit completo)/i.test(it.title) },
]

async function vincularPorNome(db: ReturnType<typeof admin>, itens: Array<{ id: string; type: string; title: string }>, jaAchados: string[]) {
  const novos: string[] = [];
  if (!itens.length) return novos;
  const { data: ligados } = await db.from('app_products').select('id, hotmart_product_ids').overlaps('hotmart_product_ids', itens.map((i) => i.id));
  const idsLigados = new Set((ligados || []).flatMap((p: any) => p.hotmart_product_ids as string[]));
  for (const it of itens) {
    if (idsLigados.has(it.id)) continue;
    const regra = REGRAS.find((r) => r.teste(it));
    if (!regra || jaAchados.includes(regra.produto) || novos.includes(regra.produto)) continue;
    const { data: prod } = await db.from('app_products').select('hotmart_product_ids').eq('id', regra.produto).maybeSingle();
    if (!prod) continue;
    await db
      .from('app_products')
      .update({ hotmart_product_ids: [...new Set([...(prod.hotmart_product_ids || []), it.id])] })
      .eq('id', regra.produto);
    novos.push(regra.produto);
  }
  return novos;
}

// Plataformas sem id de produto no aviso (ex: Zuptos): reconhece pelo código do checkout em
// qualquer parte do aviso ou pelo nome do produto/oferta.
const NOMES: Array<[string, RegExp]> = [
  ['pvs-reforco-casa', /(refor[cç]o|para casa|upsell)/i],
  ['pvs-bump-1', /higiene|autocuidado/i],
  ['pvs-bump-2', /ampliad/i],
  ['pvs-bump-3', /incentivo extra|quadro.*extra|adesivo/i],
  ['pvs-front', /(primeira vez sozinho|desfralde|uso do banheiro|front|principal|kit completo)/i],
]

async function produtosSemId(db: ReturnType<typeof admin>, texto: string, body: J): Promise<string[]> {
  const achados = new Set<string>();
  const { data: prods } = await db.from('app_products').select('id, hotmart_product_ids');
  for (const p of prods || []) {
    for (const id of (p.hotmart_product_ids || []) as string[]) if (id.length >= 8 && texto.includes(id)) achados.add(p.id);
  }
  if (achados.size) return [...achados];
  const nomes = campos(body)
    .filter(([c, k, v]) => typeof v === 'string' && (
      (/(product|produto|offer|oferta|item|plan|plano)/.test(c) && /^(name|nome|title|titulo|description|descricao)$/.test(k)) ||
      /^(product|produto|offer|oferta|plan|plano)_?(name|nome|title|titulo)$/.test(k)))
    .map(([, , v]) => String(v));
  for (const n of nomes) {
    const r = NOMES.find(([, re]) => re.test(n));
    if (r) achados.add(r[0]);
  }
  return [...achados];
}

/** Trata um POST de webhook: confere o token (app_settings.<chave> ou variável de ambiente) e processa a venda. */
/** Grava em qual checkout os links do app abrem para esse cliente. */
async function marcarCheckout(db: ReturnType<typeof admin>, email: string, plataforma: string, motivo: string) {
  if (plataforma !== 'gg' && plataforma !== 'zuptos') return;
  await db.from('checkout_tags').upsert({ email, plataforma, motivo, updated_at: new Date().toISOString() }, { onConflict: 'email' });
}

export async function receberWebhook(req: Request, plataforma: string, chaveToken: string, variavel: string): Promise<Response> {
  if (req.method !== 'POST') return json(405, { erro: 'Use POST' });
  const db = admin();
  let esperado = process.env[variavel];
  if (!esperado) {
    const { data } = await db.from('app_settings').select('value').eq('key', chaveToken).maybeSingle();
    esperado = data?.value;
  }
  const url = new URL(req.url);
  let body: J = {};
  const texto = await req.text();
  try {
    body = texto ? JSON.parse(texto) : {};
  } catch {
    body = Object.fromEntries(new URLSearchParams(texto));
  }
  const recebido =
    url.searchParams.get('token') ||
    req.headers.get('x-webhook-token') ||
    req.headers.get(`x-${plataforma}-token`) ||
    (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '') ||
    body?.token;
  if (!esperado || recebido !== esperado) {
    // Guarda a tentativa (sem liberar nada) para dar para ver no Admin > Vendas por que não entrou
    const v = lerVenda(body);
    await db.from('webhook_events').insert({
      event: v.status.slice(0, 200) || null,
      email: v.email || null,
      hotmart_product_id: v.idsProduto.join(',').slice(0, 500) || null,
      transaction: v.transaction,
      result: `[${plataforma}] recusado: token ${recebido ? 'diferente' : 'ausente'} (confira a URL do webhook)`,
      payload: { headers: Object.fromEntries([...req.headers].filter(([k]) => !/^(authorization|cookie|x-vercel)/i.test(k))), query: Object.fromEntries(url.searchParams), body },
    });
    return json(401, { erro: 'token inválido' });
  }

  const venda = lerVenda(body);
  const log = (result: string) =>
    db.from('webhook_events').insert({
      event: venda.status.slice(0, 200) || null,
      email: venda.email || null,
      hotmart_product_id: venda.idsProduto.join(',').slice(0, 500) || null,
      transaction: venda.transaction,
      result: `[${plataforma}] ${result}`,
      payload: body,
    });

  try {
    if (!venda.email) {
      await log('ignorado: sem e-mail do comprador');
      return json(200, { ok: true, ignorado: true });
    }
    const cancelado = CANCELADO.test(venda.evento || venda.status);
    // Se o nome do evento já diz "pago/aprovado", vale ele; senão olha os campos de status
    const aprovado =
      !cancelado &&
      (venda.evento && APROVADO.test(venda.evento)
        ? !PENDENTE.test(venda.evento)
        : !PENDENTE.test(venda.status) && APROVADO.test(venda.status));
    // Pagamento recusado/expirado: inverte o checkout desse cliente para a outra plataforma
    if (!aprovado && !cancelado && RECUSADO.test(`${venda.evento} ${venda.status}`)) {
      const outra = plataforma === 'gg' ? 'zuptos' : 'gg';
      await marcarCheckout(db, venda.email, outra, `pagamento recusado/expirado no ${plataforma}`);
      await log(`recusado: checkout do cliente trocado para ${outra}`);
      return json(200, { ok: true, trocadoPara: outra });
    }
    if (!aprovado && !cancelado) {
      await log('ignorado: status não é aprovado nem reembolso');
      return json(200, { ok: true, ignorado: true });
    }
    let produtos = await produtosDaVenda(db, venda.idsProduto);
    const novos = await vincularPorNome(db, venda.itens, produtos);
    produtos = [...new Set([...produtos, ...novos])];
    if (!produtos.length) produtos = await produtosSemId(db, texto, body);
    if (!produtos.length) {
      await log(`sem produto ligado aos ids ${venda.idsProduto.join(', ') || '(nenhum)'} (configure no painel admin)`);
      return json(200, { ok: true, semProduto: true });
    }
    if (aprovado) {
      await liberar(db, venda.email, venda.nome, produtos, venda.transaction, plataforma);
      await marcarCheckout(db, venda.email, plataforma, `compra aprovada no ${plataforma}`);
      const envio = await enviarAcesso(db, venda.email, venda.nome, produtos, venda.transaction);
      await log('liberado: ' + produtos.join(', ') + ' | ' + envio);
    } else {
      await revogar(db, venda.email, produtos, venda.transaction, venda.status.slice(0, 120));
      await log('revogado: ' + produtos.join(', '));
    }
    return json(200, { ok: true });
  } catch (e) {
    await log('erro: ' + (e instanceof Error ? e.message : String(e)));
    return json(500, { erro: 'falha ao processar' });
  }
}
