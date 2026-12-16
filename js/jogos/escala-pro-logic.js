// Escala "de uma vez": a pessoa toca a escala inteira num andamento (bpm) e numa divisão (colcheias, tercinas…), sem o app esperar por ela.
// Aqui mora só a conta (pura, testável): tempo de cada nota, avaliação da tocada e a escada de velocidade. A tela fica em escala-pro.js.
import { confere } from './ouvido-logic.js';

export const TONICAS = ['dó', 'dó#', 'ré', 'ré#', 'mi', 'fá', 'fá#', 'sol', 'sol#', 'lá', 'lá#', 'si'];
/** Divisão do tempo: quantas notas por tempo (a semínima é o tempo). */
export const DIVS = [[1, '♩ semínimas'], [2, '♪ colcheias'], [3, 'tercinas'], [4, 'semicolcheias']];
export const BPM_MIN = 40; export const BPM_MAX = 208;
/** Menor intervalo entre duas notas (s): no microfone a nota precisa durar um pouco pra ser reconhecida; na tela dá pra tocar mais rápido. */
export const PASSO_MIN = { tela: 0.12, mic: 0.22 };
export const PASSO_BPM = 5; // a escada sobe de 5 em 5

/** Segundos entre uma nota e a próxima. */
export const passoSeg = (bpm, div) => 60 / bpm / div;
/** Maior bpm que a combinação (divisão + jeito de tocar) aguenta. */
export const bpmMaximo = (div, entrada) => Math.min(BPM_MAX, Math.floor(60 / (div * PASSO_MIN[entrada === 'mic' ? 'mic' : 'tela'])));
export const limitaBpm = (bpm, div, entrada) => Math.max(BPM_MIN, Math.min(bpmMaximo(div, entrada), Math.round(Number(bpm) || 60)));

/** Folga (s) pra contar "no tempo": o microfone tem mais ruído de tempo (leitura a cada ~45 ms). */
export const folgaSeg = (passo, entrada) => (entrada === 'mic' ? Math.max(0.07, Math.min(0.12, 0.35 * passo)) : Math.max(0.04, Math.min(0.1, 0.3 * passo)));

const mediana = (v) => { if (!v.length) return 0; const s = v.slice().sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/**
 * Avalia uma tocada. `alvo` = notas MIDI em ordem; `passo` = s entre notas; `t0` = instante da 1ª nota; `eventos` = [{ t, midi }] (s, mesmo relógio de t0).
 * Descobre sozinho o atraso fixo da pessoa/microfone (o que importa é ser regular), e dá pra cada nota:
 * 'ok' (no tempo), 'cedo', 'tarde' (nota certa fora do tempo), 'errada' (tocou outra nota ali) ou 'faltou'.
 */
export function avalia({ alvo, passo, t0, eventos, entrada = 'tela' }) {
  const n = alvo.length; const qualquerOitava = entrada === 'mic'; const folga = folgaSeg(passo, entrada);
  const lo = Math.min(...alvo) - 12; const hi = Math.max(...alvo) + 12;
  const evs = eventos.filter((e) => entrada !== 'mic' || (e.midi >= lo && e.midi <= hi)).sort((a, b) => a.t - b.t); // no microfone, o clique do metrônomo (agudo) não conta
  const jan = 0.5 * passo;
  let melhor = { lag: 0, c: -1 };
  for (let i = -10; i <= 40; i++) {
    const lag = i / 100; let c = 0;
    for (let k = 0; k < n; k++) { const s = t0 + k * passo + lag; if (evs.some((e) => Math.abs(e.t - s) <= jan && confere(e.midi, alvo[k], qualquerOitava))) c++; }
    if (c > melhor.c || (c === melhor.c && Math.abs(lag) < Math.abs(melhor.lag))) melhor = { lag, c };
  }
  const usado = new Set(); const itens = [];
  for (let k = 0; k < n; k++) {
    const s = t0 + k * passo + melhor.lag; let certa = null; let outra = null;
    evs.forEach((e, i) => {
      if (usado.has(i) || Math.abs(e.t - s) > jan) return;
      const d = Math.abs(e.t - s);
      if (confere(e.midi, alvo[k], qualquerOitava)) { if (!certa || d < certa.d) certa = { i, e, d }; } else if (!outra || d < outra.d) outra = { i, e, d };
    });
    if (certa) { usado.add(certa.i); itens.push({ k, midi: alvo[k], estado: 'ok', dt: certa.e.t - s }); } else if (outra) { usado.add(outra.i); itens.push({ k, midi: alvo[k], estado: 'errada', ouvida: outra.e.midi, dt: 0 }); } else itens.push({ k, midi: alvo[k], estado: 'faltou', dt: 0 });
  }
  const med = mediana(itens.filter((x) => x.estado === 'ok').map((x) => x.dt));
  itens.forEach((x) => { if (x.estado !== 'ok') return; x.dt -= med; x.estado = Math.abs(x.dt) <= folga ? 'ok' : x.dt < 0 ? 'cedo' : 'tarde'; x.ms = Math.round(x.dt * 1000); });
  const conta = (e) => itens.filter((x) => x.estado === e).length;
  const certas = itens.filter((x) => ['ok', 'cedo', 'tarde'].includes(x.estado)); const noTempo = conta('ok');
  const regular = certas.length ? Math.round(Math.sqrt(certas.reduce((a, x) => a + x.dt * x.dt, 0) / certas.length) * 1000) : 0;
  const faltou = conta('faltou'); const erradas = conta('errada');
  return { itens, n, noTempo, certas: certas.length, faltou, erradas, regularMs: regular, atrasoMs: Math.round((melhor.lag + med) * 1000), limpa: faltou === 0 && erradas === 0 && noTempo >= Math.ceil(0.85 * n) };
}

/** Chave da escada de velocidade: cada escala (tipo + tônica) em cada divisão tem o seu bpm. */
export const chaveProg = (pc, tipo, div) => `${tipo}:${pc}:${div}`;
/**
 * Escada de velocidade: 2 tocadas limpas seguidas no mesmo bpm liberam o próximo degrau (+5). Não muta `prog`.
 * Devolve { prog, sugestao (bpm ou null), melhor }.
 */
export function registra(prog, chave, bpm, limpa, max = BPM_MAX) {
  const p = { ...(prog || {}) }; const a = { melhor: 0, bpmSeg: 0, seguidas: 0, ...(p[chave] || {}) };
  if (limpa) { a.seguidas = (a.bpmSeg === bpm ? a.seguidas : 0) + 1; a.melhor = Math.max(a.melhor, bpm); } else a.seguidas = 0;
  a.bpmSeg = bpm; let sugestao = null;
  if (limpa && a.seguidas >= 2 && bpm < max) { sugestao = Math.min(max, bpm + PASSO_BPM); a.seguidas = 0; }
  p[chave] = a;
  return { prog: p, sugestao, melhor: a.melhor };
}
