// Afinador de cordas (aba do Estúdio de Ouvido): violão, guitarra, baixo, ukulele, cavaquinho, violino e qualquer nota.
// Mostra a corda que você tocou e quanto falta, toca o som de cada corda e tem o diapasão em lá. Tudo analisado no aparelho.
import { h } from '../util.js';
import * as store from '../store.js';
import * as P from '../pitch.js';
import * as S from '../strings.js';
import { audio, out as mainOut } from '../audio.js';
import { linhaRolar } from '../jogos/ouvido-ui.js';
import { corNota, notaClara } from '../cores-notas.js';

const SET = 'setting-ouvido';
const cfg = () => ({ inst: 'violao', a4: 440, ...(store.get(SET) ? store.get(SET).data : {}) });
const cache = new Map(); // nota+referência → buffer pronto
const sol = (midi) => P.midiName(midi).solfa;

export function cordasTab(mic, { gauge }) {
  let inst = S.INSTRUMENTS.find((i) => i.id === cfg().inst) || S.INSTRUMENTS[0]; let a4 = S.A4_OPTIONS.includes(cfg().a4) ? cfg().a4 : 440;
  const g = gauge(); const recent = []; let lastSeen = -9; let mutedUntil = 0; let tick = 0; let fork = null; let hit = -1;
  const noteEl = h('strong', { class: 'ov-note' }, '—'); const subEl = h('small', { class: 'ov-sub' }, 'toque uma corda e deixe soar');
  const tell = h('p', { class: 'ov-tell', 'aria-live': 'polite' });
  const chips = h('div', { class: 'ov-inst' });
  const strs = h('div', { class: 'ov-strs' }); const strNote = h('p', { class: 'pad-x lib-note ov-hint' });
  const a4Row = h('div', { class: 'ov-a4' });
  const forkBtn = h('button', { class: 'ov-fork', type: 'button', 'aria-pressed': 'false' });
  const buttons = [];

  const idle = () => { recent.length = 0; hit = -1; noteEl.textContent = '—'; noteEl.style.removeProperty('--nc'); subEl.textContent = fork ? 'diapasão tocando… (o afinador espera)' : 'toque uma corda e deixe soar'; g.set(null); tell.textContent = ''; tell.className = 'ov-tell'; buttons.forEach((b) => b.classList.remove('hit')); };
  const save = (p) => store.upsert('setting', SET, p);

  function drawChips() {
    chips.replaceChildren(linhaRolar('instrumento', S.INSTRUMENTS.map((i) => [i.id, i.label]), inst.id, (id) => { inst = S.INSTRUMENTS.find((i) => i.id === id); save({ inst: id }); idle(); drawChips(); drawStrings(); }));
    a4Row.replaceChildren(linhaRolar('lá de referência', S.A4_OPTIONS.map((hz) => [hz, `${hz} Hz`]), a4, (hz) => { a4 = hz; save({ a4 }); if (fork) startFork(); idle(); drawChips(); drawStrings(); paintFork(); }));
  }
  async function playString(midi, btn) {
    const ctx = audio(); try { await ctx.resume(); } catch { /* precisa de toque */ }
    const f = P.freqOf(midi, a4); const key = `${midi}@${a4}@${ctx.sampleRate}`;
    let buf = cache.get(key);
    if (!buf) { const d = S.pluck(f, ctx.sampleRate); buf = ctx.createBuffer(1, d.length, ctx.sampleRate); buf.copyToChannel(d, 0); cache.set(key, buf); }
    const src = ctx.createBufferSource(); src.buffer = buf; src.connect(mainOut()); src.start();
    mutedUntil = ctx.currentTime + 2.8; idle(); // o afinador não escuta o próprio som
    if (btn) { btn.classList.remove('ring'); void btn.offsetWidth; btn.classList.add('ring'); }
  }
  function drawStrings() {
    buttons.length = 0;
    strs.replaceChildren(...inst.strings.map((s) => { const nm = P.midiName(s.midi);
      const b = h('button', { type: 'button', class: `ov-str${notaClara(s.midi) ? ' clara' : ''}`, style: `--nc:${corNota(s.midi)}`, 'aria-label': `Tocar corda ${s.n}, ${nm.solfa}`, onclick: () => playString(s.midi, b) },
        h('small', {}, s.n), h('b', {}, nm.solfa), h('em', {}, nm.label), h('span', {}, `${P.freqOf(s.midi, a4).toFixed(1)} Hz`));
      buttons.push(b); return b; }),
      inst.strings.length ? h('button', { type: 'button', class: 'btn ov-seq', onclick: async () => { for (const [k, s] of inst.strings.entries()) { if (!strs.isConnected) break; await playString(s.midi, buttons[k]); await new Promise((r) => setTimeout(r, 750)); } } }, '▶ tocar todas em sequência') : null);
    strs.hidden = !inst.strings.length;
    strNote.textContent = `${inst.hint}${inst.strings.length ? ' · toque na corda para ouvir a nota certa' : ''}`;
  }
  /* diapasão: seno puro em lá, fica soando até você parar */
  function startFork() {
    stopFork(true); const ctx = audio(); ctx.resume && ctx.resume();
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = a4;
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = a4 * 2; const g2 = ctx.createGain(); g2.gain.value = 0.03;
    const gn = ctx.createGain(); gn.gain.setValueAtTime(0.0001, ctx.currentTime); gn.gain.exponentialRampToValueAtTime(0.45, ctx.currentTime + 0.04);
    o.connect(gn); o2.connect(g2); g2.connect(gn); gn.connect(mainOut()); o.start(); o2.start();
    fork = { o, o2, gn };
  }
  function stopFork(quick) {
    if (!fork) return; const { o, o2, gn } = fork; fork = null; const ctx = audio(); const t = ctx.currentTime;
    gn.gain.cancelScheduledValues(t); gn.gain.setTargetAtTime(0.0001, t, quick ? 0.01 : 0.08);
    setTimeout(() => { try { o.stop(); o2.stop(); gn.disconnect(); } catch { /* já parou */ } }, 400);
  }
  function paintFork() {
    forkBtn.classList.toggle('on', !!fork); forkBtn.setAttribute('aria-pressed', String(!!fork));
    forkBtn.style.setProperty('--nc', corNota(69)); forkBtn.replaceChildren(h('b', {}, 'lá'), h('em', {}, `A4 · ${a4} Hz`), h('small', {}, fork ? '■ tocando · toque para parar' : '▶ toque para ouvir o diapasão'));
  }
  forkBtn.addEventListener('click', () => { if (fork) stopFork(); else startFork(); idle(); paintFork(); });

  drawChips(); drawStrings(); paintFork(); idle();
  const el = h('section', { class: 'ov-pane ov-cordas' }, h('div', { class: 'card pad ov-instcard' }, chips),
    h('div', { class: 'card pad ov-tuner' }, g, noteEl, subEl, tell),
    h('section', { class: 'card pad ov-strcard' }, h('h2', { class: 'tag' }, 'cordas'), strNote, strs),
    h('section', { class: 'card pad ov-forkcard' }, h('h2', { class: 'tag' }, 'diapasão em lá'), forkBtn, a4Row),
    h('p', { class: 'pad-x lib-note' }, 'toque uma corda solta de cada vez, em lugar quieto. no celular o alto-falante é pequeno: o grave aparece pelos harmônicos, e fone ou caixinha mostram melhor.'));
  el.stop = () => stopFork(true);

  el.frame = (buf, t) => {
    if (fork || t < mutedUntil || (tick++ % 3)) return; // ~20 leituras por segundo; calado enquanto toca som
    const w = buf.subarray(buf.length - 4096);
    const r = P.rms(w) > 0.01 ? P.detectPitch(w, mic.sr, S.rangeOf(inst, a4)) : null;
    if (!r || r.clarity < 0.8) { if (t - lastSeen > 1.4 && lastSeen > -9) { lastSeen = -9; idle(); } return; }
    lastSeen = t; recent.push(r.freq); if (recent.length > 5) recent.shift();
    const f = [...recent].sort((a, b) => a - b)[recent.length >> 1];
    const n = P.noteOf(f, a4); let cents = n.cents; let ref = n.label;
    if (inst.strings.length) {
      const nr = S.nearestString(f, inst.strings, a4); cents = nr.cents; hit = inst.strings.indexOf(nr.s);
      const nm = P.midiName(nr.s.midi); ref = nm.label; noteEl.style.setProperty('--nc', corNota(nr.s.midi));
      noteEl.replaceChildren(nm.label, h('em', {}, ` ${nm.solfa}`)); subEl.textContent = `${nr.s.n} corda · você tocou ${f.toFixed(1)} Hz`;
    } else { noteEl.style.setProperty('--nc', corNota(n.midi)); noteEl.replaceChildren(n.label, h('em', {}, ` ${n.solfa}`)); subEl.textContent = `${f.toFixed(1)} Hz`; }
    g.set(cents);
    buttons.forEach((b, k) => b.classList.toggle('hit', k === hit));
    if (Math.abs(cents) <= 5) { tell.textContent = `✓ afinada (${cents >= 0 ? '+' : ''}${cents} cents de ${ref})`; tell.className = 'ov-tell ok'; }
    else if (cents < 0) { tell.textContent = `↑ aperta a corda: ${-cents} cents abaixo de ${ref}`; tell.className = 'ov-tell low'; }
    else { tell.textContent = `↓ afrouxa a corda: ${cents} cents acima de ${ref}`; tell.className = 'ov-tell high'; }
  };
  return el;
}
