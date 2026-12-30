import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/eventos/caca-logic.js';

test('toda palavra do caça-palavras está na grade', () => {
  for (const [k] of C.PALAVRAS) {
    let ok = false;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) for (let r1 = 0; r1 < 8; r1++) for (let c1 = 0; c1 < 8; c1++) if (C.achou(C.linha([r, c], [r1, c1])) === k) ok = true;
    assert.ok(ok, k);
  }
});
test('seleção torta não vira palavra', () => { assert.equal(C.linha([0, 0], [1, 3]).length, 1); });
