import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/eventos/logic.js';
import { mergeStates } from '../js/figurinhas/album-logic.js';

const t = (s) => Date.parse(`${s}-03:00`);
const passo = (s, quando, jogo, pago = true) => E.atualizar(s, { agora: t(quando), jogo, pago, pronto: true });
const vence = (s, ids) => ids.reduce((x, id) => passo(x, '2026-12-31T10:00:00', id), s);

test('ano novo: aviso de 31/12 até 02/01 23:59', () => {
  assert.equal(E.podeAvisar(t('2026-12-30T23:59:59'), true), false);
  assert.equal(E.podeAvisar(t('2026-12-31T00:00:00'), true), true);
  assert.equal(E.podeAvisar(t('2027-01-02T23:59:59'), true), true);
  assert.equal(E.podeAvisar(t('2027-01-03T00:00:00'), true), false);
});
test('ano novo: as 4 cartas só saem com os 6 jogos, sem duplicar', () => {
  let s = vence({}, E.JOGOS.slice(0, 5));
  assert.deepEqual(E.anoNovo(s).cards, []); assert.equal(E.feitos(s), 5);
  s = vence(s, [E.JOGOS[5]]); assert.deepEqual(E.anoNovo(s).cards, ['AN01', 'AN02', 'AN03', 'AN04']);
  assert.equal(vence(s, E.JOGOS), s);
});
test('ano novo: sem passe nada é entregue e antes do dia 31 também não', () => {
  const s = {}; assert.equal(passo(s, '2027-01-01T10:00:00', 'caca', false), s); assert.equal(passo(s, '2026-12-30T10:00:00', 'caca'), s);
});
test('ano novo: juntar dois aparelhos soma os jogos e libera as cartas', () => {
  const a = vence({}, E.JOGOS.slice(0, 3)), b = vence({}, E.JOGOS.slice(3));
  assert.equal(mergeStates(a, b).ev.anonovo.jogos.length, 6);
  assert.equal(mergeStates(a, b).ev.anonovo.cards.length, 4);
});
