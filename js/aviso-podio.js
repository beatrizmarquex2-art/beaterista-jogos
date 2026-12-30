// Aviso "A Hora do Pódio": aparece uma vez em cada aparelho, só pra quem tem código de aluno.
import { h } from './util.js';
import { sheet } from './ui.js';
import * as CODE from './codigo.js';
import { PODIO_DE } from './molduras.js';
const KEY = 'bt-aviso-podio';
export function talvez() {
  if (Date.now() < PODIO_DE) return false;
  try { if (!CODE.saved() || localStorage.getItem(KEY)) return false; localStorage.setItem(KEY, '1'); } catch { return false; }
  sheet('A Hora do Pódio', (close) => h('div', { class: 'sheet-body rk-aviso' },
    h('img', { src: 'assets/ranking/aviso-podio.webp', width: 1080, height: 1920, alt: 'Toda sexta às 18h: o top 1, 2 e 3 da semana usa a moldura de ouro, prata ou bronze. Valem roleta: estrelas da semana, Eco, Rush e dias em sequência. No hall da fama, os maiores de sempre.' }),
    h('button', { type: 'button', class: 'btn primary wide', onclick: () => { close(); location.hash = '#/ranking'; } }, 'ver o ranking')));
  return true;
}
