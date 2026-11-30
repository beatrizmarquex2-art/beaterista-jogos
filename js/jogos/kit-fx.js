// KIT DOS 4 JOGOS (Hero Drum, Rudimentix, Toca Aqui, Figurix): peças ilustradas da Bea, efeitos visuais e sons de interface COMPARTILHADOS.
// Não mexe em regra, pontuação, progresso nem no áudio pedagógico: só desenha por cima e toca os jingles quando for seguro.
//  * Peças: assets/jogos/kit/*.webp (PNGs do kit, só reduzidos). Sons: assets/jogos/kit/sons/*.wav (9 efeitos de interface).
//  * Volume dos efeitos é INDEPENDENTE (config própria `bt-kit-fx`, controle `kitConfigEl()`); nunca passa pelo volume/mudo dos instrumentos.
//  * `guarda(fn)`: o jogo diz quando o áudio dele (metrônomo, pistas, exercício) está tocando; nesse tempo os jingles NÃO tocam (só o visual).
import { h } from '../util.js';
import { audio } from '../audio.js';
import { reduced } from './base.js';

export const KIT = 'assets/jogos/kit/';
const TAM = { acerto: [100, 104], amplificador: [324, 301], baqueta: [280, 274], baquetas: [264, 265], 'billie-acerto': [340, 340], 'billie-incentivo': [340, 340], 'billie-joinha': [340, 340], 'cabeca-preenchida': [256, 256], 'cabeca-vazada': [256, 256], caixa: [352, 240], 'colcheia-mascote': [317, 329], 'colchete-1': [256, 256], 'colchete-2': [256, 256], combo: [340, 340], confete: [340, 340], 'contagem-1': [340, 340], 'contagem-2': [340, 340], 'contagem-3': [340, 340], coroa: [143, 118], erro: [94, 101], estrela: [340, 340], haste: [256, 256], 'icone-audio': [82, 70], 'icone-fones': [78, 74], metronomo: [274, 348], 'minima-mascote': [272, 325], 'pad-amarelo': [326, 251], 'pad-ciano': [327, 250], 'pad-estudo': [299, 301], 'pad-rosa': [326, 250], 'pad-verde': [332, 251], 'paul-acerto': [340, 340], 'paul-bateria': [340, 334], 'paul-bateria-vitoria': [303, 340], 'paul-boa': [162, 183], 'paul-erro': [128, 187], 'paul-foco': [157, 186], 'paul-incentivo': [340, 340], 'paul-pensando': [134, 186], 'paul-refletindo': [340, 340], play: [340, 340], 'proxima-fase': [340, 340], recorde: [340, 340], 'semibreve-mascote': [323, 289], 'seminima-mascote': [278, 325], 'simbolo-colcheia': [134, 176], 'simbolo-minima': [87, 176], 'simbolo-semibreve': [121, 69], 'simbolo-semicolcheia': [134, 176], 'simbolo-seminima': [87, 176], vitoria: [340, 340] };
export const src = (nome) => `${KIT}${nome}.webp`;
export const TEXTURA = src('textura-azul');
/** <img> de uma peça. Vazio em `alt` = só enfeite (leitores de tela pulam). */
export function peca(nome, classe = '', alt = '') {
  const t = TAM[nome] || [];
  return h('img', { class: classe, src: src(nome), alt, width: t[0], height: t[1], decoding: 'async', draggable: 'false' });
}

/* ---------- CSS (carrega uma vez, sem mexer nos .html) ---------- */
const css = new Map();
export function carregaCss(nome) {
  if (css.has(nome)) return css.get(nome);
  const p = new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = `css/${nome}.css`; l.onload = () => ok(true); l.onerror = () => ok(false); document.head.append(l); });
  css.set(nome, p); return p;
}

/* ---------- configuração dos efeitos (independente do volume dos instrumentos) ---------- */
const CFG = 'bt-kit-fx';
const lerCfg = () => { try { const c = JSON.parse(localStorage.getItem(CFG) || '{}'); return { vol: Number.isFinite(c.vol) ? Math.min(1, Math.max(0, c.vol)) : 0.7, mudo: !!c.mudo, anima: c.anima !== false }; } catch { return { vol: 0.7, mudo: false, anima: true }; } };
const gravaCfg = (c) => { try { localStorage.setItem(CFG, JSON.stringify(c)); } catch { /* sem armazenamento */ } };
let cfg = lerCfg();
export const config = () => ({ ...cfg });
export function setConfig(patch) { cfg = { ...cfg, ...patch }; gravaCfg(cfg); }
const semMovimento = () => reduced() || !cfg.anima;

/** Botão ⚙ com o painel "efeitos do jogo": volume e mudo próprios dos efeitos (os instrumentos e o metrônomo não mudam). */
export function kitConfigEl() {
  const vol = h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(cfg.vol * 100)), 'aria-label': 'volume dos efeitos', oninput: (e) => { setConfig({ vol: Number(e.target.value) / 100 }); } });
  const mudo = h('input', { type: 'checkbox', 'aria-label': 'silenciar os efeitos', checked: cfg.mudo || undefined, onchange: (e) => setConfig({ mudo: e.target.checked }) });
  const anima = h('input', { type: 'checkbox', 'aria-label': 'animações dos efeitos', checked: cfg.anima || undefined, onchange: (e) => setConfig({ anima: e.target.checked }) });
  const box = h('div', { class: 'kit-cfg-box', role: 'group', 'aria-label': 'efeitos do jogo', hidden: true },
    h('b', {}, 'efeitos do jogo'), h('label', {}, 'volume ', vol), h('label', { class: 'kit-cfg-l' }, mudo, ' sem som nos efeitos'), h('label', { class: 'kit-cfg-l' }, anima, ' animações'),
    h('small', {}, 'só vale pros efeitos (acerto, combo, vitória…). o som dos instrumentos e do metrônomo não muda.'));
  const btn = h('button', { type: 'button', class: 'kit-cfg-btn', 'aria-label': 'ajustar os efeitos do jogo', 'aria-expanded': 'false', onclick: () => { box.hidden = !box.hidden; btn.setAttribute('aria-expanded', String(!box.hidden)); precarregaSons(); } }, '⚙');
  return h('div', { class: 'kit-cfg' }, btn, box);
}

/* ---------- sons de interface ---------- */
export const SONS = ['abrir', 'acerto', 'clique', 'coletar', 'combo', 'contagem', 'erro', 'fim_tempo', 'vitoria'];
const bufs = new Map(); let carregando = null; let guardaFn = null; let fila = 0;
/** O jogo registra aqui "o áudio pedagógico/ritmo está tocando agora?" (true = não tocar jingles). Devolve a função que desfaz. */
export function guarda(fn) { guardaFn = fn; return () => { if (guardaFn === fn) guardaFn = null; }; }
/** Baixa e decodifica os 9 sons (chamar depois de um toque do usuário: compatível com iOS). Reaproveita o AudioContext do app. */
export function precarregaSons() {
  if (carregando) return carregando;
  carregando = (async () => {
    let c; try { c = audio(); } catch { return false; }
    await Promise.all(SONS.map(async (n) => { try { const r = await fetch(`${KIT}sons/${n}.wav`); const b = await r.arrayBuffer(); bufs.set(n, await new Promise((ok, no) => c.decodeAudioData(b, ok, no))); } catch { /* sem esse som */ } }));
    return true;
  })();
  return carregando;
}
/** Toca um efeito. Não toca se estiver mudo, se o jogo disse que o áudio dele está tocando (guarda) ou se o som ainda não carregou. `forca` ignora a guarda (só pra telas de fim). */
export function som(nome, { vol = 1, forca = false } = {}) {
  if (cfg.mudo || cfg.vol <= 0) return false;
  if (!forca && guardaFn && guardaFn()) return false;
  const b = bufs.get(nome); if (!b) { precarregaSons(); return false; }
  try {
    const c = audio(); const s = c.createBufferSource(); const g = c.createGain(); s.buffer = b; g.gain.value = Math.min(1, cfg.vol * vol); s.connect(g); g.connect(c.destination); s.start(); fila++; s.onended = () => { fila--; try { s.disconnect(); g.disconnect(); } catch { /* ok */ } };
    return true;
  } catch { return false; }
}
export const tocandoEfeito = () => fila > 0;

/* ---------- efeitos visuais (camadas dentro da raiz do jogo; não bloqueiam o toque) ---------- */
const camada = (raiz, classe) => { const el = h('div', { class: `kit-fx ${classe}`, 'aria-hidden': 'true' }); raiz.append(el); return el; };
const some = (el, ms) => setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), semMovimento() ? 0 : 220); }, ms);
const avisa = (raiz, texto) => { let v = raiz.querySelector(':scope > .kit-voz'); if (!v) { v = h('p', { class: 'kit-voz', role: 'status', 'aria-live': 'polite' }); raiz.append(v); } v.textContent = texto; }; // leitor de tela

/** Selo que "pula" no centro (acerto, erro, combo, recorde…). `nome` = peça do kit. Some sozinho. */
export function selo(raiz, nome, { ms = 650, alt = '', classe = '' } = {}) {
  const el = camada(raiz, `kit-selo ${classe}`); el.append(peca(nome, '', '')); if (alt) avisa(raiz, alt); some(el, ms); return el;
}
/** Reação de personagem no canto: `quem` = 'paul' | 'billie'; `tipo` = 'acerto' | 'erro' | 'incentivo' | 'boa' | 'pensando'. Robôs: não humanizar. */
const REACOES = { paul: { acerto: 'paul-acerto', erro: 'paul-erro', incentivo: 'paul-incentivo', boa: 'paul-boa', pensando: 'paul-pensando', refletindo: 'paul-refletindo', foco: 'paul-foco' }, billie: { acerto: 'billie-acerto', erro: 'billie-incentivo', incentivo: 'billie-incentivo', boa: 'billie-joinha', joinha: 'billie-joinha' } };
export function reacao(raiz, tipo, { quem = 'paul', ms = 900, canto = 'esq' } = {}) {
  const nome = (REACOES[quem] || REACOES.paul)[tipo] || (REACOES[quem] || REACOES.paul).boa; const el = camada(raiz, `kit-reacao ${canto}`); el.append(peca(nome, '', '')); some(el, ms); return el;
}
/** Distintivo de combo: "combo!" + multiplicador dinâmico. Chame de novo a cada combo novo (só mostra de 3 em diante). */
export function combo(raiz, n) {
  if (n < 3) return null; const el = camada(raiz, 'kit-combo'); el.append(peca('combo', '', ''), h('b', {}, `×${n}`)); som('combo'); avisa(raiz, `combo ${n}`); some(el, 750); return el;
}
/** Novo recorde: só chame quando o recorde REAL for superado. */
export function recorde(raiz) {
  const el = camada(raiz, 'kit-recorde'); el.append(peca('confete', 'kit-confete', ''), peca('recorde', '', '')); som('vitoria', { forca: true }); avisa(raiz, 'novo recorde!'); some(el, 1800); return el;
}
/** Transição entre fases: a plaquinha "próxima fase" cruza a tela. */
export function transicaoFase(raiz, { ms = 900 } = {}) {
  const el = camada(raiz, 'kit-transicao'); el.append(peca('proxima-fase', '', '')); som('coletar', { forca: true }); some(el, ms); return el;
}
/** Animação de abertura do jogo (título + som "abrir"). Devolve uma promessa que resolve quando acaba. */
export function abertura(raiz, { titulo = '', sub = '', ms = 900 } = {}) {
  return new Promise((ok) => {
    const el = camada(raiz, 'kit-abertura'); el.append(h('b', {}, titulo), sub ? h('small', {}, sub) : null); som('abrir', { forca: true }); avisa(raiz, titulo);
    const t = setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); ok(); }, semMovimento() ? 0 : 220); }, semMovimento() ? 250 : ms);
    el.addEventListener('click', () => { clearTimeout(t); el.remove(); ok(); }, { once: true });
  });
}
/** Contagem regressiva 3-2-1 + PLAY (fora do relógio musical: o jogo só começa quando a promessa resolve). `cancela()` interrompe. */
export function contagem(raiz, { passos = 3, intervaloMs = 750, final = true } = {}) {
  let parou = false; const timers = []; const el = camada(raiz, 'kit-contagem'); el.style.pointerEvents = 'auto';
  const p = new Promise((ok) => {
    let n = passos;
    const tick = () => {
      if (parou) return; if (n > 0) { el.replaceChildren(peca(`contagem-${Math.min(3, n)}`, 'kit-num', String(n))); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); som('contagem', { forca: true }); avisa(raiz, String(n)); n--; timers.push(setTimeout(tick, intervaloMs)); }
      else if (final) { el.replaceChildren(peca('play', 'kit-num', 'valendo!')); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); som('clique', { forca: true }); avisa(raiz, 'valendo'); timers.push(setTimeout(() => { el.remove(); ok(true); }, 520)); }
      else { el.remove(); ok(true); }
    };
    tick();
  });
  return { promessa: p, cancela() { parou = true; timers.forEach(clearTimeout); el.remove(); } };
}
/** Cartões de fim de jogo (artes da Bea, 30/nov/2026): a arte traz título, mascote, estrelas e botão desenhados. O texto e as ações de verdade continuam no HTML:
 *  o botão principal fica por cima do botão desenhado (transparente, só o foco aparece) e as outras ações viram botões embaixo do cartão. `bx`/`by`/`bw`/`bh` = onde está o botão desenhado (% do cartão). */
const CARTAO = { vitoria: { bx: 17, by: 78, bw: 63, bh: 11 }, recorde: { bx: 25, by: 85, bw: 47, bh: 12 }, 'nao-foi': { bx: 14, by: 80, bw: 71, bh: 12 }, derrota: { bx: 18, by: 77, bw: 63, bh: 13 } };
function cartaoFim(el, arte, { estrelas = 0, acoes = [], sub = '', titulo = '' }) {
  const m = CARTAO[arte] || CARTAO.vitoria; const nome = arte === 'vitoria' ? `fim-vitoria-${Math.min(3, Math.max(1, estrelas))}` : `fim-${arte}`;
  const [prim, ...outras] = acoes; const mk = ([t, fn, pri], extra = '') => h('button', { type: 'button', class: `kit-btn${pri ? ' pri' : ''}${extra}`, onclick: () => { som('clique', { forca: true }); fn(); } }, t);
  const btn = prim ? mk([prim[0], prim[1], true], ' kit-cartao-btn') : null; if (btn) btn.setAttribute('style', `left:${m.bx}%;top:${m.by}%;width:${m.bw}%;height:${m.bh}%`);
  el.classList.add('kit-com-cartao');
  const card = h('div', { class: 'kit-cartao', role: 'img', 'aria-label': titulo }, h('img', { class: 'kit-cartao-img', src: src(nome), alt: '', width: 560, height: 700, decoding: 'async', draggable: 'false' }), btn);
  return { card, extras: [sub ? h('p', { class: 'kit-fim-sub kit-cartao-sub' }, sub) : null, outras.length ? h('div', { class: 'kit-acoes kit-cartao-outras' }, ...outras.map((a) => mk(a))) : null] };
}
/** Tela de vitória: o cartão "VITÓRIA!" (1 a 3 estrelas acesas) ou, se bateu o recorde, "NOVO RECORDE!". */
export function vitoria(raiz, { estrelas = 0, titulo = 'vitória!', sub = '', mascote = 'paul-bateria-vitoria', acoes = [], novoRecorde = false } = {}) {
  const el = camada(raiz, 'kit-fim kit-vitoria'); el.removeAttribute('aria-hidden'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', titulo);
  const { card, extras } = cartaoFim(el, novoRecorde ? 'recorde' : 'vitoria', { estrelas, acoes, sub, titulo });
  el.append(peca('confete', 'kit-confete', ''), card, h('b', { class: 'kit-so-leitor' }, titulo),
    h('div', { class: `kit-estrelas${novoRecorde ? ' kit-estrelas-mini' : ''}`, role: 'img', 'aria-label': `${estrelas} de 3 estrelas` }, ...[0, 1, 2].map((k) => h('span', { class: k < estrelas ? 'on' : '', style: `--k:${k}` }, peca('estrela', '', '')))),
    peca(mascote, 'kit-fim-mascote', ''), novoRecorde ? h('span', { class: 'kit-fim-recorde kit-so-leitor' }, 'novo recorde!') : null, ...extras);
  som('vitoria', { forca: true }); avisa(raiz, titulo); const b = el.querySelector('button'); if (b) b.focus(); return el;
}
/** Tela de derrota: só incentivo (sem punir) com o cartão "NÃO FOI DESSA VEZ" (`arte: 'derrota'` usa o cartão "DERROTA, mas você pode melhorar"). */
export function derrota(raiz, { titulo = 'quase lá!', sub = 'tenta de novo, você consegue.', mascote = 'paul-incentivo', acoes = [], arte = 'nao-foi' } = {}) {
  const el = camada(raiz, 'kit-fim kit-derrota'); el.removeAttribute('aria-hidden'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', titulo);
  const { card, extras } = cartaoFim(el, arte, { acoes, sub, titulo });
  el.append(card, peca(mascote, 'kit-fim-mascote grande', ''), h('b', { class: 'kit-fim-tit kit-so-leitor' }, titulo), ...extras);
  som('fim_tempo', { forca: true }); avisa(raiz, titulo); const b = el.querySelector('button'); if (b) b.focus(); return el;
}
/** Tira todas as camadas de efeito e os avisos (ao sair, reiniciar ou pausar). */
export function limpaFx(raiz) { raiz.querySelectorAll(':scope > .kit-fx').forEach((e) => e.remove()); }
/** Esquenta as peças mais usadas (reações, selos, contagem) quando o navegador estiver livre. */
let esquentou = false;
export function esquenta(extras = []) {
  if (esquentou && !extras.length) return; esquentou = true;
  const nomes = ['paul-acerto', 'paul-erro', 'paul-boa', 'paul-incentivo', 'billie-acerto', 'billie-incentivo', 'billie-joinha', 'acerto', 'erro', 'combo', 'contagem-3', 'contagem-2', 'contagem-1', 'play', ...extras];
  const ir = () => nomes.forEach((n) => { const i = new Image(); i.decoding = 'async'; i.src = src(n); });
  if ('requestIdleCallback' in window) requestIdleCallback(ir, { timeout: 2500 }); else setTimeout(ir, 800);
}
