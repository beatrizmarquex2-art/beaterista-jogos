// "MINHA IDENTIDADE MUSICAL" (aba Perfil): a pessoa escolhe até 3 estilos favoritos entre os oficiais (com ícone ilustrado) ou escreve um estilo dela (moderado).
// Salva no perfil do aluno (inicio-perfil.js: neste aparelho e, pra quem tem código, na nuvem junto do progresso). Só personaliza sugestões: nada é bloqueado.
import { h } from '../util.js';
import { toast, sheet } from '../ui.js';
import * as PERF from '../inicio-perfil.js';
import { GRUPOS, MAX_ESTILOS, limpaLista, rotulo, iconeDe, sugestoes } from '../estilos-musicais.js';
import { svgIcone } from '../estilos-icones.js';

let cssP = null;
const carregaCss = () => cssP || (cssP = new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/identidade-musical.css'; l.onload = () => ok(true); l.onerror = () => ok(false); document.head.append(l); }));

const SVG_X = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="m3.5 3.5 9 9m0-9-9 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
const SVG_OK = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" focusable="false"><path d="m3 8.5 3.2 3.2L13 4.6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const svgEl = (html, cls) => { const e = h('span', { class: cls, 'aria-hidden': 'true' }); e.innerHTML = html; return e; };
/** Ícone (SVG ilustrado) de um item guardado, como elemento. */
export function iconeEl(item, px = 28) { const s = h('span', { class: 'im-ic', 'aria-hidden': 'true' }); s.innerHTML = svgIcone(iconeDe(item), px); return s; }
/** Fileira pequena com os estilos favoritos (ícone + nome), pro cartão de perfil. Devolve null se não há nenhum. */
export function resumoEl(lista) {
  const itens = limpaLista(lista); if (!itens.length) return null;
  carregaCss();
  return h('ul', { class: 'im-resumo', 'aria-label': 'estilos musicais favoritos' }, ...itens.map((it) => h('li', { class: 'im-chip' }, iconeEl(it, 22), h('span', {}, rotulo(it)))));
}

export function secao() {
  carregaCss();
  let sel = PERF.estilos(); let salvo = sel.join('|'); let vivo = true;
  const msg = h('p', { class: 'im-msg', role: 'status', 'aria-live': 'polite' });
  const cont = h('p', { class: 'im-cont', 'aria-live': 'polite' });
  const botoes = new Map(); // id -> botão
  const escolhidos = h('ul', { class: 'im-escolhidos', 'aria-label': 'meus estilos escolhidos' });
  const erro = h('p', { class: 'im-erro', role: 'alert' });
  const sugEl = h('div', { class: 'im-sug' });
  const salvar = h('button', { type: 'button', class: 'btn primary im-salvar', onclick: () => grava() }, 'salvar preferências');

  const tem = (it) => sel.includes(it);
  const mudou = () => sel.join('|') !== salvo;
  function atualiza() {
    cont.replaceChildren(`escolha até ${MAX_ESTILOS} · `, h('b', {}, `${sel.length} de ${MAX_ESTILOS}`));
    for (const [id, b] of botoes) { const on = tem(id); b.setAttribute('aria-checked', String(on)); b.classList.toggle('on', on); b.classList.toggle('cheio', !on && sel.length >= MAX_ESTILOS); }
    escolhidos.replaceChildren(...sel.map((it) => h('li', { class: 'im-chip tem' }, h('span', {}, rotulo(it)),
      h('button', { type: 'button', class: 'im-x', 'aria-label': `tirar ${rotulo(it)}`, onclick: () => { sel = sel.filter((x) => x !== it); msg.textContent = ''; erro.textContent = ''; atualiza(); } }, svgEl(SVG_X, 'im-x-ic')))));
    escolhidos.hidden = !sel.length;
    salvar.disabled = !mudou(); salvar.setAttribute('aria-disabled', String(!mudou()));
  }
  function alterna(id) {
    erro.textContent = ''; msg.textContent = '';
    if (tem(id)) sel = sel.filter((x) => x !== id);
    else if (sel.length >= MAX_ESTILOS) { erro.textContent = `são no máximo ${MAX_ESTILOS} estilos. tire um pra escolher outro.`; return; }
    else sel = [...sel, id];
    atualiza();
  }
  // na tela os 5 grupos oficiais ficam juntos em 3 blocos (pra não ficar separado demais); os nomes oficiais continuam na legenda
  const BLOCOS = [[0], [1, 2], [3, 4]]; const blocos = BLOCOS.map((ix) => [ix.map((i) => GRUPOS[i][0]).join(' · '), ix.flatMap((i) => GRUPOS[i][1])]);
  const grupos = blocos.map(([nome, lista]) => h('fieldset', { class: 'im-grupo' }, h('legend', {}, nome),
    h('div', { class: 'im-grade' }, ...lista.map(([id, rot]) => { const b = h('button', { type: 'button', class: 'im-op', role: 'checkbox', 'aria-checked': 'false', 'aria-label': rot, onclick: () => alterna(id) }, h('span', { class: 'im-op-t' }, rot), svgEl(SVG_OK, 'im-ck')); botoes.set(id, b); return b; }))));

  function sugestoesDaPessoa() {
    const s = sugestoes(PERF.estilos()); sugEl.replaceChildren(); if (!s) return;
    sugEl.append(h('h3', { class: 'im-sug-t' }, 'pra você, pelo que você escolheu'),
      s.artistas.length ? h('p', {}, h('b', {}, 'artistas pra conhecer: '), s.artistas.join(', '), '.') : null,
      h('p', {}, h('b', {}, 'você sabia? '), s.curiosidade),
      h('p', {}, h('b', {}, 'pra estudar: '), s.estudar.join(' · ')),
      s.jogos.length ? h('p', { class: 'im-jogos' }, h('b', {}, 'jogos pra experimentar: '), ...s.jogos.flatMap((j, i) => [i ? ' · ' : '', h('a', { href: j.rota }, j.nome)])) : null,
      h('p', {}, h('b', {}, 'desafio: '), s.desafio),
      h('small', {}, 'é só uma ajuda: todos os estilos e artistas continuam abertos pra você.'));
  }
  function grava() {
    if (!mudou()) return;
    const novo = PERF.gravarEstilos(sel); sel = novo; salvo = novo.join('|');
    msg.textContent = 'seu universo musical está tomando forma!'; toast('seu universo musical está tomando forma!'); erro.textContent = '';
    atualiza(); sugestoesDaPessoa();
    window.dispatchEvent(new CustomEvent('bt-estilos', { detail: novo })); // o cartão do perfil se atualiza na hora
  }

  const raiz = h('section', { class: 'card pad im-card', 'aria-labelledby': 'im-tit' },
    h('h2', { id: 'im-tit', class: 'im-titulo' }, 'MINHA IDENTIDADE MUSICAL'), h('p', { class: 'im-sub' }, 'quais estilos fazem parte da sua história?'),
    cont, escolhidos, ...grupos, erro,
    h('div', { class: 'im-acoes' }, salvar, msg), sugEl);
  atualiza(); sugestoesDaPessoa();
  const aoNuvem = () => { if (!vivo) return; const novo = PERF.estilos(); if (!mudou()) { sel = novo; salvo = novo.join('|'); atualiza(); sugestoesDaPessoa(); } };
  window.addEventListener('bt-perfil-nuvem', aoNuvem);
  return { el: raiz, cleanup() { vivo = false; window.removeEventListener('bt-perfil-nuvem', aoNuvem); } };
}

/** Atalho do Perfil: um cartão pequeno com o botão. A escolha dos estilos abre numa janela (sheet) só quando a pessoa toca; antes ela ficava aberta, ocupando a tela toda. */
export function atalho() {
  carregaCss();
  const txt = h('span', { class: 'im-atalho-t' }); const btn = h('button', { type: 'button', class: 'btn primary im-atalho-b' });
  const pinta = () => { const n = PERF.estilos().length; btn.textContent = n ? 'alterar meus estilos' : 'escolher meus estilos'; txt.textContent = n ? `${n} de ${MAX_ESTILOS} escolhidos` : 'quais estilos fazem parte da sua história?'; };
  btn.addEventListener('click', () => { sheet('Minha identidade musical', () => { const s = secao(); s.el.cleanup = s.cleanup; return s.el; }); });
  pinta(); window.addEventListener('bt-estilos', pinta);
  const raiz = h('section', { class: 'card pad im-atalho', 'aria-label': 'minha identidade musical' }, h('div', { class: 'im-atalho-l' }, h('b', { class: 'im-atalho-h' }, 'MINHA IDENTIDADE MUSICAL'), txt), btn);
  return { el: raiz, cleanup() { window.removeEventListener('bt-estilos', pinta); } };
}
