// Atraso do aparelho (alto-falante + microfone/toque): o que o Juiz de Tempo mediu + o que o jogo aprende sozinho a cada rodada.
// Puro e à prova de falha: sem localStorage ou sem calibração devolve 0.
import * as store from '../store.js';

const CHAVE = 'bt-atraso-auto';
const LIM = [-0.12, 0.35]; // segundos: de adiantado (raro) até fone bluetooth

const lerAuto = () => { try { const o = JSON.parse(localStorage.getItem(CHAVE) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };

/** Calibração do Juiz de Tempo, em segundos. Aceita `{ ms }` (formato atual) ou número (formato antigo). */
export function atrasoCalibrado(fone = false) {
  try {
    const d = store.get('setting-tempo') ? store.get('setting-tempo').data : {};
    const l = (d.lat || {})[fone ? 'fone' : 'alto'];
    const ms = l && typeof l === 'object' ? Number(l.ms) : Number(l);
    return Number.isFinite(ms) ? ms / 1000 : 0;
  } catch { return 0; }
}

/** Ajuste aprendido nas rodadas anteriores (segundos). `modo` = 'mic' ou 'tela'. */
export const atrasoAprendido = (modo) => { const v = Number(lerAuto()[modo]); return Number.isFinite(v) ? v : 0; };

/** Atraso total a descontar dos toques (s): calibração (só microfone) + aprendido. */
export const atrasoTotal = (modo) => (modo === 'mic' ? atrasoCalibrado() : 0) + atrasoAprendido(modo);

export function guardaAprendido(modo, s) {
  try { const o = lerAuto(); o[modo] = Math.max(LIM[0], Math.min(LIM[1], s)); localStorage.setItem(CHAVE, JSON.stringify(o)); } catch { /* sem storage */ }
}
export function zeraAprendido() { try { localStorage.removeItem(CHAVE); } catch { /* sem storage */ } }

/**
 * Viés constante dos toques: pra cada batida esperada pega o toque mais perto (até `max` s) e olha a mediana do desvio.
 * Se os desvios são parecidos entre si (mad baixo) o aparelho tem atraso fixo: devolve { med (s), mad (s), n }; senão null.
 */
export function viesDe(onsets, expected, max = 0.3) {
  const devs = [];
  for (const e of expected) {
    let bd = Infinity; let bo = null;
    for (const o of onsets) { const d = Math.abs(o - e); if (d < bd) { bd = d; bo = o; } }
    if (bo != null && bd <= max) devs.push(bo - e);
  }
  if (devs.length < 4) return null;
  const mediana = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const med = mediana(devs); const mad = mediana(devs.map((d) => Math.abs(d - med)));
  if (mad > 0.04) return null; // espalhado: é imprecisão do jogador, não atraso do aparelho
  return { med, mad, n: devs.length };
}
