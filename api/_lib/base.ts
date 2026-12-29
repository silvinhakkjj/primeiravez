// Utilidades das funções /api (rodam na Vercel, nunca no navegador).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cache: SupabaseClient | null = null;

/** Cliente com a chave de serviço: ignora RLS. Só usar no servidor. */
export function admin(): SupabaseClient {
  if (cache) return cache;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY nas variáveis da Vercel');
  cache = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return cache;
}

export const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export const normEmail = (v: unknown) => String(v ?? '').trim().toLowerCase();

export interface Quem {
  userId: string;
  email: string;
  role: 'member' | 'admin';
  blocked: boolean;
}

/** Lê o token "Authorization: Bearer ..." e devolve quem está logado (ou null). */
export async function quemEsta(req: Request): Promise<Quem | null> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const db = admin();
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user?.email) return null;
  const email = normEmail(data.user.email);
  const { data: m } = await db.from('members').select('role, blocked').eq('email', email).maybeSingle();
  return { userId: data.user.id, email, role: (m?.role as Quem['role']) || 'member', blocked: !!m?.blocked };
}

/** Procura o usuário do Auth pelo e-mail (pagina a lista; serve para bases pequenas e médias). */
export async function usuarioPorEmail(email: string) {
  const db = admin();
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const achou = data.users.find((u) => normEmail(u.email) === email);
    if (achou) return achou;
    if (data.users.length < 1000) return null;
  }
  return null;
}

/** Mensagem no idioma do app: msg('português', 'English'). APP_LOCALE=en na Vercel muda para inglês. */
export const msg = (pt: string, en: string) => (process.env.APP_LOCALE === 'en' ? en : pt);
