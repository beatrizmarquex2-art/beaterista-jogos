// Pedidos de atualização: sempre aberto. Qualquer aluno sugere, vota (1 voto por pessoa) e acompanha o status. Ninguém vê quem pediu.
import { h } from '../util.js';
import { casca, cartao, botaoArte, aviso, img } from './ui.js';
import * as API from './api.js';
import { CATEGORIAS_PEDIDO, STATUS_PEDIDO, nomeStatus, nomeCategoria, LIMITES, msgMotivo } from './logic.js';

const CHIP = { recebido: 'chip-recebido', analise: 'chip-analise', planejado: 'chip-planejado', desenvolvimento: 'chip-desenvolvimento', implementado: 'chip-implementado' };

export function mount(host) {
  let vivo = true; let todos = []; let filtro = ''; let ordem = 'votos';
  const msg = h('p', { class: 'cp-aviso', role: 'status', hidden: true });
  const lista = h('div', { class: 'cp-pedidos' }, aviso('carregando…'));
  const chipsStatus = h('div', { class: 'cp-chips cp-chips-linha', role: 'group', 'aria-label': 'filtrar por status' });
  const falar = (t, tipo = '') => { msg.hidden = !t; msg.textContent = t || ''; msg.className = `cp-aviso ${tipo}`.trim(); };

  const cartaoPedido = (p) => {
    const bt = h('button', { type: 'button', class: `cp-voto${p.votei ? ' on' : ''}`, 'aria-pressed': String(!!p.votei), 'aria-label': `${p.votei ? 'tirar meu voto de' : 'votar em'} ${p.titulo}`, onclick: async () => {
      bt.disabled = true; const r = await API.pedidoVotar(p.id, !p.votei); bt.disabled = false;
      if (!r.ok) { falar(msgMotivo(r.motivo), 'erro'); return; } p.votei = r.votei; p.votos = r.votos; falar(''); desenha();
    } }, img('estrela', '', 'cp-voto-ico'), h('b', {}, String(p.votos)), h('small', {}, p.votei ? 'votei' : 'apoiar'));
    return h('article', { class: 'cp-pedido' }, h('div', { class: 'cp-pedido-tx' }, h('div', { class: 'cp-pedido-topo' }, img(CHIP[p.status] || 'chip-recebido', nomeStatus(p.status), 'cp-chipimg'), h('small', {}, nomeCategoria(p.categoria))), h('h3', {}, p.titulo), p.descricao ? h('p', {}, p.descricao) : null, p.meu ? h('small', { class: 'cp-meu' }, 'sugestão sua') : null), bt);
  };
  const desenha = () => {
    chipsStatus.replaceChildren(h('button', { type: 'button', class: `cp-chip${filtro ? '' : ' on'}`, onclick: () => { filtro = ''; desenha(); } }, 'todos'), ...STATUS_PEDIDO.map(([k, t]) => h('button', { type: 'button', class: `cp-chip${filtro === k ? ' on' : ''}`, onclick: () => { filtro = k; desenha(); } }, t)));
    const v = todos.filter((p) => !filtro || p.status === filtro).sort((a, b) => (ordem === 'novos' ? b.id - a.id : b.votos - a.votos || b.id - a.id));
    lista.replaceChildren(...(v.length ? v.map(cartaoPedido) : [aviso(filtro ? 'nenhum pedido nesse status ainda.' : 'ainda não tem pedidos. seja o primeiro a sugerir!')]));
  };
  const carrega = async () => { const r = await API.pedidosLista(); if (!vivo) return; if (!r.ok) { lista.replaceChildren(aviso(r.motivo === 'rede' ? 'sem internet agora.' : msgMotivo(r.motivo), 'erro')); return; } todos = r.pedidos || []; desenha(); };

  // formulário "sugerir"
  const cat = h('select', { class: 'cp-campo', 'aria-label': 'categoria' }, h('option', { value: '' }, 'escolha a categoria…'), ...CATEGORIAS_PEDIDO.map(([k, t]) => h('option', { value: k }, t)));
  const titulo = h('input', { class: 'cp-campo', type: 'text', maxlength: LIMITES.pedidoTitulo, placeholder: 'o que você quer? (ex.: um jogo de baixo)', 'aria-label': 'título do pedido' });
  const desc = h('textarea', { class: 'cp-campo', rows: 3, maxlength: LIMITES.pedidoDescricao, placeholder: 'conte mais (opcional)', 'aria-label': 'descrição' });
  const erro = h('p', { class: 'cp-aviso erro', role: 'alert', hidden: true });
  const sugerir = botaoArte('btn-sugerir', 'enviar sugestão', async () => {
    erro.hidden = true; if (!cat.value) { erro.hidden = false; erro.textContent = 'escolha a categoria.'; return; } if (titulo.value.trim().length < 3) { erro.hidden = false; erro.textContent = 'escreva o que você quer (pelo menos 3 letras).'; return; }
    sugerir.disabled = true; const r = await API.pedidoEnviar({ categoria: cat.value, titulo: titulo.value, descricao: desc.value }); sugerir.disabled = false;
    if (!r.ok) { erro.hidden = false; erro.textContent = msgMotivo(r.motivo); return; }
    titulo.value = ''; desc.value = ''; cat.value = ''; falar('sugestão enviada! ela já aparece na lista e conta como o seu voto.', 'ok'); await carrega();
  });
  host.append(casca('Pedidos de Atualização', '#/participa',
    cartao('cp-intro', img('ico-pedidos', '', 'cp-intro-ico'), h('p', {}, 'sugira o que você quer ver no Play e apoie os pedidos dos outros. ', h('b', {}, 'ninguém vê quem pediu.'))),
    h('details', { class: 'cp-detalhe', open: '' }, h('summary', {}, 'fazer um pedido novo'), h('div', { class: 'cp-form' }, cat, titulo, desc, erro, h('div', { class: 'cp-acoes' }, sugerir))),
    msg,
    h('div', { class: 'cp-barra' }, h('h2', { class: 'cp-sub' }, 'pedidos da turma'), h('select', { class: 'cp-campo cp-ordem', 'aria-label': 'ordenar', onchange: (e) => { ordem = e.target.value; desenha(); } }, h('option', { value: 'votos' }, 'mais apoiados'), h('option', { value: 'novos' }, 'mais novos'))),
    chipsStatus, lista));
  carrega();
  return () => { vivo = false; };
}
