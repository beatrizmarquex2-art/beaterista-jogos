// Camada compartilhada de feedback (pacote "Beaterista Play · game fx" + "sons", 28/nov/2026): sons WAV e figuras (Paul, Billie, contagem, combo, recorde, vitória…).
// Não decide nada do jogo: regras, pontuação, estrelas e recordes continuam nos jogos. Aqui só se toca e se mostra.
//  * Sons: carregados DEPOIS do primeiro gesto (iOS), no máximo 4 ao mesmo tempo, volume de efeitos separado da música (inicial 40%), mudo global e "efeitos" dos jogos respeitados, calados com a aba escondida.
//  * Figuras: animação só com transform/opacity (CSS `.fx-*`); com "reduzir movimento" só aparecem e somem.
import { audio, out, isMuted } from '../audio.js';
import { soundOn } from './base.js';
import { reducedMotion } from '../util.js';

export const SONS = ['abrir', 'acerto', 'agachar', 'chave', 'clique', 'coletar', 'combo', 'contagem', 'erro', 'fim_tempo', 'nota_do', 'nota_mi', 'nota_re', 'nota_sol', 'pista', 'porta', 'pular', 'tap', 'vitoria'];
export const IMAGENS = ['paul-incentivo', 'paul-acerto', 'paul-refletindo', 'billie-acerto', 'billie-incentivo', 'billie-joinha', 'contagem-3', 'contagem-2', 'contagem-1', 'play', 'combo', 'recorde', 'vitoria', 'confete', 'estrela', 'proxima-fase'];
export const MAX_VOZES = 4;
const DIR_SOM = 'assets/sons/fx/'; const DIR_IMG = 'assets/jogos/fx/';
export const srcImg = (nome) => `${DIR_IMG}${nome}.webp`;

/* ---------- volume dos efeitos (independente da música) ---------- */
const KV = 'bt-sfx-vol';
export const volumeSfx = () => { let v = NaN; try { v = parseFloat(localStorage.getItem(KV)); } catch { /* sem armazenamento */ } return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.4; };
export const setVolumeSfx = (v) => { try { localStorage.setItem(KV, String(Math.max(0, Math.min(1, v)))); } catch { /* sem armazenamento */ } };

/* ---------- sons ---------- */
const bufs = new Map(); const pend = new Map(); let vozes = 0;
async function baixa(nome) {
  if (bufs.has(nome)) return bufs.get(nome); if (pend.has(nome)) return pend.get(nome);
  const p = (async () => {
    try { const r = await fetch(`${DIR_SOM}${nome}.wav`); if (!r.ok) return null; const c = audio(false); if (!c) return null; const b = await c.decodeAudioData(await r.arrayBuffer()); bufs.set(nome, b); return b; } catch { return null; } finally { pend.delete(nome); }
  })();
  pend.set(nome, p); return p;
}
/** Pré-carrega (chame depois de um gesto do usuário). Sem argumento = todos. */
export const carregar = (lista = SONS) => Promise.all(lista.map(baixa));
/** Toca um som do pacote. Devolve true se tocou (false = ainda carregando, mudo, aba escondida ou sem áudio: quem chama pode usar o som antigo). */
export function tocar(nome, { vol = 1, atraso = 0 } = {}) {
  try {
    if (isMuted() || !soundOn() || (typeof document !== 'undefined' && document.hidden)) return false;
    const b = bufs.get(nome); if (!b) { baixa(nome); return false; }
    if (vozes >= MAX_VOZES) return false;
    const c = audio(); const s = c.createBufferSource(); const g = c.createGain(); s.buffer = b; g.gain.value = Math.max(0, Math.min(1.5, volumeSfx() * vol));
    s.connect(g); g.connect(out()); vozes++; s.onended = () => { vozes = Math.max(0, vozes - 1); try { g.disconnect(); } catch { /* ok */ } }; s.start(c.currentTime + 0.005 + atraso); return true;
  } catch { return false; }
}
/** Estado pra teste. */
export const estadoFx = () => ({ carregados: [...bufs.keys()], vozes });
if (typeof document !== 'undefined') {
  const primeiro = () => { carregar(['acerto', 'erro', 'vitoria', 'clique', 'coletar', 'combo']); };
  ['pointerdown', 'touchend', 'keydown'].forEach((ev) => document.addEventListener(ev, primeiro, { capture: true, passive: true, once: true }));
}

/* ---------- Detetive Note, Figurix e Fuga: o `acerto/erro/vitória` do feedback.js passa a ser o WAV do pacote (só nessas telas) ---------- */
const PERFIL_FB = [[/^#\/jogos\/(detetive|figurix)(\/|$|\?)/, { win: 'acerto', lose: 'erro', great: 'vitoria' }], [/^#\/dicas\/fuga(\/|$|\?)/, { win: 'acerto', lose: 'erro' }]];
export const perfilDoFeedback = (hash = typeof location !== 'undefined' ? location.hash : '') => { const r = PERFIL_FB.find(([re]) => re.test(String(hash || ''))); return r ? r[1] : null; };
if (typeof window !== 'undefined') window.__bfxFB = (kind) => { const p = perfilDoFeedback(); return !!(p && p[kind] && tocar(p[kind])); };

/* ---------- figuras animadas ---------- */
const imgs = new Map();
export const preImagens = (lista = IMAGENS) => lista.forEach((n) => { if (!imgs.has(n)) { const i = new Image(); i.decoding = 'async'; i.src = srcImg(n); imgs.set(n, i); } });
/** Mostra uma figura sobre `host` por `ms` e some sozinha. Não bloqueia toque nenhum (pointer-events: none). Devolve { remove() }. */
export function figura(host, nome, { ms = 700, cls = '', texto = '', alt = '' } = {}) {
  if (!host) return { remove() {} };
  const el = document.createElement('div'); el.className = `bfx-fig bfx-${nome}${cls ? ` ${cls}` : ''}`; el.setAttribute('aria-hidden', 'true'); el.style.setProperty('--fx-ms', `${ms}ms`);
  const im = document.createElement('img'); im.src = srcImg(nome); im.alt = alt; im.draggable = false; el.append(im);
  if (texto) { const t = document.createElement('b'); t.className = 'bfx-txt'; t.textContent = texto; el.append(t); }
  host.append(el); const t1 = setTimeout(() => el.remove(), ms + 60);
  return { remove() { clearTimeout(t1); el.remove(); } };
}
/** Reação pequena do Paul ou da Billie (alternando): acerto 700 ms, erro 900 ms (a faixa pedida é 500–900 ms). Não bloqueia nada. */
let alt = 0;
export function reacao(host, acertou) {
  alt = (alt + 1) % 2; const quem = alt ? 'paul' : 'billie';
  return figura(host, acertou ? `${quem}-acerto` : (quem === 'paul' ? 'paul-refletindo' : 'billie-incentivo'), { ms: acertou ? 700 : 900, cls: 'bfx-reacao' });
}
export const DURACAO_CONTAGEM = { intro: 650, numero: 1000, play: 500 };
/** Antes da partida: Paul incentivando 650 ms, 3 · 2 · 1 (1 s cada) e PLAY 500 ms. `aoLiberar` roda só depois do PLAY (aí liga o relógio e os controles). `fator` 0 pula tudo (testes). Devolve { cancelar() }. */
export function contagem(host, { aoLiberar, fator = 1, silencio = false } = {}) {
  const ts = []; let feito = false; let cur = null;
  const mostra = (nome, ms) => { if (cur) cur.remove(); cur = figura(host, nome, { ms: Math.max(60, ms * fator), cls: 'bfx-grande' }); };
  const som = (n) => { if (!silencio) tocar(n); };
  const passos = [[0, () => { mostra('paul-incentivo', DURACAO_CONTAGEM.intro); som('abrir'); }], [DURACAO_CONTAGEM.intro, () => { mostra('contagem-3', DURACAO_CONTAGEM.numero); som('contagem'); }]];
  let t = DURACAO_CONTAGEM.intro + DURACAO_CONTAGEM.numero; passos.push([t, () => { mostra('contagem-2', DURACAO_CONTAGEM.numero); som('contagem'); }]);
  t += DURACAO_CONTAGEM.numero; passos.push([t, () => { mostra('contagem-1', DURACAO_CONTAGEM.numero); som('contagem'); }]);
  t += DURACAO_CONTAGEM.numero; passos.push([t, () => { mostra('play', DURACAO_CONTAGEM.play); som('acerto'); }]);
  t += DURACAO_CONTAGEM.play; passos.push([t, () => { if (feito) return; feito = true; try { aoLiberar && aoLiberar(); } catch { /* o jogo trata */ } }]);
  if (fator <= 0) { feito = true; try { aoLiberar && aoLiberar(); } catch { /* o jogo trata */ } return { cancelar() {} }; }
  preImagens(['paul-incentivo', 'contagem-3', 'contagem-2', 'contagem-1', 'play']);
  for (const [ms, fn] of passos) ts.push(setTimeout(fn, ms * fator));
  return { cancelar() { feito = true; ts.forEach(clearTimeout); if (cur) cur.remove(); document.querySelectorAll('.bfx-grande').forEach((e) => e.remove()); } };
}
export const prefereMenosMovimento = () => reducedMotion();
