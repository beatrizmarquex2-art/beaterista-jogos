// Aba EVENTOS do Início e aviso de entrada (virada dourada). Regras em ./logic.js. Só quem tem acesso completo ganha cartas.
import { h } from '../util.js';
import * as store from '../store.js';
import * as D from '../figurinhas/dono.js';
import * as AL from '../figurinhas/album-logic.js';
import * as NL from '../natal/logic.js';
import { pago } from '../tocar-plano.js';
import * as MOLD from '../molduras.js';
import * as E from './logic.js';

const agora = () => { try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.__eventoAgora) return Number(window.__eventoAgora); } catch { /* relógio real */ } return Date.now(); };
const estado = () => ({ ...AL.emptyState(), ...D.albumDados() });
const KEY = 'bt-evento-anonovo-nao'; // "não quero os prêmios" / "não ver mais"
const calado = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };
const calar = (v) => { try { if (v) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* sem armazenamento */ } };
let adiado = false; // "concluir depois": volta quando o app for aberto de novo

// Modo teste (só neste aparelho): 5 toques no cartão "Ano Novo · em breve". Joga antes do dia 31 sem ganhar nada de verdade.
const CHAVE_TESTE = 'bt-virada-teste';
const ler = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
export const emTeste = () => agora() < E.AVISO_DE && ler(CHAVE_TESTE) !== null;
const testeEstado = () => { try { return JSON.parse(ler(CHAVE_TESTE)) || {}; } catch { return {}; } };
const gravarTeste = (s) => { try { s ? localStorage.setItem(CHAVE_TESTE, JSON.stringify(s)) : localStorage.removeItem(CHAVE_TESTE); } catch { /* sem armazenamento */ } };

/** Grava o jogo vencido no álbum. Devolve o estado e se o evento acabou de ser completado. */
export async function vencer(jogo) {
  if (emTeste()) {
    const a = testeEstado(); const d = E.atualizar(a, { agora: E.AVISO_DE, jogo, pago: true }); gravarTeste(d);
    return { s: d, premio: !E.completo(a) && E.completo(d) };
  }
  const antes = estado(); const depois = E.atualizar(antes, { agora: agora(), jogo, pago: pago() });
  if (depois === antes) return { s: antes, premio: false };
  await store.upsert('figurinhas', D.albumId(), depois);
  return { s: depois, premio: !E.completo(antes) && E.completo(depois) };
}
const darMoldura = (s) => { if (!emTeste() && E.completo(s)) MOLD.dar('anonovo'); };
/** Chamada ao abrir o Início: entrega a moldura se o evento foi completado em outro aparelho. */
export async function conferir() { darMoldura(estado()); }

const JOGOS = {
  caca: { nome: 'caça-palavras', img: 'caca-topo', abre: async (o) => (await import('./caca.js')).abrirCaca(o) },
  ligue: { nome: 'ligue os instrumentos', img: 'ligue1-topo', abre: async (o) => (await import('./ligue.js')).abrirLigue(o) },
  clave: { nome: 'qual é a clave?', img: 'clave-topo', abre: async (o) => (await import('./clave.js')).abrirClave(o) },
  labirinto: { nome: 'labirinto do paul', img: 'lab-topo', abre: async (o) => (await import('./labirinto.js')).abrirLabirinto(o) },
  memoria: { nome: 'jogo da memória', img: 'ficha-2027', abre: async (o) => (await import('./memoria.js')).abrirMemoria(o) },
  fogos: { nome: 'estoure os fogos', img: 'nota-colcheia', abre: async (o) => (await import('./fogos.js')).abrirFogos(o) },
};
const premios = (s) => h('div', { class: 'ev-premios' }, leque(s),
  h('img', { class: `ev-mold${E.completo(s) ? '' : ' ev-trancada'}`, src: 'assets/aluno/molduras/anonovo.webp', alt: 'moldura Virada 2027' }));
function premio(s) {
  const fundo = h('div', { class: 'ev-aviso ev-ganhou', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'prêmios do ano novo' },
    h('div', { class: 'ev-caixa' }, h('small', {}, 'evento completo'), h('h2', {}, 'Feliz 2027!'),
      h('p', {}, 'você ganhou 4 figurinhas e a moldura Virada 2027'), premios(s),
      emTeste() ? null : h('button', { type: 'button', class: 'ev-ouro', onclick: () => { MOLD.escolher('anonovo'); fundo.remove(); } }, 'usar a moldura agora'),
      emTeste() ? null : h('a', { class: 'ev-link', href: '#/perfil', onclick: () => fundo.remove() }, 'ver minhas molduras'),
      h('button', { type: 'button', class: emTeste() ? 'ev-ouro' : 'ev-vidro', onclick: () => fundo.remove() }, emTeste() ? 'fechar o teste' : 'guardar prêmios')));
  document.body.append(fundo);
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
      h('p', {}, !pago() ? 'os prêmios de ano novo são de quem tem o passe' : feito ? 'você já completou o evento!' : 'vença os 6 jogos e ganhe 4 figurinhas e a moldura'),
      premios(s),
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
  const joga = (id) => JOGOS[id].abre({ aoVencer: async () => {
    const r = await vencer(id); darMoldura(r.s); desenha(r.s);
    if (r.premio) setTimeout(() => premio(r.s), 1800);
  } });
  const ficha = (s, id, comecou) => {
    const ok = E.jogou(s, id), travado = !emTeste() && (!comecou || !pago());
    return h('button', { type: 'button', class: `ev-jogo j-${id}${ok ? ' ok' : ''}${travado ? ' travado' : ''}`, disabled: travado ? '' : null, onclick: () => joga(id) },
      h('span', { class: 'ev-capa' }, h('img', { src: `assets/eventos/${JOGOS[id].img}.webp`, alt: '' })),
      h('b', {}, JOGOS[id].nome), h('em', {}, ok ? 'vencido' : !travado ? 'jogar' : !comecou ? 'dia 31' : 'com o passe'));
  };
  const desenha = (s) => {
    const t = agora(); const comecou = t >= E.AVISO_DE; const n = E.feitos(s);
    let toques = 0;
    const embreve = () => { const c = banner('anonovo', 'Ano Novo 2027: em breve'); c.addEventListener('click', () => { if (++toques >= 5) { gravarTeste(testeEstado()); desenha(testeEstado()); } }); return c; };
    raiz.replaceChildren(
      !E.PRONTO || (!comecou && !emTeste()) ? embreve() : h('section', { class: 'ev-card' },
        h('div', { class: 'ev-topo' }, h('div', {}, h('small', {}, emTeste() ? 'modo teste · só você' : 'no ar'), h('h2', {}, 'A virada do Paul'), h('p', {}, 'vença os 6 jogos e ganhe tudo')), h('img', { src: 'assets/sazonal/paul-anonovo.webp', alt: '' })),
        premios(s),
        h('div', { class: 'ev-barra', role: 'img', 'aria-label': `${n} de 6 jogos vencidos` }, ...E.JOGOS.map((id, i) => h('i', { class: i < n ? 'on' : '' }))),
        h('p', { class: 'ev-conta' }, E.completo(s) ? 'evento completo' : `${n} de 6 jogos vencidos`),
        h('div', { class: 'ev-jogos' }, ...E.JOGOS.map((id) => ficha(s, id, comecou))),
        emTeste() ? h('button', { type: 'button', class: 'ev-link', onclick: () => { gravarTeste(null); desenha(estado()); } }, 'sair do modo teste') : null,
        !pago() && !emTeste() ? h('a', { class: 'ev-ouro', href: '#/lojinha' }, 'ganhe com o passe') : null,
        calado() && !E.completo(s) ? h('button', { type: 'button', class: 'ev-link', onclick: () => { calar(false); desenha(s); } }, 'quero participar de novo') : null),
      natal(t, s),
      banner('ferias', 'Férias: em breve'), banner('volta', 'Volta às aulas: em breve'));
  };
  const s0 = emTeste() ? testeEstado() : estado(); desenha(s0); darMoldura(s0); // outro aparelho pode ter completado
  return raiz;
}
