// KIT UI 02 do Beaterista Play (arte da Bea): tela de vitória/derrota, combos x2/x3/x5, contagem 3-2-1-PLAY, etiquetas acerto/erro e barra de progresso.
// Regras do kit: nada de número, estrela ou nível FIXO na arte (tudo vem dos dados reais, desenhado aqui em HTML); sons só pelo áudio central (respeita o mudo);
// respeita "reduzir movimento". Os sons NÃO entram em jogo de ritmo/microfone (o microfone ouviria): estes componentes são pra jogos de quiz, menus e resultados.
import { h, reducedMotion } from '../util.js';
import { sfx } from '../play-sfx.js';

const A = 'assets/ui-kit/';
// Garante o estilo do kit mesmo se o aparelho abriu uma cópia velha do aluno.html (sem o <link> do ui-kit.css) com o JS já novo:
// sem isso a vitória aparece sem estilo (figurinhas gigantes, cartão cortado). Idempotente.
(function garantirCss() {
  try {
    if (typeof document === 'undefined' || document.querySelector('link[href*="ui-kit.css"]')) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/ui-kit.css'; l.setAttribute('data-uk-css', '1'); document.head.appendChild(l);
  } catch { /* sem DOM */ }
})();
export const img = (nome, alt = '', cls = '') => h('img', { src: `${A}${nome}.webp`, alt, class: cls, decoding: 'async', draggable: 'false' });
const quieto = () => { try { return reducedMotion(); } catch { return false; } };

/** Estrelas desenhadas em HTML: `n` cheias de `de` (as vazias ficam apagadas). */
export function estrelas(n, de = 3, classe = '') {
  return h('div', { class: `uk-estrelas ${classe}`.trim(), role: 'img', 'aria-label': `${n} de ${de} estrelas` },
    ...Array.from({ length: de }, (_, i) => h('span', { class: `uk-est${i < n ? ' on' : ''}`, style: `--i:${i}` }, img('d-estrela', ''))));
}

/** TELA DE RESULTADO. tipo: 'vitoria' | 'derrota' | 'nivel' | 'recompensa'.
 *  { estrelas, de, titulo, linhas:[texto], extra:[nós], botoes:[[rótulo, onclick, cor]] }. Vitória = fundo dourado do kit + Paul comemorando; derrota = card "não foi dessa" (acolhedor, sem punição). */
export function resultado({ tipo = 'vitoria', estrelas: n = 0, de = 3, titulo = '', linhas = [], extra = [], botoes = [], som = true, classes = {} } = {}) {
  const ganhou = tipo !== 'derrota';
  const arte = { vitoria: 'vitoria-topo', derrota: 'derrota', nivel: 'novo-nivel', recompensa: 'recompensa' }[tipo] || 'vitoria-topo';
  const raiz = h('section', { class: `uk-res uk-${tipo}`, role: 'status', 'aria-live': 'polite' },
    h('div', { class: 'uk-fundo', 'aria-hidden': 'true', style: `background-image:url(${A}${ganhou ? 'fundo-vitoria' : 'fundo-revanche'}.webp)` }),
    ganhou ? h('div', { class: 'uk-brilhos', 'aria-hidden': 'true' }, ...['d-brilho', 'd-estrela', 'd-nota', 'd-coroa', 'd-raio', 'd-coracao'].map((k, i) => h('span', { style: `--i:${i}` }, img(k, '')))) : null,
    h('div', { class: 'uk-miolo' }, h('div', { class: 'uk-card' }, img(arte, tipo === 'vitoria' ? 'Paul comemorando: vitória!' : tipo === 'derrota' ? 'Paul pensativo: não foi dessa, tente novamente' : tipo === 'nivel' ? 'novo nível' : 'recompensa', 'uk-card-img')),
      tipo === 'vitoria' || tipo === 'derrota' ? estrelas(n, de, classes.estrelas || '') : null,
      titulo ? h('h2', { class: `uk-titulo ${classes.titulo || ''}`.trim() }, titulo) : null, ...linhas.map((t) => h('p', { class: 'uk-linha' }, t)), ...extra,
      botoes.length ? h('div', { class: 'uk-botoes' }, ...botoes.map(([rot, fn, cor = 'amar']) => h('button', { type: 'button', class: `uk-btn ${cor}`, onclick: () => { sfx.clique(); fn && fn(); } }, rot))) : null));
  if (som) setTimeout(() => { try { (ganhou ? sfx.vitoria : sfx.derrota)(); } catch { /* sem áudio */ } }, 120);
  return raiz;
}

/** COMBO: mostra o selo x2 / x3 / x5 (5 ou mais) sobre `host`, com som, por ~1 s. Chame quando a sequência de acertos chegar em 2, 3 e 5+. */
export function combo(host, n) {
  const k = n >= 5 ? 5 : n >= 3 ? 3 : n >= 2 ? 2 : 0; if (!k || !host) return null;
  host.querySelectorAll('.uk-combo').forEach((e) => e.remove());
  const el = h('div', { class: `uk-combo k${k}`, role: 'status', 'aria-live': 'polite' }, img(`combo-${k}`, `combo x${k}`)); host.append(el);
  try { sfx.combo(k); } catch { /* sem áudio */ }
  setTimeout(() => el.remove(), quieto() ? 900 : 1100); return el;
}
/** Etiqueta rápida: 'acerto' | 'erro' | 'perfeito' | 'bom'. */
export function etiqueta(host, tipo) {
  if (!host) return null; host.querySelectorAll('.uk-tag').forEach((e) => e.remove());
  const el = h('div', { class: `uk-tag ${tipo}`, 'aria-hidden': 'true' }, img(tipo, '')); host.append(el); setTimeout(() => el.remove(), 900); return el;
}

/** CONTAGEM 3-2-1-PLAY! sobre `host` (a tela toda do jogo). Toque pula. `fim()` quando acaba. Com "reduzir movimento": mais curta e sem zoom. Devolve { cancelar }. */
export function contagem(host, fim, { ms = 650 } = {}) {
  const passos = ['3', '2', '1', 'play']; let i = 0; let parou = false; let t = 0; const q = quieto();
  const caixa = h('div', { class: `uk-contagem${q ? ' quieto' : ''}`, role: 'status', 'aria-live': 'assertive', 'aria-label': 'a rodada começa já' }); host.append(caixa);
  const acaba = () => { if (parou) return; parou = true; clearTimeout(t); caixa.remove(); fim && fim(); };
  const passo = () => { if (parou) return; const p = passos[i]; caixa.replaceChildren(img(p === 'play' ? 'contagem-play' : `contagem-${p}`, p === 'play' ? 'play!' : p, 'uk-cont-img')); caixa.dataset.p = p; try { sfx.contagem(p === 'play' ? 'play' : Number(p)); } catch { /* sem áudio */ } i++; t = setTimeout(i >= passos.length ? acaba : passo, p === 'play' ? ms * 0.9 : ms); };
  caixa.addEventListener('click', acaba); passo();
  return { cancelar() { parou = true; clearTimeout(t); caixa.remove(); } };
}

/** BARRA de progresso (HTML/CSS, valor real). icone: 'd-estrela' | 'd-nota' | 'd-raio' | 'd-coracao'. Devolve { el, set(valor, max) }. */
export function barra({ icone = 'd-nota', rotulo = 'progresso', cor = 'ouro' } = {}) {
  const fill = h('i', { class: 'uk-fill' }); const txt = h('small', { class: 'uk-barra-txt' });
  const el = h('div', { class: `uk-barra ${cor}`, role: 'progressbar', 'aria-label': rotulo, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, h('span', { class: 'uk-barra-ico' }, img(icone, '')), h('span', { class: 'uk-trilha' }, fill), txt);
  return { el, set(v, max = 100) { const p = Math.max(0, Math.min(100, max ? Math.round((100 * v) / max) : 0)); fill.style.width = `${p}%`; el.setAttribute('aria-valuenow', String(p)); txt.textContent = `${v}/${max}`; } };
}
