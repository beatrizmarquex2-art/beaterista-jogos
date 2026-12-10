// Plano do Tocar: sem código de aluno vale só o básico de cada instrumento; com código abre tudo. O app da Bea (professora) nunca é limitado.
// Cada tela pergunta `pago()` na hora de desenhar e de reagir ao toque, então liberar o código muda tudo sem recarregar (o evento 'aluno-acesso' redesenha).
import * as AC from './acesso.js';
import { h } from './util.js';
import { toast } from './ui.js';
import { pixAtivo } from './oferta.js';
import { ligarCompra, abrirEscolha } from './escolha-pagamento.js';

const doAluno = () => document.documentElement.classList.contains('aluno-on');
/** Tem tudo liberado? (professora, ou aluno com código completo) */
export const pago = () => !doAluno() || AC.liberado();
/** O que vale de graça em cada instrumento (um lugar só, pra mudar fácil). */
export const GRATIS = {
  violao: { acordes: 2, texto: 'violão com 2 acordes (dó e sol) e a corda mi nas notas' },
  teclas: { sons: ['piano'], toques: 40, texto: 'teclado com 1 som (piano) e 40 toques por dia' },
  xilofone: { sons: ['xilofone'], escalas: ['maior'], texto: 'xilofone normal (dó maior). toque nos cadeados pra ouvir os outros sons' },
  bateria: { modelos: ['eletronica'], toques: 60, texto: 'bateria eletrônica, 60 batidas por dia e sem gravar. toque na acústica e no cajón pra ouvir como soam' },
};
/** Toques grátis por dia (piano e bateria): conta neste aparelho e zera no dia seguinte. Devolve false quando acabou (e avisa). Com código: sempre true. */
export function toqueLivre(id) {
  if (pago()) return true;
  const max = GRATIS[id] && GRATIS[id].toques; if (!max) return true;
  const k = `beaterista-toques-${id}-${new Date().toISOString().slice(0, 10)}`;
  let n = 0; try { n = Math.max(0, Number(localStorage.getItem(k)) || 0); } catch { /* sem armazenamento: não conta */ }
  if (n >= max) { pedir(`os ${max} toques grátis de hoje acabaram. o ${id === 'bateria' ? 'resto da bateria' : 'teclado sem limite'}`); return false; }
  try { localStorage.setItem(k, String(n + 1)); } catch { /* sem armazenamento: não conta */ }
  return true;
}
const abrirCodigo = () => { const b = document.querySelector('.al-tenho'); if (b && !b.hidden) b.click(); else location.hash = '#/lojinha'; };
/** Aviso curto quando toca numa coisa trancada. */
export function pedir(oQue) { toast(`🔒 ${oQue} abre com o código de aluno`, { action: 'ver como', onAction: () => { if (pixAtivo()) abrirEscolha('bloqueado'); else location.hash = '#/lojinha'; }, ms: 4200, id: 'tocar-plano' }); }
/** Faixa no alto da tela dizendo o que é grátis (só aparece sem código). */
export function faixaPlano(resumo) {
  if (pago()) return null;
  return h('section', { class: 'tp-faixa', role: 'note' },
    h('p', {}, h('b', {}, '🔒 plano grátis: '), resumo, '. com o código de aluno abre tudo.'),
    h('div', { class: 'tp-btns' }, h('button', { type: 'button', class: 'kd-chip on', onclick: abrirCodigo }, '🔑 tenho código'), ligarCompra(h('a', { class: 'kd-chip', href: '#/lojinha' }, pixAtivo() ? 'adquirir o passe anual' : 'ver na lojinha'), 'bloqueado')));
}
/** Ouve a liberação do código (redesenha a tela) e devolve a função que para de ouvir. */
export function aoLiberar(fn) { const f = () => fn(); document.addEventListener('aluno-acesso', f); return () => document.removeEventListener('aluno-acesso', f); }
/** Cadeado pequeno pra pôr dentro de botões e cartas. */
export const cadeado = () => h('i', { class: 'tp-lock', 'aria-hidden': 'true' }, '🔒');
