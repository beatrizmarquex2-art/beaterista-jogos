// Sons da aba Tocar (sintetizados aqui, sem arquivos de áudio): bateria "de verdade" (cada toque varia um pouco, a posição do dedo
// muda a força, chimbal aberto fecha, prato retocado corta o anterior), violão/guitarra (corda calculada nota a nota) e xilofone.
// Também guarda a "batida de fundo" que toca por cima de qualquer instrumento.
import { audio, out } from './audio.js';
import { ROWS } from './beats.js';

let bus = null; let rev = null; let nbuf = null; let ctxOf = null; let comp = null; let outOf = null;
/** Saída própria: compressor (vários dedos juntos não estouram) + um pouco de eco de sala. Recria se o AudioContext mudar. */
function init() {
  const c = audio();
  // trocar de tela chama silence(), que troca a saída principal: religa o compressor na saída nova (senão o instrumento seguinte fica mudo)
  if (bus && ctxOf === c) { const o = out(); if (o !== outOf) { try { comp.disconnect(); } catch { /* já solto */ } comp.connect(o); outOf = o; } return c; }
  ctxOf = c;
  comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.2;
  outOf = out(); bus = c.createGain(); bus.connect(comp).connect(outOf);
  const n = Math.floor(c.sampleRate * 1.3); const ir = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
  rev = c.createConvolver(); rev.buffer = ir; const rg = c.createGain(); rg.gain.value = 0.5; rev.connect(rg).connect(comp);
  nbuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const nd = nbuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  return c;
}
let C = null;
const route = (node, wet = 0) => { node.connect(bus); if (wet > 0) { const g = C.createGain(); g.gain.value = wet; node.connect(g).connect(rev); } };
const gn = (v = 1) => { const g = C.createGain(); g.gain.value = v; return g; };
const bq = (type, f, q = 1, gain = 0) => { const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; };
const env = (g, t, peak, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
const noiseSrc = (t, dur) => { const s = C.createBufferSource(); s.buffer = nbuf; s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.02); return s; };
const fade = (g, t, tc) => { try { if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(t); else g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.0001, t, tc); } catch { /* já acabou */ } };
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

/* ---------- bateria ---------- */
function kick(t, v) {
  const o = C.createOscillator(); const g = C.createGain(); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
  env(g, t, v, 0.002, 0.46); o.connect(g); route(g, 0.02); o.start(t); o.stop(t + 0.55);
  const o2 = C.createOscillator(); const g2 = C.createGain(); o2.type = 'triangle'; o2.frequency.value = 52; env(g2, t, 0.45 * v, 0.003, 0.3); o2.connect(g2); route(g2); o2.start(t); o2.stop(t + 0.4);
  const n = noiseSrc(t, 0.03); const g3 = gn(); n.connect(bq('bandpass', 3200, 0.9)).connect(g3); env(g3, t, 0.38 * v, 0.001, 0.014); route(g3);
}
function snare(t, v, rim) {
  const n = noiseSrc(t, 0.3); const g = gn(); n.connect(bq('highpass', 1400)).connect(g); env(g, t, 0.8 * v, 0.001, rim ? 0.13 : 0.21); route(g, 0.1);
  for (const [f, a] of [[188, 0.6], [335, 0.32]]) { const o = C.createOscillator(); const og = gn(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.12, t); o.frequency.exponentialRampToValueAtTime(f * 0.9, t + 0.08); env(og, t, a * v, 0.001, 0.11); o.connect(og); route(og); o.start(t); o.stop(t + 0.16); }
  if (rim) { const o = C.createOscillator(); const og = gn(); o.type = 'square'; o.frequency.value = 1850; env(og, t, 0.3 * v, 0.001, 0.025); o.connect(bq('bandpass', 1900, 3)).connect(og); route(og); o.start(t); o.stop(t + 0.06); }
}
function tom(t, f, v) {
  const o = C.createOscillator(); const g = C.createGain(); o.frequency.setValueAtTime(f * 1.75, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
  env(g, t, 0.95 * v, 0.002, f < 140 ? 0.6 : 0.42); o.connect(g); route(g, 0.1); o.start(t); o.stop(t + 0.7);
  const n = noiseSrc(t, 0.02); const ng = gn(); n.connect(bq('bandpass', 4200, 1)).connect(ng); env(ng, t, 0.22 * v, 0.001, 0.014); route(ng);
}
const HF = [205.3, 304.4, 369.6, 522.7, 540, 800];
function metal(t, v, { dur, hp, bpf, mul = 1, gain }) {
  const g = gn(); const bp = bq('bandpass', bpf, 0.6); const hpf = bq('highpass', hp);
  HF.forEach((f) => { const o = C.createOscillator(); o.type = 'square'; o.frequency.value = f * mul * (1 + (Math.random() - 0.5) * 0.012); o.connect(bp); o.start(t); o.stop(t + dur + 0.1); });
  bp.connect(hpf).connect(g); env(g, t, gain * v, 0.001, dur); route(g, 0.1); return g;
}
let openG = null; let crashG = null; let rideG = null;
const hatClosed = (t, v) => { if (openG) { fade(openG, t, 0.012); openG = null; } metal(t, v, { dur: 0.06, hp: 7000, bpf: 10000, gain: 0.2 }); };
const hatOpen = (t, v) => { if (openG) fade(openG, t, 0.01); openG = metal(t, v, { dur: 0.42, hp: 6500, bpf: 9500, gain: 0.19 }); };
function crash(t, v) {
  if (crashG) fade(crashG, t, 0.025);
  crashG = metal(t, v, { dur: 1.5, hp: 3500, bpf: 7000, mul: 1.25, gain: 0.26 });
  const n = noiseSrc(t, 1.2); const g = gn(); n.connect(bq('highpass', 5200)).connect(g); env(g, t, 0.28 * v, 0.002, 1.1); route(g, 0.15);
}
function ride(t, v, bell) {
  if (rideG) fade(rideG, t, 0.03);
  rideG = metal(t, v, { dur: bell ? 0.9 : 0.75, hp: 5200, bpf: 9000, mul: 1.1, gain: bell ? 0.12 : 0.15 });
  for (const f of bell ? [1180, 1790, 2650] : [2100]) { const o = C.createOscillator(); const g = gn(); o.type = 'triangle'; o.frequency.value = f; env(g, t, (bell ? 0.2 : 0.06) * v, 0.001, bell ? 0.7 : 0.18); o.connect(g); route(g, 0.12); o.start(t); o.stop(t + 0.9); }
}
const jit = (f) => f * (1 + (Math.random() - 0.5) * 0.02);
/** Cada peça: (quando, força 0–1.2, dr = distância do centro, 0 = no meio, 1 = na borda). Centro bate mais forte; borda da caixa = aro; centro da condução = sino. */
export const DRUM = {
  bd: (t, v = 1) => { C = init(); kick(t, v * (0.94 + Math.random() * 0.12)); },
  sn: (t, v = 1, dr = 0.3) => { C = init(); snare(t, v * (0.94 + Math.random() * 0.12), dr > 0.8); },
  tt: (t, v = 1) => { C = init(); tom(t, jit(205), v * (0.94 + Math.random() * 0.12)); },
  mt: (t, v = 1) => { C = init(); tom(t, jit(160), v * (0.94 + Math.random() * 0.12)); },
  ft: (t, v = 1) => { C = init(); tom(t, jit(112), v * (0.94 + Math.random() * 0.12)); },
  hh: (t, v = 1) => { C = init(); hatClosed(t, v); },
  ho: (t, v = 1) => { C = init(); hatOpen(t, v); },
  hf: (t, v = 1) => { C = init(); hatClosed(t, v * 0.6); },
  cr: (t, v = 1) => { C = init(); crash(t, v); },
  rd: (t, v = 1, dr = 0.5) => { C = init(); ride(t, v, dr < 0.28); },
};
/* ---------- bateria ELETRÔNICA (pads, tipo 808/909) e CAJÓN ---------- */
const vr = () => 0.94 + Math.random() * 0.12;
// Bateria eletrônica: receitas de caixa de ritmo clássica (808/909): sem som gravado, tudo calculado.
let satCurve = null;
const sat = (k = 2.2) => { const w = C.createWaveShaper(); if (!satCurve) { satCurve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = (i / 511.5) - 1; satCurve[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); } } w.curve = satCurve; w.oversample = '2x'; return w; };
function eKick(t, v) { // bumbo seco e socado (estilo 909): queda rápida de afinação, corpo curto de ~55 Hz, saturado, com clique forte de ataque pra aparecer no celular
  const o = C.createOscillator(); const g = C.createGain(); o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(95, t + 0.025); o.frequency.exponentialRampToValueAtTime(56, t + 0.09); o.frequency.exponentialRampToValueAtTime(48, t + 0.3);
  env(g, t, 1.25 * v, 0.001, 0.32); o.connect(sat()).connect(g); route(g, 0.015); o.start(t); o.stop(t + 0.4);
  const o2 = C.createOscillator(); const g2 = gn(); o2.type = 'sine'; o2.frequency.setValueAtTime(115, t); o2.frequency.exponentialRampToValueAtTime(70, t + 0.06); env(g2, t, 0.5 * v, 0.001, 0.09); o2.connect(sat()).connect(g2); route(g2); o2.start(t); o2.stop(t + 0.14);
  const n = noiseSrc(t, 0.02); const ng = gn(); n.connect(bq('bandpass', 3000, 0.9)).connect(ng); env(ng, t, 0.4 * v, 0.001, 0.012); route(ng);
  const o3 = C.createOscillator(); const g3 = gn(); o3.type = 'triangle'; o3.frequency.setValueAtTime(900, t); o3.frequency.exponentialRampToValueAtTime(180, t + 0.012); env(g3, t, 0.3 * v, 0.0005, 0.014); o3.connect(g3); route(g3); o3.start(t); o3.stop(t + 0.03);
}
function eSnare(t, v) { // 909: dois tons (corpo) + ruído filtrado com ataque rápido (esteira) + estalo
  for (const [f, a, d] of [[185, 0.75, 0.13], [330, 0.42, 0.09]]) { const o = C.createOscillator(); const og = gn(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); env(og, t, a * v, 0.001, d); o.connect(og); route(og, 0.05); o.start(t); o.stop(t + d + 0.05); }
  const n = noiseSrc(t, 0.3); const g = gn(); n.connect(bq('highpass', 1800)).connect(bq('peaking', 5200, 0.8, 5)).connect(g); env(g, t, 0.85 * v, 0.001, 0.2); route(g, 0.12);
  const n2 = noiseSrc(t, 0.03); const g2 = gn(); n2.connect(bq('bandpass', 3200, 1.2)).connect(g2); env(g2, t, 0.5 * v, 0.001, 0.012); route(g2);
}
function eTom(t, f, v) { // tom de caixa de ritmo: seno com queda de afinação rápida, corpo médio e um toque de saturação
  const o = C.createOscillator(); const g = C.createGain(); o.frequency.setValueAtTime(f * 2.1, t); o.frequency.exponentialRampToValueAtTime(f * 1.05, t + 0.06); o.frequency.exponentialRampToValueAtTime(f, t + 0.3);
  env(g, t, 1.0 * v, 0.002, 0.55); o.connect(sat()).connect(g); route(g, 0.1); o.start(t); o.stop(t + 0.65);
  const n = noiseSrc(t, 0.02); const ng = gn(); n.connect(bq('bandpass', 3800, 1)).connect(ng); env(ng, t, 0.18 * v, 0.001, 0.012); route(ng);
}
/** Banco metálico clássico (808): 6 ondas quadradas desafinadas somadas, filtradas. É o que dá o "tssst" de chimbal/prato de caixa de ritmo. */
const BANCO = [205.3, 304.4, 369.6, 522.7, 540, 800];
function banco(t, v, { dur, mul = 1, hp = 7000, bp = 10200, gain = 0.3, ruido = 0.5 }) {
  const g = gn(); const f1 = bq('bandpass', bp, 0.7); const f2 = bq('highpass', hp, 0.7);
  for (const f of BANCO) { const o = C.createOscillator(); o.type = 'square'; o.frequency.value = f * mul * 2; const og = gn(0.16); o.connect(og).connect(f1); o.start(t); o.stop(t + dur + 0.05); }
  const n = noiseSrc(t, dur); const ng = gn(ruido * 0.5); n.connect(ng).connect(f1);
  f1.connect(f2).connect(g); env(g, t, gain * v, 0.001, dur); route(g, 0.08); return g;
}
let eOpen = null; let eCrash = null; let eRide = null;
export const DRUM_ELET = {
  bd: (t, v = 1) => { C = init(); eKick(t, v * vr()); },
  sn: (t, v = 1) => { C = init(); eSnare(t, v * vr()); },
  tt: (t, v = 1) => { C = init(); eTom(t, jit(190), v * vr()); },
  mt: (t, v = 1) => { C = init(); eTom(t, jit(145), v * vr()); },
  ft: (t, v = 1) => { C = init(); eTom(t, jit(105), v * vr()); },
  hh: (t, v = 1) => { C = init(); if (eOpen) { fade(eOpen, t, 0.008); eOpen = null; } banco(t, v * vr(), { dur: 0.05, gain: 1.5 }); },
  ho: (t, v = 1) => { C = init(); if (eOpen) fade(eOpen, t, 0.008); eOpen = banco(t, v * vr(), { dur: 0.45, gain: 1.2 }); },
  hf: (t, v = 1) => { C = init(); banco(t, v * 0.55, { dur: 0.035, gain: 1.0, hp: 8500 }); },
  cr: (t, v = 1) => { C = init(); if (eCrash) fade(eCrash, t, 0.015); eCrash = banco(t, v, { dur: 1.4, gain: 1.1, hp: 4200, bp: 8200, mul: 0.9, ruido: 1.1 }); },
  rd: (t, v = 1, dr = 0.5) => { C = init(); if (eRide) fade(eRide, t, 0.02); eRide = banco(t, v, { dur: dr < 0.28 ? 0.9 : 0.7, gain: 0.9, hp: 5200, bp: 9000, mul: 1.15, ruido: 0.25 }); const o = C.createOscillator(); const g = gn(); o.type = 'triangle'; o.frequency.value = dr < 0.28 ? 2600 : 3300; env(g, t, 0.2 * v, 0.001, dr < 0.28 ? 0.5 : 0.25); o.connect(g); route(g, 0.1); o.start(t); o.stop(t + 0.7); },
};
// Cajón: as 4 zonas usam os mesmos ids da bateria (bd = grave no meio, sn = agudo/slap no alto, hh = toque seco nas laterais, tt = abafado/palma) pra gravação e partitura funcionarem igual.
function cajGrave(t, v) {
  const o = C.createOscillator(); const g = C.createGain(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(64, t + 0.07); env(g, t, 1.0 * v, 0.002, 0.3); o.connect(g); route(g, 0.06); o.start(t); o.stop(t + 0.4);
  const o2 = C.createOscillator(); const g2 = gn(); o2.type = 'triangle'; o2.frequency.value = 148; env(g2, t, 0.4 * v, 0.002, 0.11); o2.connect(g2); route(g2); o2.start(t); o2.stop(t + 0.2);
  const n = noiseSrc(t, 0.1); const ng = gn(); n.connect(bq('bandpass', 190, 2)).connect(ng); env(ng, t, 0.5 * v, 0.001, 0.09); route(ng);
  const n2 = noiseSrc(t, 0.02); const g3 = gn(); n2.connect(bq('bandpass', 1400, 0.9)).connect(g3); env(g3, t, 0.22 * v, 0.001, 0.012); route(g3);
}
function cajSlap(t, v) {
  const n = noiseSrc(t, 0.2); const g = gn(); n.connect(bq('highpass', 2600)).connect(g); env(g, t, 0.62 * v, 0.001, 0.1); route(g, 0.08);
  const n2 = noiseSrc(t, 0.25); const g2 = gn(); n2.connect(bq('bandpass', 4300, 1.6)).connect(g2); env(g2, t, 0.36 * v, 0.002, 0.17); route(g2, 0.05); // as cordinhas por dentro do cajón
  const o = C.createOscillator(); const og = gn(); o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(285, t + 0.05); env(og, t, 0.5 * v, 0.001, 0.07); o.connect(og); route(og); o.start(t); o.stop(t + 0.12);
}
function cajSeco(t, v) {
  const o = C.createOscillator(); const g = gn(); o.type = 'triangle'; o.frequency.setValueAtTime(560, t); o.frequency.exponentialRampToValueAtTime(430, t + 0.03); env(g, t, 0.45 * v, 0.001, 0.06); o.connect(g); route(g, 0.04); o.start(t); o.stop(t + 0.1);
  const n = noiseSrc(t, 0.03); const ng = gn(); n.connect(bq('bandpass', 3000, 1.2)).connect(ng); env(ng, t, 0.3 * v, 0.001, 0.025); route(ng);
}
function cajAbafado(t, v) {
  const o = C.createOscillator(); const g = gn(); o.frequency.setValueAtTime(215, t); o.frequency.exponentialRampToValueAtTime(155, t + 0.04); env(g, t, 0.6 * v, 0.001, 0.08); o.connect(g); route(g, 0.03); o.start(t); o.stop(t + 0.14);
  const n = noiseSrc(t, 0.05); const ng = gn(); n.connect(bq('lowpass', 1000)).connect(ng); env(ng, t, 0.35 * v, 0.001, 0.045); route(ng);
}
export const DRUM_CAJON = {
  bd: (t, v = 1) => { C = init(); cajGrave(t, v * vr()); },
  sn: (t, v = 1) => { C = init(); cajSlap(t, v * vr()); },
};
// O cajón só tem GRAVE (bd) e AGUDO (sn): as outras peças da bateria caem na mais parecida (assim uma gravação feita em outro modelo ainda toca).
for (const k of ['tt', 'mt', 'ft']) DRUM_CAJON[k] = DRUM_CAJON.bd;
for (const k of ['hh', 'ho', 'hf', 'cr', 'rd']) DRUM_CAJON[k] = DRUM_CAJON.sn;
export const MODELOS_BATERIA = [['acustica', 'acústica'], ['eletronica', 'eletrônica'], ['cajon', 'cajón']];
/* ---------- amostras de verdade (acústica e cajón) ----------
   Gravações livres (CC0, domínio público) da Versilian Community Sample Library (github.com/sgossner/VCSL), cortadas e normalizadas
   por scripts/ (assets/sons/bateria/lista.json diz qual arquivo é de qual peça). Duas forças (suave/forte), 1–2 variações cada.
   Se o arquivo não carregar (sem internet na 1ª vez), toca o som sintético de antes. */
const AMOSTRAS = {}; const carregando = {};
const pratoNovo = () => { try { if (/[?&]prato=novo\b/.test(location.search)) localStorage.setItem('bt-prato', 'novo'); if (/[?&]prato=velho\b/.test(location.search)) localStorage.removeItem('bt-prato'); return localStorage.getItem('bt-prato') === 'novo'; } catch { return false; } };
export function warmKit(modelo) {
  if ((modelo !== 'acustica' && modelo !== 'cajon') || AMOSTRAS[modelo]) return Promise.resolve();
  if (carregando[modelo]) return carregando[modelo];
  return (carregando[modelo] = (async () => {
    try {
      const c = init(); const lista = await (await fetch('assets/sons/bateria/lista.json')).json(); const out = {};
      const dec = async (f) => c.decodeAudioData(await (await fetch(`assets/sons/bateria/${f}`)).arrayBuffer());
      for (const [pc, d] of Object.entries(lista[modelo])) out[pc] = { rate: d.rate, s: await Promise.all(d.s.map(dec)), f: await Promise.all(d.f.map(dec)) };
      // TESTE do prato de ritmo gravado pela Bea: só toca neste aparelho se ele estiver ligado (abra o app com ?prato=novo; ?prato=velho desliga). Para os outros alunos nada muda.
      if (modelo === 'acustica' && pratoNovo()) {
        const decN = async (f) => c.decodeAudioData(await (await fetch(`assets/sons/bateria/novo/${f}`)).arrayBuffer());
        out.rd = { rate: 1, s: [await decN('acustica_rd_s1.wav')], f: [await decN('acustica_rd_f1.wav')] };
        out.rd_sino = { rate: 1, s: [await decN('acustica_rd_sino_s1.wav')], f: [await decN('acustica_rd_sino_f1.wav')] };
      }
      AMOSTRAS[modelo] = out;
    } catch { /* fica o sintético */ }
    delete carregando[modelo];
  })());
}
function toca(modelo, pc, t, v) {
  const k = AMOSTRAS[modelo] && AMOSTRAS[modelo][pc]; if (!k) return null;
  const lista = v > 0.78 && k.f.length ? k.f : k.s; const s = C.createBufferSource(); s.buffer = lista[Math.floor(Math.random() * lista.length)];
  s.playbackRate.value = k.rate * (1 + (Math.random() - 0.5) * 0.012); const g = gn(0.55 + 0.45 * Math.min(1, v));
  s.connect(g); route(g, 0.05); s.start(t); return g;
}
let rAberto = null; let rCrash = null; let rRide = null;
const comFallback = (modelo, pc, base, id) => (t, v = 1, dr = 0.3) => { C = init(); if (!toca(modelo, pc, t, v)) base[id](t, v, dr); };
export const DRUM_REAL = {
  bd: comFallback('acustica', 'bd', DRUM, 'bd'), tt: comFallback('acustica', 'tt', DRUM, 'tt'), mt: comFallback('acustica', 'mt', DRUM, 'mt'), ft: comFallback('acustica', 'ft', DRUM, 'ft'),
  sn: (t, v = 1, dr = 0.3) => { C = init(); if (!toca('acustica', dr > 0.8 ? 'sn_aro' : 'sn', t, v)) DRUM.sn(t, v, dr); },
  hh: (t, v = 1, dr = 0.3) => { C = init(); if (rAberto) { fade(rAberto, t, 0.015); rAberto = null; } if (!toca('acustica', 'hh', t, v)) DRUM.hh(t, v, dr); },
  hf: (t, v = 1, dr = 0.3) => { C = init(); if (rAberto) { fade(rAberto, t, 0.015); rAberto = null; } if (!toca('acustica', 'hf', t, v)) DRUM.hf(t, v, dr); },
  ho: (t, v = 1, dr = 0.3) => { C = init(); if (rAberto) fade(rAberto, t, 0.01); const g = toca('acustica', 'ho', t, v); if (g) rAberto = g; else DRUM.ho(t, v, dr); },
  cr: (t, v = 1, dr = 0.3) => { C = init(); if (rCrash) fade(rCrash, t, 0.03); const g = toca('acustica', 'cr', t, v); if (g) rCrash = g; else DRUM.cr(t, v, dr); },
  rd: (t, v = 1, dr = 0.5) => { C = init(); if (rRide) fade(rRide, t, 0.04); const g = toca('acustica', dr < 0.28 ? 'rd_sino' : 'rd', t, v); if (g) rRide = g; else DRUM.rd(t, v, dr); },
};
export const DRUM_CAJON_REAL = { ...DRUM_CAJON, bd: comFallback('cajon', 'bd', DRUM_CAJON, 'bd'), sn: comFallback('cajon', 'sn', DRUM_CAJON, 'sn') };
for (const k of ['tt', 'mt', 'ft']) DRUM_CAJON_REAL[k] = DRUM_CAJON_REAL.bd;
for (const k of ['hh', 'ho', 'hf', 'cr', 'rd']) DRUM_CAJON_REAL[k] = DRUM_CAJON_REAL.sn;
export const kitSom = (modelo) => (modelo === 'eletronica' ? DRUM_ELET : modelo === 'cajon' ? DRUM_CAJON_REAL : DRUM_REAL);
/** Força pela posição do dedo: no centro 1, na borda ~0.72, com uma variaçãozinha. */
export const velAt = (dr) => (1 - 0.28 * Math.min(1, Math.max(0, dr))) * (0.94 + Math.random() * 0.12);

/* ---------- xilofone ---------- */
const MALLET = {
  xilofone: { p: [[1, 1, 0.55], [3, 0.3, 0.16], [6.2, 0.14, 0.07]], tick: 0.16 },
  metalofone: { p: [[1, 1, 1.5], [2.76, 0.45, 0.8], [5.4, 0.28, 0.45], [8.93, 0.12, 0.25]], tick: 0.05 },
  marimba: { p: [[1, 1, 0.75], [4, 0.35, 0.2], [9.9, 0.1, 0.09]], tick: 0.12 },
  vibrafone: { p: [[1, 1, 2.4], [3.99, 0.2, 0.9], [10.1, 0.05, 0.3]], tick: 0.03, trem: 5.2 }, // barra de metal com o "motorzinho" (tremolo)
  glockenspiel: { p: [[1, 1, 1.2], [2.76, 0.5, 0.7], [5.4, 0.3, 0.4], [8.93, 0.14, 0.22]], tick: 0.04, up: 2 }, // sininhos, uma oitava acima
  caixinha: { p: [[1, 1, 0.6], [2.756, 0.28, 0.28], [5.4, 0.1, 0.12]], tick: 0.03, up: 2 }, // caixinha de música
  kalimba: { p: [[1, 1, 1.0], [5.4, 0.2, 0.14], [9.5, 0.07, 0.07]], tick: 0.2 },
  steel: { p: [[1, 1, 1.0], [2, 0.6, 0.7], [3, 0.32, 0.4], [4.05, 0.16, 0.22]], tick: 0.1 }, // steel drum
  sino: { p: [[1, 1, 3.2], [2.76, 0.5, 2.2], [5.4, 0.36, 1.6], [8.93, 0.22, 1.1]], tick: 0.02 }, // sino tubular
};
export const MALLETS = [['xilofone', 'xilofone'], ['marimba', 'marimba'], ['vibrafone', 'vibrafone'], ['metalofone', 'metalofone'], ['glockenspiel', 'glockenspiel'], ['steel', 'steel drum'], ['kalimba', 'kalimba'], ['caixinha', 'caixinha de música'], ['sino', 'sino tubular']];
export function mallet(midi, vel = 0.9, kind = 'xilofone', t) {
  C = init(); if (C.state !== 'running') { C.resume().then(() => mallet(midi, vel, kind, undefined)).catch(() => {}); return; } // 1º toque no iPhone: espera o som destravar em vez de tocar no escuro
 t = t ?? C.currentTime; const m = MALLET[kind] || MALLET.xilofone; const f = hz(midi) * (m.up || 1); const sc = 1.35 - ((midi - 60) / 60) * 0.55;
  const mix = gn(0.55 * vel); route(mix, 0.2);
  if (m.trem) { const lf = C.createOscillator(); const lg = gn(0.22); lf.frequency.value = m.trem; lf.connect(lg).connect(mix.gain); lf.start(t); lf.stop(t + 3.2); }
  m.p.forEach(([r, a, d]) => { if (f * r > 12000) return; const o = C.createOscillator(); const g = gn(); o.frequency.value = f * r; env(g, t, a, 0.002, d * sc); o.connect(g).connect(mix); o.start(t); o.stop(t + d * sc + 0.1); });
  const n = noiseSrc(t, 0.03); const ng = gn(); n.connect(bq('bandpass', 3600, 1.2)).connect(ng); env(ng, t, m.tick * vel, 0.001, 0.014); route(ng);
}


/* ---------- percussão sem nota: congas, bongô, pandeiro, triângulo, cowbell, ovinho, claves, palma, agogô ---------- */
function skin(t, f0, f1, dur, v, slap = 0.3) {
  const o = C.createOscillator(); const g = C.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.05); env(g, t, 0.95 * v, 0.002, dur); o.connect(g); route(g, 0.12); o.start(t); o.stop(t + dur + 0.05);
  const o2 = C.createOscillator(); const g2 = gn(); o2.type = 'triangle'; o2.frequency.setValueAtTime(f0 * 1.9, t); o2.frequency.exponentialRampToValueAtTime(f1 * 1.8, t + 0.04); env(g2, t, 0.28 * v, 0.002, dur * 0.4); o2.connect(g2); route(g2); o2.start(t); o2.stop(t + dur);
  const n = noiseSrc(t, 0.03); const ng = gn(); n.connect(bq('bandpass', 2600, 1.1)).connect(ng); env(ng, t, slap * v, 0.001, 0.02); route(ng);
}
function bellHit(t, v, fs, dur, gain) { const g = gn(); fs.forEach(([f, a]) => { const o = C.createOscillator(); const og = gn(a); o.type = 'sine'; o.frequency.value = f; o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.1); }); env(g, t, gain * v, 0.001, dur); route(g, 0.25); }
export const PERC = [
  ['pd', 'pandeiro', (t, v) => { skin(t, 190, 150, 0.2, v * 0.8, 0.2); for (let k = 0; k < 5; k++) { const n = noiseSrc(t + k * 0.007, 0.09); const g = gn(); n.connect(bq('highpass', 6800)).connect(g); env(g, t + k * 0.007, 0.3 * v, 0.001, 0.07); route(g, 0.1); } }],
  ['tb', 'tamborim', (t, v) => { skin(t, 980, 760, 0.1, v * 0.8, 0.55); skin(t + 0.006, 1450, 1100, 0.05, v * 0.3, 0.1); }],
  ['ag', 'agogô', (t, v) => { bellHit(t, v, [[740, 1], [1560, 0.4], [2230, 0.2]], 0.5, 0.3); bellHit(t + 0.11, v * 0.9, [[1010, 1], [2140, 0.4], [3050, 0.2]], 0.45, 0.28); }],
  ['rr', 'reco-reco', (t, v) => { for (let k = 0; k < 8; k++) { const d = k * 0.016; const n = noiseSrc(t + d, 0.03); const g = gn(); n.connect(bq('bandpass', 5200 - k * 220, 2.2)).connect(g); env(g, t + d, (0.28 - k * 0.012) * v, 0.002, 0.014); route(g, 0.05); } }],
  ['tr', 'triângulo', (t, v) => bellHit(t, v, [[3520, 1], [9500, 0.5], [6100, 0.35], [2860, 0.2]], 1.6, 0.16)],
  ['gz', 'ganzá', (t, v) => { [0, 0.045].forEach((d, k) => { const n = noiseSrc(t + d, 0.1); const g = gn(); n.connect(bq('highpass', 5800)).connect(g); env(g, t + d, (k ? 0.18 : 0.26) * v, 0.012, 0.07); route(g, 0.06); }); }],
  ['cg1', 'conga aguda', (t, v) => skin(t, 360, 300, 0.32, v, 0.34)],
  ['cg2', 'conga grave', (t, v) => skin(t, 236, 190, 0.5, v, 0.26)],
  ['cx', 'caixa', (t, v) => snare(t, v * 0.95, false)],
  ['bg1', 'bongô agudo', (t, v) => skin(t, 560, 460, 0.18, v * 0.9, 0.3)],
  ['bg2', 'bongô grave', (t, v) => skin(t, 400, 330, 0.22, v * 0.9, 0.22)],
];


/* Sons "de verdade": cada modo de vibração do tambor ou do sino soa com a sua própria frequência e o seu próprio tempo de queda (síntese modal) */
const modal = (t, v, f0, modos, dec, wet, glide = 0.03) => modos.forEach(([r, a, d]) => { const o = C.createOscillator(); const g = gn(); const f = f0 * r; o.frequency.setValueAtTime(f * (1 + glide), t); o.frequency.exponentialRampToValueAtTime(f, t + 0.025); env(g, t, a * v, 0.0008, dec * d); o.connect(g); route(g, wet); o.start(t); o.stop(t + dec * d + 0.08); });
const baqueta = (t, v, fq, lvl) => { const n = noiseSrc(t, 0.02); const g = gn(); n.connect(bq('bandpass', fq, 1.3)).connect(g); env(g, t, lvl * v, 0.0005, 0.008); route(g); };
function tamborimReal(t, v, tipo) {
  // tamborim de samba: pele plástica pequena, som agudo e estalado; cada batida varia um pouquinho (a baqueta nunca cai igual)
  const j = 1 + (Math.random() - 0.5) * 0.04;
  const golpe = (tt, vv, f0, dec, bright) => {
    modal(tt, vv * 0.34, f0 * j, [[1, 1, 0.11], [1.59, 0.5, 0.07], [2.14, 0.34, 0.05], [2.65, 0.2, 0.04]], dec, 0.05, 0.05);
    const o = C.createOscillator(); const g = gn(); o.type = 'triangle'; o.frequency.setValueAtTime(f0 * 2.4 * j, tt); o.frequency.exponentialRampToValueAtTime(f0 * 1.9 * j, tt + 0.012); env(g, tt, 0.28 * vv, 0.0005, 0.018); o.connect(g); route(g); o.start(tt); o.stop(tt + 0.05);
    baqueta(tt, vv, bright, 0.75); baqueta(tt, vv, 2600, 0.35);
  };
  if (tipo === 0) golpe(t, v, 1750, 0.5, 6200);              // seco e estalado
  else if (tipo === 1) { golpe(t, v * 0.7, 1500, 0.8, 5200); golpe(t + 0.022, v, 1500, 0.9, 5600); } // "virada": duas batidas coladas (flam)
  else { golpe(t, v, 1350, 1.3, 4600); const n = noiseSrc(t + 0.004, 0.07); const g = gn(); n.connect(bq('highpass', 6500)).connect(g); env(g, t + 0.004, 0.22 * v, 0.002, 0.05); route(g, 0.08); } // pele frouxa, com a "chiadeira" da borda
}
let agFlip = 0;
function agogoReal(t, v, f1, f2, dec, wet) {
  const f = (agFlip++ % 2) ? f2 : f1; // cada toque é num sino (o grave, o agudo, o grave…), como o instrumentista de verdade
  modal(t, v * 0.36, f, [[1, 1, 0.55], [2.0, 0.5, 0.36], [2.76, 0.46, 0.3], [4.1, 0.26, 0.2], [5.4, 0.18, 0.13], [6.9, 0.1, 0.09]], dec, wet, 0.012);
  modal(t, v * 0.1, f * 1.004, [[1, 1, 0.5]], dec, wet, 0); // o sino bate um pouquinho desafinado de si mesmo
  baqueta(t, v, 3600, 0.5); baqueta(t, v, 7000, 0.2);
}
/* 3 jeitos de soar de cada peça (a Bea escolhe): 0 = o de sempre, 1 = seco e brilhante, 2 = cheio e grave (com eco). */
const dryBell = (t, v, fs, dur, gain, wet) => { const g = gn(); fs.forEach(([f, a]) => { const o = C.createOscillator(); const og = gn(a); o.type = 'sine'; o.frequency.value = f; o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.1); }); env(g, t, gain * v, 0.001, dur); route(g, wet); };
const jingles = (t, v, n, hp, gap, len, lvl, wet) => { for (let k = 0; k < n; k++) { const nn = noiseSrc(t + k * gap, len + 0.02); const g = gn(); nn.connect(bq('highpass', hp)).connect(g); env(g, t + k * gap, lvl * v, 0.001, len); route(g, wet); } };
const bursts = (t, v, list, hp, wet) => list.forEach(([d, a, len, att]) => { const n = noiseSrc(t + d, len + 0.03); const g = gn(); n.connect(bq('highpass', hp)).connect(g); env(g, t + d, a * v, att, len); route(g, wet); });
export const PERC_VAR = {
  pd: [PERC[0][2],
    (t, v) => { skin(t, 215, 175, 0.12, v * 0.7, 0.3); jingles(t, v, 7, 8200, 0.005, 0.045, 0.32, 0.05); },
    (t, v) => { skin(t, 160, 118, 0.32, v * 0.95, 0.15); jingles(t + 0.003, v, 4, 5600, 0.011, 0.16, 0.3, 0.3); }],
  tb: [(t, v) => tamborimReal(t, v, 0), (t, v) => tamborimReal(t, v, 1), (t, v) => tamborimReal(t, v, 2)],
  ag: [(t, v) => agogoReal(t, v, 740, 1050, 1, 0.1), (t, v) => agogoReal(t, v, 900, 1260, 0.75, 0.08), (t, v) => agogoReal(t, v, 620, 880, 1.4, 0.25)],
  rr: [PERC[3][2],
    (t, v) => { for (let k = 0; k < 12; k++) { const d = k * 0.011; const n = noiseSrc(t + d, 0.03); const g = gn(); n.connect(bq('bandpass', 6400 - k * 180, 2.6)).connect(g); env(g, t + d, (0.26 - k * 0.01) * v, 0.001, 0.01); route(g, 0.04); } },
    (t, v) => { for (let k = 0; k < 5; k++) { const d = k * 0.028; const n = noiseSrc(t + d, 0.05); const g = gn(); n.connect(bq('bandpass', 3200 - k * 260, 1.6)).connect(g); env(g, t + d, (0.3 - k * 0.02) * v, 0.003, 0.028); route(g, 0.25); } }],
  tr: [PERC[4][2],
    (t, v) => dryBell(t, v, [[3520, 1], [9500, 0.45]], 0.5, 0.2, 0.05),
    (t, v) => dryBell(t, v, [[3520, 1], [9500, 0.5], [6100, 0.4], [2860, 0.25], [4200, 0.2]], 3.2, 0.15, 0.4)],
  gz: [PERC[5][2],
    (t, v) => bursts(t, v, [[0, 0.3, 0.05, 0.004], [0.04, 0.2, 0.05, 0.004]], 7600, 0.04),
    (t, v) => bursts(t, v, [[0, 0.22, 0.09, 0.02], [0.05, 0.26, 0.1, 0.02], [0.1, 0.2, 0.11, 0.02]], 5200, 0.25)],
  cg1: [PERC[6][2],
    (t, v) => { skin(t, 420, 360, 0.16, v * 0.85, 0.7); },
    (t, v) => { skin(t, 330, 270, 0.6, v, 0.18); const o = C.createOscillator(); const g = gn(); o.frequency.value = 660; env(g, t, 0.18 * v, 0.002, 0.3); o.connect(g); route(g, 0.3); o.start(t); o.stop(t + 0.4); }],
  cg2: [PERC[7][2],
    (t, v) => { skin(t, 270, 225, 0.2, v * 0.85, 0.65); },
    (t, v) => { skin(t, 205, 160, 0.8, v, 0.16); const o = C.createOscillator(); const g = gn(); o.frequency.value = 410; env(g, t, 0.2 * v, 0.002, 0.4); o.connect(g); route(g, 0.3); o.start(t); o.stop(t + 0.5); }],
  bg1: [PERC[9][2],
    (t, v) => { skin(t, 680, 560, 0.1, v * 0.85, 0.6); },
    (t, v) => { skin(t, 520, 430, 0.35, v, 0.2); }],
  bg2: [PERC[10][2],
    (t, v) => { skin(t, 480, 400, 0.12, v * 0.85, 0.5); },
    (t, v) => { skin(t, 360, 300, 0.4, v, 0.18); }],
  cx: [PERC[8][2],
    (t, v) => snare(t, v * 0.95, true),
    (t, v) => { const n = noiseSrc(t, 0.06); const g = gn(); n.connect(bq('bandpass', 2300, 1.5)).connect(g); env(g, t, 0.7 * v, 0.001, 0.045); route(g); const o = C.createOscillator(); const og = gn(); o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(560, t + 0.04); env(og, t, 0.6 * v, 0.001, 0.06); o.connect(og); route(og); o.start(t); o.stop(t + 0.1); }],
};
const PERC_PADRAO = { pd: 2, rr: 0, tr: 2, gz: 2, cg: 2, bg: 2, cx: 0, tb: 2, ag: 2 }; // todas escolhidas pela Bea
let PERC_ESCOLHA = {}; try { PERC_ESCOLHA = JSON.parse(localStorage.getItem('bt-perc-var') || '{}') || {}; } catch { PERC_ESCOLHA = {}; }
/** Gera uma amostra da peça (id, variante 0-2) numa fila de toques. Só pra conferir/gravar o som: devolve os canais L e R. */
export async function renderPercSample(id, variante, hits, secs = 4) {
  const sr = 44100; const oc = new OfflineAudioContext(2, Math.ceil(secs * sr), sr);
  const keep = { C, bus, rev, nbuf, ctxOf, comp, outOf };
  try {
    C = oc; comp = oc.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 18; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.2; comp.connect(oc.destination);
    bus = oc.createGain(); bus.connect(comp);
    const n = Math.floor(sr * 1.3); const ir = oc.createBuffer(2, n, sr); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    rev = oc.createConvolver(); rev.buffer = ir; const rg = oc.createGain(); rg.gain.value = 0.5; rev.connect(rg).connect(comp);
    nbuf = oc.createBuffer(1, sr * 2, sr); const nd = nbuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    hits.forEach(([t, v, sub]) => { const key = sub || id; const fn = (PERC_VAR[key] || PERC_VAR[id])[variante]; fn(t + 0.05, v); });
    const b = await oc.startRendering(); return { L: Array.from(b.getChannelData(0)), R: Array.from(b.getChannelData(1)) };
  } finally { C = keep.C; bus = keep.bus; rev = keep.rev; nbuf = keep.nbuf; ctxOf = keep.ctxOf; comp = keep.comp; outOf = keep.outOf; }
}
export function percHit(id, vel = 0.9) { C = init(); if (C.state !== 'running') { C.resume().then(() => percHit(id, vel)).catch(() => {}); return; } const vr = PERC_VAR[id]; const k = ((PERC_ESCOLHA[id.replace(/\d$/, '')] ?? PERC_PADRAO[id.replace(/\d$/, '')] ?? 0) | 0) % 3; if (vr) vr[k](C.currentTime, vel * (0.94 + Math.random() * 0.12)); else { const p = PERC.find((x) => x[0] === id); if (p) p[2](C.currentTime, vel * (0.94 + Math.random() * 0.12)); } }
/** Chamado ao tocar numa aba de instrumento: esquenta o áudio dentro do toque (o iPhone só destrava assim) e religa a saída do instrumento. */
export function wake() { try { C = init(); } catch { /* sem áudio */ } }

/* ---------- violão e guitarra: corda de verdade (Karplus-Strong calculado em JS, uma vez por nota) ---------- */
const ks = new Map();
function ksBuf(midi, kind) {
  const key = kind + midi; if (ks.has(key)) return ks.get(key);
  const sr = C.sampleRate; const f = hz(midi); const dur = kind === 'a' ? 2.4 : 2.9; const N = (sr * dur) | 0; const buf = C.createBuffer(1, N, sr); const d = buf.getChannelData(0);
  const P = sr / f - 0.5; const L = Math.floor(P); const fr = P - L; const dec = kind === 'a' ? 0.9935 : 0.9975; const bright = kind === 'a' ? 0.5 : 0.75;
  let prev = 0; for (let i = 0; i < L + 3; i++) { prev += ((Math.random() * 2 - 1) - prev) * bright; d[i] = prev; }
  for (let i = L + 3; i < N; i++) { const a = (1 - fr) * d[i - L] + fr * d[i - L - 1]; const b = (1 - fr) * d[i - L - 1] + fr * d[i - L - 2]; d[i] = dec * 0.5 * (a + b); }
  let mx = 0; for (let i = 0; i < N; i++) { const a = Math.abs(d[i]); if (a > mx) mx = a; } const k = 0.85 / (mx || 1); for (let i = 0; i < N; i++) d[i] *= k;
  ks.set(key, buf); return buf;
}
let shaper = null;
/** Uma corda. `kind`: 'acoustic' (violão), 'clean' (guitarra limpa) ou 'rock' (distorcida). `mute` = abafada com a palma da mão. */
export function pluck(midi, vel, t, kind = 'acoustic', mute = false) {
  C = init(); if (C.state !== 'running') { const dt = Math.max(0, (t || 0) - C.currentTime); C.resume().then(() => pluck(midi, vel, C.currentTime + dt + 0.02, kind, mute)).catch(() => {}); return; } // 1º toque no iPhone: espera o som destravar
 const isA = kind === 'acoustic'; const buf = ksBuf(midi, isA ? 'a' : 'e'); const s = C.createBufferSource(); s.buffer = buf;
  const g = C.createGain(); let chain = s;
  if (isA) chain = chain.connect(bq('peaking', 110, 1, 5)).connect(bq('peaking', 240, 1, 3)).connect(bq('lowpass', 2200 + vel * 4200));
  else if (kind === 'rock') {
    if (!shaper || shaper.context !== C) { shaper = C.createWaveShaper(); const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) c[i] = Math.tanh(((i / 512) - 1) * 6); shaper.curve = c; shaper.oversample = '2x'; }
    chain = chain.connect(gn(2.4)).connect(shaper).connect(bq('lowpass', 3200)); // distorção + caixa de som
  } else chain = chain.connect(bq('lowpass', 4200 + vel * 2500));
  chain.connect(g); g.gain.setValueAtTime((kind === 'rock' ? 0.3 : 0.75) * vel, t);
  { const pk = noiseSrc(t, 0.03); const pg = gn(); pk.connect(bq('bandpass', isA ? 2800 : 3600, 1.1)).connect(pg); env(pg, t, (isA ? 0.14 : 0.1) * vel, 0.001, 0.018); route(pg); } // ataque da palheta
  if (kind === 'clean') { const s2 = C.createBufferSource(); s2.buffer = buf; s2.playbackRate.value = 1.004; const g2 = gn(0.35 * vel); s2.connect(bq('lowpass', 3800)).connect(g2); g2.gain.setTargetAtTime(0.0001, t + buf.duration - 0.35, 0.12); route(g2, 0.14); s2.start(t + 0.011); s2.stop(t + buf.duration); } // 2ª corda levemente desafinada: o "chorus" da guitarra limpa
  if (mute) g.gain.setTargetAtTime(0.0001, t + 0.015, 0.045); else g.gain.setTargetAtTime(0.0001, t + buf.duration - 0.35, 0.12);
  route(g, isA ? 0.2 : 0.14); s.start(t); s.stop(t + buf.duration);
}
/** Acordes abertos: uma nota (MIDI) por corda, da mais grave (de cima) pra mais aguda; null = corda abafada. */
export const CHORDS = [['C', [null, 48, 52, 55, 60, 64]], ['G', [43, 47, 50, 55, 59, 67]], ['Am', [null, 45, 52, 57, 60, 64]], ['F', [41, 48, 53, 57, 60, 65]],
  ['D', [null, null, 50, 57, 62, 66]], ['Em', [40, 47, 52, 55, 59, 64]], ['A', [null, 45, 52, 57, 61, 64]], ['E', [40, 47, 52, 56, 59, 64]]];
/** Calcula as cordas num intervalo livre pra o primeiro toque não engasgar. */
export function warmGuitar() { warmNotes(CHORDS.flatMap(([, ms]) => ms)); }
export function warmNotes(list) {
  C = init(); const todo = [];
  for (const k of ['a', 'e']) for (const m of new Set(list)) if (m != null && !ks.has(k + m)) todo.push([m, k]);
  const step = () => { for (let i = 0; i < 4 && todo.length; i++) { const [m, k] = todo.shift(); try { ksBuf(m, k); } catch { return; } } if (todo.length) setTimeout(step, 0); };
  setTimeout(step, 300);
}

/* ---------- batida de fundo ---------- */
export const STYLES = [['rock1', 'rock 1'], ['rock2', 'rock 2'], ['pop', 'pop'], ['samba', 'samba']];
const PAT = {
  rock1: { k: [0, 8, 10], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14] },
  rock2: { k: [0, 2, 8, 10], s: [4, 12], rd: [0, 2, 4, 6, 8, 10, 12, 14] },
  pop: { k: [0, 6, 8, 10], s: [4, 12], h: [0, 2, 4, 6, 8, 10, 12, 14], o: [14] },
  samba: { k: [0, 8], su: [4, 12], r: [2, 6, 10, 14], h: [0, 2, 4, 6, 8, 10, 12, 14] },
};
const KEY = 'bt-backing';
const OLD = { rock: 'rock1', funk: 'rock2' }; // nomes antigos guardados no aparelho
const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); o.style = OLD[o.style] || o.style; return { style: PAT[o.style] ? o.style : 'rock1', bpm: Math.max(60, Math.min(160, +o.bpm || 100)) }; } catch { return { style: 'rock1', bpm: 100 }; } };
export const backing = {
  on: false, step: 0, next: 0, timer: 0, ...load(),
  save() { try { localStorage.setItem(KEY, JSON.stringify({ style: this.style, bpm: this.bpm })); } catch { /* sem armazenamento */ } },
  tick() {
    C = init(); const sp = 60 / this.bpm / 4; // init() religa na saída nova depois de trocar de aba
    while (this.next < C.currentTime + 0.12) { this.play(this.step, this.next); this.next += sp; this.step = (this.step + 1) % 16; }
  },
  play(i, t) {
    const p = PAT[this.style]; const q = 0.5; const has = (a) => a && a.includes(i);
    if (has(p.k)) kick(t, 0.85 * q * 1.5); if (has(p.s)) snare(t, 0.8 * q * 1.4, false); if (has(p.g)) snare(t, 0.22 * q, false);
    if (has(p.su)) tom(t, 92, 0.9 * q * 1.4); if (has(p.r)) snare(t, 0.4 * q, true);
    if (has(p.rd)) ride(t, (i % 4 === 0 ? 0.9 : 0.55) * q, false);
    if (has(p.o)) hatOpen(t, 0.5 * q); else if (has(p.h)) hatClosed(t, (i % 4 === 0 ? 1 : 0.6) * q);
  },
  start() { if (this.on) return; C = init(); this.on = true; this.step = 0; this.next = C.currentTime + 0.08; this.tick(); this.timer = setInterval(() => this.tick(), 25); },
  stop() { if (!this.on) return; this.on = false; clearInterval(this.timer); },
  /** Chamado ao sair de uma das telas de instrumento: a batida segue se a próxima também for de instrumento, senão para. */
  leave() { setTimeout(() => { if (!/^#\/(toque|piano|violao|xilofone)(\/|$)/.test(location.hash)) this.stop(); }, 0); },
};

/** A batida escrita como ritmo de bateria (16 passos), pra desenhar a partitura: bumbo, caixa, chimbal, condução, surdo. */
export function grooveBeat(style) {
  const p = PAT[style] || PAT.rock1; const rows = Object.fromEntries(ROWS.map((r) => [r.id, Array(16).fill(0)]));
  const put = (id, a) => (a || []).forEach((i) => { rows[id][i] = 1; });
  put('bd', p.k); put('sn', p.s); put('sn', p.r); put('hh', p.h); put('rd', p.rd); put('ft', p.su);
  (p.o || []).forEach((i) => { rows.hh[i] = 0; rows.ho[i] = 1; });
  const par = Object.values(rows).every((r) => r.every((x, i) => !x || i % 2 === 0)); // só colcheias: escreve em 8 passos (senão apareceria como semicolcheia)
  const out = par ? Object.fromEntries(Object.entries(rows).map(([id, r]) => [id, r.filter((_, i) => i % 2 === 0)])) : rows;
  return { id: `fundo-${style}`, name: style, style: '', bpm: backing.bpm, steps: par ? 8 : 16, kind: 'groove', rows: out };
}
export const amostrasOk = (modelo) => !!AMOSTRAS[modelo];
