// Afinador de cordas: instrumentos, nota de cada corda e som de corda dedilhada (Karplus-Strong). Funções puras, sem tela;
// testadas em tests/strings.test.mjs. A leitura de altura usa o YIN de pitch.js.
import { freqOf } from './pitch.js';

const gt = (...m) => m.map((midi, i) => ({ midi, n: `${m.length - i}ª` })); // 6ª corda = mais grave
export const INSTRUMENTS = [
  { id: 'violao', label: 'violão / guitarra', hint: 'padrão: mi lá ré sol si mi', strings: gt(40, 45, 50, 55, 59, 64) },
  { id: 'drop', label: 'drop D', hint: '6ª corda em ré', strings: gt(38, 45, 50, 55, 59, 64) },
  { id: 'meio', label: 'meio tom abaixo', hint: 'todas as cordas meio tom abaixo (Eb)', strings: gt(39, 44, 49, 54, 58, 63) },
  { id: 'baixo', label: 'baixo 4 cordas', hint: 'mi lá ré sol', strings: gt(28, 33, 38, 43) },
  { id: 'uke', label: 'ukulele', hint: 'sol dó mi lá (sol agudo)', strings: [{ midi: 67, n: '4ª' }, { midi: 60, n: '3ª' }, { midi: 64, n: '2ª' }, { midi: 69, n: '1ª' }] },
  { id: 'cavaco', label: 'cavaquinho', hint: 'ré sol si ré', strings: gt(62, 67, 71, 74) },
  { id: 'violino', label: 'violino', hint: 'sol ré lá mi', strings: gt(55, 62, 69, 76) },
  { id: 'qualquer', label: 'qualquer nota', hint: 'afinador cromático: voz, teclado, qualquer instrumento', strings: [] },
];
export const A4_OPTIONS = [432, 440, 442];

/** Corda mais próxima (em cents) dentre as do instrumento: { s, cents } ou null. */
export function nearestString(freq, strings, a4 = 440) {
  let best = null;
  for (const s of strings) { const cents = 1200 * Math.log2(freq / freqOf(s.midi, a4)); if (!best || Math.abs(cents) < Math.abs(best.cents)) best = { s, cents: Math.round(cents) }; }
  return best;
}

/** Faixa de busca do YIN para o instrumento (Hz). */
export function rangeOf(inst, a4 = 440) {
  if (!inst.strings.length) return { min: 60, max: 1100 };
  const m = inst.strings.map((s) => s.midi);
  return { min: Math.floor(freqOf(Math.min(...m), a4) * 0.8), max: Math.ceil(freqOf(Math.max(...m), a4) * 1.7) };
}

/** Corda dedilhada (Karplus-Strong com atraso fracionário: a afinação sai exata). Devolve Float32Array. */
export function pluck(freq, sr, seconds = 3.2) {
  const len = Math.floor(sr * seconds); const y = new Float32Array(len);
  const Lf = sr / freq - 0.5; const k = Math.floor(Lf);
  let seed = Math.round(freq * 1000) % 2147483647 || 1; // ruído sempre igual pra mesma nota
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  let prev = 0; for (let i = 0; i < k + 2; i++) { prev = prev * 0.5 + rnd() * 0.5; y[i] = prev; }
  const T = freq < 150 ? 4.5 : freq < 400 ? 3.5 : 2.6; const decay = Math.pow(10, -3 / (T * freq));
  const at = (x) => { const i0 = Math.floor(x); const f = x - i0; return y[i0] * (1 - f) + y[i0 + 1] * f; };
  for (let i = k + 2; i < len; i++) y[i] = decay * 0.5 * (at(i - Lf) + at(i - Lf - 1));
  let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(y[i]));
  const sc = peak ? 0.8 / peak : 1; const fade = Math.floor(sr * 0.25);
  for (let i = 0; i < len; i++) y[i] *= sc * (i > len - fade ? (len - i) / fade : 1);
  return y;
}
