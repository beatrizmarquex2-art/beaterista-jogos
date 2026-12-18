import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as L from '../js/figurinhas/lendarias.js';
test('lendária entra no baú e é colada uma vez só', () => {
  let s = L.darLendaria({}, 'L01'); s = L.darLendaria(s, 'L04');
  assert.deepEqual(L.pendentesLendarias(s).map((x) => x.codigo), ['L01', 'L04']);
  const c = L.colarLendaria(s, 'L01');
  assert.ok(L.estaColadaLendaria(c, 'L01')); assert.deepEqual(L.pendentesLendarias(c).map((x) => x.codigo), ['L04']);
  assert.equal(L.colarLendaria(c, 'L01'), c); // colar de novo não muda nada
  assert.equal(L.colarLendaria(s, 'L02'), s); // sem ter a lendária, não cola
});

/* festa da lendária */
import * as LF from '../js/figurinhas/lendarias.js';
test('festa: pendentes, marcar e idempotência', () => {
  const st = { lend: ['L01', 'L03'] };
  assert.deepEqual(LF.festaPendentes(st).map((x) => x.codigo), ['L01', 'L03']);
  const s2 = LF.marcarFesta(st, ['L01']);
  assert.deepEqual(LF.festaPendentes(s2).map((x) => x.codigo), ['L03']);
  assert.equal(LF.marcarFesta(s2, ['L01']), s2);
  assert.equal(LF.festaPendentes({}).length, 0);
});
