// Evento de Natal 2026 (Cards de Eventos): as 4 cards ficam à mostra no Super Álbum, trancadas, até o evento começar.
export const NATAL_EVENTO = [
  { codigo: 'N01', nome: 'Paul Estuda no Natal', img: 'assets/figurinhas/eventos/N01.webp' },
  { codigo: 'N02', nome: 'A Surpresa Musical', img: 'assets/figurinhas/eventos/N02.webp' },
  { codigo: 'N03', nome: 'Paul Decora o Natal', img: 'assets/figurinhas/eventos/N03.webp' },
  { codigo: 'N04', nome: 'Paul Noel', img: 'assets/figurinhas/eventos/N04.webp' },
];
/** Por enquanto ninguém tem: o evento ainda vai ser anunciado. Quando começar, troque por a regra de liberar. */
export const temNatal = () => false;
