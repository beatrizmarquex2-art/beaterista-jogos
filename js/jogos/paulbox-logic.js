// PaulBox 2.0 · lógica pura (sem tela e sem áudio): mixer, presets, espaços salvos e loop de ações.
// O motor de som continua em paulbox.js (trechos prontos); aqui só ficam as regras, pra testar sem navegador.
export const N = 10;
export const IDS = ['bateria', 'baixo', 'teclado', 'guitarra', 'voz', 'dj', 'trompete', 'pandeiro', 'violino', 'metronomo'];
export const PASSOS = 64; // 4 compassos de 16 passos: a volta inteira dos trechos
export const NESPACOS = 3;

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const estadoOk = (s) => Array.isArray(s) && s.length === N && s.every((v) => Number.isInteger(v) && v >= 0 && v <= 4);

/** Presets prontos (estado de cada Paul na ordem de IDS: 0 = fora, 1..4 = ritmo A..D) e andamento. */
const P = (o, bpm) => ({ estado: IDS.map((id) => o[id] || 0), bpm });
export const PRESETS = [
  { id: 'base', nome: 'Banda base', ...P({ bateria: 1, baixo: 1, teclado: 1, guitarra: 1 }, 96) },
  { id: 'samba', nome: 'Samba', ...P({ pandeiro: 2, bateria: 3, baixo: 2, voz: 3, trompete: 4, metronomo: 1 }, 100) },
  { id: 'rock', nome: 'Rock', ...P({ bateria: 2, baixo: 3, guitarra: 1, voz: 2, metronomo: 3 }, 118) },
  { id: 'pista', nome: 'Pista', ...P({ bateria: 3, baixo: 4, dj: 1, teclado: 4, voz: 3 }, 124) },
  { id: 'calmo', nome: 'Calmo', ...P({ teclado: 1, violino: 3, baixo: 4, voz: 1, metronomo: 4 }, 76) },
];
export const preset = (id) => PRESETS.find((p) => p.id === id) || null;

/* ---------- mixer ---------- */
export const mixerPadrao = () => ({ vol: IDS.map(() => 100), mudo: IDS.map(() => false), solo: IDS.map(() => false) });
/** Limpa um mixer vindo do armazenamento (qualquer lixo vira o padrão daquele campo). */
export function mixerLimpo(m) {
  const d = mixerPadrao(); if (!m || typeof m !== 'object') return d;
  const v = Array.isArray(m.vol) && m.vol.length === N ? m.vol.map((x) => (Number.isFinite(Number(x)) ? clamp(Math.round(Number(x)), 0, 100) : 100)) : d.vol;
  const b = (a) => (Array.isArray(a) && a.length === N ? a.map((x) => x === true) : d.mudo);
  return { vol: v, mudo: b(m.mudo), solo: b(m.solo) };
}
/** Ganho (0..1) de um Paul: volume × (mudo/solo). Com algum solo ligado, só os solos soam. */
export function ganho(m, i) {
  const algumSolo = m.solo.some(Boolean);
  if (m.mudo[i]) return 0;
  if (algumSolo && !m.solo[i]) return 0;
  const x = clamp(m.vol[i] / 100, 0, 1); return x * x; // curva suave: o meio do controle já abaixa de verdade
}

/* ---------- espaços salvos (até 3 composições do aluno) ---------- */
export function espacosLimpos(a) {
  const out = Array.from({ length: NESPACOS }, () => null);
  if (!Array.isArray(a)) return out;
  for (let k = 0; k < NESPACOS; k++) {
    const e = a[k]; if (!e || typeof e !== 'object' || !estadoOk(e.estado)) continue;
    out[k] = { estado: e.estado.slice(), bpm: clamp(Math.round(Number(e.bpm) || 96), 70, 130), mixer: mixerLimpo(e.mixer), loop: loopLimpo(e.loop) };
  }
  return out;
}
export const fotografia = (estado, bpm, mixer, loop) => ({ estado: estado.slice(), bpm, mixer: mixerLimpo(mixer), loop: loop ? loopLimpo(loop) : null });

/* ---------- loop de ações: grava 1 volta (64 passos) do que a pessoa muda e repete sem parar ---------- */
export function loopLimpo(l) {
  if (!l || typeof l !== 'object' || !estadoOk(l.ini)) return null;
  const ev = Array.isArray(l.ev) ? l.ev.filter((e) => e && Number.isInteger(e.o) && e.o >= 0 && e.o < PASSOS && Number.isInteger(e.i) && e.i >= 0 && e.i < N && Number.isInteger(e.s) && e.s >= 0 && e.s <= 4).map((e) => ({ o: e.o, i: e.i, s: e.s })) : [];
  ev.sort((a, b) => a.o - b.o);
  const p0 = Number.isInteger(l.p0) && l.p0 >= 0 && l.p0 < PASSOS ? l.p0 : 0;
  return { ini: l.ini.slice(), ev, p0 };
}
/** Começa a gravar a partir do estado atual. `passoInicial` = passo (0..63) em que a gravação começou. */
export const loopNovo = (estado, passoInicial) => ({ ini: estado.slice(), ev: [], p0: ((passoInicial % PASSOS) + PASSOS) % PASSOS });
/** Registra uma mudança feita no passo `passo` (absoluto). Várias no mesmo passo ficam; a última do mesmo Paul no mesmo passo vence. */
export function loopRegistra(l, passo, i, s) {
  const o = (((passo - l.p0) % PASSOS) + PASSOS) % PASSOS;
  l.ev = l.ev.filter((e) => !(e.o === o && e.i === i)); l.ev.push({ o, i, s }); l.ev.sort((a, b) => a.o - b.o); return l;
}
/** O que mudar quando o relógio chega no passo `passo`: [{i, s}]. No passo de partida volta tudo ao estado inicial antes dos eventos dele. */
export function loopAplica(l, passo) {
  const o = (((passo - l.p0) % PASSOS) + PASSOS) % PASSOS; const out = [];
  if (o === 0) l.ini.forEach((s, i) => out.push({ i, s }));
  l.ev.forEach((e) => { if (e.o === o) { const k = out.findIndex((x) => x.i === e.i); if (k >= 0) out[k] = { i: e.i, s: e.s }; else out.push({ i: e.i, s: e.s }); } });
  return out;
}
export const loopVazio = (l) => !l || !l.ev.length;

/** Estado salvo do PaulBox (o que vai pro `setGame('paulbox')`): sempre limpo, mesmo com dado antigo/corrompido. */
export function salvoLimpo(g) {
  g = g && typeof g === 'object' ? g : {};
  const bpm = Number(g.bpm); return { bpm: bpm >= 70 && bpm <= 130 ? bpm : 96, mixer: mixerLimpo(g.mixer), espacos: espacosLimpos(g.espacos) };
}
