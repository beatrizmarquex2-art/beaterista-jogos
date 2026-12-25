// Eco do Paul, cena "em pé" (bateria e teclado vistos de quem toca): imagem vertical + zonas de toque invisíveis, luz na peça tocada,
// painel neon com o ranking e LED que pisca, e o som "palco" da bateria. Só desenho e som: as regras continuam em genius-logic.js.
// Tudo em HTML/CSS comum (sem filtro nem mistura de cor em SVG): o Safari do iPhone não desenha isso direito.
import { h } from '../util.js';
import { audio, out } from '../audio.js';

/** Zonas da bateria (coordenadas da imagem 1125×2000), na ordem dos pads de genius-logic: cr, hh, tt, mt, sn, ft, rd, bd. */
export const ZONAS_BATERIA = [
  [['e', 262, 860, 150, 62]], [['e', 125, 1112, 135, 52]], [['e', 430, 1062, 102, 108]], [['e', 716, 1062, 110, 108]],
  [['e', 325, 1325, 150, 112]], [['e', 860, 1395, 172, 195]], [['e', 935, 880, 168, 72]], [['e', 560, 1395, 125, 110], ['e', 560, 1590, 60, 70]],
];
/** Teclas brancas (dó…dó): topo x = 125 + i·109,4 em y 1015; base x = 55 + i·126,9 em y 1320. */
export const ZONAS_TECLADO = Array.from({ length: 8 }, (_, i) => [['p', [[125 + i * 109.4, 1015], [125 + (i + 1) * 109.4, 1015], [55 + (i + 1) * 126.9, 1320], [55 + i * 126.9, 1320]]]]);
const COR_TECLA = ['#ff5b6b', '#ffa23a', '#ffd93a', '#4fd8ff', '#3fd5ff', '#6a7bff', '#b05cff', '#ff5ccf'];
const NS = 'http://www.w3.org/2000/svg';
/** Em que altura a imagem é cortada quando a cena é mais baixa que ela (0 = mostra o topo, 1 = mostra o pé). A bateria sobe um pouco o corte pra os pratos ficarem longe do placar. */
const PY = { bateria: 0.34, piano: 0.5 };
/** Geometria da cena: escala da imagem (cobre a área), deslocamento e a janela visível (em coordenadas 1125×2000). */
export function geo(cena, inst) {
  const W = cena.clientWidth; const H = cena.clientHeight; const sc = Math.max(W / 1125, H / 2000); const py = PY[inst] ?? 0.5;
  const ox = (W - 1125 * sc) / 2; const oy = (H - 2000 * sc) * py; return { W, H, sc, ox, oy, vb: [-ox / sc, -oy / sc, W / sc, H / sc], py };
}
/** Alinha imagem e zonas de toque com o mesmo corte (chamar quando a cena muda de tamanho). */
export function ajustaVista(cena, inst) {
  if (!cena || !cena.clientWidth) return; const g = geo(cena, inst); const svg = cena.querySelector('.gn-zonas'); const img = cena.querySelector('img');
  if (svg) { svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('viewBox', g.vb.map((n) => Math.round(n * 10) / 10).join(' ')); } if (img) img.style.objectPosition = `50% ${g.py * 100}%`;
}
export const CENA = { bateria: { img: 'assets/jogos/eco/bateria-vertical.webp', zonas: ZONAS_BATERIA, alt: 'Bateria vista de quem toca, num palco com holofotes' }, piano: { img: 'assets/jogos/eco/teclado-vertical.webp', zonas: ZONAS_TECLADO, alt: 'Teclado colorido visto de quem toca, num palco com holofotes' } };

/** Monta a cena. `ligar(el, i)` registra o toque de cada pad (devolve o elemento que representa o pad). Devolve { cena, els }. */
export function montaCena(inst, ligar, nomes) {
  const c = CENA[inst]; const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 1125 2000'); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice'); svg.setAttribute('class', 'gn-zonas');
  const els = [];
  c.zonas.forEach((partes, i) => {
    const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'gn-zona'); g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', nomes[i]); g.dataset.i = String(i);
    partes.forEach((p) => {
      const f = document.createElementNS(NS, p[0] === 'e' ? 'ellipse' : 'polygon');
      if (p[0] === 'e') { f.setAttribute('cx', p[1]); f.setAttribute('cy', p[2]); f.setAttribute('rx', p[3]); f.setAttribute('ry', p[4]); } else f.setAttribute('points', p[1].map((q) => q.map((n) => Math.round(n * 10) / 10).join(',')).join(' '));
      g.append(f);
    });
    svg.append(g); els[i] = ligar(g, i);
  });
  const cena = h('div', { class: `gn-cena gn-cena-${inst}` }, h('img', { src: c.img, alt: c.alt, draggable: 'false', decoding: 'async' }), svg);
  return { cena, els };
}

/** Luz na peça tocada: clarão + anéis (bateria) ou brilho colorido na tecla (teclado). `forte` = quando é o Paul mostrando a sequência. */
export function luz(cena, inst, i, forte) {
  const c = CENA[inst]; if (!cena || !c) return; const { sc, ox, oy } = geo(cena, inst); const partes = c.zonas[i]; if (!partes || !sc) return;
  const solta = (el) => { cena.append(el); setTimeout(() => el.remove(), 1000); return el; };
  partes.forEach((p) => {
    if (p[0] === 'e') {
      const k = forte ? 1.25 : 1; const box = { left: `${(p[1] - p[3] * k) * sc + ox}px`, top: `${(p[2] - p[4] * k) * sc + oy}px`, width: `${p[3] * 2 * k * sc}px`, height: `${p[4] * 2 * k * sc}px` };
      solta(h('div', { class: `gn-fx gn-fx-luz${forte ? ' f' : ''}`, style: box })); solta(h('div', { class: `gn-fx gn-fx-anel${forte ? ' f' : ''}`, style: box })); if (forte) solta(h('div', { class: 'gn-fx gn-fx-anel f f2', style: box }));
    } else {
      const xs = p[1].map((q) => q[0] * sc + ox); const ys = p[1].map((q) => q[1] * sc + oy); const x0 = Math.min(...xs); const y0 = Math.min(...ys); const w = Math.max(...xs) - x0; const hh = Math.max(...ys) - y0;
      const clip = `polygon(${p[1].map((q) => `${((q[0] * sc - x0) / w) * 100}% ${((q[1] * sc - y0) / hh) * 100}%`).join(',')})`;
      const el = solta(h('div', { class: `gn-fx gn-fx-tecla${forte ? ' f' : ''}`, style: `left:${x0}px;top:${y0}px;width:${w}px;height:${hh}px;background:${forte ? '#fff1c4' : COR_TECLA[i]}` })); el.style.clipPath = clip; el.style.webkitClipPath = clip;
    }
  });
  cena.classList.remove('gn-pump'); void cena.offsetWidth; cena.classList.add('gn-pump');
}

/* ---------- painel neon (ranking) + LED ---------- */
/** Painel de cima: ranking (top 3 do quadro "eco") e LED com rodada e recorde. Devolve { el, pulsa(forte), set({rodada, rec}), ranking(rows), parar() }. */
export function painel() {
  const rk = h('div', { class: 'gn-rk' }); const cv = document.createElement('canvas'); const rodada = h('big', {}, '0'); const rec = h('big', {}, '0');
  const led = h('div', { class: 'gn-led' }, cv, h('div', { class: 'gn-led-info' }, h('div', {}, h('small', {}, 'rodada'), rodada), h('div', { class: 'rec' }, h('small', {}, 'recorde'), rec)));
  const el = h('div', { class: 'gn-topo' }, h('div', { class: 'gn-neon' }, h('h2', {}, 'ranking · eco'), rk), led);
  const cx = cv.getContext('2d'); const N = 26; const al = new Array(N).fill(0); let W = 0; let H = 0; let en = 0; let hue0 = 270; let raf = 0; let vivo = true;
  const aj = () => { const d = Math.min(devicePixelRatio || 1, 2); const w = Math.round(cv.clientWidth * d); const hh = Math.round(cv.clientHeight * d); if (w && hh && (w !== W || hh !== H)) { cv.width = w; cv.height = hh; W = w; H = hh; } };
  const desenha = (t) => {
    aj(); if (!W || !H) return; cx.clearRect(0, 0, W, H); const g = cx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0a0f35'); g.addColorStop(1, '#220a3c'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    const cw = W / N; const seg = Math.max(6, Math.round(H / 8));
    for (let i = 0; i < N; i++) {
      const base = 0.18 + 0.12 * Math.sin(t / 900 + i * 0.55) + 0.08 * Math.sin(t / 433 + i * 1.3); const alvo = base + en * (0.55 * Math.exp(-(((i - N / 2) / (N * 0.35)) ** 2))); al[i] += (alvo - al[i]) * 0.28;
      const n = Math.round(al[i] * (H / seg));
      for (let s = 0; s < n; s++) { const y = H - (s + 1) * seg + 2; const k = s / (H / seg); const hu = k > 0.78 ? 42 : (262 + k * 70 + i * 1.5 + (hue0 - 270) * 0.15) % 360; cx.fillStyle = `hsl(${hu} 92% ${50 + k * 18}%)`; cx.fillRect(i * cw + 2, y, cw - 4, seg - 3); }
    }
    en *= 0.9;
  };
  const loop = (t) => { if (!vivo) return; try { desenha(t); } catch { /* o LED nunca derruba o jogo */ } raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  return {
    el,
    pulsa(forte) { en = Math.min(1.5, en + (forte ? 1.1 : 0.7)); hue0 = 270 + ((hue0 - 270 + 22) % 80); },
    set(o) { if (o.rodada != null) rodada.textContent = String(o.rodada); if (o.rec != null) rec.textContent = String(o.rec); },
    ranking(rows) { rk.replaceChildren(...(rows.length ? rows : [{ n: 'ranking indisponível agora', v: null }]).map((l, i) => h('div', { class: `gn-lin${l.eu ? ' eu' : ''}` }, h('b', {}, l.v == null ? '' : String(l.pos || i + 1)), h('span', {}, l.n), h('i', {}, l.v == null ? '' : `${l.v} nota${l.v === 1 ? '' : 's'}`)))); },
    parar() { vivo = false; cancelAnimationFrame(raf); },
  };
}

/* ---------- som da bateria "palco" (sintetizado, sem arquivos) ---------- */
const PALCO = { k: [150, 48, 0.46, 0.95, 3], sn: [185, 0.34, 0.22, 2600, 0.9], tf: 1, td: 0.62, hat: 0.06, cr: 2.2, rd: 1.5, rev: 0.36, v: 1 };
let verb = null; let verbCtx = null;
const reverb = (AC) => { if (verb && verbCtx === AC) return verb; verbCtx = AC; const n = Math.floor(AC.sampleRate * 1.8); const b = AC.createBuffer(2, n, AC.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.6; } const cv = AC.createConvolver(); cv.buffer = b; cv.connect(out()); verb = cv; return cv; };
const saida = (AC, g, wet = 1) => { g.connect(out()); const w = AC.createGain(); w.gain.value = PALCO.rev * wet; g.connect(w); w.connect(reverb(AC)); };
const ruido = (AC, d) => { const n = Math.ceil(AC.sampleRate * d); const b = AC.createBuffer(1, n, AC.sampleRate); const x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = AC.createBufferSource(); s.buffer = b; return s; };
const adsr = (g, t, pico, dec, atk = 0.002) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); };
const osc = (AC, tp, f0, f1, t, dec, pico, wet) => { const o = AC.createOscillator(); const g = AC.createGain(); o.type = tp; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(0.09, dec * 0.4)); adsr(g, t, pico, dec); o.connect(g); saida(AC, g, wet); o.start(t); o.stop(t + dec + 0.05); };
const rd = (AC, tp, f, q, t, dec, pico, dur, wet, atk) => { const n = ruido(AC, dur || dec + 0.1); const fl = AC.createBiquadFilter(); const g = AC.createGain(); fl.type = tp; fl.frequency.value = f; fl.Q.value = q; adsr(g, t, pico, dec, atk); n.connect(fl); fl.connect(g); saida(AC, g, wet); n.start(t); n.stop(t + (dur || dec + 0.1)); };
const MET = [263, 400, 421, 474, 587, 845];
const metal = (AC, t, dec, pico, hp, bp, wet, atk) => MET.forEach((f, i) => { const o = AC.createOscillator(); const a = AC.createBiquadFilter(); const b = AC.createBiquadFilter(); const g = AC.createGain(); o.type = 'square'; o.frequency.value = f * (1 + i * 0.003); a.type = 'highpass'; a.frequency.value = hp; b.type = 'bandpass'; b.frequency.value = bp; b.Q.value = 0.6; adsr(g, t, pico / 6, dec, atk); o.connect(a); a.connect(b); b.connect(g); saida(AC, g, wet); o.start(t); o.stop(t + dec + 0.05); });
const hv = () => 0.85 + Math.random() * 0.3;
const tomK = (AC, base) => { const t = AC.currentTime; const f = base * PALCO.tf; const v = hv(); osc(AC, 'sine', f * 1.7, f, t, PALCO.td * (120 / base) ** 0.3, 0.8 * v, 0.8); osc(AC, 'triangle', f * 2.4, f * 1.5, t, PALCO.td * 0.45, 0.18 * v, 0.8); rd(AC, 'bandpass', 3000, 0.9, t, 0.03, 0.35 * v, 0.05, 0.5); };
/** Som de cada pad da bateria pelo id (cr, hh, tt, mt, sn, ft, rd, bd). */
export const SOM_PALCO = {
  bd(AC) { const t = AC.currentTime; const [a, b, d, p, cl] = PALCO.k; const v = hv(); osc(AC, 'sine', a, b, t, d, p * v, 0.5); osc(AC, 'sine', a * 0.5, b * 0.9, t, d * 1.3, 0.4 * v, 0.3); rd(AC, 'highpass', 1800, 0.7, t, 0.018, 0.14 * cl * v, 0.04, 0.2); },
  sn(AC) { const t = AC.currentTime; const [f, wd, td, bf, p] = PALCO.sn; const v = hv(); osc(AC, 'sine', f * 1.5, f, t, td, 0.55 * v, 0.7); osc(AC, 'triangle', f * 2.3, f * 1.8, t, td * 0.7, 0.18 * v, 0.7); rd(AC, 'highpass', 1700, 0.6, t, wd, 0.5 * p * v, wd + 0.1, 1); rd(AC, 'bandpass', bf, 0.8, t, wd * 0.8, 0.35 * p * v, wd + 0.1, 1); rd(AC, 'highpass', 1000, 0.5, t, 0.008, 0.4 * v, 0.02, 0.3); },
  tt(AC) { tomK(AC, 210); }, mt(AC) { tomK(AC, 160); }, ft(AC) { tomK(AC, 105); },
  hh(AC) { const t = AC.currentTime; const v = hv(); metal(AC, t, PALCO.hat, 0.6 * v, 7000, 10500, 0.5, 0.001); rd(AC, 'highpass', 8000, 0.5, t, PALCO.hat * 0.8, 0.25 * v, PALCO.hat + 0.05, 0.4); },
  cr(AC) { const t = AC.currentTime; const v = hv(); metal(AC, t, PALCO.cr, 0.9 * v, 5500, 9000, 1, 0.003); rd(AC, 'highpass', 4500, 0.5, t, PALCO.cr * 0.9, 0.38 * v, PALCO.cr + 0.1, 1, 0.004); },
  rd(AC) { const t = AC.currentTime; const v = hv(); metal(AC, t, PALCO.rd, 0.6 * v, 6000, 8200, 0.9, 0.002); osc(AC, 'sine', 3350, 3300, t, 0.35, 0.12 * v, 0.6); rd(AC, 'highpass', 7000, 0.5, t, 0.12, 0.15 * v, 0.2, 0.7); },
};
export const somPalco = (id) => { try { const AC = audio(); const f = SOM_PALCO[id]; if (f) f(AC); } catch { /* sem áudio */ } };
