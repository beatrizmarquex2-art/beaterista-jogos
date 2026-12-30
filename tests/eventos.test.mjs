import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/eventos/logic.js';
import { mergeStates } from '../js/figurinhas/album-logic.js';

const t = (s) => Date.parse(`${s}-03:00`);
const passo = (s, quando, estrelas, pago = true) => E.atualizar(s, { agora: t(quando), estrelas, pago, pronto: true });

test('ano novo: aviso de 31/12 até 02/01 23:59', () => {
  assert.equal(E.podeAvisar(t('2026-12-30T23:59:59'), true), false);
  assert.equal(E.podeAvisar(t('2026-12-31T00:00:00'), true), true);
  assert.equal(E.podeAvisar(t('2027-01-02T23:59:59'), true), true);
  assert.equal(E.podeAvisar(t('2027-01-03T00:00:00'), true), false);
});
test('ano novo: cartas por estrelas e pelas duas noites, sem duplicar', () => {
  let s = passo({}, '2026-12-31T10:00:00', 40);
  assert.deepEqual(E.anoNovo(s).cards, []);
  s = passo(s, '2026-12-31T11:00:00', 41); assert.deepEqual(E.anoNovo(s).cards, ['AN01']);
  s = passo(s, '2027-01-01T00:10:00', 45); assert.deepEqual(E.anoNovo(s).cards, ['AN01', 'AN02', 'AN03', 'AN04']);
  assert.equal(passo(s, '2027-01-01T01:00:00', 99), s);
});
test('ano novo: quem só vem no dia 1º não ganha a das duas noites', () => {
  assert.deepEqual(E.anoNovo(passo({}, '2027-01-01T10:00:00', 0)).cards, ['AN03']);
});
test('ano novo: sem passe nada é entregue e antes do dia 31 também não', () => {
  const s = {}; assert.equal(passo(s, '2027-01-01T10:00:00', 9, false), s); assert.equal(passo(s, '2026-12-30T10:00:00', 9), s);
});
test('ano novo: juntar dois aparelhos nunca perde carta', () => {
  const a = { ev: { anonovo: { base: 3, vespera: true, cards: ['AN01'] } } }, b = { ev: { anonovo: { base: 9, virada: true, cards: ['AN03'] } } };
  assert.deepEqual(mergeStates(a, b).ev.anonovo, { base: 3, vespera: true, virada: true, cards: ['AN01', 'AN03'] });
});
test('ano novo em breve: sem aviso e sem cartas enquanto o evento não está pronto', () => {
  const s = {}; assert.equal(E.podeAvisar(t('2026-12-31T10:00:00')), false);
  assert.equal(E.atualizar(s, { agora: t('2027-01-01T10:00:00'), estrelas: 9, pago: true }), s);
});
