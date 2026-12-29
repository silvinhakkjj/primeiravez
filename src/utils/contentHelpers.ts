// Capas dos materiais (webp). Ao trocar uma capa, suba com nome novo (-v2) por causa do cache da Vercel.
const PRODUCT_COVER_IMAGES: Record<string, string> = {
  'pvs-kit': '/img/covers/pvs-kit-v1.webp',
  'pvs-guia': '/img/covers/pvs-guia-v1.webp',
  'pvs-cartaz': '/img/covers/pvs-cartaz-v1.webp',
  'pvs-checklist': '/img/covers/pvs-checklist-v1.webp',
};

const PRODUCT_COVER_TONES: Record<string, string> = {
  'pvs-kit': '#4A9BD4',
  'pvs-guia': '#E8806A',
  'pvs-cartaz': '#6FB78C',
  'pvs-checklist': '#E9B84E',
};

export function getCoverTone(productId: string): string {
  return PRODUCT_COVER_TONES[productId] || '#4A9BD4';
}

export function getCoverImage(productId: string): string | null {
  return PRODUCT_COVER_IMAGES[productId] || null;
}
