// Produtos extras vendidos dentro do app (order bumps e upsell).
// O id precisa ser o mesmo da tabela app_products no Supabase.
//
// Ao trocar um nome, troque também em api/_lib/produtos.ts.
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
    image: '/img/ofertas/pvs-reforco-casa-v2.webp',
    step: 'upsell',
    kind: 'pdf',
    title: t('Reforço para Casa', 'Home Reinforcement'),
    short: t('Rotinas e incentivos para a família', 'Family routines'),
    description: t(
      'Atividades, rotinas e incentivos para a família continuar em casa o mesmo passo a passo que a criança vê na escola.',
      'Activities, routines and rewards for the family to continue at home.'
    ),
    bullets: [
      t('Cartões de comunicação com a família', 'Family communication cards'),
      t('Rotina "Chegando em casa"', '"Arriving home" routine'),
      t('Quadro de incentivo da família', 'Family reward chart'),
      t('Certificado Reforço em Casa', 'Certificate'),
    ],
    popups: [
      { titulo: t('A escola já tem o passo a passo. E a casa?', 'School has the step by step. What about home?'), texto: t('O Reforço para Casa traz rotinas, cartões e um quadro de incentivo para a família seguir a mesma linguagem.', 'Routines, cards and a reward chart for the family.'), botao: t('Quero o Reforço para Casa', 'I want it') },
      { titulo: t('Casa e escola falando a mesma língua', 'Home and school speaking the same language'), texto: t('Cartões de comunicação com a família, rotina de chegada em casa, quadro de incentivo e certificado.', 'Family cards, arrival routine, reward chart and certificate.'), botao: t('Ver o Reforço para Casa', 'See it') },
    ],
  },
  {
    id: 'pvs-bump-1',
    image: '/img/ofertas/pvs-bump-1-v2.webp',
    step: 'bump',
    kind: 'pdf',
    title: t('Higiene e Autocuidado', 'Hygiene and Self-care'),
    short: t('Vestir, tirar a roupa e lavar as mãos', 'Dressing and handwashing'),
    description: t('Passo a passo ilustrado para a criança vestir e tirar a roupa sozinha e lavar as mãos depois do banheiro.', 'Illustrated step by step for dressing and handwashing.'),
    bullets: [
      t('Vestir e tirar a roupa sozinho, passo a passo', 'Dressing and undressing, step by step'),
      t('Lavar as mãos em 6 passos', 'Handwashing in 6 steps'),
    ],
    popups: [
      { titulo: t('Depois do banheiro vem a pia', 'After the toilet comes the sink'), texto: t('Higiene e Autocuidado: vestir, tirar a roupa e lavar as mãos, com o mesmo estilo de passo a passo do kit.', 'Dressing and handwashing, same step by step style.'), botao: t('Quero Higiene e Autocuidado', 'I want it') },
    ],
  },
  {
    id: 'pvs-bump-2',
    image: '/img/ofertas/pvs-bump-2-v2.webp',
    step: 'bump',
    kind: 'pdf',
    title: t('Cartões Ampliados', 'Enlarged Cards'),
    short: t('Cartões de comunicação em tamanho maior', 'Bigger communication cards'),
    description: t('Os cartões de comunicação em tamanho maior, mais fáceis de ver, pegar e apontar.', 'Communication cards in a bigger size.'),
    bullets: [
      t('Cartões em tamanho maior', 'Bigger cards'),
      t('Pedidos do dia a dia: comer, beber, banheiro, dormir, brincar', 'Everyday requests'),
      t('Cartões de sim e não', 'Yes and no cards'),
    ],
    popups: [
      { titulo: t('Cartões maiores, mais fáceis de usar', 'Bigger cards, easier to use'), texto: t('Os Cartões Ampliados trazem a comunicação do dia a dia em tamanho maior, para ver de longe e pegar com as mãos.', 'Everyday communication in a bigger size.'), botao: t('Quero os Cartões Ampliados', 'I want them') },
    ],
  },
  {
    id: 'pvs-bump-3',
    image: '/img/ofertas/pvs-bump-3-v2.webp',
    step: 'bump',
    kind: 'pdf',
    title: t('Quadro de Incentivo Extra', 'Extra Reward Chart'),
    short: t('2 quadros temáticos + adesivos', '2 themed charts + stickers'),
    description: t('Mais 2 quadros de incentivo temáticos e uma folha de adesivos de recompensa para marcar as conquistas.', 'Two more themed reward charts and a sticker sheet.'),
    bullets: [
      t('Quadro tema espaço', 'Space theme chart'),
      t('Quadro tema unicórnio', 'Unicorn theme chart'),
      t('Folha de adesivos de recompensa', 'Reward sticker sheet'),
    ],
    popups: [
      { titulo: t('Mais um jeito de comemorar cada conquista', 'Another way to celebrate'), texto: t('Quadro de Incentivo Extra: 2 quadros temáticos e adesivos de recompensa.', '2 themed charts and reward stickers.'), botao: t('Quero o Quadro Extra', 'I want it') },
    ],
  },
];

/** Ordem do pop-up diário e do remarketing: começa pelo upsell. */
export const ORDEM_OFERTAS: OfferId[] = ['pvs-reforco-casa', 'pvs-bump-1', 'pvs-bump-2', 'pvs-bump-3'];

export const getOffer = (id: string) => OFFERS.find((o) => o.id === id);
