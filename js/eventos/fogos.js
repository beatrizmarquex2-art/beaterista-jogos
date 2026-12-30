// Estoure os fogos (figuras da Bea): 4 rodadas, cada uma pede uma figura musical. Sem relógio.
import { h } from '../util.js';
import { tela, cabeca, festa, vibra } from './jogo-base.js';

export const FIGURAS = {
  colcheia: { nome: 'colcheia', dica: 'colcheia: meio tempo, uma bandeirinha.' },
  'pausa-seminima': { nome: 'pausa de semínima', dica: 'pausa de semínima: 1 tempo de silêncio.' },
  'pausa-semibreve': { nome: 'pausa de semibreve', dica: 'pausa de semibreve: o bloco pendurado, silêncio do compasso todo.' },
  fusa: { nome: 'fusa', dica: 'fusa: três bandeirinhas, bem rápida.' },
};
export const POR_RODADA = 4;

export function abrirFogos({ aoVencer = () => {}, sorte = Math.random } = {}) {
  const chaves = Object.keys(FIGURAS);
  let rodada = 0, acertos = 0, fim = false, ultimo = 0, spawn = 0, n = 0;
  const pedido = h('div', { class: 'fg-pedido' });
  const ceu = h('div', { class: 'fg-ceu' });
  const aviso = h('p', { class: 'cp-aviso', role: 'status' });
  const el = tela({ rotulo: 'estoure os fogos', topo: cabeca('estoure os fogos', 'toque só na figura pedida!'), corpo: h('div', {}, pedido, ceu, aviso) });
  const monta = () => {
    const k = chaves[rodada];
    pedido.replaceChildren(h('img', { class: `fg-${k}`, src: `assets/eventos/nota-${k}.webp`, alt: '' }),
      h('div', {}, h('small', {}, `rodada ${rodada + 1} de ${chaves.length}`), h('b', {}, FIGURAS[k].nome), h('span', {}, `${acertos} de ${POR_RODADA}`)));
  };
  function estoura(b) {
    if (fim || b.dataset.k !== chaves[rodada]) { aviso.textContent = `essa é outra. ${FIGURAS[b.dataset.k].dica}`; vibra(80); b.classList.add('erro'); setTimeout(() => b.classList.remove('erro'), 400); return; }
    vibra(25); acertos++;
    const boom = h('span', { class: 'fg-boom', style: `left:${b.offsetLeft + b.offsetWidth / 2}px;top:${b.offsetTop + b.offsetHeight / 2}px` },
      ...Array.from({ length: 18 }, (_, i) => h('i', { style: `--a:${i * 20}deg;--d:${48 + (i % 3) * 18}px;background:${['#ffd23f', '#fff4d9', '#ff5a4d'][i % 3]}` })));
    b.remove(); ceu.append(boom); setTimeout(() => boom.remove(), 800);
    aviso.textContent = FIGURAS[chaves[rodada]].dica;
    if (acertos === POR_RODADA) {
      if (rodada === chaves.length - 1) { fim = true; ceu.querySelectorAll('.fg-n').forEach((x) => x.remove()); aoVencer(); setTimeout(() => festa(el, 'você reconheceu as 4 figuras.'), 600); }
      else { rodada++; acertos = 0; }
    }
    monta();
  }
  function solta() {
    // a cada 2 figuras, uma é a pedida: nunca falta alvo
    const k = n % 2 === 0 ? chaves[rodada] : chaves[Math.floor(sorte() * chaves.length)];
    const faixa = [6, 54, 30, 74][n++ % 4];
    const b = h('button', { type: 'button', class: `fg-n fg-${k}`, 'data-k': k, 'aria-label': FIGURAS[k].nome, style: `left:${faixa}%;animation-duration:${6.5 + sorte() * 1.5}s` },
      h('img', { src: `assets/eventos/nota-${k}.webp`, alt: '' }));
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); estoura(b); });
    b.addEventListener('click', (e) => { if (e.detail === 0) estoura(b); });
    b.addEventListener('animationend', (e) => { if (e.animationName === 'fg-sobe') b.remove(); });
    ceu.append(b);
  }
  const passo = (t) => {
    if (!el.isConnected || fim) return;
    if (!ultimo) ultimo = t;
    spawn += t - ultimo; ultimo = t;
    if (spawn > 1150 || !n) { spawn = 0; solta(); }
    requestAnimationFrame(passo);
  };
  monta(); requestAnimationFrame(passo);
  return el;
}
