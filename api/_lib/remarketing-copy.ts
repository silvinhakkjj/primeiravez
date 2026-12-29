// Textos do remarketing por e-mail: variações por produto, sorteadas em sequência (nunca repete seguido).
// Regras: sem travessão, sem desconto, prazo ou resultado inventado, sem prometer tempo de desfralde.
// ATENÇÃO: os textos dos 3 extras (pvs-bump-1..3) são provisórios. Troque quando os bumps tiverem nome e conteúdo.
import { NOMES } from './produtos.js';

export interface Variante {
  assunto: string;
  titulo: string;
  texto: string[];
  botao: string;
}

export const PRODUTO_NOME: Record<string, string> = {
  'pvs-reforco-casa': NOMES['pvs-reforco-casa'],
  'pvs-bump-1': NOMES['pvs-bump-1'],
  'pvs-bump-2': NOMES['pvs-bump-2'],
  'pvs-bump-3': NOMES['pvs-bump-3'],
};

const extra = (n: number): Variante[] => [
  {
    assunto: `Complete o seu kit com o Extra ${n}`,
    titulo: `O Extra ${n} ainda não está na sua conta`,
    texto: [
      'Texto provisório: descreva aqui o que este material extra entrega e em que momento do desfralde ele ajuda.',
      'Liberou, aparece na hora no mesmo aplicativo do kit.',
    ],
    botao: `Liberar o Extra ${n}`,
  },
  {
    assunto: `Ainda dá tempo de adicionar o Extra ${n}`,
    titulo: 'Um material a mais para a rotina',
    texto: [
      'Texto provisório: segunda variação do e-mail deste extra.',
      'Fica junto do kit, no mesmo login.',
    ],
    botao: 'Quero adicionar',
  },
];

export const COPY: Record<string, Variante[]> = {
  'pvs-reforco-casa': [
    {
      assunto: 'A escola tem o passo a passo. E a sua casa?',
      titulo: 'A criança aprende melhor quando ouve a mesma coisa nos dois lugares',
      texto: [
        'O kit que você comprou já organiza o passo a passo do banheiro. O Reforço para Casa leva essa mesma linguagem para a rotina da família.',
        'Assim a criança encontra a mesma história, as mesmas palavras e o mesmo incentivo em casa e na escola.',
      ],
      botao: 'Quero o Reforço para Casa',
    },
    {
      assunto: 'Casa e escola falando a mesma língua',
      titulo: 'O que acontece quando cada adulto ensina de um jeito',
      texto: [
        'Na escola é o painel. Em casa é "quer ir?", "lembra de avisar". Quando cada lugar fala diferente, fica mais difícil a criança levar o que aprendeu de um ambiente para o outro.',
        'O Reforço para Casa foi feito para usar junto com o kit e dar à família as mesmas ferramentas.',
      ],
      botao: 'Ver o Reforço para Casa',
    },
    {
      assunto: 'Um material para mandar para a família',
      titulo: 'Para a professora que quer a família junto',
      texto: [
        'Se você usa o kit na sala, o Reforço para Casa é o material para entregar aos pais e manter a rotina igual nos dois lugares.',
        'É PDF para imprimir e fica no mesmo aplicativo do kit.',
      ],
      botao: 'Quero o Reforço para Casa',
    },
    {
      assunto: 'O próximo passo depois do kit',
      titulo: 'Continue em casa o que começou na escola',
      texto: [
        'O kit dá o passo a passo. O Reforço para Casa ajuda a família a seguir o mesmo caminho, sem inventar um jeito diferente.',
        'Liberou, aparece na hora na sua conta.',
      ],
      botao: 'Adicionar à minha conta',
    },
  ],
  'pvs-bump-1': extra(1),
  'pvs-bump-2': extra(2),
  'pvs-bump-3': extra(3),
};
