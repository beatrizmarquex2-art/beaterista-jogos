// "Nunca a mesma pergunta/peça/figura duas vezes seguidas" (pedido da Bea). Embrulha um gerador de perguntas: se a nova tiver a mesma assinatura da anterior, sorteia de novo (até 12 vezes).
// A assinatura ignora a ordem das alternativas (só o que identifica a pergunta). Se o jogo só tem uma pergunta possível, devolve ela mesmo.
const CAMPOS = ['kind', 'tipo', 'key', 'ans', 'fig', 'figs', 'group', 'cell', 'piece', 'piece_', 'sig', 'prompt', 'pergunta', 'alvo'];
export const assinatura = (q) => {
  if (q == null || typeof q !== 'object') return String(q);
  const it = q.item && typeof q.item === 'object' ? (q.item.n ?? q.item.w ?? '') : '';
  return `${CAMPOS.map((c) => (q[c] == null ? '' : typeof q[c] === 'object' ? JSON.stringify(q[c]) : String(q[c]))).join('|')}|${it}`;
};
export function semRepetir(fn, sig = assinatura, tentativas = 12) {
  let ultima = null;
  return (...args) => { let q = fn(...args); for (let t = 0; t < tentativas && sig(q) === ultima; t++) q = fn(...args); ultima = sig(q); return q; };
}
