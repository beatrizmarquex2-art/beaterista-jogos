// Eventos do Play · regras puras (sem DOM): datas, jogos e cartas do Ano Novo. Testado em tests/eventos.test.mjs.
// As cartas ficam no estado do álbum (state.ev), que já vai pra nuvem; nunca se apagam nem duplicam.
export const AVISO_DE = Date.parse('2026-12-31T00:00:00-03:00'); // o evento aparece ao entrar…
export const AVISO_ATE = Date.parse('2027-01-03T00:00:00-03:00'); // …até 02/01 23:59; depois fica só na aba
export const CARTAS = [
  { codigo: 'AN01', nome: 'O brinde' }, { codigo: 'AN02', nome: 'A serenata' },
  { codigo: 'AN03', nome: 'Chegou 2027' }, { codigo: 'AN04', nome: 'A primeira noite' },
].map((c, i) => ({ ...c, img: `assets/eventos/anonovo${i + 1}.webp` }));
export const JOGOS = ['caca', 'ligue', 'clave', 'labirinto', 'memoria', 'fogos']; // tem que vencer todos

export const anoNovo = (s) => (s && s.ev && s.ev.anonovo) || {};
export const jogou = (s, id) => (anoNovo(s).jogos || []).includes(id);
export const feitos = (s) => JOGOS.filter((id) => jogou(s, id)).length;
export const temCarta = (s, codigo) => (anoNovo(s).cards || []).includes(codigo);
export const completo = (s) => CARTAS.every((c) => temCarta(s, c.codigo));
export const PRONTO = true; // os jogos valem a partir de AVISO_DE
export const podeAvisar = (agora = Date.now(), pronto = PRONTO) => pronto && agora >= AVISO_DE && agora < AVISO_ATE;

/** Registra o jogo vencido; com os 6, entrega as 4 cartas. Devolve o mesmo `state` se nada mudou. */
export function atualizar(state, { agora = Date.now(), jogo = '', pago = false, pronto = PRONTO } = {}) {
  if (!pronto || !pago || agora < AVISO_DE || !JOGOS.includes(jogo)) return state;
  const a = anoNovo(state); if (jogou(state, jogo)) return state;
  const jogos = [...(a.jogos || []), jogo].sort();
  const cards = JOGOS.every((id) => jogos.includes(id)) ? CARTAS.map((c) => c.codigo) : a.cards || [];
  return { ...state, ev: { ...(state.ev || {}), anonovo: { jogos, cards } } };
}

/** Junta dois aparelhos: união das cartas e visitas; a base é a menor (nunca tira progresso). */
export function mergeEv(x, y) {
  const a = x && x.anonovo, b = y && y.anonovo; if (!a && !b) return undefined;
  const uniao = (k) => [...new Set([...((a || {})[k] || []), ...((b || {})[k] || [])])].sort();
  const jogos = uniao('jogos');
  return { anonovo: { jogos, cards: JOGOS.every((id) => jogos.includes(id)) ? CARTAS.map((c) => c.codigo) : uniao('cards') } };
}
