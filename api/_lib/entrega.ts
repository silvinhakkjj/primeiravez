// Liberar e tirar acesso a partir de uma venda (usado pelos webhooks das plataformas).
import type { SupabaseClient } from '@supabase/supabase-js';

/** Produtos do app ligados a algum dos ids recebidos da plataforma (coluna hotmart_product_ids = ids na plataforma). */
export async function produtosDaVenda(db: SupabaseClient, idsPlataforma: string[]) {
  const ids = [...new Set(idsPlataforma.map(String).filter(Boolean))];
  if (!ids.length) return [];
  const { data, error } = await db.from('app_products').select('id').overlaps('hotmart_product_ids', ids);
  if (error) throw error;
  return (data || []).map((p) => p.id as string);
}

export async function liberar(db: SupabaseClient, email: string, nome: string | null, produtos: string[], transaction: string | null, source: string) {
  await db.from('members').upsert({ email, name: nome }, { onConflict: 'email', ignoreDuplicates: true });
  for (const productId of produtos) {
    // Não reativa acesso travado manualmente pelo admin
    const { data: atual } = await db.from('entitlements').select('status').eq('email', email).eq('product_id', productId).maybeSingle();
    if (atual?.status === 'blocked') continue;
    await db.from('entitlements').upsert(
      { email, product_id: productId, status: 'active', source, transaction, updated_at: new Date().toISOString() },
      { onConflict: 'email,product_id' }
    );
  }
}

export async function revogar(db: SupabaseClient, email: string, produtos: string[], transaction: string | null, motivo: string) {
  for (const productId of produtos) {
    let q = db
      .from('entitlements')
      .update({ status: 'revoked', note: motivo, updated_at: new Date().toISOString() })
      .eq('email', email)
      .eq('product_id', productId);
    if (transaction) q = q.eq('transaction', transaction);
    await q;
  }
}
