// "Compartilhar" e "baixar": a pessoa só escolhe o FORMATO (story 9:16 ou post 4:5) e a imagem sai.
//   compartilhar abre o menu do celular (Instagram, status do WhatsApp…); baixar guarda a imagem no aparelho.
import { h } from '../util.js';
import { sheet } from '../ui.js';

export const FORMATOS = [['story', 'story', '9:16 · Instagram e status do WhatsApp'], ['post', 'post', '4:5 · feed do Instagram']];
/** `acao` = 'compartilhar' | 'baixar'. `aoEscolher(formato)` roda quando toca num formato. */
export function escolherFormato(acao, aoEscolher, { formatos = FORMATOS } = {}) {
  sheet((acao === 'salvar' || acao === 'baixar') ? 'baixar a imagem' : 'compartilhar', (close) => h('div', { class: 'fmt' },
    h('p', { class: 'muted' }, 'em qual formato?'),
    ...formatos.map(([k, nome, sub]) => h('button', { type: 'button', class: 'fmt-op', 'data-formato': k, onclick: () => { close(); aoEscolher(k); } }, h('b', {}, nome), h('small', {}, sub))),
    h('p', { class: 'muted fmt-dica' }, (acao === 'salvar' || acao === 'baixar') ? 'a imagem fica guardada neste aparelho.' : 'vai abrir o menu do celular pra você escolher onde postar.')));
}
