// Jogo da memória de Ano Novo (fichas da Bea): 6 pares, sem relógio.
import { h } from '../util.js';
import { tela, cabeca, festa, vibra } from './jogo-base.js';

export const FICHAS = ['baquetas', 'bateria', 'globo', 'estrela', 'teclado', '2027'];
export const embaralha = (l, sorte = Math.random) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(sorte() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function abrirMemoria({ aoVencer = () => {}, sorte = Math.random } = {}) {
  let aberta = null, travado = false, pares = 0, jogadas = 0;
  const placar = h('p', { class: 'cp-aviso', role: 'status' }, 'ache os 6 pares');
  const cartas = embaralha([...FICHAS, ...FICHAS], sorte).map((k, i) => {
    const b = h('button', { type: 'button', class: 'mm-c', 'data-k': k, 'aria-label': `carta ${i + 1}, virada` },
      h('span', { class: 'mm-verso', 'aria-hidden': 'true' }, h('i', {}, '♫')), h('img', { class: 'mm-face', src: `assets/eventos/ficha-${k}.webp`, alt: '' }));
    b.onclick = () => vira(b);
    return b;
  });
  function vira(b) {
    if (travado || b.classList.contains('on')) return;
    b.classList.add('on'); b.setAttribute('aria-label', b.dataset.k);
    if (!aberta) { aberta = b; return; }
    const a = aberta; aberta = null; jogadas++;
    if (a.dataset.k === b.dataset.k) {
      pares++; vibra(30); [a, b].forEach((x) => x.classList.add('ok'));
      placar.textContent = `${pares} de 6 pares · ${jogadas} jogadas`;
      if (pares === FICHAS.length) { aoVencer(); setTimeout(() => festa(el, `6 pares em ${jogadas} jogadas.`), 700); }
      return;
    }
    travado = true; placar.textContent = `${pares} de 6 pares · ${jogadas} jogadas`;
    setTimeout(() => { [a, b].forEach((x, i) => { x.classList.remove('on'); x.setAttribute('aria-label', 'carta virada'); }); travado = false; }, 850);
  }
  const el = tela({ rotulo: 'jogo da memória de ano novo', topo: cabeca('memória', 'vire duas cartas e ache os pares!'), corpo: h('div', {}, h('div', { class: 'mm-grade' }, ...cartas), placar) });
  return el;
}
