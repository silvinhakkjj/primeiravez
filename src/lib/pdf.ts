// Abre os PDFs do app com pdf.js buscando só os pedaços necessários (Range).
// O Supabase responde 206 mas não expõe Content-Range ao navegador, então o pdf.js
// baixaria o arquivo inteiro. Aqui passamos o tamanho (vindo da API) e buscamos os pedaços nós mesmos.
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { linkLeituraPdf } from './acesso';

const abertos = new Map<string, Promise<PDFDocumentProxy>>();
let pdfjsPronto: Promise<typeof import('pdfjs-dist')> | null = null;

function carregarPdfjs() {
  if (!pdfjsPronto) {
    pdfjsPronto = Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([pdfjs, w]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = w.default;
      return pdfjs;
    });
  }
  return pdfjsPronto;
}

export function abrirPdf(product: string): Promise<PDFDocumentProxy> {
  if (!abertos.has(product)) {
    const p = (async () => {
      const [pdfjs, { url, size }] = await Promise.all([carregarPdfjs(), linkLeituraPdf(product)]);
      if (size && size > 0) {
        const PRIMEIRO = Math.min(size, 262144);
        const ini = await fetch(url, { headers: { Range: `bytes=0-${PRIMEIRO - 1}` } }).then((r) => r.arrayBuffer());
        const transporte = new pdfjs.PDFDataRangeTransport(size, new Uint8Array(ini));
        transporte.requestDataRange = (inicio: number, fim: number) => {
          fetch(url, { headers: { Range: `bytes=${inicio}-${fim - 1}` } })
            .then((r) => r.arrayBuffer())
            .then((buf) => transporte.onDataRange(inicio, new Uint8Array(buf)))
            .catch(() => {});
        };
        return pdfjs.getDocument({ range: transporte, rangeChunkSize: 262144, disableAutoFetch: true, disableStream: true }).promise;
      }
      // Sem tamanho: deixa o pdf.js decidir
      return pdfjs.getDocument({ url, disableAutoFetch: true, rangeChunkSize: 262144 }).promise;
    })();
    p.catch(() => abertos.delete(product));
    abertos.set(product, p);
  }
  return abertos.get(product)!;
}
