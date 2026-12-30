// Labirinto do Paul (arte da Bea): arraste o dedo, use as setas na tela ou o teclado.
import { h } from '../util.js';
import { tela, festa, vibra } from './jogo-base.js';
import { N, gerar, anda, rumo } from './labirinto-logic.js';

export function abrirLabirinto({ aoVencer = () => {}, semente = 2027 } = {}) {
  const g = gerar(semente); let pos = [0, 0], fim = false, arrasta = false;
  const C = 40, L = N * C;
  let paredes = `M0 0H${L}V${L}H0Z`;
  g.forEach((l, r) => l.forEach((v, c) => { if (r < N - 1 && !(v & 4)) paredes += `M${c * C} ${(r + 1) * C}h${C}`; if (c < N - 1 && !(v & 2)) paredes += `M${(c + 1) * C} ${r * C}v${C}`; }));
  const meio = ([r, c]) => `${c * C + C / 2} ${r * C + C / 2}`;
  const quadro = h('div', { class: 'lb-quadro' });
  quadro.innerHTML = `<svg viewBox="-5 -5 ${L + 10} ${L + 10}" aria-hidden="true"><path class="lb-rastro" d=""/><path class="lb-paredes" d="${paredes}"/></svg>`;
  const area = h('div', { class: 'lb-area' });
  const paul = h('img', { class: 'lb-paul', src: 'assets/eventos/lab-paul.webp', alt: 'Paul' });
  const presente = h('img', { class: 'lb-fim', src: 'assets/eventos/lab-presente.webp', alt: 'presente' });
  area.append(presente, paul); quadro.append(area);
  const aviso = h('p', { class: 'cp-aviso', role: 'status' }, 'arraste o dedo pelo caminho até o presente');
  let caminho = [pos];
  const poe = (el, [r, c]) => { el.style.left = `${(c * C + C / 2 + 5) / (L + 10) * 100}%`; el.style.top = `${(r * C + C / 2 + 5) / (L + 10) * 100}%`; };
  function vai(p) {
    if (fim || (p[0] === pos[0] && p[1] === pos[1])) return;
    pos = p;
    const i = caminho.findIndex(([r, c]) => r === p[0] && c === p[1]); // voltou? apaga o rastro
    if (i >= 0) caminho.length = i + 1; else caminho.push(p);
    quadro.querySelector('.lb-rastro').setAttribute('d', `M${caminho.map(meio).join('L')}`); poe(paul, pos);
    if (pos[0] === N - 1 && pos[1] === N - 1) { fim = true; vibra(60); aviso.textContent = 'o paul achou o presente!'; aoVencer(); setTimeout(() => festa(el, 'o paul achou o presente de ano novo.'), 450); }
  }
  const casaEm = (e) => { const b = area.getBoundingClientRect(); const f = (v) => Math.max(0, Math.min(N - 1, Math.floor((v * (L + 10) - 5) / C))); return [f((e.clientY - b.y) / b.height), f((e.clientX - b.x) / b.width)]; };
  area.addEventListener('pointerdown', (e) => { e.preventDefault(); arrasta = true; area.setPointerCapture(e.pointerId); });
  area.addEventListener('pointermove', (e) => { if (arrasta) rumo(g, pos, casaEm(e)).forEach(vai); });
  area.addEventListener('pointerup', () => { arrasta = false; });
  const seta = (d, rot, nome) => h('button', { type: 'button', class: `lb-seta ${d}`, 'aria-label': nome, onclick: () => vai(anda(g, pos, d)) }, h('i', { style: `rotate:${rot}deg` }));
  const setas = h('div', { class: 'lb-setas' }, seta('c', 0, 'cima'), seta('e', -90, 'esquerda'), seta('b', 180, 'baixo'), seta('d', 90, 'direita'));
  const el = tela({ rotulo: 'labirinto: ajude o Paul a achar o presente de ano novo', topo: 'assets/eventos/lab-topo.webp', corpo: h('div', {}, quadro, aviso, setas) });
  const teclas = { ArrowUp: 'c', ArrowDown: 'b', ArrowLeft: 'e', ArrowRight: 'd' };
  const tecla = (e) => { if (!el.isConnected) return removeEventListener('keydown', tecla); const d = teclas[e.key]; if (d) { e.preventDefault(); vai(anda(g, pos, d)); } };
  addEventListener('keydown', tecla);
  poe(paul, pos); poe(presente, [N - 1, N - 1]);
  return el;
}
