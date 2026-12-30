// Banner animado "evento rolando" no topo do Início (arte da Bea). Entra no lugar do card de época enquanto o evento de Ano Novo está no ar.
import { h } from '../util.js';
import * as E from './logic.js';

const previa = () => typeof location !== 'undefined' && location.hostname === 'localhost' && !!window.__bannerPrevia;
export const bannerNoAr = (agora = Date.now()) => previa() || E.podeAvisar(agora);

export function banner(abrir) {
  const luz = (cls) => h('i', { class: cls, 'aria-hidden': 'true' });
  return h('button', { type: 'button', class: 'ev-banner', 'aria-label': 'evento rolando! jogue e resgate suas figurinhas. novidades no ranking', onclick: abrir },
    h('span', { class: 'ev-banner-arte' },
      h('img', { src: 'assets/eventos/banner-anonovo.webp', alt: '', decoding: 'async' }),
      luz('ev-brilho'), ...[1, 2, 3].map((n) => luz(`ev-fogo f${n}`)), ...[1, 2, 3, 4, 5].map((n) => luz(`ev-pisca p${n}`))));
}
