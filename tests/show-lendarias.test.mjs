import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/figurinhas/show-lendarias.js';
import { LENDARIAS } from '../js/figurinhas/lendarias.js';
const t = (h, m = 0) => Date.parse(`2026-12-07T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00-03:00`);
test('4 cartões S01–S04, separados das 6 lendárias da Lojinha', () => {
  assert.deepEqual(S.SHOW_LENDARIAS.map((x) => x.codigo), ['S01', 'S02', 'S03', 'S04']);
  assert.equal(LENDARIAS.length, 6); // o combo continua liberando só as L01–L06
  assert.ok(!LENDARIAS.some((x) => S.SHOW_LENDARIAS.some((y) => y.codigo === x.codigo)));
});
test('libera às 19h30 de 7/dez (Brasília), nem um minuto antes', () => {
  assert.equal(S.liberado(t(19, 29)), false); assert.equal(S.liberado(t(19, 30)), true); assert.equal(S.liberado(t(23, 59)), true);
});
test('só com código de aluno; aviso uma vez só', () => {
  assert.equal(S.temShow(true, t(20)), true); assert.equal(S.temShow(false, t(20)), false); assert.equal(S.temShow(true, t(18)), false);
  assert.equal(S.deveAvisar(true, false, t(20)), true); assert.equal(S.deveAvisar(true, true, t(20)), false); assert.equal(S.deveAvisar(false, false, t(20)), false); assert.equal(S.deveAvisar(true, false, t(19)), false);
});
test('faltaMs conta até 19h30', () => { assert.equal(S.faltaMs(t(19, 0)), 30 * 60 * 1000); assert.equal(S.faltaMs(t(21)), 0); });
