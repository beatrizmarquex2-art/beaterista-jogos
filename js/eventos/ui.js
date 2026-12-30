// Aba EVENTOS do Início e aviso de entrada (virada dourada). Regras em ./logic.js. Só quem tem acesso completo ganha cartas.
import { h } from '../util.js';
import { toast } from '../ui.js';
import * as store from '../store.js';
import * as D from '../figurinhas/dono.js';
import * as AL from '../figurinhas/album-logic.js';
import * as ESTRELAS from '../figurinhas/estrelas.js';
import * as P from '../kids/progress.js';
import * as NL from '../natal/logic.js';
import { pago } from '../tocar-plano.js';
import * as E from './logic.js';

const agora = () => { try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.__eventoAgora) return Number(window.__eventoAgora); } catch { /* relógio real */ } return Date.now(); };
const estado = () => ({ ...AL.emptyState(), ...D.albumDados() });
const estrelas = () => { try { const a = P.active(); return a && a.id ? ESTRELAS.estrelasTotais(a.id) : 0; } catch { return 0; } };
const KEY = 'bt-evento-anonovo-nao'; // "não quero os prêmios" / "não ver mais"
const calado = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };
const calar = (v) => { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* sem armazenamento */ } };
let adiado = false; // "concluir depois": volta quando o app for aberto de novo

/** Entrega o que já foi merecido e grava no álbum. */
export async function conferir() {
  const antes = estado(); const depois = E.atualizar(antes, { agora: agora(), estrelas: estrelas(), pago: pago() });
  if (depois === antes) return antes;
  await store.upsert('figurinhas', D.albumId(), depois);
  const n = (E.anoNovo(depois).cards || []).length - (E.anoNovo(antes).cards || []).length;
  if (n > 0) toast(n === 1 ? 'carta de ano novo liberada!' : `${n} cartas de ano novo liberadas!`);
  return depois;
}

const leque = (s) => h('div', { class: 'ev-leque' }, ...E.CARTAS.map((c) => h('img', { class: E.temCarta(s, c.codigo) ? '' : 'ev-trancada', src: c.img, alt: `${c.nome}${E.temCarta(s, c.codigo) ? '' : ', trancada'}` })));

export function aviso(irParaEventos) {
  let tent = 0;
  const tenta = () => {
    if (++tent > 80 || adiado || calado() || !E.podeAvisar(agora()) || document.querySelector('.ev-aviso')) return;
    if (document.querySelector('.bv-ir, .tut-balao, .nev-av, .sheet')) { setTimeout(tenta, 1500); return; } // espera boas-vindas, tutorial e natal
    mostrar(irParaEventos);
  };
  setTimeout(tenta, 900);
}
function mostrar(irParaEventos) {
  if (!/^(#\/inicio)?\/?$/.test(location.hash)) return;
  const s = estado(); const feito = E.completo(s); const fecha = () => fundo.remove();
  const fundo = h('div', { class: 'ev-aviso', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'evento de Ano Novo' },
    h('div', { class: 'ev-caixa' },
      h('img', { class: 'ev-paul', src: 'assets/sazonal/paul-anonovo.webp', alt: '' }),
      h('small', {}, 'evento no ar'), h('h2', {}, 'A virada do Paul'),
      h('p', {}, !pago() ? 'as 4 cartas de ano novo são de quem tem o passe' : feito ? 'você já completou o evento!' : 'passe no evento e ganhe as 4 cartas de ano novo'),
      leque(s),
      !pago() ? h('a', { class: 'ev-ouro', href: '#/lojinha', onclick: fecha }, 'quero o passe')
        : h('button', { type: 'button', class: 'ev-ouro', onclick: () => { if (feito) calar(true); else irParaEventos(); fecha(); } }, feito ? 'concluído · não ver mais' : 'ir pro evento'),
      feito ? null : h('button', { type: 'button', class: 'ev-vidro', onclick: () => { adiado = true; fecha(); } }, 'concluir depois'),
      feito ? null : h('button', { type: 'button', class: 'ev-link', onclick: () => { calar(true); fecha(); } }, 'não quero os prêmios do evento')));
  document.body.append(fundo);
}

const banner = (nome, alt) => h('img', { class: 'ar-banner', src: `assets/area/banner-${nome}.webp`, alt });
/** Natal: completo ou pendente (pedido da Bea, 30/dez: sem o "jogar até 31/12"). */
const natal = (t, s) => {
  if (NL.concluido(s)) return banner('natal-completo', 'Natal: completo');
  return NL.janela(t) === 'aberto' ? h('a', { class: 'ar-banner-a', href: '#/natal' }, banner('natal-pendente', 'Natal: pendente')) : null;
};
/** Conteúdo da aba Eventos. */
export function painel() {
  const raiz = h('div', { class: 'ev-painel' });
  const desenha = (s) => {
    const t = agora(); const comecou = t >= E.AVISO_DE;
    raiz.replaceChildren(
      comecou && E.PRONTO ? null : banner('anonovo', 'Ano Novo 2027: em breve'),
      !E.PRONTO ? null : h('section', { class: 'ev-card' },
        h('div', { class: 'ev-topo' }, h('div', {}, h('small', {}, comecou ? 'no ar' : 'começa dia 31'), h('h2', {}, 'A virada do Paul'), h('p', {}, '4 cartas de ano novo')), h('img', { src: 'assets/sazonal/paul-anonovo.webp', alt: '' })),
        leque(s),
        ...E.CARTAS.map((c) => h('div', { class: 'ev-missao' }, h('span', {}, h('b', {}, c.nome), h('small', {}, c.como)), h('em', {}, E.temCarta(s, c.codigo) ? 'feito' : ''))),
        !pago() ? h('a', { class: 'ev-ouro', href: '#/lojinha' }, 'ganhe com o passe') : E.completo(s) ? h('p', { class: 'ev-ok' }, 'concluído')
          : comecou ? h('a', { class: 'ev-ouro', href: '#/jogos' }, 'ir jogar') : h('p', { class: 'ev-ok' }, 'volte dia 31'),
        calado() && !E.completo(s) ? h('button', { type: 'button', class: 'ev-link', onclick: () => { calar(false); desenha(s); } }, 'quero participar de novo') : null),
      natal(t, s),
      banner('ferias', 'Férias: em breve'), banner('volta', 'Volta às aulas: em breve'));
  };
  desenha(estado()); conferir().then(desenha).catch(() => {});
  return raiz;
}
