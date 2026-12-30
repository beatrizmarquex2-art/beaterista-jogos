// Placar de fim de jogo (desenho aprovado pela Bea em 14/nov/2026): cartão azul com borda amarela, o Paul colorido em cima,
// quadros com os números e um botão amarelo grande. Vale pra todos os jogos de mesa.
// placar({ classe, estado: 'win'|'lose'|'tie', pose, titulo, sub, quadros: [{ n, l, win }], estrelas, extra: [nós], acoes: [nós] })
import { h } from '../util.js';
import { POSES, corSrc } from '../paul-cor.js';
import { botaoPostar, beneficiosDe } from '../conquista.js';
import * as PS from '../premio-share.js';

/** Primeira pose da lista que existe no app (as novas entram sozinhas quando chegarem em `POSES`). */
export const poseDisponivel = (...nomes) => nomes.find((n) => POSES.includes(n)) || 'ouvindo';

export function placar({ classe = '', estado = '', pose = 'ouvindo', titulo = '', sub = '', quadros = [], estrelas = '', extra = [], acoes = [], jogo = '' } = {}) {
  // vitória: Paul comemorando com confete; derrota: Paul pensativo ("e agora?"); empate e o resto seguem a pose do jogo
  const poseFinal = estado === 'win' ? poseDisponivel('festa', pose) : estado === 'lose' ? poseDisponivel('duvida', pose) : pose;
  const img = h('img', { class: 'pl-paul', src: corSrc(poseFinal), alt: '', 'aria-hidden': 'true', draggable: 'false' });
  img.onerror = () => { img.onerror = null; img.style.visibility = 'hidden'; };
  const qs = quadros.filter(Boolean);
  const btns = acoes.filter(Boolean);
  // compartilhar o placar (imagem com logo e link): em qualquer resultado, se a pessoa quiser. O nome do jogo vem de `jogo` ou da faixa de título da moldura.
  btns.push(botaoPostar(() => { const el = document.querySelector('.jg-title'); const nome = jogo || (el && el.textContent) || 'jogos da Beaterista'; return { selo: estado === 'win' ? 'ganhei no' : 'joguei', titulo: nome, sub: titulo, numeros: qs.map((q) => ({ n: q.n, l: q.l })), beneficios: beneficiosDe(nome), pose }; }));
  return h('div', { class: `pl-card ${estado} ${classe}`.trim(), role: 'status' }, ...[img,
    h('h3', { class: 'hand' }, titulo),
    sub ? h('p', { class: 'pl-sub' }, sub) : null,
    qs.length ? h('div', { class: 'pl-q' }, ...qs.map((q) => h('div', { class: q.win ? 'w' : '' }, h('b', { class: String(q.n).length > 3 ? 'm' : '' }, String(q.n)), h('small', {}, q.l)))) : null,
    estrelas ? h('p', { class: 'pl-st' }, estrelas) : null,
    ...extra.filter(Boolean),
    btns.length ? h('div', { class: 'jg-actions pl-act' }, ...btns) : null, PS.chamada()].filter(Boolean));
}
