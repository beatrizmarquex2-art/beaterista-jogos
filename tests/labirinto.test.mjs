import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/eventos/labirinto-logic.js';

test('o labirinto sempre tem caminho até o presente', () => {
  for (const s of [1, 7, 2027, 99999]) {
    const g = L.gerar(s); const vis = new Set(['0,0']); const fila = [[0, 0]];
    while (fila.length) { const p = fila.pop(); for (const d of 'cdbe') { const q = L.anda(g, p, d); if (!vis.has(`${q}`)) { vis.add(`${q}`); fila.push(q); } } }
    assert.equal(vis.size, L.N * L.N);
  }
});
test('o dedo não atravessa parede', () => {
  const g = L.gerar(2027); let p = [0, 0];
  for (const q of L.rumo(g, p, [8, 8])) { assert.equal(Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]), 1); assert.ok('cdbe'.split('').some((d) => `${L.anda(g, p, d)}` === `${q}`)); p = q; }
});
