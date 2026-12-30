// Qual é a clave? (arte da Bea): 5 perguntas, com o que cada clave faz depois do acerto.
import { h } from '../util.js';
import { tela, festa, vibra } from './jogo-base.js';

export const CLAVES = {
  fa: { nome: 'clave de fá', dica: 'é a dos sons graves: baixo, violoncelo e a mão esquerda do piano.' },
  sol: { nome: 'clave de sol', dica: 'é a dos sons agudos: violino, flauta, violão e voz.' },
  do: { nome: 'clave de dó', dica: 'é a do meio: a viola lê nela.' },
};
export const PERGUNTAS = [
  { r: 'sol' },
  { r: 'fa' },
  { r: 'do' },
  { r: 'fa', texto: 'o contrabaixo toca bem grave. qual clave ele lê?' },
  { r: 'do', texto: 'qual clave a viola usa?' },
];
// símbolos recortados da arte da Bea (nem todo celular tem os caracteres musicais na fonte)
export const simbolo = (k) => h('img', { class: `cl-s cl-${k}`, src: `assets/eventos/clave-${k}.webp`, alt: '' });

export function abrirClave({ aoVencer = () => {} } = {}) {
  let i = 0, travado = false;
  const card = h('div', { class: 'cl-card' }), opcoes = h('div', { class: 'cl-ops' });
  const aviso = h('p', { class: 'cp-aviso', role: 'status' });
  const passos = h('div', { class: 'cl-passos', 'aria-hidden': 'true' }, ...PERGUNTAS.map(() => h('i')));
  const el = tela({ rotulo: 'qual é a clave?', topo: 'assets/eventos/clave-topo.webp', corpo: h('div', {}, h('div', { class: 'cl-quadro' }, card, opcoes, aviso), passos) });
  function monta() {
    const p = PERGUNTAS[i]; travado = false;
    card.replaceChildren(p.texto ? h('b', {}, p.texto) : simbolo(p.r));
    aviso.textContent = p.texto ? '' : 'que clave é essa?';
    [...passos.children].forEach((x, k) => x.classList.toggle('on', k <= i));
    opcoes.replaceChildren(...Object.entries(CLAVES).map(([k, c]) => h('button', { type: 'button', class: 'cl-op', 'data-k': k, onclick: (e) => escolhe(k, e.currentTarget) }, simbolo(k), h('span', {}, c.nome))));
  }
  function escolhe(k, b) {
    if (travado) return;
    const p = PERGUNTAS[i];
    if (k !== p.r) { b.classList.add('erro'); b.disabled = true; aviso.textContent = 'essa não. olha o desenho de novo'; vibra(80); return; }
    travado = true; vibra(25); b.classList.add('ok'); aviso.textContent = CLAVES[k].dica;
    opcoes.append(h('button', { type: 'button', class: 'jg-btn cl-prox', onclick: () => { if (++i < PERGUNTAS.length) return monta(); aoVencer(); festa(el, 'você já reconhece as 3 claves.'); } }, i < PERGUNTAS.length - 1 ? 'próxima' : 'terminar'));
  }
  monta();
  return el;
}
