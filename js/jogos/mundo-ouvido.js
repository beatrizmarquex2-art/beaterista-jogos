// Mundo do Ouvido: a porta de entrada dos jogos de ouvido (Aulinha, 3ª ou 5ª?, Que acorde é?, Maior ou menor?). É só uma tela com links: cada jogo continua com a sua rota
// (#/jogos/<id>), as suas fases e o seu progresso. Liberado pros alunos.
import { h } from '../util.js';

/** [id do jogo, nome, o que é]: na ordem em que a pessoa deve passar (a aulinha primeiro). */
export const ITENS = [
  ['aula-ouvido', 'Aulinha: ouvido e escalas', 'comece por aqui · graus, 3ª e 5ª, acordes, maior x menor e escalas'],
  ['terca', '3ª ou 5ª?', '12 fases fácil + 12 difícil · ouça e diga o grau'],
  ['acorde-ouvido', 'Que acorde é?', '12 fases fácil + 12 difícil · descubra o acorde'],
  ['maior-menor', 'Maior ou menor?', '12 fases fácil + 12 difícil · alegre ou triste?'],
];

export function mount(host) {
  host.append(h('div', { class: 'mo' },
    h('div', { class: 'mo-hero' },
      h('img', { class: 'mo-art', src: 'assets/jogos/cartoes/mundo_do_ouvido.webp', alt: 'Mundo do Ouvido', width: 120, height: 120, decoding: 'async', draggable: 'false' }),
      h('p', {}, 'treine o ouvido com o Paul: graus, acordes e maior ou menor. comece pela aulinha e vá subindo.')),
    h('ol', { class: 'mo-lista' }, ...ITENS.map(([id, nome, sub], i) => h('li', {},
      h('a', { class: `mo-item${i === 0 ? ' ini' : ''}`, href: `#/jogos/${id}`, 'data-jogo': id },
        h('span', { class: 'mo-n', 'aria-hidden': 'true' }, String(i + 1)),
        h('span', { class: 'mo-tx' }, h('b', {}, nome), h('small', {}, sub)),
        h('i', { class: 'mo-go', 'aria-hidden': 'true' }, '›')))))));
  return { destroy() {}, restart() { location.hash = '#/jogos/mundo-ouvido'; } };
}
