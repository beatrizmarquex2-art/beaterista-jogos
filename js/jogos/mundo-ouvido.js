// Mundo do Ouvido: a porta de entrada dos jogos de ouvido (Aulinha, 3ª ou 5ª?, Que acorde é?, Maior ou menor?). É só uma tela com links: cada jogo continua com a sua rota
// (#/jogos/<id>), as suas fases e o seu progresso. Liberado pros alunos.
// 2.0 (30/nov/2026): cartões compactos com ícone, progresso de verdade (fases com ★ e estrelas, lidos do mesmo lugar do mapa) e botão abrir/continuar.
import { h } from '../util.js';
import { getGame } from './base.js';
import { corSrc } from '../paul-cor.js';
import { NIVEIS, FASES_POR_NIVEL } from './ouvido-logic.js';
import { aulaVista } from './ouvido-mundo.js';

const IMG = (n) => `assets/mundo-ouvido/${n}.webp`;
/** [id do jogo, nome, o que é, ícone]: na ordem em que a pessoa deve passar (a aulinha primeiro). */
export const ITENS = [
  ['aula-ouvido', 'Aulinha: ouvido e escalas', 'comece por aqui · graus, 3ª e 5ª, acordes, maior x menor e escalas', 'icon_headphones'],
  ['terca', '3ª ou 5ª?', '12 fases fácil + 12 difícil · ouça e diga o grau', 'icon_interval'],
  ['acorde-ouvido', 'Que acorde é?', '12 fases fácil + 12 difícil · descubra o acorde', 'icon_chord'],
  ['maior-menor', 'Maior ou menor?', '12 fases fácil + 12 difícil · ouça e diga maior ou menor', 'icon_major_minor'],
];

/** Progresso real de um jogo: fases com pelo menos 1 ★ e estrelas ganhas (as mesmas chaves que o mapa grava). null = nada jogado ainda. */
export function progressoDe(id) {
  let est = {}; try { est = getGame(id).est || {}; } catch { /* sem armazenamento */ }
  const total = NIVEIS.length * FASES_POR_NIVEL; let fases = 0; let estrelas = 0;
  for (const nv of NIVEIS) for (let n = 1; n <= FASES_POR_NIVEL; n++) { const e = Number(est[`${nv.id}:${n}`]) || 0; if (e >= 1) fases++; estrelas += Math.min(3, e); }
  return { fases, total, estrelas, max: total * 3 };
}

export function mount(host) {
  const itens = ITENS.map(([id, nome, sub, ic], i) => {
    let pronto = ''; let rotulo = 'abrir'; let progresso = null;
    if (id === 'aula-ouvido') { const v = aulaVista(); pronto = v ? 'você já viu a aulinha' : 'recomendada pra começar'; rotulo = v ? 'rever' : 'abrir'; }
    else { const p = progressoDe(id); progresso = p; pronto = p.fases ? `${p.fases} de ${p.total} fases · ${p.estrelas} ★` : 'nenhuma fase ainda'; rotulo = p.fases ? 'continuar' : 'abrir'; }
    return h('li', {},
      h('a', { class: `mo-item ov-item${i === 0 ? ' ini' : ''}`, href: `#/jogos/${id}`, 'data-jogo': id, 'aria-label': `${nome}. ${pronto}. ${rotulo}` },
        h('span', { class: 'mo-n', 'aria-hidden': 'true' }, String(i + 1)),
        h('img', { class: 'ov-item-ic', src: IMG(ic), alt: '', width: 56, height: 56, decoding: 'async', draggable: 'false' }),
        h('span', { class: 'mo-tx' }, h('b', {}, nome), h('small', {}, sub),
          h('span', { class: 'ov-item-prog' }, progresso ? h('i', { class: 'ov-barrinha', 'aria-hidden': 'true' }, h('u', { style: `width:${Math.round((100 * progresso.fases) / progresso.total)}%` })) : null, h('em', {}, pronto))),
        h('span', { class: 'ov-go', 'aria-hidden': 'true' }, rotulo, h('i', {}, '›'))));
  });
  host.append(h('div', { class: 'mo ov-menu' },
    h('div', { class: 'mo-hero ov-hero' },
      h('div', { class: 'ov-hero-tx' }, h('h1', { class: 'ov-h1' }, 'Mundo do ', h('span', {}, 'Ouvido')), h('p', {}, 'treine seu ouvido musical com o Paul!')),
      h('img', { class: 'mo-art ov-hero-paul', src: corSrc('ouvindo'), alt: '', width: 104, height: 104, decoding: 'async', draggable: 'false' })),
    h('ol', { class: 'mo-lista ov-lista' }, ...itens),
    h('img', { class: 'ov-deco', src: IMG('audio_wave'), alt: '', 'aria-hidden': 'true', draggable: 'false' })));
  return { destroy() {}, restart() { location.hash = '#/jogos/mundo-ouvido'; } };
}
