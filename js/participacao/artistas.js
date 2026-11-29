// "Quem você quer ver no Play?": pedidos de bandas e artistas. Nomes parecidos são agrupados (ranking dos mais pedidos); só aparece o número de pedidos, nunca quem pediu.
import { h } from '../util.js';
import { casca, cartao, botaoArte, botao, aviso, img } from './ui.js';
import * as API from './api.js';
import { LIMITES, JOGOS_FAVORITOS, msgMotivo, normArtista } from './logic.js';

export function mount(host) {
  let vivo = true; let dados = { votacao: [], adicionados: [] };
  const msg = h('p', { class: 'cp-aviso', role: 'status', hidden: true });
  const falar = (t, tipo = '') => { msg.hidden = !t; msg.textContent = t || ''; msg.className = `cp-aviso ${tipo}`.trim(); };
  const ranking = h('ol', { class: 'cp-rank' }, h('li', {}, aviso('carregando…')));
  const novos = h('div', { class: 'cp-novos', hidden: true });

  const nome = h('input', { class: 'cp-campo', type: 'text', maxlength: LIMITES.artista, placeholder: 'nome do artista ou banda', 'aria-label': 'nome do artista ou banda', autocomplete: 'off' });
  const musica = h('input', { class: 'cp-campo', type: 'text', maxlength: LIMITES.musica, placeholder: 'música sugerida (opcional)', 'aria-label': 'música sugerida' });
  const jogo = h('select', { class: 'cp-campo', 'aria-label': 'em que jogo' }, h('option', { value: '' }, 'em que jogo você quer encontrar? (opcional)'), ...JOGOS_FAVORITOS.filter((j) => j !== 'outro').map((j) => h('option', { value: j }, j)), h('option', { value: 'em qualquer jogo' }, 'em qualquer jogo'));
  const coment = h('textarea', { class: 'cp-campo', rows: 2, maxlength: LIMITES.comentario, placeholder: 'comentário (opcional)', 'aria-label': 'comentário' });
  const dica = h('p', { class: 'cp-peq', hidden: true });
  nome.addEventListener('input', () => { const n = normArtista(nome.value); const ja = n.length > 1 && (dados.votacao.concat(dados.adicionados)).find((a) => normArtista(a.nome) === n); dica.hidden = !ja; if (ja) dica.textContent = `"${ja.nome}" já está na lista: seu pedido vai somar com os outros.`; });
  const erro = h('p', { class: 'cp-aviso erro', role: 'alert', hidden: true });
  const pedir = botaoArte('btn-sugerir', 'enviar pedido', async () => {
    erro.hidden = true; if (nome.value.trim().length < 2) { erro.hidden = false; erro.textContent = 'escreva o nome do artista ou da banda.'; return; }
    pedir.disabled = true; const r = await API.artistaPedir({ nome: nome.value, musica: musica.value, jogo: jogo.value, comentario: coment.value }); pedir.disabled = false;
    if (!r.ok) { erro.hidden = false; erro.textContent = msgMotivo(r.motivo); return; }
    nome.value = ''; musica.value = ''; jogo.value = ''; coment.value = ''; dica.hidden = true; falar(r.novo ? 'pedido enviado! você abriu a votação desse artista.' : 'pedido enviado! seu voto foi somado.', 'ok'); await carrega();
  });
  const apoiar = (a) => botao(a.pedi ? 'crem' : 'azul', a.pedi ? 'já pedi' : 'eu também quero', async () => { if (a.pedi) return; const r = await API.artistaPedir({ nome: a.nome }); if (!r.ok) { falar(msgMotivo(r.motivo), 'erro'); return; } falar('seu voto foi somado!', 'ok'); await carrega(); }, { 'aria-label': `${a.pedi ? 'você já pediu' : 'eu também quero'} ${a.nome}`, disabled: a.pedi ? '' : null });
  const desenha = () => {
    ranking.replaceChildren(...(dados.votacao.length ? dados.votacao.map((a, i) => h('li', { class: 'cp-rank-i' }, h('span', { class: 'cp-rank-n', 'aria-hidden': 'true' }, i < 3 ? img(`medalha-${i + 1}`, '', 'cp-rank-med') : String(i + 1)), h('span', { class: 'cp-rank-tx' }, h('b', {}, a.nome), h('small', {}, `${a.pedidos} ${a.pedidos === 1 ? 'pedido' : 'pedidos'}`)), apoiar(a))) : [h('li', {}, aviso('ninguém pediu ainda. seja o primeiro!'))]));
    novos.hidden = !dados.adicionados.length; novos.replaceChildren(h('h2', { class: 'cp-sub' }, 'chegaram ao Play'), h('div', { class: 'cp-chips cp-chips-linha' }, ...dados.adicionados.map((a) => h('span', { class: 'cp-selo' }, img('coroa', '', 'cp-selo-ico'), a.nome))));
  };
  const carrega = async () => { const r = await API.artistasLista(); if (!vivo) return; if (!r.ok) { ranking.replaceChildren(h('li', {}, aviso(r.motivo === 'rede' ? 'sem internet agora.' : msgMotivo(r.motivo), 'erro'))); return; } dados = { votacao: r.votacao || [], adicionados: r.adicionados || [] }; desenha(); };
  host.append(casca('Bandas e Artistas', '#/participa',
    cartao('cp-intro', img('ico-artistas', '', 'cp-intro-ico'), h('div', {}, h('h2', { class: 'cp-intro-t' }, 'Quem você quer ver no Play?'), h('p', {}, 'peça uma banda ou um artista, quando quiser. ', h('b', {}, 'ninguém vê quem pediu.')))),
    h('div', { class: 'cp-form' }, nome, dica, musica, jogo, coment, erro, h('div', { class: 'cp-acoes' }, pedir)), msg,
    novos, h('h2', { class: 'cp-sub' }, 'em votação'), ranking));
  carrega();
  return () => { vivo = false; };
}
