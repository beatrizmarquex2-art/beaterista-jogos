// "MEU PASSE" no Perfil (no lugar do bloco "minha identidade musical"): mostra se o passe está ATIVO ou não e o que ele libera.
// Ativo = o servidor confirmou o código neste aparelho (js/acesso.js). Tipo e datas vêm de js/codigo.js (infoAcesso): matrícula da Escola, passe anual (com a data) ou professora.
import { h } from '../util.js';
import * as AC from '../acesso.js';
import * as CODE from '../codigo.js';
import { estadoDoPasse } from '../passe-estado.js';

const ITENS = [['assets/perfil/passe-ic-1.webp', 'Jogos liberados'], ['assets/perfil/passe-ic-2.webp', 'Aulas completas'], ['assets/perfil/passe-ic-3.webp', 'Progresso salvo'], ['assets/perfil/passe-ic-4.webp', 'Conquistas e coleções']];

export function secao() {
  const e = estadoDoPasse({ liberado: AC.liberado(), info: CODE.infoAcesso(), falha: (() => { try { return CODE.saved() ? (CODE.msgFalha() || '') : ''; } catch { return ''; } })() });
  const raiz = h('section', { class: `ps-passe ${e.ativo ? 'on' : 'off'}`, 'aria-labelledby': 'ps-passe-t' },
    h('div', { class: 'ps-passe-topo' }, h('div', {}, h('small', {}, 'meu passe'), h('b', { id: 'ps-passe-t', class: 'ps-passe-nome' }, 'Passe Beaterista'),
      h('span', { class: 'ps-passe-selo', role: 'status' }, h('i', { 'aria-hidden': 'true' }, e.ativo ? '✓' : '✕'), e.ativo ? 'ATIVO' : 'INATIVO')),
      h('img', { class: 'ps-passe-paul', src: e.ativo ? 'assets/paul/emojis/paul-joinha.webp' : 'assets/paul/emojis/paul-sono.webp', alt: '', width: 110, height: 110, draggable: 'false' })),
    h('p', { class: 'ps-passe-txt' }, e.texto),
    e.ativo ? h('ul', { class: 'ps-passe-itens' }, ...ITENS.map(([ic, t]) => h('li', {}, h('img', { src: ic, alt: '', width: 48, height: 48, loading: 'lazy', draggable: 'false' }), h('b', {}, t)))) : null,
    h('div', { class: 'ps-passe-rodape' }, h('span', {}, e.rodape), e.ativo ? null : h('a', { class: 'btn primary small', href: '#/lojinha' }, 'quero o passe')));
  return { el: raiz, cleanup() {} };
}
