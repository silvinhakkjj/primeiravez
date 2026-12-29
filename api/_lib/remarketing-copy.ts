// Textos do remarketing por e-mail: variações por produto, sorteadas em sequência (nunca repete seguido).
// Regras: sem travessão, sem desconto, prazo ou resultado inventado, sem prometer tempo de desfralde.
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
  'pvs-bump-1': [
    {
      assunto: 'Depois do banheiro vem a pia',
      titulo: 'Higiene e Autocuidado, no mesmo estilo do kit',
      texto: [
        'Passo a passo ilustrado para a criança vestir e tirar a roupa sozinha e lavar as mãos em 6 passos.',
        'Mesmas ilustrações e o mesmo formato de painel que ela já conhece do kit.',
      ],
      botao: 'Quero Higiene e Autocuidado',
    },
    {
      assunto: 'Ela já vai ao banheiro. E a roupa?',
      titulo: 'Baixar e subir a roupa também se aprende com passo a passo',
      texto: [
        'O Higiene e Autocuidado mostra, em cenas simples, como vestir, tirar a roupa e lavar as mãos.',
        'É PDF para imprimir e fica no mesmo aplicativo do kit.',
      ],
      botao: 'Adicionar à minha conta',
    },
  ],
  'pvs-bump-2': [
    {
      assunto: 'Cartões maiores, mais fáceis de usar',
      titulo: 'Os cartões de comunicação em tamanho maior',
      texto: [
        'Os Cartões Ampliados trazem pedidos do dia a dia, como comer, beber, banheiro, dormir e brincar, além de sim e não, em tamanho maior.',
        'Ficam mais fáceis de ver de longe, pegar e apontar.',
      ],
      botao: 'Quero os Cartões Ampliados',
    },
    {
      assunto: 'Para a criança que se comunica apontando',
      titulo: 'Mais cartões, em tamanho maior',
      texto: [
        'Se a criança ainda fala pouco, cartões grandes ajudam a mostrar o que ela quer sem precisar dizer.',
        'Liberou, aparece na hora junto do kit.',
      ],
      botao: 'Adicionar à minha conta',
    },
  ],
  'pvs-bump-3': [
    {
      assunto: 'Mais um jeito de comemorar cada conquista',
      titulo: 'Quadro de Incentivo Extra',
      texto: [
        'Mais 2 quadros de incentivo temáticos, um de espaço e um de unicórnio, e uma folha de adesivos de recompensa.',
        'Para trocar o quadro quando o primeiro encher ou ter um em casa e outro na escola.',
      ],
      botao: 'Quero o Quadro Extra',
    },
    {
      assunto: 'O quadro de incentivo encheu?',
      titulo: 'Dois quadros novos e adesivos para marcar',
      texto: [
        'O Quadro de Incentivo Extra traz 2 temas diferentes e adesivos de estrela, medalha, coração e coroa.',
        'É PDF para imprimir, no mesmo aplicativo do kit.',
      ],
      botao: 'Adicionar à minha conta',
    },
  ],
};
