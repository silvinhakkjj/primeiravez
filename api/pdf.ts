// Download protegido: GET /api/pdf?product=main-265 com "Authorization: Bearer <token>".
// Devolve um link assinado do bucket privado "pdfs" (download: 60 s; ?mode=view para ler no app: 2 h).
import { admin, json, msg, quemEsta } from './_lib/base.js';

export default {
  async fetch(req: Request): Promise<Response> {
    const quem = await quemEsta(req);
    if (!quem) return json(401, { erro: msg('Entre na sua conta', 'Please sign in') });
    if (quem.blocked) return json(403, { erro: msg('Acesso bloqueado', 'Access blocked') });

    const params = new URL(req.url).searchParams;
    const productId = params.get('product') || '';
    const ler = params.get('mode') === 'view';
    const modoPaginas = params.get('mode') === 'pages';
    const db = admin();
    const { data: produto } = await db.from('app_products').select('id, pdf_path, locked').eq('id', productId).maybeSingle();
    if (!produto) return json(404, { erro: msg('Produto não encontrado', 'Product not found') });
    if (!produto.pdf_path && !modoPaginas) return json(404, { erro: msg('PDF ainda não disponível para este volume', 'PDF not available yet for this volume') });

    if (quem.role !== 'admin') {
      if (produto.locked) return json(403, { erro: msg('Este volume está bloqueado no momento', 'This volume is locked at the moment') });
      // Vale ter o próprio produto ou um pacote que o inclua (ex: pvs-front libera o kit e os 3 bônus)
      const { data: pacotes } = await db.from('app_products').select('id').contains('includes', [productId]);
      const ids = [productId, ...(pacotes || []).map((x) => x.id)];
      const { data: acessos } = await db
        .from('entitlements')
        .select('status')
        .eq('email', quem.email)
        .in('product_id', ids)
        .eq('status', 'active');
      if (!acessos?.length) return json(403, { erro: msg('Você ainda não tem este volume', 'You do not own this volume yet') });
    }

    // Imagens prontas de páginas (usadas nas questões e flashcards): devolve um mapa página -> link
    if (modoPaginas) {
      const pags = (params.get('pages') || '').split(',').map(Number).filter((n) => n > 0).slice(0, 300);
      const caminhos = pags.map((n) => `paginas/${productId}/${n}.webp`);
      if (!caminhos.length) return json(200, { pages: {} });
      const { data: links } = await db.storage.from('pdfs').createSignedUrls(caminhos, 7200);
      const mapa: Record<string, string> = {};
      (links || []).forEach((l, i) => {
        if (l.signedUrl && !l.error) mapa[String(pags[i])] = l.signedUrl;
      });
      return json(200, { pages: mapa });
    }

    // Leitura no app: link de 2 horas sem forçar download (o leitor busca as páginas aos poucos). Download: 60 segundos.
    const { data, error } = ler
      ? await db.storage.from('pdfs').createSignedUrl(produto.pdf_path, 7200)
      : await db.storage.from('pdfs').createSignedUrl(produto.pdf_path, 60, { download: true });
    if (error || !data) return json(500, { erro: error?.message || msg('Não foi possível gerar o link de download', 'Could not create the download link') });
    // Tamanho do arquivo: o leitor busca só os pedaços que precisa (o Supabase não expõe Content-Range para o navegador)
    let size: number | undefined;
    if (ler) {
      const { data: lista } = await db.storage.from('pdfs').list('', { search: produto.pdf_path, limit: 1 });
      size = Number(lista?.find((f) => f.name === produto.pdf_path)?.metadata?.size) || undefined;
    }
    return json(200, { url: data.signedUrl, size });
  },
};
