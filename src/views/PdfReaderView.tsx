// Leitor de PDF em formato de livro: vira as páginas para o lado (toque, arraste, setas ou botões).
// Desktop largo: páginas duplas como um livro aberto. Celular: uma página por vez.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Download, Loader2, Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { abrirPdf } from '../lib/pdf';
import { t } from '../i18n';


interface Props {
  productId: string;
  title: string;
  onBack: () => void;
  onDownload: () => void;
  /** Abre direto nesta página (ex: vindo de uma questão) */
  initialPage?: number;
}

type Img = { url: string; ratio: number };
// fixa = página que continua visível embaixo enquanto a folha vira (a antiga, do lado onde a folha vai pousar)
type Virada = { dir: 1 | -1; frente: number | null; verso: number | null; spread: boolean; fixa: number | null } | null;

const DURACAO = 650;

/** Desenha páginas como imagem e guarda as últimas em cache (para virar sem piscar). */
function useRenderizador(doc: PDFDocumentProxy | null, alturaAlvo: number) {
  const cache = useRef(new Map<number, Img>());
  const pendentes = useRef(new Map<number, Promise<Img>>());
  const [, forcar] = useState(0);

  useEffect(() => {
    cache.current.forEach((v) => URL.revokeObjectURL(v.url));
    cache.current.clear();
    pendentes.current.clear();
    forcar((n) => n + 1);
  }, [doc, alturaAlvo]);

  const pedir = useCallback(
    (n: number): Promise<Img> | null => {
      if (!doc || n < 1 || n > doc.numPages || !alturaAlvo) return null;
      const pronto = cache.current.get(n);
      if (pronto) return Promise.resolve(pronto);
      const andamento = pendentes.current.get(n);
      if (andamento) return andamento;
      const p = (async () => {
        const pagina = await doc.getPage(n);
        const base = pagina.getViewport({ scale: 1 });
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const escala = (alturaAlvo * dpr) / base.height;
        const vp = pagina.getViewport({ scale: escala });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        await pagina.render({ canvasContext: canvas.getContext('2d')!, viewport: vp }).promise;
        const blob: Blob = await new Promise((ok) => canvas.toBlob((b) => ok(b!), 'image/jpeg', 0.9));
        const img = { url: URL.createObjectURL(blob), ratio: base.width / base.height };
        cache.current.set(n, img);
        pendentes.current.delete(n);
        // Mantém no máximo 14 páginas em memória
        if (cache.current.size > 14) {
          const [velha, v] = cache.current.entries().next().value as [number, Img];
          URL.revokeObjectURL(v.url);
          cache.current.delete(velha);
        }
        forcar((x) => x + 1);
        return img;
      })();
      pendentes.current.set(n, p);
      return p;
    },
    [doc, alturaAlvo]
  );

  const obter = (n: number | null) => (n ? cache.current.get(n) || null : null);
  return { pedir, obter };
}

const Folha: React.FC<{ img: Img | null; numero: number | null; lado: 'esq' | 'dir' | 'unica'; altura: number; ratio: number }> = ({ img, numero, lado, altura, ratio }) => {
  const largura = altura * ratio;
  const sombra =
    lado === 'esq'
      ? 'linear-gradient(to left, rgba(47,84,104,0.18), rgba(47,84,104,0) 12%)'
      : lado === 'dir'
        ? 'linear-gradient(to right, rgba(47,84,104,0.18), rgba(47,84,104,0) 12%)'
        : 'none';
  return (
    <div className={`relative overflow-hidden ${numero ? 'bg-white' : 'bg-transparent'}`} style={{ width: largura, height: altura }}>
      {numero && img ? (
        <img src={img.url} alt={`${t('Página', 'Page')} ${numero}`} draggable={false} className="h-full w-full select-none object-contain" />
      ) : numero ? (
        <div className="flex h-full w-full items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[#9EC9E6]" />
        </div>
      ) : null}
      {numero && <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: sombra }} />}
    </div>
  );
};

export const PdfReaderView: React.FC<Props> = ({ productId, title, onBack, onDownload, initialPage }) => {
  const palco = useRef<HTMLDivElement | null>(null);
  const raiz = useRef<HTMLDivElement | null>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [ratio, setRatio] = useState(0.707);
  const [erro, setErro] = useState<string | null>(null);
  const [caixa, setCaixa] = useState({ w: 0, h: 0 });
  const [pagina, setPagina] = useState(1);
  const [virada, setVirada] = useState<Virada>(null);
  const [zoom, setZoom] = useState(1);
  const [telaCheia, setTelaCheia] = useState(false);
  const chaveSalva = `am-pagina-${productId}`;

  // Abre o PDF
  useEffect(() => {
    let vivo = true;
    setDoc(null);
    setErro(null);
    abrirPdf(productId)
      .then(async (d) => {
        if (!vivo) return;
        const p1 = await d.getPage(1);
        const vp = p1.getViewport({ scale: 1 });
        setRatio(vp.width / vp.height);
        let salva = 1;
        try {
          salva = Number(localStorage.getItem(chaveSalva)) || 1;
        } catch {
          /* sem armazenamento */
        }
        setPagina(Math.min(Math.max(1, initialPage || salva), d.numPages));
        setDoc(d);
      })
      .catch((e) => vivo && setErro(e instanceof Error ? e.message : t('Não foi possível abrir o PDF.', 'Could not open the PDF.')));
    return () => {
      vivo = false;
    };
  }, [productId, chaveSalva, initialPage]);

  // Tamanho do palco
  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setCaixa({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [doc]);

  useEffect(() => {
    const aoMudar = () => setTelaCheia(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', aoMudar);
    return () => document.removeEventListener('fullscreenchange', aoMudar);
  }, []);

  const total = doc?.numPages || 0;
  // Livro aberto (duas páginas) quando cabe bem; senão uma página
  const spread = zoom === 1 && caixa.w > 0 && caixa.w / Math.max(caixa.h, 1) > ratio * 1.6 && caixa.w >= 760;
  const alturaPagina = useMemo(() => {
    if (!caixa.w || !caixa.h) return 0;
    const porLargura = (spread ? caixa.w / 2 : caixa.w) / ratio;
    return Math.floor(Math.min(caixa.h, porLargura) * zoom);
  }, [caixa, ratio, spread, zoom]);

  const { pedir, obter } = useRenderizador(doc, Math.ceil(alturaPagina / zoom) * Math.max(1, zoom));

  // No livro aberto: capa sozinha à direita, depois pares (2-3, 4-5...)
  const paginasDoSpread = useCallback(
    (p: number): [number | null, number | null] => {
      if (!spread) return [p, null];
      if (p <= 1) return [null, 1];
      const esq = p % 2 === 0 ? p : p - 1;
      return [esq, esq + 1 <= total ? esq + 1 : null];
    },
    [spread, total]
  );

  const [esq, dir] = paginasDoSpread(pagina);

  // Pré-carrega as vizinhas
  useEffect(() => {
    if (!doc) return;
    const alvos = spread ? [esq, dir, (dir || esq || 1) + 1, (dir || esq || 1) + 2, (esq || 2) - 1, (esq || 2) - 2] : [pagina, pagina + 1, pagina - 1, pagina + 2];
    alvos.forEach((n) => n && pedir(n));
    try {
      localStorage.setItem(chaveSalva, String(pagina));
    } catch {
      /* sem armazenamento */
    }
  }, [doc, pagina, spread, esq, dir, pedir, chaveSalva]);

  const ir = useCallback(
    (dirFolha: 1 | -1) => {
      if (!doc || virada) return;
      if (spread) {
        const [e, d] = paginasDoSpread(pagina);
        const destino = dirFolha === 1 ? (d ?? e ?? 1) + 1 : e === null ? 1 : e - 1;
        if (destino < 1 || destino > total || (dirFolha === -1 && e === null)) return;
        const [ne, nd] = paginasDoSpread(destino);
        // Folha que vira: frente = página que sai, verso = página que chega
        setVirada({ dir: dirFolha, frente: dirFolha === 1 ? d : e, verso: dirFolha === 1 ? ne : nd, spread: true, fixa: dirFolha === 1 ? e : d });
        setPagina(destino);
      } else {
        const destino = pagina + dirFolha;
        if (destino < 1 || destino > total) return;
        setVirada({ dir: dirFolha, frente: dirFolha === 1 ? pagina : destino, verso: null, spread: false, fixa: dirFolha === 1 ? null : pagina });
        setPagina(destino);
      }
      window.setTimeout(() => setVirada(null), DURACAO);
    },
    [doc, virada, spread, paginasDoSpread, pagina, total]
  );

  const pular = (n: number) => !virada && setPagina(Math.min(Math.max(1, n), total));

  // Teclado
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') ir(1);
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') ir(-1);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [ir]);

  // Arrastar / deslizar
  const inicio = useRef<{ x: number; y: number } | null>(null);
  const aoTocar = (e: React.PointerEvent) => {
    if (zoom > 1) return;
    inicio.current = { x: e.clientX, y: e.clientY };
  };
  const aoSoltar = (e: React.PointerEvent) => {
    const s = inicio.current;
    inicio.current = null;
    if (!s || zoom > 1) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) return ir(dx < 0 ? 1 : -1);
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      // Toque: lado esquerdo volta, lado direito avança
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      if (x < 0.3) ir(-1);
      else if (x > 0.7) ir(1);
    }
  };

  const alternarTelaCheia = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else raiz.current?.requestFullscreen?.().catch(() => {});
  };

  const alturaFolha = alturaPagina;
  const larguraFolha = alturaFolha * ratio;
  const rotulo = spread
    ? [esq, dir].filter(Boolean).join('-')
    : String(pagina);

  return (
    <div ref={raiz} className={`flex flex-col ${telaCheia ? 'bg-[#2F5468] p-3 sm:p-5 h-screen' : ''}`}>
      {/* Topo */}
      <div className={`flex flex-wrap items-center justify-between gap-3 ${telaCheia ? 'text-white' : ''}`}>
        <div className="min-w-0">
          {!telaCheia && (
            <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5C6C77] hover:text-[#2F79B0] cursor-pointer">
              <ArrowLeft className="h-3.5 w-3.5" /> {t('Voltar à biblioteca', 'Back to library')}
            </button>
          )}
          <h1 className={`mt-1 font-serif text-[20px] sm:text-[26px] font-bold leading-tight truncate ${telaCheia ? 'text-white' : 'text-[#2F5468]'}`}>{title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" aria-label={t('Diminuir', 'Zoom out')} disabled={zoom <= 1} onClick={() => setZoom((z) => Math.max(1, z - 0.5))} className="am-btn-ghost h-10 w-10 inline-flex items-center justify-center rounded-[12px] text-[#2F5468] cursor-pointer disabled:opacity-40">
            <ZoomOut className="h-4 w-4" />
          </button>
          <button type="button" aria-label={t('Aumentar', 'Zoom in')} disabled={zoom >= 3} onClick={() => setZoom((z) => Math.min(3, z + 0.5))} className="am-btn-ghost h-10 w-10 inline-flex items-center justify-center rounded-[12px] text-[#2F5468] cursor-pointer disabled:opacity-40">
            <ZoomIn className="h-4 w-4" />
          </button>
          <button type="button" aria-label={t('Tela cheia', 'Full screen')} onClick={alternarTelaCheia} className="am-btn-ghost h-10 w-10 inline-flex items-center justify-center rounded-[12px] text-[#2F5468] cursor-pointer">
            {telaCheia ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
          {!telaCheia && (
            <button type="button" onClick={onDownload} className="am-btn-ghost h-10 px-3 inline-flex items-center gap-2 rounded-[12px] text-[13px] font-medium text-[#2F5468] cursor-pointer">
              <Download className="h-4 w-4" /> <span className="hidden sm:inline">{t('Baixar', 'Download')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Palco do livro */}
      <div
        ref={palco}
        className={`relative mt-4 w-full select-none ${zoom > 1 ? 'overflow-auto' : 'overflow-hidden'} ${telaCheia ? 'flex-1' : 'h-[calc(100svh-260px)] min-h-[380px] md:h-[calc(100vh-250px)]'}`}
        style={{ touchAction: zoom > 1 ? 'auto' : 'pan-y' }}
        onPointerDown={aoTocar}
        onPointerUp={aoSoltar}
      >
        {erro ? (
          <div className="flex h-full items-center justify-center">
            <div className="am-card am-pop max-w-[480px] p-7 text-center">
              <p className="text-[15px] text-[#2F5468]">{erro}</p>
              <button type="button" onClick={onBack} className="am-btn-primary mt-4 h-10 px-5 rounded-[10px] text-white text-[14px] font-medium cursor-pointer">
                {t('Voltar à biblioteca', 'Back to library')}
              </button>
            </div>
          </div>
        ) : !doc || !alturaFolha ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-[14px] text-[#5C6C77]">
            <Loader2 className="h-6 w-6 animate-spin text-[#2F79B0]" />
            {t('Abrindo o livro...', 'Opening the book...')}
          </div>
        ) : (
          <div className={`flex min-h-full min-w-full ${zoom > 1 ? 'items-start justify-start' : 'items-center justify-center'}`}>
            <div className="am-book relative flex drop-shadow-[0_24px_30px_rgba(47,84,104,0.35)]" style={{ perspective: 2200 }}>
              {spread ? (
                <>
                  {(() => {
                    // Durante a virada, o lado onde a folha vai pousar ainda mostra a página antiga
                    const e2 = virada?.spread && virada.dir === 1 ? virada.fixa : esq;
                    const d2 = virada?.spread && virada.dir === -1 ? virada.fixa : dir;
                    return (
                      <>
                        <Folha img={obter(e2)} numero={e2} lado="esq" altura={alturaFolha} ratio={ratio} />
                        <Folha img={obter(d2)} numero={d2} lado="dir" altura={alturaFolha} ratio={ratio} />
                      </>
                    );
                  })()}
                  {esq !== null && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[#2F5468]/15" />}
                </>
              ) : (
                <Folha
                  img={obter(virada && !virada.spread && virada.fixa ? virada.fixa : pagina)}
                  numero={virada && !virada.spread && virada.fixa ? virada.fixa : pagina}
                  lado="unica"
                  altura={alturaFolha}
                  ratio={ratio}
                />
              )}

              {/* Folha virando */}
              {virada && (
                <div
                  key={`${virada.frente}-${virada.verso}-${virada.dir}`}
                  className={`am-folha absolute top-0 ${virada.spread ? (virada.dir === 1 ? 'am-vira-frente' : 'am-vira-tras') : virada.dir === 1 ? 'am-sai' : 'am-entra'}`}
                  style={{
                    width: larguraFolha,
                    height: alturaFolha,
                    left: virada.spread ? (virada.dir === 1 ? larguraFolha : 0) : 0,
                    transformOrigin: virada.spread ? (virada.dir === 1 ? 'left center' : 'right center') : 'left center',
                  }}
                >
                  <div className="am-face">
                    <Folha img={obter(virada.frente)} numero={virada.frente} lado={virada.spread ? (virada.dir === 1 ? 'dir' : 'esq') : 'unica'} altura={alturaFolha} ratio={ratio} />
                    <span aria-hidden="true" className="am-luz pointer-events-none absolute inset-0" />
                  </div>
                  {virada.spread && (
                    <div className="am-face am-verso">
                      <Folha img={obter(virada.verso)} numero={virada.verso} lado={virada.dir === 1 ? 'esq' : 'dir'} altura={alturaFolha} ratio={ratio} />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Setas laterais (desktop) */}
        {doc && zoom === 1 && (
          <>
            <button type="button" aria-label={t('Página anterior', 'Previous page')} onClick={() => ir(-1)} disabled={pagina <= 1} className="absolute left-1 sm:left-2 top-1/2 -translate-y-1/2 hidden md:inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#2F5468] shadow-md transition hover:scale-105 disabled:opacity-0 cursor-pointer">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" aria-label={t('Próxima página', 'Next page')} onClick={() => ir(1)} disabled={spread ? (dir ?? esq ?? 0) >= total : pagina >= total} className="absolute right-1 sm:right-2 top-1/2 -translate-y-1/2 hidden md:inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[#2F5468] shadow-md transition hover:scale-105 disabled:opacity-0 cursor-pointer">
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Barra de páginas */}
      {doc && (
        <div className={`mt-4 flex items-center gap-3 ${telaCheia ? 'text-white' : ''}`}>
          <button type="button" onClick={() => ir(-1)} aria-label={t('Página anterior', 'Previous page')} className="am-btn-ghost h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-full text-[#2F5468] cursor-pointer">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <input
            type="range"
            min={1}
            max={total}
            value={pagina}
            onChange={(e) => pular(Number(e.target.value))}
            aria-label={t('Ir para a página', 'Go to page')}
            className="am-range flex-1"
          />
          <span className={`shrink-0 font-mono text-[12px] tabular-nums ${telaCheia ? 'text-white/80' : 'text-[#5C6C77]'}`}>
            {rotulo} / {total}
          </span>
          <button type="button" onClick={() => ir(1)} aria-label={t('Próxima página', 'Next page')} className="am-btn-primary h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-full text-white cursor-pointer">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default PdfReaderView;
