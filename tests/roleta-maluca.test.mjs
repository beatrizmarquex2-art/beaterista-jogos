import test from 'node:test';
import assert from 'node:assert/strict';
import * as RM from '../js/figurinhas/roleta-maluca.js';
import * as L from '../js/figurinhas/album-logic.js';

const D1 = '2026-12-25', D2 = '2026-12-26';
test('giro de missão vence no fim do dia; o bônus do "+3 giros" não vence', () => {
  let s = RM.ganharGiro(L.emptyState(), 'r1', D1); assert.equal(RM.giros(RM.rmDe(s), D1), 1); assert.equal(RM.giros(RM.rmDe(s), D2), 0);
  s = { ...s, rm: { ...s.rm, b: 3 } }; assert.equal(RM.giros(RM.rmDe(s), D2), 3); assert.equal(RM.podeGirar(RM.rmDe(s), D2), true);
});
test('prêmio +3 giros cai como bônus (b), mesmo se foi o 3º giro do dia, e vale amanhã', () => {
  let s = { ...L.emptyState(), rm: { t: 3, td: D1, dia: D1, n: 2, ids: [], g: 5, sur: [], b: 0 } };
  const rng = () => 0.999; // último prêmio da lista = giros
  const r = RM.girar(s, D1, rng, []); assert.equal(r.premio.tipo, 'giros'); assert.equal(r.state.rm.b, 3); assert.equal(RM.restantesHoje(RM.rmDe(r.state), D1), 0);
  assert.equal(RM.podeGirar(RM.rmDe(r.state), D1), true, 'limite do dia batido, mas tem bônus'); assert.equal(RM.podeGirar(RM.rmDe(r.state), D2), true);
});
test('gastar bônus não conta no limite diário nem mexe no saldo do dia', () => {
  const s = { ...L.emptyState(), rm: { t: 0, b: 2, ids: [], dia: D1, n: 3, g: 9, sur: [] } };
  const r = RM.girar(s, D1, () => 0.01, []); assert.ok(r); assert.equal(r.state.rm.n, 3); assert.equal(r.state.rm.b === 2 - 1 || r.premio.tipo === 'giros', true);
});
test('merge do álbum NÃO perde mais a roleta maluca (bug: giros e resgates sumiam)', () => {
  const local = { ...L.emptyState(), rm: { t: 1, td: D1, b: 3, ids: ['a', 'b'], dia: D1, n: 1, g: 4, sur: ['planner:2'] } };
  const nuvem = { ...L.emptyState(), rm: { t: 0, ids: ['a'], g: 2, sur: ['wall:1'], b: 0 } };
  const m = L.mergeStates(local, nuvem);
  assert.ok(m.rm, 'rm sobrevive'); assert.equal(m.rm.b, 3); assert.deepEqual(m.rm.ids.sort(), ['a', 'b']); assert.deepEqual(m.rm.sur.sort(), ['planner:2', 'wall:1']); assert.equal(m.rm.g, 4);
  assert.equal(L.mergeStates(local, null).rm.b, 3); assert.equal(L.mergeStates(L.emptyState(), L.emptyState()).rm, undefined);
});
