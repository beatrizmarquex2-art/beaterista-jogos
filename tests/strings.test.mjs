import test from 'node:test';
import assert from 'node:assert/strict';
import { INSTRUMENTS, nearestString, rangeOf, pluck } from '../js/strings.js';
import { detectPitch, freqOf, noteOf } from '../js/pitch.js';

test('violão padrão: mi2 lá2 ré3 sol3 si3 mi4, da 6ª para a 1ª', () => {
  const v = INSTRUMENTS.find((i) => i.id === 'violao');
  assert.deepEqual(v.strings.map((s) => noteOf(freqOf(s.midi)).label), ['E2', 'A2', 'D3', 'G3', 'B3', 'E4']);
  assert.deepEqual(v.strings.map((s) => s.n), ['6ª', '5ª', '4ª', '3ª', '2ª', '1ª']);
  assert.deepEqual(INSTRUMENTS.find((i) => i.id === 'drop').strings[0].midi, 38);
  assert.equal(INSTRUMENTS.find((i) => i.id === 'baixo').strings.length, 4);
});

test('cada corda dedilhada é lida pelo YIN do app com erro menor que 3 cents e a corda certa é identificada', () => {
  const sr = 44100;
  for (const inst of INSTRUMENTS) for (const s of inst.strings) {
    const f = freqOf(s.midi);
    const r = detectPitch(pluck(f, sr).slice(4000, 8096), sr, rangeOf(inst));
    assert.ok(r, `${inst.id} ${f}`);
    assert.ok(Math.abs(1200 * Math.log2(r.freq / f)) < 3, `${inst.id} ${f} -> ${r.freq}`);
    assert.equal(nearestString(r.freq, inst.strings).s.midi, s.midi);
  }
});

test('sentido do ajuste: mais grave que a corda dá cents negativos', () => {
  const st = INSTRUMENTS[0].strings;
  assert.ok(nearestString(freqOf(45) * 0.99, st).cents < -10);
  assert.ok(nearestString(freqOf(45) * 1.01, st).cents > 10);
  assert.equal(nearestString(432, st, 432) === null, false);
});

test('referência 432 e 442 mudam a frequência da corda', () => {
  assert.ok(Math.abs(freqOf(69, 442) - 442) < 1e-9);
  assert.ok(freqOf(69, 432) < freqOf(69, 440));
});
