// Tela do caça-palavras: arraste pelas letras, ou toque na primeira e depois na última.
import { h } from '../util.js';
import { festa } from './jogo-base.js';
import { GRADE, PALAVRAS, linha, achou } from './caca-logic.js';

export function abrirCaca({ aoVencer = () => {} } = {}) {
  const feitas = new Set(); let inicio = null, sel = [], arrastou = false;
  const casas = GRADE.map((l, r) => [...l].map((ch, c) => h('span', { class: `cp-l${(r + c) % 2 ? ' alt' : ''}`, 'data-r': r, 'data-c': c }, ch)));
  const grade = h('div', { class: 'cp-grade' }, ...casas.flat());
  const chips = PALAVRAS.map(([k, nome]) => h('span', { class: 'cp-chip', 'data-k': k }, nome));
  const aviso = h('p', { class: 'cp-aviso', role: 'status' }, 'arraste o dedo pelas letras');
  const pinta = () => { casas.flat().forEach((e) => e.classList.remove('sel')); sel.forEach(([r, c]) => casas[r][c].classList.add('sel')); };
  const casaEm = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cp-l'); return el && grade.contains(el) ? [+el.dataset.r, +el.dataset.c] : null; };
  const confere = () => {
    const k = achou(sel);
    if (k && !feitas.has(k)) {
      const cor = feitas.size % 5; feitas.add(k); sel.forEach(([r, c]) => casas[r][c].classList.add('ok', `c${cor}`));
      chips.find((x) => x.dataset.k === k).classList.add('ok', `c${cor}`);
      aviso.textContent = feitas.size === PALAVRAS.length ? 'você achou todas!' : `${feitas.size} de ${PALAVRAS.length}`;
      if (feitas.size === PALAVRAS.length) { el.classList.add('venceu'); aoVencer(); setTimeout(() => festa(el, 'você achou as 5 palavras.'), 700); }
    }
    sel = []; inicio = null; pinta();
  };
  grade.addEventListener('pointerdown', (e) => { const p = casaEm(e); if (!p) return; e.preventDefault(); grade.setPointerCapture(e.pointerId); arrastou = false; if (inicio && sel.length === 1) { sel = linha(inicio, p); pinta(); confere(); return; } inicio = p; sel = [p]; pinta(); });
  grade.addEventListener('pointermove', (e) => { if (!inicio || !e.buttons) return; const p = casaEm(e); if (!p) return; sel = linha(inicio, p); if (sel.length > 1) arrastou = true; pinta(); });
  grade.addEventListener('pointerup', () => { if (arrastou) confere(); });
  const el = h('div', { class: 'cp', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'caça-palavras de ano novo' },
    h('div', { class: 'cp-dentro' },
      h('button', { type: 'button', class: 'cp-x', 'aria-label': 'fechar', onclick: () => el.remove() }, '×'),
      h('img', { class: 'cp-topo', src: 'assets/eventos/caca-topo.webp', alt: 'Beaterista, evento de ano novo: caça-palavras' }),
      grade,
      h('div', { class: 'cp-lista' }, h('b', {}, 'encontre as palavras:'), h('div', {}, ...chips), aviso)));
  document.body.append(el);
  addEventListener('hashchange', () => el.remove(), { once: true });
  return el;
}
