// Cartão "atualizações": mostra a versão em que você está, a versão atual do servidor e o botão atualizar.
// "Você está" = a cópia guardada quando a tela abriu. "Atual" = o que está no ar agora (lê o VERSION do sw.js, sempre da rede).
import { h } from './util.js';
import { atualizarAgora } from './atualizar-btn.js';

const num = (k) => Number((/v(\d+)/.exec(k) || [])[1] || 0);
const voce = (async () => { // lido na hora que o app abre, antes de qualquer versão nova instalar por trás
  try { const ks = (await caches.keys()).filter((x) => /^beaterista-v\d+/.test(x)).sort((a, b) => num(a) - num(b)); const k = ks.pop(); return k ? k.replace('beaterista-', '') : null; } catch { return null; }
})();

/** Versão que está no ar (ex.: 'v1867') ou null se estiver sem internet. */
export async function versaoNoAr() {
  const url = `sw.js?checar=${Date.now()}`;
  try {
    const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) return null;
    const m = /VERSION\s*=\s*'beaterista-(v\d+)'/.exec(await r.text()); return m ? m[1] : null;
  } catch { return null; } finally {
    setTimeout(async () => { try { for (const k of await caches.keys()) (await caches.open(k)).delete(url); } catch { /* ok */ } }, 2000); // não deixa a checagem ficar guardada
  }
}

export function versaoCard() {
  const a = h('b', { class: 'vc-v' }, '…'); const b = h('b', { class: 'vc-v' }, '…');
  const msg = h('p', { class: 'vc-msg', role: 'status', 'aria-live': 'polite' }, 'conferindo…');
  const btn = h('button', { class: 'btn vc-btn', type: 'button', onclick: () => { btn.disabled = true; msg.textContent = 'atualizando…'; atualizarAgora(); } }, '🔄 atualizar');
  const el = h('section', { class: 'card pad versao-card' }, h('h2', { class: 'tag' }, 'atualizações'),
    h('div', { class: 'vc-linhas' }, h('p', {}, h('span', {}, 'versão que você está'), a), h('p', {}, h('span', {}, 'versão atual'), b)), msg, btn);
  Promise.all([voce, versaoNoAr()]).then(([x0, y]) => {
    const x = x0 || y; // primeira abertura (sem cópia guardada): a página veio da rede, então é a atual
    a.textContent = x || '—'; b.textContent = y || '—';
    const velha = x && y && num(y) > num(x);
    el.classList.toggle('nova', !!velha); el.classList.toggle('em-dia', !!(x && y && !velha));
    msg.textContent = !y ? 'sem internet agora: não consegui ver se tem versão nova' : velha ? 'tem versão nova! toque em atualizar' : 'você está na versão mais nova ✓';
  });
  return el;
}
