// Folha "MINHAS METAS": a pessoa escolhe até 3 metas das 4 categorias, escreve uma personalizada, edita ou tira. Salva na hora (no aparelho e, com código, na conta).
import { h } from './util.js';
import { sheet } from './ui.js';
import * as PERF from './inicio-perfil.js';
import { CATEGORIAS, MAX_METAS, MAX_TEXTO, textoDe, ehPersonalizada } from './metas.js';

/** Abre a folha. `aoMudar` roda sempre que a lista muda (pra redesenhar a etiqueta do perfil). */
export function abrirMetas(aoMudar = () => {}) {
  sheet('Minhas metas', (close) => {
    let lista = PERF.metas().map((m) => m.g);
    const salva = () => { PERF.gravarMetas(lista); lista = PERF.metas().map((m) => m.g); aoMudar(); desenha(); };
    const cheio = () => lista.length >= MAX_METAS;
    const aviso = h('p', { class: 'mt-aviso', role: 'status' });
    const minhas = h('div', { class: 'mt-minhas' }); const grupos = h('div', { class: 'mt-grupos' });
    const campo = h('input', { class: 'field mt-in', type: 'text', maxlength: MAX_TEXTO, autocomplete: 'off', placeholder: `escreva a sua (até ${MAX_TEXTO} letras)`, 'aria-label': 'minha própria meta' });
    const erro = h('p', { class: 'mt-erro', role: 'alert' });
    const adicionar = () => {
      erro.textContent = ''; if (cheio()) { erro.textContent = `você já tem ${MAX_METAS} metas: tire uma pra escrever outra.`; return; }
      const r = PERF.checarMeta(campo.value); if (r.erro) { erro.textContent = r.erro; return; }
      campo.value = ''; lista = [...lista, `c:${r.valor}`]; salva();
    };
    campo.addEventListener('input', () => { erro.textContent = ''; }); campo.addEventListener('keydown', (e) => { if (e.key === 'Enter') adicionar(); });
    function desenha() {
      aviso.textContent = cheio() ? `você escolheu ${MAX_METAS} metas. pra trocar, tire uma.` : `escolha até ${MAX_METAS} (${lista.length}/${MAX_METAS})`;
      minhas.replaceChildren(...[0, 1, 2].map((i) => { const g = lista[i];
        if (!g) return h('div', { class: 'mt-minha vazio' }, h('b', {}, String(i + 1)), h('span', {}, i === lista.length ? 'escolha mais uma' : 'livre'));
        return h('div', { class: 'mt-minha' }, h('b', {}, String(i + 1)), h('span', {}, textoDe(g)),
          ehPersonalizada(g) ? h('button', { type: 'button', class: 'mt-bt', 'aria-label': `editar ${textoDe(g)}`, onclick: () => { campo.value = textoDe(g); lista = lista.filter((x) => x !== g); salva(); campo.focus(); } }, 'editar') : null,
          h('button', { type: 'button', class: 'mt-bt', 'aria-label': `tirar ${textoDe(g)}`, onclick: () => { lista = lista.filter((x) => x !== g); salva(); } }, 'tirar')); }));
      grupos.replaceChildren(...CATEGORIAS.map((c) => h('section', { class: 'mt-grupo' }, h('h3', {}, c.titulo),
        h('div', { class: 'mt-chips', role: 'group', 'aria-label': c.titulo }, ...c.itens.map(([id, t]) => { const on = lista.includes(id); const bloq = !on && cheio();
          return h('button', { type: 'button', class: `mt-chip${on ? ' on' : ''}`, 'aria-pressed': String(on), disabled: bloq ? true : null, onclick: () => { lista = on ? lista.filter((x) => x !== id) : [...lista, id]; salva(); } }, t); })))));
    }
    desenha();
    return h('div', { class: 'mt-box' }, h('div', { class: 'mt-topo' }, h('div', {}, h('small', { class: 'mt-tag' }, 'Beaterista Play · carteirinha'), h('p', { class: 'mt-sub' }, 'qual é a sua próxima conquista?')), h('img', { class: 'mt-paul', src: 'assets/paul/animacoes/web/paul-comemoracao.webp', alt: '', width: 96, height: 96, draggable: 'false' })), aviso, minhas,
      h('section', { class: 'mt-grupo' }, h('h3', {}, 'a minha própria'), h('div', { class: 'mt-add' }, campo, h('button', { type: 'button', class: 'btn small primary', onclick: adicionar }, 'adicionar')), erro), grupos,
      h('button', { type: 'button', class: 'btn primary wide', onclick: close }, 'pronto'));
  });
}
