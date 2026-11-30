// Xilofone na tela: barras coloridas (cada nota tem a sua cor em qualquer oitava), dá pra deslizar o dedo. Escala pentatônica = nenhuma nota soa errada.
import * as SEG from '../figurinhas/segredos-palco.js';
import { h } from '../util.js';
import { audio } from '../audio.js';
import { banner, toast } from '../ui.js';
import { mallet, backing, MALLETS, percHit } from '../instruments.js';
import { PADS_FOTO, PAD_ANIM, PERC_ANIM } from './tocar-art.js';
import { palcoCab } from './tocar-nav.js';
import { rolar } from './rolar-opcoes.js';
import { pago, GRATIS, pedir, faixaPlano, aoLiberar, cadeado } from '../tocar-plano.js';
import { demoMallet } from '../palco-demo.js';
import { melodiaPainel } from './aulas-melodia.js';
import { faixaDe, brancasEntre } from '../jogos/aulas-melodia.js';

const nome = (m) => ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'][((m % 12) + 12) % 12];
// Escalas: começa na dó maior (dó ré mi fá sol lá si dó). As outras ficam numa fileira que arrasta pro lado.
const SCALES = { maior: [60, 62, 64, 65, 67, 69, 71, 72], penta: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81], menor: [57, 59, 60, 62, 64, 65, 67, 69], pentamenor: [57, 60, 62, 64, 67, 69, 72, 74, 76, 79], blues: [57, 60, 62, 63, 64, 67, 69, 72], cromatica: [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72] };
const ESCALAS = [['maior', 'dó maior'], ['penta', 'pentatônica'], ['menor', 'lá menor'], ['pentamenor', 'penta menor'], ['blues', 'blues'], ['cromatica', 'cromática']];
import { corNota, notaClara } from '../cores-notas.js';
const SOUNDS = MALLETS;
const XK = 'asdfghjklç';

export function mount(host) {
  let scale = 'maior'; let sound = 'xilofone'; let mode = 'barras'; const live = new Map();
  let aulasCtl = null; let aulaTap = null; let aulaNotas = null; const aulasHost = h('div'); // aula aberta: as barras são só as notas da música
  const modeRow = h('div', { class: 'row kd-modes', role: 'radiogroup', 'aria-label': 'Tipo de percussão' });
  const pads = h('div', { class: 'ti-perc', role: 'group', 'aria-label': 'Percussão', hidden: true },
    ...PADS_FOTO.map(([id, nome, arq]) => h('button', { type: 'button', class: 'ti-pp ti-pp-foto', 'data-p': id, 'aria-label': nome }, h('img', { src: `assets/memoria/${arq}.webp`, alt: '', draggable: 'false', decoding: 'async' }))));
  const NOTAS = ['♪', '♫', '♩', '✦'];
  pads.addEventListener('pointerdown', (e) => {
    const b = e.target.closest && e.target.closest('.ti-pp'); if (!b) return; e.preventDefault(); audio();
    const def = PADS_FOTO.find((x) => x[0] === b.dataset.p); const r = b.getBoundingClientRect();
    const som = def[3] ? def[3][e.clientX < r.left + r.width / 2 ? 0 : 1] : def[0]; // congas e bongôs: esquerda e direita são dois tambores
    percHit(som, 0.9);
    const img = b.querySelector('img'); const an = PERC_ANIM[PAD_ANIM[def[0]]]; if (img && an && !matchMedia('(prefers-reduced-motion: reduce)').matches) img.animate(an[0], { duration: an[1], easing: 'ease-out' });
    b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
    for (let k = 0; k < 3; k++) { const n = h('i', { class: 'ti-note' }, NOTAS[(Math.random() * NOTAS.length) | 0]); n.style.left = `${r.left + r.width * (0.25 + Math.random() * 0.5)}px`; n.style.top = `${r.top + r.height * 0.3}px`; document.body.append(n); const a = n.animate([{ transform: 'translateY(0) scale(.7)', opacity: 1 }, { transform: `translate(${(Math.random() - 0.5) * 40}px,-60px) scale(1.2)`, opacity: 0 }], { duration: 700 + k * 120, easing: 'ease-out' }); a.onfinish = () => n.remove(); }
  });
  const stage = h('div', { class: 'ti-stage ti-xy-stage', 'data-kit-theme': 'colagem' });
  const xy = h('div', { class: 'ti-xy', role: 'group', 'aria-label': 'Barras do xilofone' });
  const scaleRow = h('div', { class: 'row kd-modes', role: 'radiogroup', 'aria-label': 'Escala' });
  const soundRow = h('div', { class: 'row kd-modes', role: 'radiogroup', 'aria-label': 'Som' });

  const drawXy = () => {
    const ms = aulaNotas || SCALES[scale]; const n = ms.length;
    xy.replaceChildren(...ms.map((m, i) => {
      const pc = ((m % 12) + 12) % 12; const e = h('button', { type: 'button', class: `ti-bar${notaClara(m) ? ' light' : ''}`, 'data-m': m, 'aria-label': `${nome(m)}${Math.floor(m / 12) - 1}` }, h('span', {}, nome(m)));
      e.style.setProperty('--bc', corNota(m)); e.style.height = `${96 - (i / (n - 1)) * 46}%`; return e;
    }));
  };
  const drawMode = () => { modeRow.replaceChildren(h('small', {}, 'tipo'), ...[['barras', 'barras afinadas'], ['pads', 'Percussão']].map(([v, l]) => h('button', { type: 'button', class: `kd-chip${mode === v ? ' on' : ''}${v === 'pads' && !pago() ? ' travado' : ''}`, role: 'radio', 'aria-checked': String(mode === v), onclick: () => { if (v === 'pads' && !pago()) { pedir('a percussão'); return; } mode = v; xy.hidden = mode !== 'barras'; pads.hidden = mode !== 'pads'; scaleRow.hidden = soundRow.hidden = mode !== 'barras'; drawMode(); } }, l))); };
  const drawRows = () => {
    scaleRow.replaceChildren(h('small', {}, 'escala'), ...ESCALAS.map(([v, l]) => h('button', { type: 'button', class: `kd-chip${scale === v ? ' on' : ''}${!pago() && !GRATIS.xilofone.escalas.includes(v) ? ' travado' : ''}`, role: 'radio', 'aria-checked': String(scale === v), onclick: () => { if (!pago() && !GRATIS.xilofone.escalas.includes(v)) { pedir('as outras escalas'); return; } scale = v; drawXy(); drawRows(); } }, l, !pago() && !GRATIS.xilofone.escalas.includes(v) ? cadeado() : null)));
    soundRow.replaceChildren(h('small', {}, 'modelo'), ...SOUNDS.map(([v, l]) => h('button', { type: 'button', class: `kd-chip${sound === v ? ' on' : ''}${!pago() && !GRATIS.xilofone.sons.includes(v) ? ' travado' : ''}`, role: 'radio', 'aria-checked': String(sound === v), onclick: () => { if (!pago() && !GRATIS.xilofone.sons.includes(v)) { demoMallet(v); pedir(`o som ${l} (você está ouvindo uma demonstração)`); return; } sound = v; audio(); drawRows(); } }, l, !pago() && !GRATIS.xilofone.sons.includes(v) ? cadeado() : null)));
  };
  const drawTheme = () => { stage.dataset.kitTheme = 'colagem'; }; // um fundo só
  const ripple = (x, y) => {
    const r = stage.getBoundingClientRect(); const d = h('i', { class: 'ti-rip' }); d.style.left = `${x - r.left}px`; d.style.top = `${y - r.top}px`; stage.append(d);
    const a = d.animate([{ transform: 'scale(.6)', opacity: 0.8 }, { transform: 'scale(3.6)', opacity: 0 }], { duration: 460, easing: 'ease-out' }); a.onfinish = () => d.remove();
  };
  const squish = (el) => el.animate([{ transform: 'scale(.94)', filter: 'brightness(1.25)' }, { transform: 'scale(1)', filter: 'none' }], { duration: 170, easing: 'ease-out' });
  const at = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); const el = t && t.closest && t.closest('.ti-bar'); return el && xy.contains(el) ? el : null; };
  const strike = (el, e, glide) => {
    const r = el.getBoundingClientRect(); const cen = 1 - Math.min(1, Math.abs(e.clientY - (r.top + r.height / 2)) / (r.height / 2));
    SEG.nota(+el.dataset.m); mallet(+el.dataset.m, (glide ? 0.7 : 0.8) + cen * 0.25, sound); squish(el); ripple(e.clientX, e.clientY);
    if (aulaTap && !glide) aulaTap(+el.dataset.m); // aula: guarda a nota do aluno
  };
  xy.addEventListener('pointerdown', (e) => { audio(); e.preventDefault(); try { xy.setPointerCapture(e.pointerId); } catch { /* sem captura */ } const el = at(e); live.set(e.pointerId, el); if (el) strike(el, e, false); });
  xy.addEventListener('pointermove', (e) => { if (!live.has(e.pointerId)) return; const el = at(e); if (el !== live.get(e.pointerId)) { live.set(e.pointerId, el); if (el) strike(el, e, true); } });
  for (const ev of ['pointerup', 'pointercancel']) xy.addEventListener(ev, (e) => live.delete(e.pointerId));
  const onKey = (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return;
    const i = XK.indexOf(e.key.toLowerCase()); const ms = aulaNotas || SCALES[scale]; if (i < 0 || !ms[i]) return;
    audio(); mallet(ms[i], 0.9, sound); const el = xy.querySelector(`[data-m="${ms[i]}"]`); if (el) squish(el); if (aulaTap) aulaTap(ms[i]);
  };
  document.addEventListener('keydown', onKey);

  stage.append(xy, pads);
  const luz = (m, on, cls = 'au-luz') => { const e = xy.querySelector(`.ti-bar[data-m="${m}"]`); if (e) e.classList.toggle(cls, !!on); };
  const inst = {
    mic: 'sinos',
    preparar: (m) => { const [lo, hi] = faixaDe(m); aulaNotas = brancasEntre(lo, hi); drawXy(); },
    sair: () => { if (aulaNotas) { aulaNotas = null; drawXy(); } },
    luz, aoTocar: (fn) => { aulaTap = fn; },
    toca: (m, t) => mallet(m, 0.85, sound, t),
    apagaTudo: () => xy.querySelectorAll('.au-luz,.au-certa').forEach((e) => e.classList.remove('au-luz', 'au-certa')),
    ver: () => { try { aulasHost.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch { /* sem rolagem */ } },
  };
  const abreAulas = () => { if (aulasCtl) return; if (mode !== 'barras') { toast('as aulas usam as barras afinadas: volte pra "barras afinadas"'); return; } aulasCtl = melodiaPainel(inst, { voltar: () => { fechaAulas(); cab.setModo('livre'); } }); aulasHost.replaceChildren(aulasCtl.el); aulasBtn.classList.add('on'); aulasBtn.setAttribute('aria-pressed', 'true'); aulasBtn.firstChild.textContent = 'aulas ✓'; raiz.classList.add('au-ativa'); };
  const fechaAulas = () => { if (!aulasCtl) return; aulasCtl.destroy(); aulasCtl = null; aulaTap = null; aulaNotas = null; drawXy(); aulasHost.replaceChildren(); aulasBtn.classList.remove('on'); aulasBtn.setAttribute('aria-pressed', 'false'); aulasBtn.firstChild.textContent = 'aulas'; raiz.classList.remove('au-ativa'); };
  const aulasBtn = h('button', { type: 'button', class: `kd-chip kd-aulas${!pago() ? ' travado' : ''}`, 'aria-pressed': 'false', onclick: () => { if (!pago()) { pedir('as aulas de música'); return; } aulasCtl ? fechaAulas() : abreAulas(); } }, h('span', {}, 'aulas'), !pago() ? cadeado() : null);
  const aulasRow = h('div', { class: 'row kd-modes kd-modelos' }, h('small', {}, 'treinar'), aulasBtn);
  const cab = palcoCab('xilofone', { modo: 'livre', onLivre: () => { fechaAulas(); cab.setModo('livre'); }, onAulas: () => { if (!aulasCtl) aulasBtn.click(); cab.setModo(aulasCtl ? 'aulas' : 'livre'); } });
  const raiz = host.appendChild(h('div', { class: 'bmr tocar-raiz', 'data-skin': (() => { try { return localStorage.getItem('beaterista-palco-skin') || 'c'; } catch { return 'c'; } })() })); raiz.append(cab, ...(faixaPlano(GRATIS.xilofone.texto) ? [faixaPlano(GRATIS.xilofone.texto)] : []), rolar(modeRow), rolar(soundRow), aulasHost, stage,
    h('section', { class: 'card pad ti-panel' }, rolar(scaleRow)),
    h('p', { class: 'pad-x lib-note' }, 'na pentatônica nenhuma nota soa errada: pode deslizar o dedo e inventar melodia. cada nota tem a sua cor em qualquer oitava (dó vermelho, ré laranja, mi amarelo, fá verde, sol azul-claro, lá azul-escuro, si rosa), então dá pra reconhecer a nota pela cor. no computador: A S D F G H J K L Ç tocam as barras. o som é gerado no aparelho; no iPhone pode ter um pequeno atraso.'));
  drawXy(); drawRows(); drawTheme(); drawMode();
  const solta = aoLiberar(() => { drawRows(); drawMode(); drawXy(); document.querySelectorAll('.tp-faixa').forEach((x) => x.remove()); });
  return () => { solta(); if (aulasCtl) { aulasCtl.destroy(); aulasCtl = null; aulaTap = null; aulaNotas = null; } document.removeEventListener('keydown', onKey); backing.leave(); };
}
