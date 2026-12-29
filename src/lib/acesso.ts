// Tudo que as telas precisam para login, acesso aos produtos, compra dentro do app e painel admin.
// As telas (feitas no AI Studio) só chamam estas funções; não falam direto com o banco.
import { supabase, backendLigado } from './supabase';
import { t } from '../i18n';

export interface ProdutoApp {
  id: string;
  checkout_urls?: Record<string, string>;
  title: string;
  kind: string;
  funnel_step: 'front' | 'bump' | 'upsell' | 'downsell' | 'backend' | 'included';
  hotmart_product_ids: string[];
  checkout_url: string | null;
  pdf_path: string | null;
  locked: boolean;
  sort: number;
  includes: string[];
}

export interface Acesso {
  logado: boolean;
  email: string | null;
  isAdmin: boolean;
  bloqueado: boolean;
  ownedIds: string[];          // produtos liberados (já sem os bloqueados para todos)
  produtos: ProdutoApp[];      // catálogo com checkout de cada um
  demo: boolean;               // true = sem backend configurado (prévia)
  checkout?: 'gg' | 'zuptos' | null; // marcação do cliente (de qual checkout ele vem)
}

export const ACESSO_DEMO: Acesso = {
  logado: true, email: 'demo@preview', isAdmin: false, bloqueado: false,
  ownedIds: ['pvs-kit', 'pvs-guia', 'pvs-cartaz', 'pvs-checklist'], produtos: [], demo: true,
};
const DESLOGADO: Acesso = { logado: false, email: null, isAdmin: false, bloqueado: false, ownedIds: [], produtos: [], demo: false };

const traduz = (m: string) =>
  /invalid login credentials/i.test(m) ? t('E-mail ou senha incorretos.', 'Incorrect email or password.')
  : /banned|user is banned/i.test(m) ? t('Acesso bloqueado. Fale com o suporte.', 'Access blocked. Please contact support.')
  : /rate limit|too many/i.test(m) ? t('Muitas tentativas. Espere um pouco e tente de novo.', 'Too many attempts. Please wait a moment and try again.')
  : m;

function exigir() {
  if (!supabase) throw new Error('Backend não configurado (faltam VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY).');
  return supabase;
}

async function token(): Promise<string> {
  const { data } = await exigir().auth.getSession();
  if (!data.session) throw new Error(t('Entre de novo na sua conta.', 'Please sign in again.'));
  return data.session.access_token;
}

async function api<T = any>(caminho: string, init: RequestInit = {}, comToken = true): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json', ...(init.headers as any) };
  if (comToken) headers.authorization = `Bearer ${await token()}`;
  const res = await fetch(caminho, { ...init, headers });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.erro || t(`Erro ${res.status}`, `Error ${res.status}`));
  return body as T;
}

// ---------- Login ----------

export async function entrar(email: string, senha: string): Promise<void> {
  const { error } = await exigir().auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha });
  if (error) throw new Error(traduz(error.message));
}

/** Primeiro acesso: e-mail do checkout + senha nova. Já entra logado no final. */
export async function primeiroAcesso(email: string, senha: string): Promise<void> {
  await api('/api/register', { method: 'POST', body: JSON.stringify({ email, password: senha }) }, false);
  await entrar(email, senha);
}

export async function esqueciSenha(email: string): Promise<void> {
  // Sem # no link: o Supabase acrescenta o token depois de um #, e dois # quebram a leitura da sessão
  const redirectTo = `${window.location.origin}/?recuperar=1`;
  const { error } = await exigir().auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo });
  if (error) throw new Error(traduz(error.message));
}

/** Usada na tela #/nova-senha (link do e-mail de recuperação) e em "Trocar senha". */
export async function definirNovaSenha(senha: string): Promise<void> {
  if (senha.length < 8) throw new Error(t('A senha precisa ter pelo menos 8 caracteres.', 'Password must be at least 8 characters.'));
  const { error } = await exigir().auth.updateUser({ password: senha });
  if (error) throw new Error(traduz(error.message));
}

export async function sair(): Promise<void> {
  if (supabase) await supabase.auth.signOut();
}

/** Avisa quando loga, desloga ou chega pelo link de recuperação. Devolve a função para parar de ouvir. */
export function aoMudarLogin(cb: (evento: string) => void): () => void {
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((evento) => cb(evento));
  return () => data.subscription.unsubscribe();
}

// ---------- Acesso aos produtos ----------

export async function carregarAcesso(): Promise<Acesso> {
  if (!backendLigado) return ACESSO_DEMO;
  const db = exigir();
  const { data: sessao } = await db.auth.getSession();
  const email = sessao.session?.user.email?.toLowerCase();
  if (!email) return DESLOGADO;

  const [m, e, p, tag] = await Promise.all([
    db.from('members').select('role, blocked').eq('email', email).maybeSingle(),
    db.from('entitlements').select('product_id, status').eq('email', email),
    db.from('app_products').select('*').order('sort'),
    db.from('checkout_tags').select('plataforma').eq('email', email).maybeSingle(),
  ]);
  const isAdmin = m.data?.role === 'admin';
  const bloqueado = !!m.data?.blocked;
  const produtos = (p.data || []) as ProdutoApp[];
  const travados = new Set(produtos.filter((x) => x.locked).map((x) => x.id));
  const porId = new Map(produtos.map((x) => [x.id, x]));
  // Um pacote (ex: pvs-front) libera também tudo que está em "includes"
  const expandir = (ids: string[]) => {
    const out = new Set<string>();
    for (const id of ids) {
      if (travados.has(id)) continue;
      out.add(id);
      for (const inc of porId.get(id)?.includes || []) if (!travados.has(inc)) out.add(inc);
    }
    return [...out];
  };
  const ownedIds = isAdmin
    ? produtos.map((x) => x.id)
    : bloqueado
      ? []
      : expandir((e.data || []).filter((x) => x.status === 'active').map((x) => x.product_id));

  return { logado: true, email, isAdmin, bloqueado, ownedIds, produtos, demo: false, checkout: (tag.data?.plataforma as 'gg' | 'zuptos') || null };
}

/** Link do checkout (Zuptos) com o e-mail já preenchido, para a compra cair no mesmo login pelo webhook. */
export function linkCompra(acesso: Acesso, productId: string, origem = 'app'): string | null {
  // Volume que não é vendido sozinho usa o checkout do pacote que o inclui
  // Usa o checkout da plataforma marcada no cliente (gg/zuptos); sem marcação ou sem link lá, o padrão do app
  const linkDe = (x: ProdutoApp) => (acesso.checkout && x.checkout_urls?.[acesso.checkout]) || x.checkout_url || null;
  const prod =
    acesso.produtos.find((x) => x.id === productId && linkDe(x)) ||
    acesso.produtos.find((x) => x.includes?.includes(productId) && linkDe(x));
  const link = prod && linkDe(prod);
  if (!link) return null;
  const u = new URL(link);
  if (acesso.email && !acesso.demo) u.searchParams.set('email', acesso.email);
  // UTMs para medir as vendas que saem de dentro do app (e de qual ponto)
  u.searchParams.set('utm_source', 'app');
  u.searchParams.set('utm_medium', origem);
  u.searchParams.set('utm_campaign', 'primeira-vez-sozinho-app');
  u.searchParams.set('utm_content', productId);
  return u.toString();
}

/** Link assinado para ler o PDF dentro do app. */
export async function linkLeituraPdf(productId: string): Promise<{ url: string; size?: number }> {
  return api<{ url: string; size?: number }>(`/api/pdf?product=${encodeURIComponent(productId)}&mode=view`);
}

/** Links das imagens de página já geradas (mapa página -> link). */
export async function linksPaginas(productId: string, pages: number[]): Promise<Record<string, string>> {
  const r = await api<{ pages: Record<string, string> }>(`/api/pdf?product=${encodeURIComponent(productId)}&mode=pages&pages=${pages.join(',')}`);
  return r.pages || {};
}

/** Abre o PDF do produto numa nova guia (o leitor de PDF do navegador já tem baixar e imprimir). */
export async function baixarPdf(productId: string): Promise<void> {
  // A guia é aberta já no clique (senão o navegador bloqueia como pop-up) e recebe o link quando ele chega
  const guia = window.open('', '_blank');
  try {
    if (guia) guia.document.write('<title>Abrindo o PDF...</title><p style="font:16px sans-serif;padding:24px;color:#2F5468">Abrindo o PDF...</p>');
    const { url } = await api<{ url: string }>(`/api/pdf?product=${encodeURIComponent(productId)}&mode=view`);
    if (guia && !guia.closed) guia.location.href = url;
    else window.location.href = url;
  } catch (e) {
    if (guia && !guia.closed) guia.close();
    throw e;
  }
}

// ---------- Admin ----------

export interface Membro { checkout?: string | null; email: string; user_id: string | null; name: string | null; role: 'member' | 'admin'; blocked: boolean; created_at: string }
export interface AcessoMembro { id: number; email: string; product_id: string; status: 'active' | 'revoked' | 'blocked'; source: string; transaction: string | null; note: string | null; created_at: string }
export interface EventoWebhook { id: number; received_at: string; event: string; email: string; hotmart_product_id: string; transaction: string | null; result: string; payload?: unknown }

const acao = <T = { ok: true }>(action: string, dados: Record<string, unknown> = {}) =>
  api<T>('/api/admin', { method: 'POST', body: JSON.stringify({ action, ...dados }) });

export const adminApi = {
  visaoGeral: () => acao<{ members: Membro[]; entitlements: AcessoMembro[]; products: ProdutoApp[] }>('overview'),
  eventos: (limit = 100) => acao<{ events: EventoWebhook[] }>('events', { limit }),
  adicionarMembro: (email: string, products: string[] = [], name?: string, role: 'member' | 'admin' = 'member') =>
    acao('add-member', { email, products, name, role }),
  removerMembro: (email: string) => acao('remove-member', { email }),
  bloquearMembro: (email: string, blocked: boolean) => acao('set-blocked', { email, blocked }),
  testarEmail: (email: string) => acao('test-email', { email }),
  modelosEmail: () => acao<{ modelos: { id: string; grupo: string; nome: string }[] }>('email-templates', {}),
  previaEmail: (template: string, email: string) => acao<{ assunto: string; html: string }>('email-preview', { template, email }),
  enviarEmail: (template: string, email: string) => acao<{ ok: true; assunto: string }>('email-send', { template, email }),
  historicoEmails: (filtro?: string) => acao<{ envios: { quando: string; email: string; tipo: string; detalhe: string; status: string; erro: string | null }[] }>('email-history', { filtro }),
  testarRemarketing: (email: string) => acao('test-remarketing', { email }),
  remarketing: () => acao<{ envios: { email: string; product_id: string; status: string; sent_at: string }[]; saidas: number; ativacao?: number }>('remarketing-stats', {}),
  definirCheckout: (email: string, plataforma: 'gg' | 'zuptos') => acao('set-checkout', { email, plataforma }),
  definirCargo: (email: string, role: 'member' | 'admin') => acao('set-role', { email, role }),
  /** active = liberar, revoked = tirar, blocked = travar (nem nova compra libera) */
  definirProdutoDoMembro: (email: string, product_id: string, status: 'active' | 'revoked' | 'blocked', note?: string) =>
    acao('set-entitlement', { email, product_id, status, note }),
  salvarProduto: (product: Partial<ProdutoApp> & { id: string; title: string }) => acao('save-product', { product }),
  excluirProduto: (id: string) => acao('delete-product', { id }),
  /** Bloqueia/desbloqueia um produto para todos os membros */
  travarProduto: (p: ProdutoApp, locked: boolean) => acao('save-product', { product: { id: p.id, title: p.title, locked } }),
  /** Gera e envia as imagens das páginas usadas nas questões e flashcards. */
  async gerarImagensPaginas(itens: Array<{ product: string; page: number }>, render: (product: string, page: number) => Promise<Blob>, progresso: (feitos: number, total: number) => void) {
    let feitos = 0;
    for (let i = 0; i < itens.length; i += 20) {
      const lote = itens.slice(i, i + 20);
      const { uploads } = await acao<{ uploads: Array<{ product: string; page: number; path: string; token: string }> }>('page-upload-urls', { items: lote });
      for (const u of uploads) {
        try {
          const blob = await render(u.product, u.page);
          await exigir().storage.from('pdfs').uploadToSignedUrl(u.path, u.token, blob, { contentType: 'image/webp', upsert: true });
        } catch {
          /* pula a página com problema */
        }
        progresso(++feitos, itens.length);
      }
    }
  },
  async enviarPdf(p: ProdutoApp, arquivo: File) {
    // Plano grátis do Supabase aceita arquivos de até 50 MB
    if (arquivo.size > 50 * 1024 * 1024) {
      throw new Error(`O PDF tem ${(arquivo.size / 1048576).toFixed(0)} MB e o limite é 50 MB. Comprima o PDF (ex: ilovepdf.com/pt/comprimir_pdf) e envie de novo.`);
    }
    const { path, token: t } = await acao<{ path: string; token: string }>('pdf-upload-url', { id: p.id });
    const { error } = await exigir().storage.from('pdfs').uploadToSignedUrl(path, t, arquivo, { contentType: 'application/pdf' });
    if (error) throw new Error(error.message);
    await acao('save-product', { product: { id: p.id, title: p.title, pdf_path: path } });
  },
};
