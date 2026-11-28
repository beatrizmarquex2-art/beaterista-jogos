// FIGURIX, visual "oficina musical" (kit da Bea): moldura azul + painel creme, montagem da figura em SVG, efeitos e reações do Paul.
// Só desenha por cima: regras, perguntas, pontuação, estrelas e progresso continuam em figurix.js / figurix-logic.js.
import { h } from '../util.js';
import { stars as faiscas } from '../ui.js';
import { reduced } from './base.js';
import { FIG_NAME, figBySpec } from '../kids/figs.js';
import * as K from './kit-fx.js';

const INK = '#15233b';
const NOTA_NOME = { semibreve: 'semibreve', minima: 'mínima', seminima: 'semínima', colcheia: 'colcheia', semicolcheia: 'semicolcheia' };

/* ---------- a figura montada (SVG) ---------- */
/** Uma figura rítmica desenhada peça por peça. `open` = cabeça vazada; `stem` = haste; `flags` = colchetes (só ficam presos se houver haste:
 *  sem haste, os colchetes aparecem soltos e tracejados, porque essa combinação NÃO é uma figura). */
export function notaSvg({ open, stem, flags = 0 }, rotulo = '') {
  const cabeca = `<ellipse cx="40" cy="100" rx="17" ry="12" transform="rotate(-20 40 100)" fill="${open ? '#fffdf8' : INK}" stroke="${INK}" stroke-width="${open ? 6 : 5}"/>`;
  const haste = stem ? `<line x1="55.5" y1="97" x2="55.5" y2="18" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : '';
  const bandeira = (y, x0) => `M${x0 - 1.5} ${y}C${x0 + 5} ${y + 10} ${x0 + 23} ${y + 14} ${x0 + 20} ${y + 38}C${x0 + 15} ${y + 22} ${x0 + 7} ${y + 20} ${x0 - 1.5} ${y + 18}Z`;
  let colchetes = '';
  if (flags > 0 && stem) colchetes = Array.from({ length: flags }, (_, i) => `<path d="${bandeira(18 + i * 13, 55)}" fill="${INK}"/>`).join('');
  else if (flags > 0) colchetes = `<g opacity=".55" stroke="${INK}" stroke-width="2.5" stroke-dasharray="4 3" fill="none">${Array.from({ length: flags }, (_, i) => `<path d="${bandeira(24 + i * 13, 82)}"/>`).join('')}</g>`;
  const dica = flags > 0 && !stem ? `<text x="55" y="126" text-anchor="middle" font-family="Hanken Grotesk,sans-serif" font-weight="800" font-size="9" fill="${INK}">colchete solto: falta a haste</text>` : '';
  return `<svg viewBox="0 0 110 130" role="img" aria-label="${rotulo || 'figura montada'}" focusable="false">${cabeca}${haste}${colchetes}${dica}</svg>`;
}
/** Descrição falada da montagem (só das peças; não diz o nome da figura). */
export const descMontagem = (m) => {
  const c = m.cabeca == null ? 'cabeça ainda não escolhida' : m.cabeca === 'vazia' ? 'cabeça vazada' : 'cabeça preenchida';
  const s = m.haste == null ? 'haste ainda não escolhida' : m.haste ? 'com haste' : 'sem haste';
  const f = m.colchetes == null ? 'colchetes ainda não escolhidos' : m.colchetes === 0 ? 'sem colchete' : `${m.colchetes} colchete${m.colchetes === 1 ? '' : 's'}`;
  return `figura montada: ${c}, ${s}, ${f}`;
};
/** Essa combinação de peças é uma figura rítmica de verdade? (nome da figura, ou null) */
export const nomeDaMontagem = (m) => { const f = figBySpec({ open: m.cabeca === 'vazia', stem: !!m.haste, flags: m.colchetes || 0 }); return f && m.cabeca != null && m.haste != null && m.colchetes != null ? f.id : null; };
export const ehFiguraValida = (m) => nomeDaMontagem(m) !== null;
/** Dica de notação quando a combinação não existe (ex.: colchete sem haste). */
export const dicaMontagem = (m) => {
  if (m.haste === false && (m.colchetes || 0) > 0) return 'colchete só fica preso numa haste.';
  if (m.cabeca === 'vazia' && (m.colchetes || 0) > 0) return 'cabeça vazada não leva colchete.';
  return '';
};

/* ---------- ícones dos botões de peça (as peças do kit; só decoração) ---------- */
const miniColchetes = (n) => `<svg viewBox="0 0 40 50" aria-hidden="true" focusable="false">${Array.from({ length: n }, (_, i) => { const y = 3 + i * 8; return `<path d="M12 ${y}C17 ${y + 5} 30 ${y + 7} 27 ${y + 20}C24 ${y + 10} 18 ${y + 9} 12 ${y + 7}Z" fill="${INK}"/>`; }).join('')}</svg>`;
export function iconePeca(grupo, valor) {
  if (grupo === 'cabeca') return K.peca(valor === 'vazia' ? 'cabeca-vazada' : 'cabeca-preenchida', 'fxk-ico');
  if (grupo === 'haste') return valor ? K.peca('haste', 'fxk-ico fxk-ico-haste') : h('span', { class: 'fxk-ico fxk-nada', 'aria-hidden': 'true' }, '∅');
  if (valor === 1) return K.peca('colchete-1', 'fxk-ico');
  if (valor === 2) return K.peca('colchete-2', 'fxk-ico');
  if (valor === 0) return h('span', { class: 'fxk-ico fxk-nada', 'aria-hidden': 'true' }, '∅');
  const d = h('span', { class: 'fxk-ico' }); d.innerHTML = miniColchetes(valor); return d; // 3 e 4 colchetes (fases avançadas)
}

/* ---------- pose do Paul (decoração; robô, sem humanizar) ---------- */
const MASCOTES = ['semibreve-mascote', 'minima-mascote', 'seminima-mascote', 'colcheia-mascote'];
export const mascoteDaFase = (n) => MASCOTES[(Math.max(1, n) - 1) % MASCOTES.length];
let timerPose = 0;
export function pose(root, tipo) {
  const img = root.querySelector('.fxk-paul'); if (!img) return;
  const nome = { acerto: 'paul-acerto', erro: 'paul-erro', pensando: 'paul-pensando' }[tipo] || 'paul-pensando';
  img.src = K.src(nome); clearTimeout(timerPose);
  if (tipo !== 'pensando') timerPose = setTimeout(() => { const i = root.querySelector('.fxk-paul'); if (i) i.src = K.src('paul-pensando'); }, 1100);
}
export const paraPose = () => clearTimeout(timerPose);

/* ---------- feedback visual + sonoro de cada resposta ---------- */
const pulsa = (el, cls) => { if (!el || !el.classList || !el.isConnected) return; el.classList.remove('fb-pop', 'fb-shake'); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList && el.classList.remove(cls), 700); };
let ultimoSelo = 0;
/** Acertou: estrelinhas, selo, Paul feliz e o som (combo a partir de 3 seguidas; o jingle some se um áudio de exemplo estiver tocando). */
export function acertou(root, el, seq) {
  pulsa(el, 'fb-pop'); try { if (el && el.isConnected && !reduced()) faiscas(el); } catch { /* sem faíscas */ }
  pose(root, 'acerto');
  if (seq >= 3) K.combo(root, seq);
  else { K.som('acerto'); const t = performance.now(); if (t - ultimoSelo > 300) { ultimoSelo = t; K.selo(root, 'acerto', { ms: 520, alt: 'certo!' }); } }
}
export function errou(root, el) {
  pulsa(el, 'fb-shake'); pose(root, 'erro'); K.som('erro');
  const t = performance.now(); if (t - ultimoSelo > 300) { ultimoSelo = t; K.selo(root, 'erro', { ms: 520, alt: 'ainda não' }); }
}

/* ---------- moldura: cabeçalho + conversa do Paul + painel creme + rodapé ---------- */
/** Troca `root.replaceChildren` por uma versão que, com a moldura ligada (`ctx.ativo()`), distribui os filhos na oficina.
 *  Os efeitos do kit (.kit-fx, .kit-voz) sobrevivem à troca de tela. Com a moldura desligada (mapa e treino) não muda nada. */
export function moldura(root, ctx) {
  const base = root.replaceChildren.bind(root);
  root.replaceChildren = (...els) => {
    const fx = [...root.children].filter((c) => c.classList && (c.classList.contains('kit-fx') || c.classList.contains('kit-voz')));
    if (!ctx.ativo()) { fx.forEach((e) => e.remove()); return base(...els); }
    const tem = (e, c) => e && e.classList && e.classList.contains(c);
    const lista = els.flat(Infinity).filter(Boolean);
    const cab = lista.filter((e) => tem(e, 'tr-fasehead')); const tempo = lista.filter((e) => tem(e, 'fx-tempo'));
    const fala = lista.filter((e) => tem(e, 'fx-q') || tem(e, 'fxk-sub'));
    const resto = lista.filter((e) => !cab.includes(e) && !tempo.includes(e) && !fala.includes(e));
    const n = ctx.fase();
    base(...cab, ...tempo,
      fala.length ? h('div', { class: 'fxk-fala' }, K.peca('paul-pensando', 'fxk-paul', ''), h('div', { class: 'fxk-fala-t' }, ...fala)) : null,
      resto.length ? h('section', { class: 'kit-panel fxk-mesa' }, ...resto) : null,
      h('div', { class: 'kit-foot fxk-foot' }, h('span', {}, 'oficina das figuras'), h('span', {}, n ? `fase ${n}` : 'treino')),
      ...fx);
  };
}
