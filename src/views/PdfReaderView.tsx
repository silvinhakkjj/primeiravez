// Leitor de PDF em folhas A4: as páginas uma embaixo da outra, como no papel. Rola para ler.
// "Abrir PDF" abre o arquivo numa nova guia, onde o navegador permite baixar e imprimir.
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ExternalLink, Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { abrirPdf } from '../lib/pdf';
import { t } from '../i18n';

interface Props {
  productId: string;
  title: string;
  onBack: () => void;
  onDownload: () => void;
  initialPage?: number;
}

/** Uma folha: desenha a página só quando chega perto da tela, e libera a memória quando se afasta muito. */
const Folha: React.FC<{ doc: PDFDocumentProxy; numero: number; largura: number; ratio: number; onVisivel: (n: number) => void }> = ({ doc, numero, largura, ratio, onVisivel }) => {
  const caixa = useRef<HTMLDivElement | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [perto, setPerto] = useState(false);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const obsPerto = new IntersectionObserver(([e]) => setPerto(e.isIntersecting), { rootMargin: '1200px 0px' });
    const obsMeio = new IntersectionObserver(([e]) => e.isIntersecting && onVisivel(numero), { rootMargin: '-45% 0px -45% 0px' });
    obsPerto.observe(el);
    obsMeio.observe(el);
    return () => { obsPerto.disconnect(); obsMeio.disconnect(); };
  }, [numero, onVisivel]);

  useEffect(() => {
    if (!perto || !largura) return;
    let vivo = true;
    let criado: string | null = null;
    (async () => {
      const pagina = await doc.getPage(numero);
      const base = pagina.getViewport({ scale: 1 });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vp = pagina.getViewport({ scale: (largura * dpr) / base.width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      await pagina.render({ canvasContext: canvas.getContext('2d')!, viewport: vp }).promise;
      const blob: Blob = await new Promise((ok) => canvas.toBlob((b) => ok(b!), 'image/jpeg', 0.9));
      if (!vivo) return;
      criado = URL.createObjectURL(blob);
      setUrl(criado);
    })().catch(() => {});
    return () => {
      vivo = false;
      if (criado) URL.revokeObjectURL(criado);
      setUrl(null);
    };
  }, [doc, numero, largura, perto]);

  return (
    <div
      ref={caixa}
      data-pagina={numero}
      className="relative mx-auto bg-white shadow-[0_2px_10px_rgba(47,84,104,0.14)] ring-1 ring-[#E2EBF1]"
      style={{ width: largura, height: largura / ratio }}
    >
      {url ? (
        <img src={url} alt={`${t('Página', 'Page')} ${numero}`} draggable={false} className="h-full w-full select-none" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-[#9EC9E6]" />
        </div>
      )}
    </div>
  );
};

export const PdfReaderView: React.FC<Props> = ({ productId, title, onBack, onDownload, initialPage }) => {
  const area = useRef<HTMLDivElement | null>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [ratio, setRatio] = useState(0.707);
  const [erro, setErro] = useState<string | null>(null);
  const [larguraArea, setLarguraArea] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [atual, setAtual] = useState(1);
  const chaveSalva = `pvs-pagina-${productId}`;
  const rolouInicio = useRef(false);

  useEffect(() => {
    let vivo = true;
    setDoc(null);
    setErro(null);
    abrirPdf(productId)
      .then(async (d) => {
        if (!vivo) return;
        const p1 = await d.getPage(1);
        const v = p1.getViewport({ scale: 1 });
        setRatio(v.width / v.height);
        setDoc(d);
      })
      .catch((e) => vivo && setErro(e instanceof Error ? e.message : String(e)));
    return () => { vivo = false; };
  }, [productId]);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setLarguraArea(el.clientWidth));
    ro.observe(el);
    setLarguraArea(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Largura da folha: ocupa a tela no celular, até 820px no computador (A4 confortável), vezes o zoom
  const largura = Math.max(200, Math.floor(Math.min(larguraArea, 820) * zoom));

  // Volta para a página onde parou (ou a pedida no link)
  useEffect(() => {
    if (!doc || !larguraArea || rolouInicio.current) return;
    rolouInicio.current = true;
    let alvo = initialPage || 1;
    if (!initialPage) { try { alvo = Number(localStorage.getItem(chaveSalva)) || 1; } catch { /* sem armazenamento */ } }
    if (alvo > 1) setTimeout(() => document.querySelector(`[data-pagina="${Math.min(alvo, doc.numPages)}"]`)?.scrollIntoView({ block: 'start' }), 50);
  }, [doc, larguraArea, initialPage, chaveSalva]);

  const visivel = React.useCallback((n: number) => {
    setAtual(n);
    try { localStorage.setItem(chaveSalva, String(n)); } catch { /* sem armazenamento */ }
  }, [chaveSalva]);

  return (
    <div className="space-y-4">
      <div className="sticky top-14 md:top-16 z-20 -mx-4 sm:mx-0 flex items-center gap-2 border-b border-[#E2EBF1] bg-[#FFF9EF]/95 px-4 py-2.5 backdrop-blur sm:rounded-[8px] sm:border">
        <button type="button" onClick={onBack} className="inline-flex h-9 items-center gap-1.5 rounded-[6px] px-2 text-[14px] font-semibold text-[#2F79B0] hover:bg-white cursor-pointer" aria-label={t('Voltar', 'Back')}>
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">{t('Voltar', 'Back')}</span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-serif text-[16px] font-bold leading-tight text-[#2F5468]">{title}</p>
          {doc && <p className="text-[12px] text-[#5C6C77]">{t('Página', 'Page')} {atual} {t('de', 'of')} {doc.numPages}</p>}
        </div>
        <div className="hidden sm:flex items-center gap-1">
          <button type="button" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))} className="h-9 w-9 inline-flex items-center justify-center rounded-[6px] text-[#2F5468] hover:bg-white cursor-pointer" aria-label={t('Diminuir', 'Zoom out')}><ZoomOut className="h-4 w-4" /></button>
          <button type="button" onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))} className="h-9 w-9 inline-flex items-center justify-center rounded-[6px] text-[#2F5468] hover:bg-white cursor-pointer" aria-label={t('Aumentar', 'Zoom in')}><ZoomIn className="h-4 w-4" /></button>
        </div>
        <button type="button" onClick={onDownload} className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#FFDA80] px-3 text-[13.5px] font-bold text-[#2F5468] border-b-[3px] border-[#E9B84E] cursor-pointer whitespace-nowrap">
          <ExternalLink className="h-4 w-4" />
          {t('Abrir PDF', 'Open PDF')}
        </button>
      </div>

      <div ref={area} className={`pb-24 ${zoom > 1 ? 'overflow-x-auto' : ''}`}>
        {erro ? (
          <div className="am-card mx-auto max-w-[520px] p-6 text-center space-y-3">
            <p className="text-[15px] text-[#2F5468]">{t('Não foi possível abrir este material aqui.', 'Could not open this material here.')}</p>
            <p className="text-[13px] text-[#5C6C77]">{erro}</p>
            <button type="button" onClick={onDownload} className="am-btn-primary h-10 px-5 rounded-[8px] text-white text-[14px] font-semibold cursor-pointer">{t('Abrir o PDF numa nova guia', 'Open PDF in a new tab')}</button>
          </div>
        ) : !doc ? (
          <div className="flex flex-col items-center gap-3 py-20 text-[14px] text-[#5C6C77]">
            <Loader2 className="h-6 w-6 animate-spin text-[#4A9BD4]" />
            {t('Abrindo o material...', 'Opening...')}
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:gap-6" style={{ width: zoom > 1 ? largura : undefined }}>
            {Array.from({ length: doc.numPages }, (_, i) => (
              <Folha key={i + 1} doc={doc} numero={i + 1} largura={largura} ratio={ratio} onVisivel={visivel} />
            ))}
            <p className="pt-2 text-center text-[13px] text-[#5C6C77]">{t('Para imprimir ou salvar no aparelho, toque em "Abrir PDF".', 'To print or save, tap "Open PDF".')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PdfReaderView;
