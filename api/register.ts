// Primeiro acesso: a pessoa digita o e-mail usado no checkout e cria a senha.
// Só cria a conta se o e-mail tiver compra (ou cadastro feito pelo admin) e não estiver bloqueado.
// No Supabase, deixe o cadastro público DESLIGADO: este endpoint é a única porta de entrada.
import { admin, json, msg, normEmail, usuarioPorEmail } from './_lib/base.js';

export default {
  async fetch(req: Request): Promise<Response> {
    if (req.method !== 'POST') return json(405, { erro: 'Use POST' });
    let body: any;
    try {
      body = await req.json();
    } catch {
      return json(400, { erro: msg('JSON inválido', 'Invalid JSON') });
    }
    const email = normEmail(body?.email);
    const password = String(body?.password || '');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json(400, { erro: msg('E-mail inválido', 'Invalid email address') });
    if (password.length < 8) return json(400, { erro: msg('A senha precisa ter pelo menos 8 caracteres', 'Password must be at least 8 characters') });

    const db = admin();
    const { data: membro } = await db.from('members').select('email, blocked, user_id').eq('email', email).maybeSingle();
    const { count } = await db
      .from('entitlements')
      .select('id', { count: 'exact', head: true })
      .eq('email', email)
      .eq('status', 'active');

    if (!membro && !count) {
      return json(404, { erro: msg('Não encontramos compra com este e-mail. Use o mesmo e-mail da compra.', 'We could not find a purchase for this email. Use the same email you used at checkout.') });
    }
    if (membro?.blocked) return json(403, { erro: msg('Acesso bloqueado. Fale com o suporte.', 'Access blocked. Please contact support.') });

    const existente = await usuarioPorEmail(email);
    if (existente) return json(409, { erro: msg('Este e-mail já tem senha. Entre ou use "Esqueci minha senha".', 'This email already has a password. Sign in or use "Forgot password".') });

    const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (error || !data.user) return json(500, { erro: error?.message || msg('Não foi possível criar a conta', 'Could not create the account') });

    await db.from('members').upsert({ email, user_id: data.user.id }, { onConflict: 'email' });
    return json(200, { ok: true });
  },
};
