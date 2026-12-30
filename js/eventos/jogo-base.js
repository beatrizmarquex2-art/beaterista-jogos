// Casco comum dos jogos do Ano Novo: tela cheia, arte do topo, fechar e a festa de vitória.
import { h } from '../util.js';

export function tela({ rotulo, topo, corpo }) {
  const el = h('div', { class: 'cp', role: 'dialog', 'aria-modal': 'true', 'aria-label': rotulo },
    h('div', { class: 'cp-dentro' },
      h('button', { type: 'button', class: 'cp-x', 'aria-label': 'fechar', onclick: () => el.remove() }, '×'),
      typeof topo === 'string' ? h('img', { class: 'cp-topo', src: topo, alt: rotulo }) : topo,
      corpo));
  document.body.append(el);
  addEventListener('hashchange', () => el.remove(), { once: true });
  return el;
}

/** Topo pros jogos sem arte própria: selo do evento + título no papel rasgado. */
export function cabeca(titulo, frase) {
  return h('header', { class: 'jg-cabeca' }, h('img', { src: 'assets/eventos/selo-anonovo.webp', alt: 'Beaterista, evento de ano novo' }),
    h('h2', {}, titulo), h('p', {}, frase));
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
