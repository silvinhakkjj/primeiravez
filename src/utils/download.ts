import { t } from '../i18n';

// O download real (link assinado de /api/pdf) é registrado pelo App quando o backend está ligado.
let downloadReal: ((productId: string) => Promise<void>) | null = null;
export function registrarDownloadReal(fn: ((productId: string) => Promise<void>) | null): void {
  downloadReal = fn;
}

export function baixarProduto(productId: string): void {
  if (!downloadReal) {
    window.alert(t('O download fica disponível depois de entrar na sua conta.', 'Download is available after sign in.'));
    return;
  }
  downloadReal(productId).catch((err) => window.alert(err instanceof Error ? err.message : t('Falha no download', 'Download failed')));
}
