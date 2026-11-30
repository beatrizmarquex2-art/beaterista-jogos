// Peças comuns das telas da aba Tocar: as 4 abas de instrumento (bateria, violão, piano, xilofone) e a batida de fundo.
import { h } from '../util.js';
import { audio, click } from '../audio.js';
import { backing, wake } from '../instruments.js';
import { UTIL_DOODLE } from './tocar-art.js';

export const INSTRUMENTOS = [['toque', 'bateria', '#/toque'], ['violao', 'cordas', '#/violao'], ['piano', 'teclas', '#/piano'], ['xilofone', 'percussão', '#/xilofone']];
/** Útil (pra todo mundo): metrônomo, afinador e timer. */
export const UTEIS = [['metronomo', 'metrônomo', '#/metronomo'], ['ouvido', 'afinador', '#/ouvido'], ['foco', 'cronômetro', '#/foco']];
const FOTO = (n) => `<img src="assets/tocar/${n}.webp" alt="" draggable="false" decoding="async">`;
const UART = { metronomo: UTIL_DOODLE.metronomo, ouvido: UTIL_DOODLE.afinador, foco: FOTO('cronometro') }; // metrônomo e diapasão: giz de cera; cronômetro: figurinha da Beaterista
/** Três quadradinhos com desenho: metrônomo, afinador e cronômetro (o nome da seção vai por cima). `big` = versão grande da tela Tocar. */
export function utilTiles(big = false) {
  return h('nav', { class: `ti-util${big ? ' big' : ''}`, 'aria-label': 'Útil' }, h('span', { class: 'ti-util-l' }, 'útil'),
    h('div', { class: 'ti-util-g' }, ...UTEIS.map(([id, label, href]) => { const art = h('span', { class: 'ti-ut-art' }); art.innerHTML = UART[id]; return h('a', { href, class: `ti-ut ti-ut-${id}` }, art, h('b', {}, label)); })));
}

/** Linha de abas logo abaixo da faixa: troca de instrumento sem voltar ao menu (a batida de fundo continua). */
export const tocarTabs = (atual) => h('div', { class: 'ti-wrap' },
  h('nav', { class: 'ti-tabs', 'aria-label': 'Instrumento' },
    ...INSTRUMENTOS.map(([id, label, href]) => h('a', { href, class: `ti-tab${id === atual ? ' on' : ''}`, 'aria-current': id === atual ? 'page' : null, onpointerdown: wake }, label))),
  utilTiles());

/** Contagem (em vez do metrônomo): um botão que conta 4 tempos no andamento escolhido e aí você começa a tocar. Vale pra bateria, cordas, teclas e percussão. */
export function contagemBar() {
  const bpm = h('output', { class: 'bl-bpm' }, String(backing.bpm));
  const num = h('output', { class: 'ct-num', role: 'status', 'aria-live': 'polite' }, '');
  const go = h('button', { class: 'btn primary ti-go ct-go', type: 'button' }, '🥁 contagem');
  let timers = []; let rodando = false;
  const parar = () => { timers.forEach(clearTimeout); timers = []; rodando = false; go.textContent = '🥁 contagem'; };
  const contar = () => {
    if (rodando) { parar(); num.textContent = ''; return; }
    const ac = audio(); const q = 60 / backing.bpm; const t0 = ac.currentTime + 0.15; rodando = true; go.textContent = '■ parar a contagem';
    for (let i = 0; i < 4; i++) { click(t0 + i * q, i === 0 ? 2 : 1, 0.8); timers.push(setTimeout(() => { if (go.isConnected) num.textContent = String(i + 1); }, (0.15 + i * q) * 1000)); }
    timers.push(setTimeout(() => { if (go.isConnected) num.textContent = 'vai!'; }, (0.15 + 4 * q) * 1000));
    timers.push(setTimeout(() => { parar(); if (go.isConnected) setTimeout(() => { if (!rodando) num.textContent = ''; }, 900); }, (0.15 + 4 * q + 0.1) * 1000));
  };
  go.addEventListener('click', contar);
  const step = (d) => { backing.bpm = Math.max(60, Math.min(160, backing.bpm + d)); backing.save(); bpm.textContent = String(backing.bpm); };
  return h('section', { class: 'card pad ti-backing ti-conta' },
    h('div', { class: 'row tk-line' }, go, num),
    h('div', { class: 'bl-tempo' }, h('button', { class: 'bl-step', type: 'button', 'aria-label': 'menos 5 BPM', onclick: () => step(-5) }, '−'), bpm,
      h('button', { class: 'bl-step', type: 'button', 'aria-label': 'mais 5 BPM', onclick: () => step(5) }, '+'), h('span', { class: 'tp-lab' }, 'BPM')),
    h('p', { class: 'muted ti-hint' }, 'toca em “contagem”: ela conta 4 tempos e aí você começa a tocar, sem metrônomo ligado.'));
}

/** Cabeçalho compacto do Palco (redesenho de 30/nov/2026): "Tocar livre / Aulas", as 4 abas de instrumento e as ferramentas numa linha só.
 *  Substitui o banner alto + as abas + os 3 círculos grandes do "Útil". Os ícones são os do kit do Palco (assets/palco/). `onAulas` ausente = sem aba "Aulas".
 *  Devolve o elemento com `.setModo('livre' | 'aulas')` (troca o destaque sem redesenhar). */
export const PALCO_ULTIMO = 'beaterista-palco-ultimo'; export const PALCO_MODO = 'beaterista-palco-modo';
const pcIc = (n, tam = 26) => h('img', { class: 'pc-ic', src: `assets/palco/${n}.webp`, alt: '', draggable: 'false', decoding: 'async', width: tam, height: tam });
export function palcoCab(atual, { modo = 'livre', onLivre, onAulas } = {}) {
  try { localStorage.setItem(PALCO_ULTIMO, atual); } catch { /* sem armazenamento */ }
  const modoBtn = (id, ic, rot, fn) => h('button', { type: 'button', class: `pc-modo-b${modo === id ? ' on' : ''}`, role: 'tab', 'aria-selected': String(modo === id), 'data-modo': id, onclick: () => fn && fn() }, pcIc(ic, 24), h('b', {}, rot));
  const seg = h('div', { class: 'pc-modo', role: 'tablist', 'aria-label': 'Modo do Palco' }, modoBtn('livre', 'play', 'tocar livre', onLivre), onAulas ? modoBtn('aulas', 'score', 'aulas', onAulas) : null);
  const tools = h('nav', { class: 'pc-tools', 'aria-label': 'Ferramentas' }, ...UTEIS.map(([id, rot, href]) => h('a', { href, class: `pc-tool pc-tool-${id}` }, pcIc({ metronomo: 'metronome', ouvido: 'tuner', foco: 'timer' }[id], 30), h('b', {}, rot))));
  const el = h('header', { class: 'pc-cab' },
    h('div', { class: 'pc-l1' }, h('span', { class: 'pc-tit' }, h('b', {}, 'palco')), seg),
    h('nav', { class: 'ti-tabs pc-inst', 'aria-label': 'Instrumento' }, ...INSTRUMENTOS.map(([id, label, href]) => h('a', { href, class: `ti-tab${id === atual ? ' on' : ''}`, 'aria-current': id === atual ? 'page' : null, onpointerdown: wake }, label))),
    tools);
  el.setModo = (m) => { seg.querySelectorAll('.pc-modo-b').forEach((b) => { const on = b.dataset.modo === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); }); try { localStorage.setItem(PALCO_MODO, m); } catch { /* sem armazenamento */ } };
  return el;
}
export const palcoUltimo = () => { try { const u = localStorage.getItem(PALCO_ULTIMO); return INSTRUMENTOS.find(([id]) => id === u)?.[2] || '#/toque'; } catch { return '#/toque'; } };
export const palcoModo = () => { try { return localStorage.getItem(PALCO_MODO) === 'aulas' ? 'aulas' : 'livre'; } catch { return 'livre'; } };
