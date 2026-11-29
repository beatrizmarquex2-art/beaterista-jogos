// HERO DRUM no kit visual da Bea (palco com o Paul, pads ilustrados, efeitos). SÓ desenha por cima do motor de assets/rhythm-games/rhythm-games.js:
// tempo, notas, pontos, estrelas, progresso e acesso continuam os de sempre. O motor chama estes ganchos (window.__kitHD) quando o kit está ligado:
//   on() · cor(i) · playHTML(...) · intro({song,start}) · cancela() · julga(res,lane,S,estrela,txt) · fim(S,perdeu)
import { h } from '../util.js';
import * as K from './kit-fx.js';

const CORES = ['#f35cbf', '#ffd247', '#49d4ed', '#70dc89', '#ff9d4a']; // rosa, amarelo, ciano, verde (+ laranja na 5ª tecla do difícil)
const PADS = ['pad-rosa', 'pad-amarelo', 'pad-ciano', 'pad-verde', 'pad-amarelo'];
const ROT = { pp: 'PERFEITO+', perfect: 'PERFEITO', great: 'ÓTIMO', good: 'BOM', miss: 'ERROU' };

/** Liga o kit no Hero Drum. Devolve a função que desliga (ao sair da tela). */
export function ativaHeroDrum({ frame } = {}) {
  let ligado = true; let tok = 0; let ct = null; let fimRoot = null; let primeira = true; let ultima = null; let offGuarda = () => {};
  const BR = () => window.BeaterRhythm;
  K.carregaCss('kit'); K.carregaCss('kit-hero-drum'); K.esquenta(['paul-bateria', 'paul-bateria-vitoria', 'amplificador', 'pad-rosa', 'pad-amarelo', 'pad-ciano', 'pad-verde', 'vitoria', 'estrela', 'recorde', 'proxima-fase']);
  if (frame) frame.classList.add('hd-host');
  // jingles NÃO tocam por cima do áudio rítmico: a guarda diz "a música está tocando" enquanto a fase é 'play'
  offGuarda = K.guarda(() => { try { return !!BR() && BR().fase() === 'play'; } catch { return false; } });
  const wrap = () => document.querySelector('.kit-hd.hd');
  const palco = () => document.querySelector('.kit-hd .hd-palco');
  const clica = (act) => { const b = document.querySelector(`[data-act="${act}"]`); if (b) b.click(); };

  function limpaFim() { if (fimRoot) { fimRoot.remove(); fimRoot = null; } }
  function cancela() {
    tok++; if (ct) { try { ct.cancela(); } catch { /* ok */ } ct = null; }
    limpaFim();
  }

  /** Abertura (só na 1ª vez) + transição de fase (quando muda a música). Depois entra a contagem do próprio jogo (a única). */
  async function intro({ song, start }) {
    const meu = ++tok; const raiz = wrap(); if (!raiz) { start(); return; }
    K.precarregaSons();
    const nova = ultima && song && ultima !== song.id;
    ultima = song ? (song._base ? song._base.id : song.id) : null;
    if (primeira) { primeira = false; await K.abertura(raiz, { titulo: 'Hero Drum', sub: (song && song.name) || '', ms: 800 }); if (meu !== tok) return; }
    else if (nova) K.transicaoFase(raiz, { ms: 800 });
    if (meu !== tok) return;
    // só UMA contagem (pedido da Bea): fica a do próprio jogo, que é a musical (cliques no andamento da música). A 3-2-1 do kit saiu daqui.
    if (meu !== tok) return;
    start();
  }

  function playHTML({ nome, lanes, diff, estrelas, minimo, esc, part }) {
    const K_ = lanes.length;
    const pads = lanes.map((l, i) => `<button type="button" class="rz-pad hd-pad" data-rl="${i}" style="--c:${l[0]}" aria-label="${esc(l[2] || 'pad')}, tecla ${esc(l[1])}"><img src="${K.src(PADS[i % PADS.length])}" alt="" draggable="false" decoding="async"${i === 4 ? ' class="hd-laranja"' : ''}><span class="hd-pad-t">${esc(l[2] || '')} <kbd>${esc(l[1])}</kbd></span></button>`).join('');
    return `<div class="hd-top"><button type="button" class="kit-nav hd-sair" data-act="rz-quit" title="Sair do jogo"><span aria-hidden="true">←</span><span class="kit-voz">Sair</span></button><div class="kit-heading">Hero Drum</div>`
      + `<button type="button" class="kit-pill hd-pausa" id="rz-pause" data-act="rz-pause">Pausar</button><button type="button" class="kit-nav" data-act="rz-again" aria-label="Recomeçar a música" title="Recomeçar">↻</button></div>`
      + `<p class="kit-kicker hd-kicker">${esc(nome)} • ${esc(diff)}</p>`
      + `<div class="kit-metrics hd-metrics"><div><small>PONTOS</small><b id="rz-score">0</b></div><div><small>COMBO</small><b id="rz-combo" class="hd-combo">0</b></div><div><small>PRECISÃO</small><b id="rz-acc">—</b></div></div>`
      + `<div class="hd-palco" aria-hidden="true" data-tier="0"><i class="hd-feixe"></i><i class="hd-feixe d"></i><img class="hd-amp" src="${K.src('amplificador')}" alt="" draggable="false"><img class="hd-amp d" src="${K.src('amplificador')}" alt="" draggable="false"><img class="hd-paul" src="${K.src('paul-bateria')}" alt="" draggable="false"></div>`
      + (part ? '<canvas id="rz-part" class="rz-part hd-part" role="img" aria-label="Partitura do compasso atual"></canvas>' : '')
      + `<div class="hd-pista"><div class="rz-stage rz-st-beat"><canvas id="rz-cv" role="img" aria-label="Pista do jogo de ritmo, ${K_} colunas"></canvas></div><div class="hd-julga" aria-hidden="true"></div></div>`
      + `<div class="rz-pads rz-beat hd-pads" style="--n:${K_}">${pads}</div>`
      + `<div class="kit-foot hd-foot"><span>TOQUE QUANDO A NOTA CHEGAR À LINHA</span><span class="hd-meta" title="${Math.round(minimo * 100)}% de precisão vale ${estrelas} ${estrelas === 1 ? 'estrela' : 'estrelas'}" aria-label="${Math.round(minimo * 100)}% de precisão vale ${estrelas} ${estrelas === 1 ? 'estrela' : 'estrelas'}">${Math.round(minimo * 100)}% = ${'★'.repeat(estrelas)}</span></div>`;
  }

  let julgaT = 0; let paulT = 0;
  function julga(res, lane, S, estrela, txt) {
    const w = wrap(); if (!w) return;
    const tier = S.combo >= 30 ? 3 : S.combo >= 20 ? 2 : S.combo >= 10 ? 1 : 0;
    const pa = palco(); if (pa) pa.dataset.tier = String(tier); w.dataset.tier = String(tier);
    const pad = w.querySelector(`.hd-pad[data-rl="${lane}"]`);
    if (pad) { pad.classList.remove('ok', 'bad'); void pad.offsetWidth; pad.classList.add(res === 'miss' ? 'bad' : 'ok'); }
    const n = w.querySelectorAll('.hd-pad').length || 4; const j = w.querySelector('.hd-julga');
    if (j) {
      const el = h('b', { class: `hd-j ${res === 'miss' ? 'erro' : 'ok'}`, style: `left:clamp(62px,${((lane + .5) / n) * 100}%,calc(100% - 62px))` }, K.peca(res === 'miss' ? 'erro' : 'acerto', 'hd-j-i', ''), h('span', {}, estrela && res !== 'miss' ? 'ESPECIAL!' : (ROT[res] || txt)));
      j.replaceChildren(el); clearTimeout(julgaT); julgaT = setTimeout(() => { if (el.isConnected) el.remove(); }, 650);
    }
    // o Paul "bate" na hora: salta no acerto, balança quando erra (Paul é robô: sem humanizar)
    const pl = pa && pa.querySelector('.hd-paul');
    if (pl) { pl.classList.remove('bate', 'erra'); void pl.offsetWidth; pl.classList.add(res === 'miss' ? 'erra' : 'bate'); }
    if (res !== 'miss') K.som('acerto', { vol: .6 }); else K.som('erro', { vol: .6 }); // a guarda deixa calado enquanto a música toca
    if (res !== 'miss' && S.combo > 0 && S.combo % 10 === 0 && pa) {
      K.combo(pa, S.combo);
      if (pl) { pl.src = K.src('paul-bateria-vitoria'); clearTimeout(paulT); paulT = setTimeout(() => { if (pl.isConnected) pl.src = K.src('paul-bateria'); }, 900); }
    }
  }

  function fim(S, perdeu) {
    limpaFim();
    const raiz = h('div', { class: 'kit hd-endroot' }); document.body.append(raiz); fimRoot = raiz;
    const pontos = S.score.toLocaleString('pt-BR'); const prec = `${Math.round(S.acc * 100)}%`;
    const fecha = () => { limpaFim(); const b = document.querySelector('[data-act="rz-again"]'); if (b) b.focus(); };
    const via = (act) => () => { limpaFim(); clica(act); };
    const jaVi = ['ver resultado', fecha];
    if (perdeu || S.acc < .6) {
      K.derrota(raiz, { titulo: 'quase lá!', sub: `Você fez ${pontos} pontos. Respira e tenta de novo, cada vez fica mais fácil!`, acoes: [['tentar de novo', via('rz-again'), true], ['voltar', via('rz-menu')], jaVi] });
    } else {
      const mx = S.stars; const titulo = mx >= 3 ? 'show de bola!' : mx >= 1 ? 'mandou bem!' : 'boa!';
      K.vitoria(raiz, { estrelas: S.stars, titulo, sub: `${pontos} pontos · ${prec} de precisão · combo máx. ${S.maxCombo}`, novoRecorde: !!S.record, acoes: [['próxima música', via('rz-next'), true], ['jogar de novo', via('rz-again')], jaVi] });
    }
  }

  window.__kitHD = { on: () => ligado, cor: (i) => CORES[i % CORES.length], playHTML, intro, cancela, julga, fim };
  return function desliga() {
    ligado = false; cancela(); offGuarda(); clearTimeout(julgaT); clearTimeout(paulT);
    if (frame) frame.classList.remove('hd-host');
    window.__kitHD = null;
  };
}
