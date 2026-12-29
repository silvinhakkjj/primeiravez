// Produtos extras vendidos dentro do app (order bumps e upsell).
// O id precisa ser o mesmo da tabela app_products no Supabase.
//
// ATENÇÃO: os 3 order bumps ainda estão com nome provisório. Quando o NK definir o que é cada um,
// troque title, short, description, bullets e popups aqui e o nome em api/_lib/produtos.ts.
import { t } from '../i18n';

export type OfferId = 'pvs-bump-1' | 'pvs-bump-2' | 'pvs-bump-3' | 'pvs-reforco-casa';

export interface Offer {
  id: OfferId;
  step: 'bump' | 'upsell';
  kind: 'pdf';
  title: string;
  short: string;
  description: string;
  bullets: string[];
  /** Chamadas variadas do pop-up de oferta (uma é sorteada por vez). */
  popups: Array<{ titulo: string; texto: string; botao: string }>;
  /** Mockup do produto (public/img/ofertas). Nome novo a cada troca (-v2). */
  image: string;
}

export const FRONT_BUNDLE_ID = 'pvs-front';

export const OFFERS: Offer[] = [
  {
    id: 'pvs-reforco-casa',
    image: '/img/ofertas/pvs-reforco-casa-v1.webp',
    step: 'upsell',
    kind: 'pdf',
    title: t('Reforço para Casa', 'Home Reinforcement'),
    short: t('Material para a família', 'Family material'),
    description: t(
      'O material para a família continuar em casa o mesmo passo a passo que a criança vê na escola.',
      'Material for the family to keep the same step by step at home that the child sees at school.'
    ),
    bullets: [
      t('Feito para usar junto com o kit principal', 'Made to use together with the main kit'),
      t('Mesma linguagem da escola, agora em casa', 'Same language as school, now at home'),
      t('PDF para imprimir, seu para sempre', 'Printable PDF, yours to keep'),
    ],
    popups: [
      { titulo: t('A escola já tem o passo a passo. E a casa?', 'School has the step by step. What about home?'), texto: t('O Reforço para Casa leva a mesma linguagem do kit para a rotina da família.', 'Home Reinforcement brings the kit language into the family routine.'), botao: t('Quero o Reforço para Casa', 'I want it') },
      { titulo: t('Casa e escola falando a mesma língua', 'Home and school speaking the same language'), texto: t('Material em PDF para a família continuar o que a criança aprende na escola.', 'PDF material for the family to continue what the child learns at school.'), botao: t('Ver o Reforço para Casa', 'See it') },
    ],
  },
  {
    id: 'pvs-bump-1',
    image: '/img/ofertas/pvs-bump-1-v1.webp',
    step: 'bump',
    kind: 'pdf',
    title: t('Extra 1 (nome a definir)', 'Extra 1'),
    short: t('PDF extra', 'Extra PDF'),
    description: t('Descrição do primeiro order bump. Troque em src/data/offers.ts.', 'First order bump description.'),
    bullets: [t('Item 1 do extra', 'Item 1'), t('Item 2 do extra', 'Item 2')],
    popups: [{ titulo: t('Complete o seu kit', 'Complete your kit'), texto: t('Adicione o Extra 1 ao seu acesso.', 'Add Extra 1 to your access.'), botao: t('Liberar o Extra 1', 'Unlock Extra 1') }],
  },
  {
    id: 'pvs-bump-2',
    image: '/img/ofertas/pvs-bump-2-v1.webp',
    step: 'bump',
    kind: 'pdf',
    title: t('Extra 2 (nome a definir)', 'Extra 2'),
    short: t('PDF extra', 'Extra PDF'),
    description: t('Descrição do segundo order bump. Troque em src/data/offers.ts.', 'Second order bump description.'),
    bullets: [t('Item 1 do extra', 'Item 1'), t('Item 2 do extra', 'Item 2')],
    popups: [{ titulo: t('Complete o seu kit', 'Complete your kit'), texto: t('Adicione o Extra 2 ao seu acesso.', 'Add Extra 2 to your access.'), botao: t('Liberar o Extra 2', 'Unlock Extra 2') }],
  },
  {
    id: 'pvs-bump-3',
    image: '/img/ofertas/pvs-bump-3-v1.webp',
    step: 'bump',
    kind: 'pdf',
    title: t('Extra 3 (nome a definir)', 'Extra 3'),
    short: t('PDF extra', 'Extra PDF'),
    description: t('Descrição do terceiro order bump. Troque em src/data/offers.ts.', 'Third order bump description.'),
    bullets: [t('Item 1 do extra', 'Item 1'), t('Item 2 do extra', 'Item 2')],
    popups: [{ titulo: t('Complete o seu kit', 'Complete your kit'), texto: t('Adicione o Extra 3 ao seu acesso.', 'Add Extra 3 to your access.'), botao: t('Liberar o Extra 3', 'Unlock Extra 3') }],
  },
];

/** Ordem do pop-up diário e do remarketing: começa pelo upsell. */
export const ORDEM_OFERTAS: OfferId[] = ['pvs-reforco-casa', 'pvs-bump-1', 'pvs-bump-2', 'pvs-bump-3'];

export const getOffer = (id: string) => OFFERS.find((o) => o.id === id);
