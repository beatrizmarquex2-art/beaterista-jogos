// Código no limite de aparelhos: mostra onde ele está sendo usado e deixa a pessoa liberar o mais antigo ou o mais recente (pedido da Bea, 16/dez/2026).
import { h } from './util.js';
import * as CODE from './codigo.js';

const quando = (iso) => {
  const t = Date.parse(iso); if (!t) return '';
  const d = Math.floor((Date.now() - t) / 864e5);
  return d <= 0 ? 'usado hoje' : d === 1 ? 'usado ontem' : `usado há ${d} dias`;
};

/** Põe o painel logo depois de `ancora` (o texto de erro). `onOk` roda depois que este aparelho entrou. */
export async function painel(ancora, code, onOk) {
  if (!ancora || !ancora.parentNode) return;
  ancora.parentNode.querySelectorAll('.ap-lim').forEach((n) => n.remove());
  const box = h('div', { class: 'ap-lim', role: 'group', 'aria-label': 'aparelhos deste código' });
  ancora.after(box);
  let lista = null; try { lista = await CODE.aparelhosLista(code); } catch { /* sem lista: só os botões */ }
  const info = h('p', { class: 'ap-lim-t' }, lista && lista.aparelhos.length ? `esse código está em ${lista.aparelhos.length} aparelho${lista.aparelhos.length > 1 ? 's' : ''}:` : 'esse código está no limite de aparelhos.');
  const ul = h('ul', { class: 'ap-lim-l' }, ...((lista && lista.aparelhos) || []).map((a, i, arr) => h('li', {}, h('b', {}, a.rotulo), ` · ${quando(a.ultimo_uso)}`, i === 0 ? ' (mais recente)' : i === arr.length - 1 && arr.length > 1 ? ' (mais antigo)' : '')));
  const st = h('p', { class: 'ap-lim-s', role: 'status', 'aria-live': 'polite' });
  const go = async (qual, ev) => {
    const btns = box.querySelectorAll('button'); btns.forEach((b) => { b.disabled = true; }); st.textContent = 'liberando…';
    try {
      const r = await CODE.trocarAparelho(code, qual);
      if (r && r.ok) { const okEntrar = await CODE.entrar(code); st.textContent = okEntrar ? 'pronto! 🎉' : CODE.msgFalha(); if (okEntrar) { box.remove(); ancora.textContent = ''; if (onOk) onOk(); return; } }
      else st.textContent = r && r.motivo === 'limite_trocas' ? 'você já trocou de aparelho 3 vezes hoje. tente amanhã ou fale com a sua professora.' : CODE.msgFalha();
    } catch { st.textContent = 'sem internet agora. tente de novo.'; }
    btns.forEach((b) => { b.disabled = false; });
  };
  box.append(info, ul,
    h('p', { class: 'ap-lim-d' }, 'quer usar neste aparelho? escolha qual sai:'),
    h('div', { class: 'ap-lim-b' },
      h('button', { type: 'button', class: 'btn small', onclick: (e) => go('antigo', e) }, 'liberar o mais antigo'),
      h('button', { type: 'button', class: 'btn small', onclick: (e) => go('recente', e) }, 'liberar o mais recente')),
    st);
}
