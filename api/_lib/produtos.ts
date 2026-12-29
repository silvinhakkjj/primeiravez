// Dados da oferta usados pelas funções do servidor (e-mails, webhook, remarketing).
// Para trocar o nome de um produto, mude aqui e em src/data/offers.ts.
export const MARCA = 'Primeira Vez Sozinho';
export const APP_URL = process.env.APP_URL || 'https://primeiravezsozinho-app.vercel.app';
/** Pacote do produto principal (libera o kit e os 3 bônus). */
export const FRONT_ID = 'pvs-front';

/** Nome de cada produto nos e-mails. */
export const NOMES: Record<string, string> = {
  'pvs-front': 'Primeira Vez Sozinho: kit completo + 3 bônus',
  'pvs-reforco-casa': 'Reforço para Casa',
  'pvs-bump-1': 'Extra 1 (nome a definir)',
  'pvs-bump-2': 'Extra 2 (nome a definir)',
  'pvs-bump-3': 'Extra 3 (nome a definir)',
};

/** Ordem do remarketing e do pop-up diário: começa pelo upsell. */
export const ORDEM = ['pvs-reforco-casa', 'pvs-bump-1', 'pvs-bump-2', 'pvs-bump-3'];

/** Cores dos e-mails (mesma paleta do site). */
export const COR = {
  fundo: '#FFF9EF',
  borda: '#E2EBF1',
  topo: '#2F5468',
  texto: '#3B4A55',
  titulo: '#2F5468',
  suave: '#687883',
  link: '#2F79B0',
  botao: '#FFDA80',
  botaoBorda: '#E9B84E',
  botaoTexto: '#2F5468',
};
