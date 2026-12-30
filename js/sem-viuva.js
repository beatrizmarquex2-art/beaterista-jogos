// Regra da Bea (30/dez/2026): nenhuma palavra sozinha na última linha. Prende as duas últimas palavras de cada texto.
const BLOCOS = 'h1,h2,h3,h4,p,li,em,small,b,summary,label,span,div';
export const prender = (s) => String(s).replace(/(\S{1,24}) (\S{1,14}\s*)$/u, '$1\u00a0$2');
const arrumar = (raiz) => {
  if (!raiz || !raiz.querySelectorAll) return;
  for (const el of [...(raiz.matches && raiz.matches(BLOCOS) ? [raiz] : []), ...raiz.querySelectorAll(BLOCOS)]) {
    const t = el.lastChild; if (!t || t.nodeType !== 3 || !t.nodeValue.trim()) continue;
    const novo = prender(t.nodeValue); if (novo !== t.nodeValue) t.nodeValue = novo;
  }
};
export function ligar(doc = document) {
  arrumar(doc.body);
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) arrumar(n.nodeType === 3 ? n.parentNode : n); }).observe(doc.body, { childList: true, subtree: true });
}
