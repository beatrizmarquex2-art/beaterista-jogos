// Central de Participação do Beaterista Play: porta com 4 cartões (pesquisa, depoimento, pedidos, artistas) + o Giro Especial.
// Rotas: #/participa · #/participa/pesquisa · /depoimento · /pedidos · /artistas · /giro[/<id>]
import { h } from '../util.js';
import { casca, cartao, cartaoMenu, img, semCodigo, temCodigo, aviso, botao } from './ui.js';
import * as API from './api.js';
import { sincronizar } from './album.js';

export const TELAS = { pesquisa: () => import('./pesquisa.js'), depoimento: () => import('./depoimento.js'), pedidos: () => import('./pedidos.js'), artistas: () => import('./artistas.js'), giro: () => import('./giro.js') };

/** Abre a tela pedida (ou o menu). Devolve uma função de limpeza. */
export function mount(host, parts = []) {
  let vivo = true; let limpa = null; const [tela, ...resto] = parts;
  host.replaceChildren(); host.classList.add('cp-host');
  if (!temCodigo()) { host.append(semCodigo()); return () => { host.classList.remove('cp-host'); }; }
  if (tela && TELAS[tela]) {
    const box = h('div', {}, aviso('abrindo…')); host.append(box);
    TELAS[tela]().then((m) => { if (!vivo) return; box.replaceChildren(); limpa = m.mount(box, resto) || null; }).catch(() => { if (vivo) box.replaceChildren(aviso('não consegui abrir essa tela agora. tente de novo.', 'erro')); });
  } else limpa = menu(host);
  return () => { vivo = false; host.classList.remove('cp-host'); try { limpa && limpa(); } catch { /* ok */ } };
}

function menu(host) {
  const giroBox = h('div', { class: 'cp-giro-aviso', hidden: true });
  const lista = h('nav', { class: 'cp-lista', 'aria-label': 'Central de Participação' },
    cartaoMenu('#/participa/pesquisa', 'ico-pesquisa', 'Pesquisa de Satisfação', 'Conte como está sendo sua experiência no Play!'),
    cartaoMenu('#/participa/depoimento', 'ico-experiencia', 'Conte sua Experiência', 'Envie seu depoimento e inspire outros músicos!'),
    cartaoMenu('#/participa/pedidos', 'ico-pedidos', 'Pedidos de Atualização', 'Sugira melhorias, novos jogos, fases e conteúdos!'),
    cartaoMenu('#/participa/artistas', 'ico-artistas', 'Bandas e Artistas', 'Indique quem você quer ver nos jogos do Beaterista Play!'));
  host.append(casca(null, '#/lojinha',
    h('div', { class: 'cp-cab' }, h('img', { src: 'assets/participacao/cabecalho-central.webp', alt: 'Central de Participação do Beaterista Play, com o Paul e a Billie', decoding: 'async', width: 1064, height: 552 })),
    giroBox, lista,
    h('p', { class: 'cp-peq cp-privado' }, 'seu nome e seu código nunca aparecem pra outras pessoas.')));
  let vivo = true;
  API.girosPendentes().then(async (r) => {
    if (!vivo || !r.ok || !r.giros || !r.giros.length) return;
    giroBox.hidden = false;
    giroBox.replaceChildren(cartao('cp-giro-cartao', img('estrela', '', 'cp-giro-estrela'), h('div', {}, h('b', {}, r.giros.length === 1 ? 'Tem um Giro Especial esperando você!' : `Tem ${r.giros.length} Giros Especiais esperando você!`), h('small', {}, 'uma surpresa do Paul e da Billie, de presente.')), botao('verm', 'abrir', () => { location.hash = `#/participa/giro/${r.giros[0].id}`; })));
  }).catch(() => {});
  // outro aparelho abriu giros? entrega no álbum deste (sem barulho, sem repetir)
  API.girosAbertos().then((r) => { if (vivo && r.ok && r.giros && r.giros.length) return sincronizar(r.giros); }).catch(() => {});
  return () => { vivo = false; };
}
