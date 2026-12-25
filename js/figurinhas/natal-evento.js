// Evento de Natal 2026 (Cards de Eventos): as 4 cards ficam à mostra no Super Álbum, trancadas, até o aluno ganhar cada uma jogando o evento (25/12 às 9h até 31/12).
export const NATAL_EVENTO = [
  { codigo: 'N01', nome: 'Paul Estuda no Natal', img: 'assets/figurinhas/eventos/N01.webp' },
  { codigo: 'N02', nome: 'A Surpresa Musical', img: 'assets/figurinhas/eventos/N02.webp' },
  { codigo: 'N03', nome: 'Paul Decora o Natal', img: 'assets/figurinhas/eventos/N03.webp' },
  { codigo: 'N04', nome: 'Paul Noel', img: 'assets/figurinhas/eventos/N04.webp' },
];
/** A pessoa tem a card quando o código dela está em `state.nat.cards` (gravado ao concluir a fase do evento, uma vez só, ver js/natal/logic.js). */
export const temNatal = (state, c) => { const cod = c && c.codigo ? c.codigo : c; const cards = state && state.nat && state.nat.cards; return Array.isArray(cards) && cards.includes(cod); };
