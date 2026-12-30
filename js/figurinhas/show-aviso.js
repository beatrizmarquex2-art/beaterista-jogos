// Baú do Show Beaterista (filmes 2026): ao entrar (a partir das 19h30 de 7/dez) o aluno com código recebe um baú; ao abrir, ganha as 4 lendárias exclusivas (aba Lendárias).
import { h } from '../util.js';
import { sheet } from '../ui.js';
import * as CODE from '../codigo.js';
import { SHOW_LENDARIAS, aberto, marcarAberto, deveAvisar, faltaMs } from './show-lendarias.js';

const emTelaPrincipal = () => /^#\/?(jogos|inicio|estudos|tocar|album|lojinha|perfil|palco)?\/?$/.test(location.hash || '') && !document.querySelector('.sheet-back, .pf, .sf-fundo, .login, .al-entry, .ev-aviso'); // .sf-fundo = aviso do Show de filmes; espera ele fechar

/** Abre a janela do baú (fechado → revela as 4 lendárias). Usada no aviso ao entrar e no botão da aba Lendárias. */
export function mostrar() {
  sheet('baú do Show Beaterista', (close) => {
    const box = h('div', { class: 'sh-av' });
    const fechado = () => {
      box.replaceChildren(
        h('div', { class: 'sh-bau', 'aria-hidden': 'true' }, h('img', { src: 'assets/figurinhas/presente-vermelho.svg', alt: '', width: 120, height: 120, draggable: 'false' })),
        h('h2', {}, 'um baú do Show Beaterista chegou!'),
        h('p', { class: 'muted' }, 'presente do show de filmes 2026: 4 figurinhas lendárias exclusivas, só pra quem é aluno.'),
        h('button', { type: 'button', class: 'btn primary wide', onclick: abrir }, 'abrir o baú'),
        h('button', { type: 'button', class: 'btn wide', onclick: close }, 'depois'));
    };
    const abrir = () => {
      marcarAberto(); try { window.dispatchEvent(new Event('bt-show-lend')); } catch { /* ok */ }
      box.replaceChildren(
        h('h2', {}, '⚡ 4 lendárias exclusivas!'),
        h('p', { class: 'muted' }, 'elas já estão na sua aba Lendárias.'),
        h('div', { class: 'sh-av-grid' }, ...SHOW_LENDARIAS.map((c, i) => h('img', { src: c.img, alt: c.nome, draggable: 'false', style: `animation-delay:${(i * 0.18).toFixed(2)}s` }))),
        h('button', { type: 'button', class: 'btn primary wide', onclick: () => { close(); location.hash = `#/album/${encodeURIComponent('Lendárias')}`; } }, 'ver na aba Lendárias'),
        h('button', { type: 'button', class: 'btn wide', onclick: close }, 'fechar'));
    };
    if (aberto()) abrir(); else fechado();
    return box;
  });
}

/** Chamado depois de entrar. Antes das 19h30 agenda o baú pra hora certa (se o app estiver aberto). */
export function iniciar() {
  const tenta = () => {
    if (!CODE.saved() || aberto()) return;
    if (!deveAvisar(true, false)) return;
    if (!emTelaPrincipal()) { setTimeout(tenta, 8000); return; } // não atrapalha jogo, aula ou outro aviso
    mostrar();
  };
  const falta = faltaMs();
  if (falta > 0) { if (falta < 6 * 3600 * 1000) setTimeout(tenta, falta + 1500); } else setTimeout(tenta, 2500); // dá tempo do aviso do Show de filmes abrir primeiro
}
