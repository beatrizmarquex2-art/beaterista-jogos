// Evento de Natal 2026 · dados do pacote da Bea (evento-natal.json), sem inventar nada: grade, palavras, notas, cartas e sinos.
// Coordenadas da grade: [linha, coluna], começando do zero.
const A = 'assets/natal-evento/';

export const GRADE = [
  'BLXBYOYFXCN',
  'JINGLEBELLO',
  'OGSMBWKLAYI',
  'BZQVBUVQXYT',
  'POVWOMTNEPE',
  'SWMHAMBZIVF',
  'HGGNCLZFMJE',
  'DMJUAXNETAL',
  'QLCXSTPYUVI',
  'ZBEQJYAXJPZ',
  'VLGQSDKLRVP',
].map((l) => [...l]);

const col = (c, de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => [de + i, c]);
const lin = (l, de, ate) => Array.from({ length: ate - de + 1 }, (_, i) => [l, de + i]);

/** As três músicas escondidas (sem espaço dentro da grade). `cor` = cor da marcação ao encontrar. */
export const PALAVRAS = [
  { texto: 'JINGLE BELL', normal: 'JINGLEBELL', cells: lin(1, 0, 9), cor: '#e8505b' },
  { texto: 'NOITE FELIZ', normal: 'NOITEFELIZ', cells: col(10, 0, 9), cor: '#4aa3e8' },
  { texto: 'BOM NATAL', normal: 'BOMNATAL', cells: Array.from({ length: 8 }, (_, i) => [3 + i, i]), cor: '#3fb56a' },
];

export const FIGURAS = [
  { id: 'seminima', resposta: 'Semínima', img: `${A}figuras/seminima.webp`, alt: 'figura musical com gorro de Papai Noel: cabeça preenchida e haste' },
  { id: 'minima', resposta: 'Mínima', img: `${A}figuras/minima.webp`, alt: 'figura musical com gorro de Papai Noel: cabeça vazada e haste' },
  { id: 'semicolcheia', resposta: 'Semicolcheia', img: `${A}figuras/semicolcheia.webp`, alt: 'figura musical com gorro de Papai Noel: cabeça preenchida, haste e dois colchetes' },
];
export const NOMES_FIGURAS = ['Semínima', 'Mínima', 'Semicolcheia'];

/** Boneco: DÓ RÉ [ ] FÁ SOL [ ] SI DÓ. Faltam MI (posição 2) e LÁ (posição 5). */
export const BONECO_SEQ = ['DÓ', 'RÉ', null, 'FÁ', 'SOL', null, 'SI', 'DÓ'];
export const BONECO_OPCOES = ['MI', 'DÓ', 'FÁ', 'LÁ'];
export const BONECO_FALTAM = { 2: 'MI', 5: 'LÁ' };
export const BOLA_IMG = { 'DÓ': 'do', 'RÉ': 're', MI: 'mi', 'FÁ': 'fa', SOL: 'sol', 'LÁ': 'la', SI: 'si' };

/** Memória: quatro pares; as duas imagens de cada par são idênticas de propósito, e as 8 cartas têm o mesmo verso. */
export const MEMORIA_PARES = [
  { id: 'paul-noel', nome: 'Paul Noel', img: `${A}memoria/paul-noel.webp` },
  { id: 'presente', nome: 'Presente com uma cartinha dentro', img: `${A}memoria/presente.webp` },
  { id: 'boneco-de-neve', nome: 'Boneco de neve', img: `${A}memoria/boneco-de-neve.webp` },
  { id: 'arvore-de-natal', nome: 'Árvore de Natal', img: `${A}memoria/arvore-de-natal.webp` },
];
export const MEMORIA_VERSO = `${A}memoria/verso.webp`;

/** Sinos: DÓ RÉ MI FÁ SOL. A camada de luzes tem exatamente 642 × 647, igual à árvore. */
export const SINOS = [
  { id: 'do-vermelho', nota: 'DÓ', cor: '#c51f30', hz: 261.625565, img: `${A}sinos/do-vermelho.webp`, som: `${A}sinos/do-vermelho.wav`, luz: `${A}luzes/do-vermelho.webp`, nome: 'vermelho' },
  { id: 're-laranja', nota: 'RÉ', cor: '#f37d26', hz: 293.664768, img: `${A}sinos/re-laranja.webp`, som: `${A}sinos/re-laranja.wav`, luz: `${A}luzes/re-laranja.webp`, nome: 'laranja' },
  { id: 'mi-amarelo', nota: 'MI', cor: '#f0bd25', hz: 329.627557, img: `${A}sinos/mi-amarelo.webp`, som: `${A}sinos/mi-amarelo.wav`, luz: `${A}luzes/mi-amarelo.webp`, nome: 'amarelo' },
  { id: 'fa-verde', nota: 'FÁ', cor: '#37923c', hz: 349.228231, img: `${A}sinos/fa-verde.webp`, som: `${A}sinos/fa-verde.wav`, luz: `${A}luzes/fa-verde.webp`, nome: 'verde' },
  { id: 'sol-azul-claro', nota: 'SOL', cor: '#5cbced', hz: 391.995436, img: `${A}sinos/sol-azul-claro.webp`, som: `${A}sinos/sol-azul-claro.wav`, luz: `${A}luzes/sol-azul-claro.webp`, nome: 'azul-claro' },
];
/** Melodia pedida pela Bea (23 notas), na ordem exata. */
export const SINOS_SEQ = ['MI', 'MI', 'MI', 'MI', 'MI', 'MI', 'MI', 'SOL', 'DÓ', 'RÉ', 'MI', 'FÁ', 'FÁ', 'FÁ', 'MI', 'MI', 'MI', 'RÉ', 'MI', 'RÉ', 'MI', 'RÉ', 'SOL'];
export const ARVORE = { apagada: `${A}cena/arvore-apagada.webp`, acesa: `${A}cena/arvore-acesa.webp`, w: 642, h: 647 };

/** As 4 figurinhas oficiais (arte intacta). `codigo` segue o Super Álbum que já existia (N01–N04); `fase` diz qual fase entrega. */
export const CARTAS = [
  { codigo: 'N04', nome: 'Paul Noel', img: `${A}cartas/card-01-paul-noel.webp`, fase: 'boneco' },
  { codigo: 'N03', nome: 'Paul Decora o Natal', img: `${A}cartas/card-02-paul-decora-o-natal.webp`, fase: 'sinos' },
  { codigo: 'N02', nome: 'A Surpresa Musical', img: `${A}cartas/card-03-a-surpresa-musical.webp`, fase: 'figuras' },
  { codigo: 'N01', nome: 'Paul Estuda no Natal', img: `${A}cartas/card-04-paul-estuda-no-natal.webp`, fase: 'caca' },
]; // a ordem é a das 4 posições fixas do álbum

export const FASES = [
  { id: 'caca', titulo: 'Caça-palavras', sub: 'Encontre as 3 músicas de Natal.' },
  { id: 'figuras', titulo: 'Qual é essa nota?', sub: 'Identifique a figura musical.' },
  { id: 'boneco', titulo: 'Monte o boneco de neve', sub: 'Complete a melodia com as notas certas.' },
  { id: 'memoria', titulo: 'Jogo da memória', sub: 'Encontre os 4 pares de Natal.' },
  { id: 'sinos', titulo: 'Acenda a árvore', sub: 'Toque os sinos na ordem certa.' },
];

export const MSG_FINAL = 'Parabéns! Você concluiu o evento! Compartilhe e mostre para os amigos suas novas figurinhas!';
export const PERFIS = ['@beaterista.play', '@beaterista.escolademusica', '@beaterista_'];


/* ================= FASE 2 de cada jogo (pedido da Bea) ================= */
const lin2 = (l, c0, n) => Array.from({ length: n }, (_, i) => [l, c0 + i]);
const col2 = (c, l0, n) => Array.from({ length: n }, (_, i) => [l0 + i, c]);
/** Caça-palavras 2: PRESENTE, ESTRELA, CORAL, HARMONIA e LUZ (cada uma aparece uma única vez na grade). */
export const GRADE2 = ['ETCIDQPQVNG', 'DQPRESENTEA', 'ENOUAZPIHTD', 'SLAAAVSANXL', 'TGOCARHPQSU', 'RHMHOXHPJAZ', 'EOSVDRFVJDL', 'LZRORXAGJJT', 'AQRNTBQLHNO', 'XFMSZXMCPXR', 'DHARMONIAFR'].map((l) => [...l]);
export const PALAVRAS2 = [
  { texto: 'PRESENTE', normal: 'PRESENTE', cells: lin2(1, 2, 8), cor: '#e8505b' },
  { texto: 'ESTRELA', normal: 'ESTRELA', cells: col2(0, 2, 7), cor: '#e6a817' },
  { texto: 'CORAL', normal: 'CORAL', cells: Array.from({ length: 5 }, (_, i) => [4 + i, 3 + i]), cor: '#3fb56a' },
  { texto: 'HARMONIA', normal: 'HARMONIA', cells: lin2(10, 1, 8), cor: '#8f5fd0' },
  { texto: 'LUZ', normal: 'LUZ', cells: col2(10, 3, 3), cor: '#4aa3e8' },
];

/** Figuras 2: quanto tempo vale cada figura (semínima = 1 tempo, mínima = 2, semicolcheia = 1/4). */
export const FIGURAS_TEMPO = [
  { id: 'minima', pergunta: 'Qual figura vale 2 tempos?' },
  { id: 'seminima', pergunta: 'Qual figura vale 1 tempo?' },
  { id: 'semicolcheia', pergunta: 'Qual figura vale 1/4 de tempo?' },
];

/** Boneco: cada nível é uma escala com lacunas. `faltam` = índice → nota certa. As bolas vêm misturadas, com 2 notas a mais pra pensar. */
const nivelBoneco = (seq, idxFaltam, extras) => ({ seq, faltam: Object.fromEntries(idxFaltam.map((i) => [i, seq[i]])), opcoes: [...idxFaltam.map((i) => seq[i]), ...extras] });
export const BONECO_NIVEIS = [
  { seq: BONECO_SEQ.map((n, i) => n ?? BONECO_FALTAM[i]), faltam: BONECO_FALTAM, opcoes: BONECO_OPCOES }, // nível 1 (o original)
  nivelBoneco(['DÓ', 'RÉ', 'MI', 'FÁ', 'SOL', 'LÁ', 'SI', 'DÓ'], [1, 3, 5, 6], ['DÓ', 'MI']), // subindo, faltando 4
  nivelBoneco(['DÓ', 'SI', 'LÁ', 'SOL', 'FÁ', 'MI', 'RÉ', 'DÓ'], [4, 5, 6], ['SI', 'DÓ']), // descendo, faltando FÁ, MI e RÉ
];

/** Sinos 2: a melodia aparece quase inteira; a pessoa toca só as notas que faltam (posições na SINOS_SEQ, base zero). */
export const SINOS_LACUNAS = [
  [4, 5, 6], // os 3 últimos MI da primeira frase
  [11, 12, 13], // os 3 FÁ
  [22], // o SOL final
];

/** Memória em 3 rodadas (pedido da Bea): 4 pares (as 4 cartas novas), 6 pares e 8 pares (com as 4 cartas do início). */
export const MEMORIA_NOVAS = [
  { id: 'rena', nome: 'Rena', img: `${A}memoria/rena.webp` },
  { id: 'papai-noel', nome: 'Papai Noel', img: `${A}memoria/papai-noel.webp` },
  { id: 'biscoito-de-natal', nome: 'Biscoito de Natal', img: `${A}memoria/biscoito-de-natal.webp` },
  { id: 'meia-de-natal', nome: 'Meia de Natal', img: `${A}memoria/meia-de-natal.webp` },
];
export const MEMORIA_RODADAS = [MEMORIA_NOVAS, [...MEMORIA_NOVAS, MEMORIA_PARES[1], MEMORIA_PARES[2]], [...MEMORIA_NOVAS, ...MEMORIA_PARES]];
