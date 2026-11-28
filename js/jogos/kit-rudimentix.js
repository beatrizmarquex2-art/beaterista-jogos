// Rudimentix, kit visual da Bea: só peças de interface e o placar de EXIBIÇÃO. Nenhuma regra, pontuação guardada, estrela ou progresso muda aqui:
// tudo que aparece (pontos, combo, precisão) é calculado das notas que o motor (rudimentos-logic.js) já julgou.
import { h } from '../util.js';
import { peca } from './kit-fx.js';

/** Pesos só de exibição, os mesmos do motor (perfeito = 1, bom = 0,75), em centenas pra ficar legível. Não vão pro banco, ranking nem estrelas. */
export const PTS_PERFEITO = 100; export const PTS_BOM = 75;
/** A cada quantos acertos seguidos o combo ganha o selo grande (o número ao vivo aparece sempre no placar). */
export const COMBO_SELO = 10;

/** Placar ao vivo, puro: lê `res` de cada nota ('perfeito' | 'bom' | 'lado' | 'faltou' | undefined = ainda não julgada). Nada é guardado.
 *  precisão = toques certos / notas já julgadas (no fim das notas é exatamente a % que o motor guarda). */
export function placar(chart) {
  let pontos = 0; let combo = 0; let melhor = 0; let certos = 0; let julgadas = 0; let lado = 0; let faltou = 0; let erros = 0;
  for (const n of chart) {
    if (!n.res) continue; julgadas++;
    if (n.res === 'perfeito' || n.res === 'bom') { certos++; pontos += n.res === 'perfeito' ? PTS_PERFEITO : PTS_BOM; combo++; erros = 0; if (combo > melhor) melhor = combo; }
    else { combo = 0; erros++; if (n.res === 'lado') lado++; else faltou++; }
  }
  return { pontos, combo, melhor, certos, julgadas, lado, faltou, errosSeguidos: erros, precisao: julgadas ? Math.round((certos / julgadas) * 100) : null, total: chart.length };
}
export const fmtPontos = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Faixa PONTOS / COMBO / PRECISÃO. Devolve o elemento e `poe(placar)`, que só mexe no DOM quando o valor muda. */
export function metricas() {
  const v = { pts: h('b', {}, '0'), combo: h('b', {}, '×0'), prec: h('b', {}, '—') };
  const el = h('div', { class: 'kit-metrics rd-metrics', role: 'group', 'aria-label': 'desempenho' }, h('div', {}, h('small', {}, 'pontos'), v.pts), h('div', {}, h('small', {}, 'combo'), v.combo), h('div', {}, h('small', {}, 'precisão'), v.prec));
  let ult = { pts: '0', combo: '×0', prec: '—' };
  const bump = (b) => { b.classList.remove('sobe'); void b.offsetWidth; b.classList.add('sobe'); };
  const poe = (p, animar = true) => {
    const nx = { pts: fmtPontos(p.pontos), combo: `×${p.combo}`, prec: p.precisao == null ? '—' : `${p.precisao}%` };
    if (nx.pts !== ult.pts) { v.pts.textContent = nx.pts; if (animar) bump(v.pts); }
    if (nx.combo !== ult.combo) { v.combo.textContent = nx.combo; v.combo.classList.toggle('quente', p.combo >= 3); if (animar && p.combo > 0) bump(v.combo); }
    if (nx.prec !== ult.prec) { v.prec.textContent = nx.prec; }
    ult = nx;
  };
  return { el, poe, zera: () => poe(placar([]), false) };
}

/** Pad redondo/ilustrado: `caixa` (E) e `pad-estudo` (D, decoração provisória do kit). A área de toque é o botão inteiro, não a imagem. */
export const PAD_IMG = { E: 'caixa', D: 'pad-estudo' };
export const PAD_ROTULO = { E: 'E · caixa', D: 'D · bumbo' };
export function padEl(lado) {
  return h('button', { type: 'button', class: `rd-pad ${lado}`, 'data-side': lado, 'data-inst': lado === 'E' ? 'caixa' : 'bumbo', 'aria-label': `mão ${lado === 'E' ? 'esquerda, caixa' : 'direita, bumbo'} (${lado})`, 'aria-keyshortcuts': lado === 'E' ? 'ArrowLeft F A' : 'ArrowRight J L' },
    h('span', { class: 'rd-drum', 'aria-hidden': 'true' }, peca(PAD_IMG[lado], 'rd-img', '')), h('b', { class: 'rd-letra' }, PAD_ROTULO[lado]));
}
