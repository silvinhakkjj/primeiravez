export interface Product {
  id: string;
  kind?: 'kit' | 'bonus';
  title: string;
  subtitle: string;
  /** O que vem dentro (mostrado no card) */
  itens?: string[];
  flagship?: boolean;
}

export interface KitContent {
  brand: string;
  tagline: string;
  /** Passos curtos do "Como usar" da tela inicial */
  comoUsar: Array<{ titulo: string; texto: string }>;
  products: Product[];
}

export type AppRoute =
  | { name: 'home' }
  | { name: 'library' }
  | { name: 'pdf'; productId: string; page?: number }
  | { name: 'admin' }
  | { name: 'nova-senha' };
