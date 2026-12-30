// Casco comum dos jogos do Ano Novo: tela cheia, arte do topo, fechar e a festa de vitória.
import { h } from '../util.js';

export function tela({ rotulo, topo, corpo }) {
  const el = h('div', { class: 'cp', role: 'dialog', 'aria-modal': 'true', 'aria-label': rotulo },
    h('div', { class: 'cp-dentro' },
      h('button', { type: 'button', class: 'cp-x', 'aria-label': 'fechar', onclick: () => el.remove() }, '×'),
      h('img', { class: 'cp-topo', src: topo, alt: rotulo }),
      corpo));
  document.body.append(el);
  return el;
}

export function festa(el, texto, aoFechar = () => {}) {
  const cores = ['#ffd23f', '#ff6b57', '#fff4d9', '#5fd0c0'];
  const confete = Array.from({ length: 70 }, (_, i) => h('i', { style: `left:${(i * 37) % 100}%;background:${cores[i % 4]};animation-delay:${(i % 14) * 0.11}s;animation-duration:${2.2 + (i % 5) * 0.35}s` }));
  const f = h('div', { class: 'jg-festa', role: 'status' }, h('div', { class: 'jg-confete', 'aria-hidden': 'true' }, ...confete),
    h('div', { class: 'jg-caixa' }, h('b', {}, 'mandou bem!'), h('p', {}, texto),
      h('button', { type: 'button', class: 'jg-btn', onclick: () => { el.remove(); aoFechar(); } }, 'continuar')));
  el.append(f);
}
/** Vibração curtinha no celular (onde existir). */
export const vibra = (ms) => { try { navigator.vibrate?.(ms); } catch { /* sem vibração */ } };
