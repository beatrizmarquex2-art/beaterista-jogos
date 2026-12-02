// "Seus prêmios do passe" (aba Prêmios da Lojinha): só wallpapers, planners e folhas de colorir (pedido da Bea, 28/nov/2026; banners e as 3 figurinhas saíram daqui). Só aparece pra quem tem código de acesso válido.
import { h } from '../util.js';
import * as AC from '../acesso.js';
import { toast } from '../ui.js';
import { WALLPAPERS, PLANNERS, COLORIR_NOVAS } from '../premios-config.js';

const ic = (n) => h('img', { class: 'ic-loja', src: `assets/icones-loja/${n}.png`, alt: '', width: 22, height: 22, draggable: 'false' });
const baixar = (item, cls = '') => h('a', { class: `pm-item ${cls}`.trim(), href: item.arquivo, download: '', target: '_blank', rel: 'noopener', 'aria-label': `baixar ${item.nome}` },
  h('img', { src: item.mini, alt: '', loading: 'lazy', draggable: 'false' }), h('span', {}, item.nome, h('small', {}, item.dica || 'baixar')));

export function premios() {
  if (!AC.liberado()) return null;
  const painel = h('section', { class: 'ljv-s ljv-s-premios', id: 'lj-premios', 'aria-labelledby': 'lj-premios-t' },
    h('header', { class: 'ljv-s-top' }, h('div', {}, h('h2', { id: 'lj-premios-t' }, 'Seus brindes do passe'), h('p', {}, 'tudo liberado de uma vez: é só baixar')),
      h('img', { class: 'ljv-host', src: 'assets/paul/animacoes/web/paul-presente.webp', alt: 'Paul com um presente', width: 64, height: 64, loading: 'lazy' })),
    h('h3', { class: 'pm-t' }, ic('tipo-wallpaper'), ` wallpapers (${WALLPAPERS.length})`),
    h('div', { class: 'pm-wp', role: 'list' }, ...WALLPAPERS.map((w) => h('a', { class: 'pm-w', role: 'listitem', href: w.arquivo, download: '', target: '_blank', rel: 'noopener', 'aria-label': `baixar o wallpaper ${w.nome}` },
      h('img', { src: w.mini, alt: w.nome, loading: 'lazy', draggable: 'false', width: 300, height: 533 })))),
    h('h3', { class: 'pm-t' }, ic('tipo-planner'), ` planners (${PLANNERS.length})`),
    h('div', { class: 'pm-faixa', role: 'list' }, ...PLANNERS.map((x) => h('a', { class: 'pm-w pm-p', role: 'listitem', href: x.arquivo, download: '', target: '_blank', rel: 'noopener', 'aria-label': `baixar o planner ${x.nome}` }, h('img', { src: x.mini, alt: x.nome, loading: 'lazy', draggable: 'false' })))),
    h('h3', { class: 'pm-t' }, ic('tipo-colorir'), ` imagens pra colorir (${COLORIR_NOVAS.length})`),
    h('div', { class: 'pm-faixa', role: 'list' }, ...COLORIR_NOVAS.map((x) => h('a', { class: 'pm-w pm-c', role: 'listitem', href: x.arquivo, download: '', target: '_blank', rel: 'noopener', 'aria-label': `baixar para colorir: ${x.nome}` }, h('img', { src: x.mini, alt: x.nome, loading: 'lazy', draggable: 'false' })))));
  return painel;
}
