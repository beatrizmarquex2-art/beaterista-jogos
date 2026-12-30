// Eventos do Play · regras puras (sem DOM): datas, missões e cartas do Ano Novo. Testado em tests/eventos.test.mjs.
// As cartas ficam no estado do álbum (state.ev), que já vai pra nuvem; nunca se apagam nem duplicam.
export const AVISO_DE = Date.parse('2026-12-31T00:00:00-03:00'); // o evento aparece ao entrar…
export const AVISO_ATE = Date.parse('2027-01-03T00:00:00-03:00'); // …até 02/01 23:59; depois fica só na aba
export const ANO = Date.parse('2027-01-01T00:00:00-03:00');
export const CARTAS = [
  { codigo: 'AN01', nome: 'O brinde', como: 'ganhe 1 estrela jogando', estrelas: 1 },
  { codigo: 'AN02', nome: 'A serenata', como: 'ganhe 5 estrelas jogando', estrelas: 5 },
  { codigo: 'AN03', nome: 'Chegou 2027', como: 'entre no app a partir de 1º de janeiro' },
  { codigo: 'AN04', nome: 'A primeira noite', como: 'venha no dia 31 e volte no dia 1º ou 2' },
].map((c, i) => ({ ...c, img: `assets/eventos/anonovo${i + 1}.webp` }));

export const anoNovo = (s) => (s && s.ev && s.ev.anonovo) || {};
export const temCarta = (s, codigo) => (anoNovo(s).cards || []).includes(codigo);
export const completo = (s) => CARTAS.every((c) => temCarta(s, c.codigo));
export const PRONTO = false; // o evento de Ano Novo ainda está sendo criado pela Bea: enquanto false, só "em breve" (sem aviso e sem entregar cartas)
export const podeAvisar = (agora = Date.now(), pronto = PRONTO) => pronto && agora >= AVISO_DE && agora < AVISO_ATE;

/** Registra a visita e entrega o que foi merecido. `estrelas` = total atual. Devolve o mesmo `state` se nada mudou. */
export function atualizar(state, { agora = Date.now(), estrelas = 0, pago = false, pronto = PRONTO } = {}) {
  if (!pronto || !pago || agora < AVISO_DE) return state;
  const a = anoNovo(state);
  const base = typeof a.base === 'number' ? a.base : estrelas; // só contam as estrelas ganhas depois que o evento começou
  const vespera = !!a.vespera || agora < ANO; const virada = !!a.virada || (agora >= ANO && agora < AVISO_ATE);
  const ganhou = CARTAS.filter((c) => (c.estrelas ? estrelas - base >= c.estrelas : c.codigo === 'AN03' ? agora >= ANO : vespera && virada)).map((c) => c.codigo);
  const cards = [...new Set([...(a.cards || []), ...ganhou])].sort();
  if (a.base === base && !!a.vespera === vespera && !!a.virada === virada && cards.length === (a.cards || []).length) return state;
  return { ...state, ev: { ...(state.ev || {}), anonovo: { base, vespera, virada, cards } } };
}

/** Junta dois aparelhos: união das cartas e visitas; a base é a menor (nunca tira progresso). */
export function mergeEv(x, y) {
  const a = x && x.anonovo, b = y && y.anonovo; if (!a && !b) return undefined;
  const A = a || {}, B = b || {}; const bases = [A.base, B.base].filter((n) => typeof n === 'number');
  return { anonovo: { base: bases.length ? Math.min(...bases) : 0, vespera: !!(A.vespera || B.vespera), virada: !!(A.virada || B.virada), cards: [...new Set([...(A.cards || []), ...(B.cards || [])])].sort() } };
}
