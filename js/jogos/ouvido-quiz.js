// Uma fase dos jogos de ouvido (3ª ou 5ª, que acorde é, maior ou menor): o Paul toca, a pessoa escolhe a resposta.
// O jogo entrega: gera(fase) -> rodadas, ouvir, opções, resposta certa e explicação. Quem mostra mapa, estrelas e resultado é o ouvido-mundo.js.
// Mundo do Ouvido 2.0 (30/nov/2026): só a apresentação mudou (cabeçalho, botão de ouvir com onda, respostas em grade, pausa, rodapé). As regras, os sorteios,
// o áudio e as estrelas são os mesmos de antes.
import { h } from '../util.js';
import { silence } from '../audio.js';
import { musicaPausa, musicaVolta } from './musica.js';
import { somErro } from './vivo-ui.js';
import { estrelasAcertos } from './ouvido-logic.js';
import { contagem, barra, combo, etiqueta } from '../ui-kit/kit.js';
import { corSrc } from '../paul-cor.js';

const IMG = (n) => `assets/mundo-ouvido/${n}.webp`;
const TITULOS = { terca: '3ª ou 5ª?', 'acorde-ouvido': 'Que acorde é?', 'maior-menor': 'Maior ou menor?' };
const icone = (n, cls = '') => h('img', { class: `ov-ic ${cls}`.trim(), src: IMG(n), alt: '', draggable: 'false', decoding: 'async' });

/** Joga uma fase. `def` = { id, gera(f), ouvir(r, f), opcoes(r, f), certa(r), explica(r, f), pergunta(r, f) }. `fim({ est, certas, total })` quando acaba.
 *  `ops` fica por compatibilidade (mapa/refazer): a pausa é a da moldura dos jogos. */
export function jogaQuiz(host, def, f, fim, ops = {}) {
  const root = h('div', { class: `jg vv vv-ouvido vv-${def.id} ov-rodada` }); host.replaceChildren(root);
  let gone = false; let timers = []; let estado = 'jogo'; let i = 0; let certas = 0; let seq = 0; let travado = true; let pausado = false; let tocando = false; const pend = []; const rodadas = def.gera(f); let cont = null;
  const depois = (fn, ms) => { timers.push(setTimeout(() => { if (gone) return; if (pausado) pend.push(fn); else fn(); }, ms)); };

  /* ---------- peças de tela ---------- */
  const msg = h('p', { class: 'vv-msg ov-pergunta', role: 'status', 'aria-live': 'polite' });
  const opcEl = h('div', { class: 'vv-opcoes ov-opcoes', role: 'group', 'aria-label': 'respostas' });
  const rotuloOuvir = h('span', { class: 'ov-ouvir-t' }, 'ouvir');
  const onda = h('span', { class: 'ov-onda', 'aria-hidden': 'true' }, h('img', { src: IMG('audio_wave'), alt: '', draggable: 'false' }));
  const de = h('button', { type: 'button', class: 'vv-de ov-ouvir', 'aria-label': 'ouvir o som' }, icone('icon_listen', 'ov-ouvir-i'), rotuloOuvir, onda);
  const paul = h('img', { class: 'ov-paul', src: corSrc('festa'), alt: '', draggable: 'false', hidden: true });
  const fb = h('span', { class: 'ov-fb', 'aria-hidden': 'true' });
  const rod = h('span', { class: 'vv-rod' }); const cert = h('span', { class: 'vv-vidas' });
  const prog = barra({ icone: 'd-nota', rotulo: 'progresso da fase' }); prog.set(0, rodadas.length); prog.el.classList.add('ov-prog'); // barra do kit (a mesma dos outros jogos), com a cara nova
  const estrelas = h('span', { class: 'ov-estrelas', role: 'img', 'aria-label': 'estrelas da fase: aparecem no fim' }, ...[0, 1, 2].map(() => icone('icon_star_empty')));
  const pe = h('div', { class: 'ov-pe vv-placar' }, h('span', { class: 'ov-pe-n' }, icone('icon_target'), rod), estrelas, cert);
  const cabeca = h('div', { class: 'ov-head' }, h('h2', { class: 'ov-titulo' }, TITULOS[def.id] || 'Mundo do Ouvido'));
  const cartao = h('div', { class: 'ov-card' }, msg, de, opcEl, h('div', { class: 'ov-reage' }, fb, paul));
  root.replaceChildren(cabeca, prog.el, cartao, pe);

  const placar = () => { rod.textContent = `${Math.min(i + 1, rodadas.length)} de ${rodadas.length}`; cert.textContent = `certas: ${certas}`; };
  const marcaProg = () => prog.set(i, rodadas.length);
  const tocandoOn = (on) => { tocando = on; root.classList.toggle('tocando', on); rotuloOuvir.textContent = on ? 'tocando…' : (jaOuviu ? 'ouvir de novo' : 'ouvir'); de.setAttribute('aria-busy', String(on)); };
  let jaOuviu = false;

  /* ---------- áudio: um som por vez, nada por cima do exercício ---------- */
  const para = () => { try { silence(); } catch { /* sem áudio */ } tocandoOn(false); };
  const ouvir = () => {
    if (estado !== 'jogo' || !rodadas[i] || pausado || tocando) return;
    musicaPausa(); const ms = def.ouvir(rodadas[i], f); jaOuviu = true; travado = true; tocandoOn(true);
    depois(() => { travado = false; }, Math.min(ms, 1000));
    timers.push(setTimeout(() => { if (!gone && tocando) tocandoOn(false); }, ms));
  };
  const rodada = () => {
    const r = rodadas[i]; estado = 'jogo'; jaOuviu = false; placar(); msg.textContent = def.pergunta(r, f); travado = true; paul.hidden = true; fb.replaceChildren(); cartao.classList.remove('certo', 'errado');
    para(); rotuloOuvir.textContent = 'ouvir';
    opcEl.replaceChildren(...def.opcoes(r, f).map(([v, txt]) => h('button', { type: 'button', class: 'vv-opcao ov-opcao', 'data-v': String(v), onclick: (e) => responde(v, e.currentTarget) }, h('span', { class: 'ov-opcao-t' }, txt), h('i', { class: 'ov-opcao-m', 'aria-hidden': 'true' }))));
    depois(ouvir, 350);
  };
  function responde(v, el) {
    if (estado !== 'jogo' || travado || pausado) return; const r = rodadas[i]; const ok = String(v) === String(def.certa(r)); estado = 'pausa'; travado = true;
    para(); // a resposta corta o som: nada de efeito por cima do exercício
    opcEl.querySelectorAll('.vv-opcao').forEach((b) => { b.disabled = true; if (b.dataset.v === String(def.certa(r))) { b.classList.add('ok'); b.querySelector('.ov-opcao-m').textContent = '✓'; } });
    cartao.classList.add(ok ? 'certo' : 'errado'); paul.src = corSrc(ok ? 'festa' : 'duvida'); paul.hidden = false; fb.replaceChildren(icone(ok ? 'feedback_correct' : 'feedback_retry'));
    if (ok) { certas++; seq++; msg.textContent = 'certo! isso aí.'; if (seq === 2 || seq === 3 || (seq >= 5 && seq % 5 === 0)) combo(root, seq); else etiqueta(root, 'acerto'); }
    else { seq = 0; etiqueta(root, 'erro'); somErro(); const mau = el || opcEl.querySelector(`[data-v="${v}"]`); if (mau) { mau.classList.add('bad'); mau.querySelector('.ov-opcao-m').textContent = '✗'; } msg.textContent = def.explica(r, f); }
    placar(); i++; marcaProg();
    if (i >= rodadas.length) depois(acabou, ok ? 900 : 2300); else depois(rodada, ok ? 900 : 2300);
  }
  function acabou() { estado = 'fim'; musicaVolta(); fim({ est: estrelasAcertos(certas, rodadas.length), certas, total: rodadas.length }); }

  /* ---------- pausa: a moldura dos jogos (views/jogos.js) mostra a tela de pausa e chama pausar()/retomar(); aqui só congelamos o som e os tempos ---------- */
  const pausar = () => { if (pausado || estado === 'fim') return; pausado = true; para(); };
  const retomar = () => { if (!pausado) return; pausado = false; while (pend.length) { const fn = pend.shift(); fn(); } };
  de.addEventListener('click', () => { if (estado === 'jogo') ouvir(); });

  window.__ouvido = { jogo: def.id, responde: (v) => { travado = false; responde(v); }, get rodada() { return rodadas[i]; }, get certa() { return rodadas[i] ? def.certa(rodadas[i]) : null; }, get estado() { return estado; } }; // só pra teste
  placar(); marcaProg();
  if (window.__ukSemContagem) rodada(); else { estado = 'contagem'; cont = contagem(root, () => { if (!gone) rodada(); }, { ms: 520 }); } // 3-2-1-PLAY antes da fase (toque pula)
  return { pausar, retomar, destroy() { gone = true; if (cont) cont.cancelar(); timers.forEach(clearTimeout); try { silence(); } catch { /* sem áudio */ } musicaVolta(); delete window.__ouvido; } };
}
