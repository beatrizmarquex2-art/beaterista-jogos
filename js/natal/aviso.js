// Aviso do Evento de Natal na abertura do Play: antes de começar mostra "começará dia 25/12 às 09:00"; depois que começa, "já começou!" com botão pra jogar.
// Aparece uma vez por aparelho em cada fase (antes / já começou) e some quando o evento termina.
import { h } from '../util.js';
import * as N from './logic.js';
import * as D from '../figurinhas/dono.js';
import { CARTAS } from './dados.js';

const A = 'assets/natal-evento/avisos/';
const agora = () => { try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.__natalAgora) return Number(window.__natalAgora); } catch { /* relógio real */ } return Date.now(); };
const CARTAZ = {
  antes: { img: `${A}comecara.webp`, alt: 'Evento de Natal começará dia 25/12 às 09:00. Ganhe 4 figurinhas exclusivas, 50 estrelas e o Jornal Robôterista.', ok: 'ENTENDI' },
  aberto: { img: `${A}ja-comecou.webp`, alt: 'Evento de Natal já começou! Jogue para resgatar 4 figurinhas exclusivas, 50 estrelas e o Jornal Robôterista de Natal.', ok: 'JOGAR AGORA' },
};

/** Telas que não podem ficar por baixo do aviso: boas-vindas de quem chegou agora e o tutorial. */
const ocupado = () => !!document.querySelector('.bv-ir, .tut-balao, .nev-av');
/** Chamado na abertura do app: espera a boas-vindas e o tutorial acabarem (até ~2 min) e só então mostra o aviso. */
export function avisoNatalQuandoPuder() {
  let tent = 0;
  const tenta = () => { if (++tent > 80) return; if (ocupado()) { setTimeout(tenta, 1500); return; } avisoNatal(); };
  setTimeout(tenta, 1800);
}

export function avisoNatal({ forcar = false } = {}) {
  const j = N.janela(agora()); if (j === 'encerrado' || agora() >= Date.parse('2026-12-31T00:00:00-03:00')) return null; // dia 31 o aviso é o do Ano Novo
  const chave = j === 'aberto' ? 'bt-natal-aviso-moldura' : `bt-natal-aviso-${j}`; // a última chamada aparece uma vez pra todo mundo
  if (!forcar && j === 'aberto') { try { if (N.concluido(D.albumDados())) return null; } catch { /* sem álbum: mostra */ } }
  if (!forcar) {
    try { if (localStorage.getItem(chave)) return null; } catch { /* sem armazenamento: mostra */ }
    if (/#\/natal/.test(location.hash)) return null;
  }
  if (document.querySelector('.nev-av')) return null;
  if (!document.querySelector('link[data-natal]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/natal.css'; l.dataset.natal = '1'; document.head.append(l); }
  const c = CARTAZ[j]; const anterior = document.activeElement;
  const marca = () => { try { localStorage.setItem(chave, '1'); } catch { /* ok */ } };
  const fechar = () => { marca(); fundo.remove(); document.removeEventListener('keydown', tecla); window.removeEventListener('hashchange', mudou); if (anterior && anterior.focus) try { anterior.focus({ preventScroll: true }); } catch { /* ok */ } };
  const mudou = () => { if (/#\/natal/.test(location.hash)) fechar(); }; // se a pessoa abriu o evento por outro caminho, o aviso sai
  const tecla = (e) => { if (e.key === 'Escape') fechar(); };
  const principal = h('button', { type: 'button', class: 'nev-btn vermelho', onclick: () => { fechar(); if (j === 'aberto') location.hash = '#/natal'; } }, j === 'aberto' ? 'JOGAR PRA GANHAR' : c.ok);
  const cartaz = j === 'antes' ? h('img', { src: c.img, alt: c.alt, decoding: 'async' }) : h('div', { class: 'nev-ultima' },
    h('small', {}, 'evento de natal'), h('h2', {}, 'não perca suas figurinhas'), h('p', {}, 'jogue o evento: as 4 + a moldura'),
    h('div', { class: 'nev-leque' }, ...CARTAS.map((k) => h('img', { src: k.img, alt: k.nome, decoding: 'async' }))),
    h('img', { class: 'nev-mold', src: 'assets/aluno/molduras/natal.webp', alt: 'moldura de Natal', decoding: 'async' }));
  const fundo = h('div', { class: 'nev-av bmr', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Aviso do Evento de Natal' },
    h('div', { class: 'nev-av-in' }, cartaz,
      h('div', { class: 'nev-av-bt' }, principal, j === 'aberto' ? h('button', { type: 'button', class: 'nev-btn ghost', onclick: fechar }, 'JÁ FIZ OU NÃO QUERO') : null)));
  fundo.addEventListener('click', (e) => { if (e.target === fundo) fechar(); });
  document.addEventListener('keydown', tecla); window.addEventListener('hashchange', mudou); document.body.append(fundo); principal.focus({ preventScroll: true });
  return fechar;
}
