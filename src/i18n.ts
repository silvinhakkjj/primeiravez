// Idioma do app. Padrão: português (Brasil). Para rodar em inglês, defina VITE_LOCALE=en na Vercel.
export type Locale = 'pt' | 'en';
export const LOCALE: Locale = (import.meta.env.VITE_LOCALE as string) === 'en' ? 'en' : 'pt';

/** t('texto em português', 'English text') */
export const t = (pt: string, en: string): string => (LOCALE === 'en' ? en : pt);
