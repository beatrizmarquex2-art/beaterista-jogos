import test from 'node:test';
import assert from 'node:assert/strict';
import { contarShare, semanaDe, MAX_SEMANA } from '../js/premio-share.js';

test('estrelas por compartilhar: 1 vez por jogo, máximo 7 por semana, zera na segunda', () => {
  assert.equal(semanaDe('2027-01-03'), '2026-12-28'); assert.equal(semanaDe('2027-01-04'), '2027-01-04');
  let r = contarShare(null, 'paulbox', '2026-12-30'); assert.ok(r);
  assert.equal(contarShare(r, 'paulbox', '2027-01-02'), null);
  for (let i = 1; i < MAX_SEMANA; i += 1) r = contarShare(r, `jogo${i}`, '2026-12-31');
  assert.equal(r.jogos.length, 7); assert.equal(contarShare(r, 'mais-um', '2027-01-03'), null);
  assert.deepEqual(contarShare(r, 'paulbox', '2027-01-04').jogos, ['paulbox']);
});
