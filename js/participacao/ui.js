// Central de Participação · peças de tela compartilhadas (casca azul-marinho, cartões creme, botões da arte, rostos dos personagens).
import { h } from '../util.js';
import * as CODE from '../codigo.js';
import { giroSfx } from './giro-sfx.js';

export const A = 'assets/participacao/';
export const img = (nome, alt = '', cls = '') => h('img', { src: `${A}${nome}.webp`, alt, class: cls, decoding: 'async', draggable: 'false' });
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };

/** Casca de toda tela da Central: fundo azul-marinho texturizado, link de volta e título. `voltar` = hash. */
export function casca(titulo, voltar, ...filhos) {
  return h('div', { class: 'cp bmr' }, h('div', { class: 'cp-topo' }, h('a', { class: 'cp-voltar', href: voltar || '#/lojinha/participe' }, '‹ voltar'), titulo ? h('h1', { class: 'cp-titulo' }, titulo) : null), ...filhos);
}
/** Cartão creme (papel) com a borda grossa dos desenhos da Bea. */
export const cartao = (cls, ...filhos) => h('section', { class: `cp-cartao ${cls || ''}`.trim() }, ...filhos);
/** Botão com a arte pronta (ENVIAR, CONFIRMAR, VER MAIS, SUGERIR). `nome` = btn-enviar | btn-confirmar | btn-vermais | btn-sugerir */
export function botaoArte(nome, rotulo, onclick, extra = {}) {
  return h('button', { type: 'button', class: 'cp-btnarte', 'aria-label': rotulo, onclick: (e) => { giroSfx.clique(); onclick && onclick(e); }, ...extra }, img(nome, ''));
}
/** Botão de texto no estilo da arte. cor: verm | amar | azul | crem */
export const botao = (cor, texto, onclick, extra = {}) => h('button', { type: 'button', class: `cp-btn ${cor}`, onclick: (e) => { giroSfx.clique(); onclick && onclick(e); }, ...extra }, texto);
export const aviso = (txt, tipo = '') => h('p', { class: `cp-aviso ${tipo}`.trim(), role: 'status' }, txt);

/** Tela pedindo o código (a Central só funciona com código de aluno ativo; o servidor confere de verdade). */
export function semCodigo() {
  return casca('Central de Participação', '#/jogos', cartao('cp-vazio', h('h2', {}, 'entre com o seu código'), h('p', {}, 'a Central é pra quem tem código de aluno. toque em "opções" no topo e depois em "tenho código".'), h('p', { class: 'cp-peq' }, 'ainda não tem? veja o passe na lojinha.'), h('a', { class: 'cp-btn amar', href: '#/lojinha' }, 'ver a lojinha')));
}
export const temCodigo = () => !!CODE.saved();

/** Rosto do personagem (visor preto, no estilo do Paul e da Billie) pra nota de 1 a 5. */
export function rosto(n, tam = 64) {
  const cor = '#fbf3df'; const coral = '#e8556b';
  const olhos = {
    1: [svg('path', { d: 'M17 29 q5 -4 10 0', stroke: cor, 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round' }), svg('path', { d: 'M37 29 q5 -4 10 0', stroke: cor, 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round' }), svg('path', { d: 'M22 43 q10 -8 20 0', stroke: cor, 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round' })],
    2: [svg('circle', { cx: 23, cy: 29, r: 3, fill: cor }), svg('circle', { cx: 41, cy: 29, r: 3, fill: cor }), svg('path', { d: 'M24 43 h16', stroke: cor, 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round' })],
    3: [svg('ellipse', { cx: 23, cy: 29, rx: 3, ry: 4.2, fill: cor }), svg('ellipse', { cx: 41, cy: 29, rx: 3, ry: 4.2, fill: cor }), svg('path', { d: 'M24 40 q8 6 16 0', stroke: cor, 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round' })],
    4: [svg('path', { d: 'M17 31 q6 -8 12 0', stroke: cor, 'stroke-width': 3.4, fill: 'none', 'stroke-linecap': 'round' }), svg('path', { d: 'M35 31 q6 -8 12 0', stroke: cor, 'stroke-width': 3.4, fill: 'none', 'stroke-linecap': 'round' }), svg('path', { d: 'M22 39 q10 10 20 0', stroke: cor, 'stroke-width': 3.4, fill: 'none', 'stroke-linecap': 'round' })],
    5: [svg('path', { d: 'M23 36 c-8 -6 -6 -13 0 -13 c3 0 3 3 3 3 c0 0 0 -3 3 -3 c6 0 8 7 0 13 z', fill: coral, transform: 'translate(-3 0) scale(.9)' }), svg('path', { d: 'M23 36 c-8 -6 -6 -13 0 -13 c3 0 3 3 3 3 c0 0 0 -3 3 -3 c6 0 8 7 0 13 z', fill: coral, transform: 'translate(15 0) scale(.9)' }), svg('path', { d: 'M20 42 q12 14 24 0 z', fill: cor })],
  }[n] || [];
  return svg('svg', { viewBox: '0 0 64 64', width: tam, height: tam, class: 'cp-rosto', 'aria-hidden': 'true' },
    svg('rect', { x: 6, y: 12, width: 52, height: 42, rx: 15, fill: '#16130f', stroke: '#fbf3df', 'stroke-width': 2.5 }), svg('rect', { x: 11, y: 17, width: 42, height: 32, rx: 11, fill: '#0b0a09' }), ...olhos);
}

/** Cartão-botão da Central (ícone + título + frase + seta vermelha). */
export const cartaoMenu = (href, icone, titulo, sub, extra = {}) => h('a', { class: 'cp-menu', href, ...extra }, img(icone, '', 'cp-menu-ico'), h('span', { class: 'cp-menu-tx' }, h('b', {}, titulo), h('small', {}, sub)), h('i', { class: 'cp-menu-go', 'aria-hidden': 'true' }, '›'));
