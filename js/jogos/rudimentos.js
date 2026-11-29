// Rudimentos: jogo novo da área dos alunos, feito do zero, num visual "LED premium": fundo escuro, neon e brilho. Esquerda = E = CAIXA (vermelho), direita = D = BUMBO (azul).
// O padrão de mãos (D = direita, E = esquerda) aparece escrito e as notas descem em duas colunas (esquerda = E, direita = D).
// 11 fases na ordem da Bea. Figura: colcheia ou semicolcheia. Andamentos 80, 100, 120 e 140. Jogar na tela (E / D) ou com o microfone (só confere o tempo).
// 80% de acerto passa; estrelas em rudimentos-logic.js (1 colcheia, 2 semicolcheia, 3 semicolcheia a 120 ou mais).
// Sem emojis: só letras, números, estrelas ★ e os desenhos do app.
// Visual do KIT da Bea (css/kit.css + css/kit-rudimentix.css + js/jogos/kit-fx.js): abertura, contagem 3-2-1, placar ao vivo, reações do Paul, vitória/derrota. As regras seguem as de rudimentos-logic.js.
import { h } from '../util.js';
import { getGame, setGame, reduced } from './base.js';
import { audio, click, tom, perfToCtx } from '../audio.js';
import { vinil } from '../kids/drum-art.js';
import { carregaCss, peca, src as pecaSrc, guarda, precarregaSons, abertura, contagem, combo as comboFx, vitoria, derrota, transicaoFase, limpaFx, esquenta, kitConfigEl, config as kitConfig } from './kit-fx.js';
import { placar, metricas, padEl, COMBO_SELO } from './kit-rudimentix.js';
import { mountProgressionMap } from '../kids/mapa.js';
import { temaDoMundo } from './mundos-tema.js';
import { musicaPausa, musicaVolta } from './musica.js';
import { capture } from '../kids/capture.js';
import { toast } from '../ui.js';
import { micToast } from '../mic-access.js';
import { ladosDosToques } from '../kids/mic-timbre.js';
import { FASES, FASE_BY, TEMPOS, FIGURAS, MIN_ACERTO, LADO_E, LADO_D, buildChart, passo, janela, judgeTap, judgeOnsets, PERFEITO_MIC, sweep, summary, guardar, melhoresDe, estrelas, estrelasCel, liberada, totalEstrelas, folgas, chaveFalhas, contaFalhas } from './rudimentos-logic.js';

const LOOK = 1.15; // s que a nota leva pra descer
const COR = { E: '#ff3d57', D: '#2d8cff' }; // LED: vermelho = caixa (esquerda, E), azul = bumbo (direita, D)
const SOMBRA = { E: '#7d0f23', D: '#0b3c8f' }; const RGB = { E: '255,61,87', D: '45,140,255' };
const soa = (lado, t, v = 0.95) => (lado === LADO_D ? tom(t, 230, v * 0.9) : tom(t, 330, v * 0.9));
const grupos = (sq) => { const out = []; for (let i = 0; i < sq.length; i += 4) out.push(sq.slice(i, i + 4)); return out; };
const estrelasTxt = (n) => `${n}/24 ★`;
const cadeado = () => { const s = document.createElement('span'); s.className = 'rd-cad'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" focusable="false"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>'; return s; };

const PAUL = { foco: 'paul-foco', acerto: 'paul-acerto', erro: 'paul-erro', incentivo: 'paul-incentivo', boa: 'paul-boa', vitoria: 'paul-bateria-vitoria' };
const animar = () => !reduced() && kitConfig().anima !== false; // faíscas e "quique" só sem movimento reduzido

export function mount(host) {
  const root = h('div', { class: 'jg jg-rud' }); host.replaceChildren(root);
  let off = null; let gone = false; let jogando = false; const stateRef = { get: () => 'idle', stop: () => {}, recomeca: null, voltaFase: null }; let estavaJogando = false;
  const est = () => getGame('rudimentos').est || {};
  const limpa = () => { if (off) { try { off(); } catch { /* ok */ } off = null; } jogando = false; stateRef.get = () => 'idle'; stateRef.stop = () => {}; stateRef.recomeca = null; stateRef.voltaFase = null; };
  // o css do kit carrega em paralelo (já durante a lista de fases); a tela da fase só aparece quando ele chegou, pra não piscar sem estilo
  let cssOk = false; const cssP = Promise.all([carregaCss('kit'), carregaCss('kit-rudimentix')]).then(() => { cssOk = true; }); esquenta();

  /* ---------- lista de fases ---------- */
  const lista = () => {
    limpa(); musicaVolta(); root.classList.remove('kit', 'kit-rud'); const e = est(); const box = h('div', { class: 'tm-map' });
    root.replaceChildren(
      h('p', { class: 'rd-intro' }, 'toque o padrão das mãos: ', h('b', {}, 'E'), ' = mão esquerda, ', h('b', {}, 'D'), ' = mão direita. toque na tela ou com o microfone, em colcheias ou semicolcheias. ', `${MIN_ACERTO}% de acerto passa.`),
      h('div', { class: 'rd-parc' }, h('img', { src: 'assets/marcas/padgorilla-branco.png', alt: 'Pad Gorilla', width: 74, height: 38, decoding: 'async' }), h('span', {}, 'Rudimentix com a parceira da Bea, a Pad Gorilla. bora treinar os rudimentos!')),
      h('p', { class: 'rd-total' }, `★ ${totalEstrelas(e)}/${FASES.length * 24}`),
      box);
    // as fases agora são o mapa de discos (trilha, Paul e regiões); a estrela do disco = 1 a cada 8 das 24 do Rudimentix
    const CURTO = { 6: 'paradiddle duplo dos dois lados' }; // nomes da Bea embaixo de cada disco (toque simples, toque duplo…)
    const levels = FASES.map((f, i) => ({ id: `rd:${f.n}`, index: i + 1, label: String(f.n), tag: CURTO[f.n] || f.nome, boss: i === FASES.length - 1 }));
    const nOf = (id) => Number(id.split(':')[1]);
    off = mountProgressionMap(box, { gameId: 'rudimentos', levels, profileId: 'rudimentos', unitName: 'Fase', tier: 0, stars: { have: totalEstrelas(e), max: FASES.length * 24 },
      theme: temaDoMundo('vulcao', 'Rudimentix', [['maos', 'Mãos alternadas, dobras e paradiddles', 'toque simples, duplo…'], ['combina', 'Combinações', 'paradiddle triplo e mais']]),
      starsOf: (id) => Math.min(3, Math.ceil(estrelas(e, nOf(id)) / 8)), unlockedOf: (id) => liberada(e, nOf(id)), lockedMsg: 'ganhe 1 estrela na fase anterior', onOpen: (lv) => jogo(FASES[lv.index - 1], { abre: true }) });
  };

  /* ---------- a fase ---------- */
  const jogo = (f, o = {}) => {
    limpa(); musicaPausa(); jogando = true; const sv = getGame('rudimentos'); const clamp = (v, n) => Math.max(0, Math.min(n - 1, v | 0));
    const tempoIdx = clamp(o.tempo ?? sv.tempo ?? 0, TEMPOS.length); const figIdx = clamp(o.fig ?? sv.fig ?? 0, FIGURAS.length); let modo = (o.modo ?? sv.modo) === 'mic' ? 'mic' : 'tela'; const graveEm = (o.grave ?? sv.grave) === 'E' ? 'E' : 'D';
    setGame('rudimentos', { tempo: tempoIdx, fig: figIdx, modo, grave: graveEm });
    const bpm = TEMPOS[tempoIdx][1]; const por = FIGURAS[figIdx][1]; const sq = f.seq; const p = passo(bpm, por); const chaveF = chaveFalhas(f.n, figIdx, tempoIdx); const fol = folgas(bpm, por, (sv.falhas || {})[chaveF] || 0); const { nivel: ajuda } = fol; const micModo = modo === 'mic'; const win = micModo ? Math.min(0.26, fol.win * 1.35) : fol.win; const late = micModo ? Math.min(0.32, fol.late * 1.35) : fol.late; // microfone: folga maior (o som demora e varia mais que o toque na tela)
    let ultLados = null;
    let chart = []; let raf = 0; let t0 = 0; let state = 'idle'; let pop = null; let ultimo = -1; let cap = null; let oscs = []; let cnt = null; const tm = new Set(); let rt = 0;
    const later = (fn, ms) => { const id = setTimeout(() => { tm.delete(id); fn(); }, ms); tm.add(id); return id; }; // todo timer do jogo passa por aqui: sair, pausar e reiniciar cancelam tudo
    const calaClicks = () => { oscs.forEach((o) => { try { o.stop(); } catch { /* já tocou */ } }); oscs = []; }; // o metrônomo agendado também para quando a pessoa pausa, volta ou sai
    const melhores = melhoresDe(est(), f.n)[figIdx ? 's' : 'c']; const mic = modo === 'mic';
    const topo = h('div', { class: 'rd-topo kit-header' }, h('button', { type: 'button', class: 'btn small ghost rd-volta kit-nav', 'aria-label': 'voltar para as fases', onclick: () => { setState('idle'); calaClicks(); if (cnt) { cnt.cancela(); cnt = null; } if (cap) { try { cap.cancel(); } catch { /* ok */ } cap = null; } lista(); } }, '‹ fases'), h('b', { class: 'rd-titulo kit-heading' }, `${f.n} · ${f.nome}`), kitConfigEl(),
      h('div', { class: 'rd-sub' }, h('p', { class: 'kit-kicker' }, 'treino de precisão'), h('span', { class: 'rd-est' }, estrelasTxt(estrelas(est(), f.n)))));
    const spans = [...sq].map((c) => h('i', { class: `rd-l ${c}` }, c));
    const seqEl = h('p', { class: 'rd-seq', 'data-n': String(sq.length), 'aria-label': `padrão: ${[...sq].join(' ')}` }, ...grupos(spans).map((g) => h('span', { class: 'rd-g' }, ...g)));
    const chip = (txt, on, fn, extra = '') => h('button', { type: 'button', role: 'radio', 'aria-checked': String(on), class: `rd-chip kit-pill${on ? ' on' : ''}${extra}`, onclick: fn }, txt);
    const figuras = h('div', { class: 'rd-linha', role: 'radiogroup', 'aria-label': 'figura' }, h('span', { class: 'rd-lab' }, 'figura'), ...FIGURAS.map(([nome], i) => chip(nome, i === figIdx, () => { if (i !== figIdx) jogo(f, { fig: i }); })));
    const chips = h('div', { class: 'rd-andamento', role: 'radiogroup', 'aria-label': 'andamento' }, h('span', { class: 'rd-lab' }, 'andamento'),
      ...TEMPOS.map(([nome, b], i) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(i === tempoIdx), class: `rd-vin${i === tempoIdx ? ' on' : ''}`, title: `${nome}, ${b} BPM`, 'aria-label': `${nome}, ${b} BPM${melhores[i] >= MIN_ACERTO ? `, ${estrelasCel(melhores[i])} de 3 estrelas` : ''}`, onclick: () => { if (i !== tempoIdx) jogo(f, { tempo: i }); } }, vinil(nome, 'vinil sm'), h('small', {}, `${b}${melhores[i] >= MIN_ACERTO ? ' ' + '★'.repeat(estrelasCel(melhores[i])) : ''}`))));
    const modos = h('div', { class: 'rd-linha', role: 'radiogroup', 'aria-label': 'como jogar' }, h('span', { class: 'rd-lab' }, 'como jogar'), chip('jogar na tela', !mic, () => { if (mic) jogo(f, { modo: 'tela' }); }), chip('microfone', mic, () => { if (!mic) jogo(f, { modo: 'mic' }); }));
    const cv = h('canvas', { class: 'rd-cv', 'aria-label': 'Notas descendo: esquerda é a mão esquerda (E), direita é a mão direita (D)' });
    const trocaBtn = (lado, rot) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(graveEm === lado), class: `rd-chip kit-pill${graveEm === lado ? ' on' : ''}`, onclick: () => { if (graveEm !== lado) jogo(f, { grave: lado }); } }, rot);
    const micAviso = h('div', { class: 'rd-micaviso kit-panel' }, h('b', {}, 'microfone ligado'), h('small', {}, 'toque o padrão no seu pad ou na sua bateria. o app escuta depois da contagem, o metrônomo continua e as notas acendem quando eu ouço você. som GRAVE conta como uma mão e som AGUDO como a outra (se os dois sons forem iguais, eu aceito qualquer mão).'),
      h('div', { class: 'rd-linha', role: 'radiogroup', 'aria-label': 'qual mão é o grave' }, h('span', { class: 'rd-lab' }, 'grave (bumbo)'), trocaBtn('D', 'direita (D)'), trocaBtn('E', 'esquerda (E)')));
    const pads = [LADO_E, LADO_D].map((s) => padEl(s));
    const micBar = h('div', { class: 'rd-micbar', 'aria-hidden': 'true' }, 'microfone ligado: toque no seu pad ou na sua bateria');
    const paulImg = peca(PAUL.foco, 'rd-paul', '');
    const info = h('p', { class: 'rd-info', 'aria-live': 'polite' }, ajuda ? 'folguinha a mais ligada: pode tocar um pouquinho atrasado' : 'esquerda = E (caixa) · direita = D (bumbo)');
    const mascote = h('div', { class: 'rd-mascote' }, h('span', { class: 'rd-paulbox' }, paulImg), h('div', { class: 'rd-fala' }, info, seqEl));
    const prog = h('div', { class: 'rd-prog', 'aria-hidden': 'true' }, h('i', {}));
    const go = h('button', { class: 'rd-go kit-btn pri', type: 'button' }, '▶ jogar'); const res = h('div', { class: 'rd-res kit-panel', hidden: true }); const extra = h('div', { class: 'rd-extra' });
    const M = metricas();
    const celEstrelas = () => estrelasCel(melhoresDe(est(), f.n)[figIdx ? 's' : 'c'][tempoIdx]);
    const rodape = h('span', { class: 'rd-estcel', role: 'img', 'aria-label': `${celEstrelas()} de 3 estrelas neste andamento` }, `${'★'.repeat(celEstrelas())}${'☆'.repeat(3 - celEstrelas())}`);
    const foot = h('div', { class: 'kit-foot rd-foot' }, h('span', {}, '2 pistas · E caixa · D bumbo'), rodape);
    const stage = h('div', { class: 'rd-stage' }, h('div', { class: 'rd-wrap' }, cv), mic ? micBar : h('div', { class: 'rd-pads' }, ...pads));
    const el = h('div', { class: 'rd', 'data-estado': 'idle' }, topo, M.el, mascote, h('div', { class: 'rd-ctrl kit-panel' }, figuras, chips, modos), ...(mic ? [micAviso] : []), res, extra, go, prog, stage, foot);
    root.classList.add('kit', 'kit-rud'); root.replaceChildren(el);
    if (!cssOk) { root.style.visibility = 'hidden'; cssP.then(() => { if (!gone) root.style.visibility = ''; }); }
    const setState = (s) => { state = s; el.dataset.estado = s; };
    const unGuard = guarda(() => state === 'play'); // o metrônomo e as notas estão tocando: os jingles do kit ficam mudos (só o visual)
    if (o.trans) transicaoFase(root, { ms: 900 }); else if (o.abre) abertura(root, { titulo: 'Rudimentix', sub: `fase ${f.n} · ${f.nome}`, ms: 900 });

    const flash = { E: -9, D: -9 }; let fx = []; let dim = { W: 1, H: 1 };
    const size = () => { const r = cv.getBoundingClientRect(); const d = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); };
    const faisca = (side, now, n = 9) => { flash[side] = now; if (!animar()) return; for (let i = 0; i < n; i++) { const a = -Math.PI * (0.15 + 0.7 * Math.random()); const v = 0.35 + Math.random() * 0.6; fx.push({ side, x: side === LADO_E ? 0.25 : 0.75, y: 0.84, vx: Math.cos(a) * v * 0.5, vy: Math.sin(a) * v, at: now, life: 0.45 + Math.random() * 0.25 }); } };
    const rr = (g, x, y, w, hh, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, hh, r); else g.rect(x, y, w, hh); };
    const barra = (g, x, y, w, hh, side, alpha, letra) => { // a nota: barra de LED com a letra da mão (a cor não é a única pista)
      g.save(); g.globalAlpha = alpha; g.shadowColor = COR[side]; g.shadowBlur = hh * 0.9;
      const gr = g.createLinearGradient(0, y - hh / 2, 0, y + hh / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.3, COR[side]); gr.addColorStop(1, SOMBRA[side]);
      g.fillStyle = gr; rr(g, x - w / 2, y - hh / 2, w, hh, hh / 2); g.fill(); g.shadowBlur = 0; g.lineWidth = Math.max(2, hh * 0.1); g.strokeStyle = 'rgba(255,255,255,.92)'; g.stroke();
      g.fillStyle = '#10182a'; g.font = `800 ${hh * 0.72}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letra, x, y + hh * 0.04); g.restore();
    };
    const draw = () => {
      raf = requestAnimationFrame(draw); const g = cv.getContext('2d'); if (!g) return;
      { const r = cv.getBoundingClientRect(); const d = Math.min(2, window.devicePixelRatio || 1); if (r.width && (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d))) size(); }
      const W = cv.width; const H = cv.height; dim = { W, H }; const now = audio(false).currentTime; const hitY = H * 0.86; const bw = W * 0.34; const bh = Math.max(18, Math.min(W * 0.075, H * 0.1)); const cx = { E: W * 0.25, D: W * 0.75 };
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#080d19'); bg.addColorStop(1, '#0d1830'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      for (const s of [LADO_E, LADO_D]) { // faixas com brilho e fio de LED no meio
        const x0 = s === LADO_E ? 0 : W / 2; const lg = g.createLinearGradient(0, 0, 0, H); lg.addColorStop(0, `rgba(${RGB[s]},0)`); lg.addColorStop(1, `rgba(${RGB[s]},${0.1 + Math.max(0, 1 - (now - flash[s]) / 0.3) * 0.2})`); g.fillStyle = lg; g.fillRect(x0, 0, W / 2, H);
        g.save(); g.shadowColor = COR[s]; g.shadowBlur = 8; g.strokeStyle = `rgba(${RGB[s]},.4)`; g.lineWidth = 2; g.beginPath(); g.moveTo(cx[s], 0); g.lineTo(cx[s], hitY); g.stroke(); g.restore();
      }
      const gap = H / 7; const off = state === 'play' ? ((now - t0) * H * 0.45) % gap : 0; g.strokeStyle = 'rgba(160,190,255,.07)'; g.lineWidth = 1;
      for (let y = off; y < H; y += gap) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.save(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.restore();
      for (const s of [LADO_E, LADO_D]) { // alvos: caixinhas na linha de acerto (acendem no toque)
        const f2 = Math.max(0, 1 - (now - flash[s]) / 0.28); g.save(); g.shadowColor = COR[s]; g.shadowBlur = 12 + 22 * f2; g.strokeStyle = COR[s]; g.lineWidth = 3 + 3 * f2; g.fillStyle = `rgba(${RGB[s]},${0.1 + 0.4 * f2})`;
        rr(g, cx[s] - bw / 2 - 3 * f2, hitY - bh / 2 - 3 * f2, bw + 6 * f2, bh + 6 * f2, (bh + 6 * f2) / 2); g.fill(); g.stroke(); g.restore();
      }
      g.save(); g.shadowColor = '#bfe3ff'; g.shadowBlur = 14; g.strokeStyle = 'rgba(245,250,255,.95)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, hitY); g.lineTo(W, hitY); g.stroke(); g.restore();
      if (state === 'play') {
        if (!mic) sweep(chart, now - t0, win, late);
        for (const n of chart) {
          if (n.res && n.res !== 'faltou' && n.res !== 'lado') continue; const dt = n.t + t0 - now; if (dt > LOOK || dt < -0.4) continue;
          const y = hitY - (dt / LOOK) * hitY; const x = cx[n.side];
          const tr = g.createLinearGradient(0, y - bh * 3, 0, y); tr.addColorStop(0, `rgba(${RGB[n.side]},0)`); tr.addColorStop(1, `rgba(${RGB[n.side]},.25)`); g.fillStyle = tr; g.fillRect(x - bw * 0.14, y - bh * 3, bw * 0.28, bh * 3);
          barra(g, x, y, bw, bh, n.side, n.res || n.vi ? 0.3 : 1, n.side);
        }
        if (pop && now - pop.at < 0.6) { g.save(); g.shadowColor = pop.cor || '#fff'; g.shadowBlur = 16; g.fillStyle = '#fff'; g.font = `800 ${W * 0.06}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(pop.txt, W / 2, hitY - W * 0.17 - (now - pop.at) * 40); g.restore(); }
        const k = Math.floor((now - t0 + 0.0001) / p); const pos = k >= 0 ? k % sq.length : -1;
        if (pos !== ultimo) { ultimo = pos; spans.forEach((sp, i) => sp.classList.toggle('now', i === pos)); }
        const total = chart.length ? chart[chart.length - 1].t + p : 1; prog.firstChild.style.width = `${Math.max(0, Math.min(100, ((now - t0) / total) * 100)).toFixed(1)}%`;
        if (!mic) placarVivo();
        if (!mic && now - t0 > (chart.length ? chart[chart.length - 1].t : 0) + 0.7) finish();
      }
      fx = fx.filter((q) => now - q.at < q.life); g.save(); g.globalCompositeOperation = 'lighter';
      for (const q of fx) { const a = now - q.at; const x = (q.x + q.vx * a * 0.6) * W; const y = (q.y + q.vy * a - 0.4 * a * a * -0.5) * H; g.globalAlpha = Math.max(0, 1 - a / q.life); g.fillStyle = COR[q.side]; g.shadowColor = COR[q.side]; g.shadowBlur = 10; g.beginPath(); g.arc(x, y, W * 0.008, 0, 7); g.fill(); }
      g.restore();
    };

    /* ---------- placar ao vivo e reações do Paul (só leem o que o motor já julgou) ---------- */
    let vis = { combo: 0, erros: 0, falhas: 0, falhasLado: 0 }; let ultErro = -9;
    const reage = (tipo, msg, ms = 1000) => { paulImg.src = pecaSrc(PAUL[tipo]); paulImg.classList.remove('quica'); void paulImg.offsetWidth; if (animar()) paulImg.classList.add('quica'); if (msg) { info.textContent = msg; } clearTimeout(rt); rt = later(() => { paulImg.src = pecaSrc(PAUL.foco); }, ms); };
    const placarVivo = () => {
      const pl = placar(chart); M.poe(pl);
      if (pl.combo > vis.combo && pl.combo >= 3 && pl.combo % COMBO_SELO === 0) { comboFx(root, pl.combo); reage('acerto', `combo ×${pl.combo}!`); } // selo e jingle só nas dezenas; o número ao vivo está sempre no placar
      else if (pl.combo > vis.combo && pl.combo === 5) reage('boa', 'boa! segura o ritmo');
      const ruins = pl.lado + pl.faltou;
      if (ruins > vis.erros) {
        if (pl.errosSeguidos >= 3 && vis.falhas < 3) reage('incentivo', 'respira e acompanha as letras do padrão', 1400);
        else reage('erro', performance.now() - ultErro > 900 ? (pl.lado > vis.falhasLado ? 'outra mão! olha a letra' : 'quase! segue o ritmo') : '', 800); // o Paul sempre reage; o texto (que o leitor de tela lê) não repete em rajada
        ultErro = performance.now();
      }
      vis = { combo: pl.combo, erros: ruins, falhas: pl.errosSeguidos, falhasLado: pl.lado };
    };
    const padFx = (side) => { const pd = pads.find((x) => x.dataset.side === side); if (!pd) return; pd.classList.remove('hit'); void pd.offsetWidth; pd.classList.add('hit'); later(() => pd.classList.remove('hit'), 140); };

    const finish = () => {
      setState('idle'); spans.forEach((x) => x.classList.remove('now')); prog.firstChild.style.width = '0%'; const s = summary(chart); const pct = s.total ? Math.round((s.hits / s.total) * 100) : 0; const kfig = figIdx ? 's' : 'c';
      const antesPct = melhoresDe(est(), f.n)[kfig][tempoIdx]; const antesCel = estrelasCel(antesPct); const novo = guardar(est(), f.n, figIdx, tempoIdx, pct); const depoisCel = estrelasCel(melhoresDe(novo, f.n)[kfig][tempoIdx]);
      setGame('rudimentos', { est: novo, falhas: contaFalhas(getGame('rudimentos').falhas, chaveF, pct >= MIN_ACERTO) }); const depois = estrelas(novo, f.n); const passou = pct >= MIN_ACERTO;
      if (f.n === 3 && figIdx === 0 && bpm >= 120 && pct >= 80) import('../figurinhas/bonus.js').then((B) => B.egg('rudimentix')).catch(() => {}); // segredo: paradiddle em colcheias a 120 bpm (ou mais) com 80% = figurinha exclusiva
      if (passou && FASES.every((x) => estrelas(novo, x.n) > 0)) setTimeout(() => import('../conquista.js').then((C) => C.festaCaminho({ jogo: 'Rudimentix', caminho: 'todas as fases', chave: 'rudimentix', pose: 'pad-metronomo' })).catch(() => {}), 800); // todas as fases com estrela: festa + postar (só na 1ª vez)
      if (depoisCel > antesCel) import('../figurinhas/mesa.js').then((M2) => M2.vitoria('rudimentos', depoisCel - antesCel, `rud:${f.n}:${figIdx}:${tempoIdx}`)).catch(() => { /* sem estrelas da mesa */ }); // cada célula (fase × figura × andamento) paga até 3 ★ na vida
      res.hidden = false; M.poe(placar(chart), false);
      res.replaceChildren(h('b', {}, `${pct}%`), h('p', {}, `${s.hits} de ${s.total} toques certos`), h('small', {}, `perfeito ${s.perfeito} · bom ${s.bom} · mão trocada ${s.lado} · faltou ${s.faltou}`), mic ? h('small', {}, ultLados ? `separei grave (${graveEm}) e agudo (${graveEm === 'D' ? 'E' : 'D'})` : 'os dois sons ficaram parecidos: contei qualquer mão') : null,
        h('p', { class: 'rd-ok' }, passou ? (depoisCel > antesCel ? `ganhou ${depoisCel - antesCel} ★ (${'★'.repeat(depoisCel)}${'☆'.repeat(3 - depoisCel)} neste andamento)` : `passou! (${'★'.repeat(depoisCel)}${'☆'.repeat(3 - depoisCel)}) — 85% = 2 ★ · 100% = 3 ★`) : `precisa de ${MIN_ACERTO}% de toques certos pra ganhar estrela`));
      info.textContent = passou ? 'muito bom!' : pct >= 50 ? 'quase lá! na próxima eu dou uma folguinha a mais' : 'bora de novo: olha o padrão escrito. na próxima eu dou uma folguinha a mais';
      clearTimeout(rt); paulImg.src = pecaSrc(passou ? PAUL.boa : PAUL.incentivo);
      go.textContent = '↻ jogar de novo'; go.disabled = false; topo.querySelector('.rd-est').textContent = estrelasTxt(depois);
      const n = celEstrelas(); rodape.textContent = `${'★'.repeat(n)}${'☆'.repeat(3 - n)}`; rodape.setAttribute('aria-label', `${n} de 3 estrelas neste andamento`);
      extra.replaceChildren();
      const prox = FASE_BY[f.n + 1]; const proximos = []; // o que vem depois de passar (os mesmos botões de antes, agora também na tela de vitória)
      if (passou && tempoIdx < TEMPOS.length - 1) proximos.push([`${TEMPOS[tempoIdx + 1][1]} BPM ▶`, () => jogo(f, { tempo: tempoIdx + 1 })]);
      else if (passou && figIdx === 0) proximos.push(['semicolcheias ▶', () => jogo(f, { fig: 1, tempo: 0 })]);
      if (passou && prox && liberada(est(), prox.n)) proximos.push(['próxima fase ▶', () => jogo(prox, { tempo: 0, fig: 0, trans: true })]);
      for (const [t, fn] of proximos) extra.append(h('button', { type: 'button', class: 'btn small', onclick: fn }, t));
      // vitória ou incentivo (sem punição, as regras e estrelas são as de sempre); o recorde só aparece se a % desta célula superou uma anterior REAL
      const recordeReal = passou && antesPct > 0 && pct > antesPct;
      const mostra = () => { limpaFx(root); try { res.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' }); } catch { /* sem rolagem */ } try { go.focus({ preventScroll: true }); } catch { /* ok */ } };
      const denovo = () => { limpaFx(root); comecar(); };
      const ver = ['ver resultado', mostra]; const fases = ['‹ fases', () => lista()];
      if (passou) vitoria(root, { estrelas: depoisCel, titulo: recordeReal ? 'novo recorde!' : depoisCel > antesCel ? 'fase conquistada!' : 'passou!', sub: `${pct}% · ${s.hits} de ${s.total} toques certos`, mascote: PAUL.vitoria, novoRecorde: recordeReal,
        acoes: [...proximos.map(([t, fn], i) => (i === 0 ? [t, fn, true] : [t, fn])), ['jogar de novo', denovo, !proximos.length], ver, fases] });
      else derrota(root, { titulo: pct >= 50 ? 'quase lá!' : 'bora de novo!', sub: `${pct}% de toques certos. precisa de ${MIN_ACERTO}%. na próxima eu dou uma folguinha a mais.`, mascote: PAUL.incentivo, acoes: [['tentar de novo', denovo, true], ver, fases] });
    };
    const start = () => {
      const c = audio(); res.hidden = true; extra.replaceChildren(); pop = null; ultimo = -1; const q = 60 / bpm; const total = chart[chart.length - 1].t + p;
      if (mic) {
        setState('play'); go.disabled = true; info.textContent = 'abrindo o microfone…';
        cap = capture({ mode: 'mic', pad: null, bpm, beats: Math.ceil(total / q) + 1, clickBeats: true, onCount: (n) => { info.textContent = n < 4 ? `conta: ${n + 1}…` : 'agora!'; }, onHit: (rel) => { // acende a nota mais próxima na hora (só visual; a nota final sai no fim)
          let best = -1; let bd = Infinity; chart.forEach((n, i) => { if (n.vi) return; const d = rel - n.t; if (d < -win || d > late) return; if (Math.abs(d) < bd) { bd = Math.abs(d); best = i; } });
          const now = audio(false).currentTime; if (best >= 0) { chart[best].vi = true; faisca(chart[best].side, now, 8); pop = { at: now, txt: 'ouvi!', cor: COR[chart[best].side] }; } } }); t0 = cap.t0;
        const mine = cap; cap.done.then((r) => { if (mine !== cap || state !== 'play') return; ultLados = r.eventos && r.eventos.length === r.onsets.length ? ladosDosToques(r.eventos, { graveEm }) : null; judgeOnsets(chart, r.onsets, win, late, { lados: ultLados, perfeito: PERFEITO_MIC }); finish(); }, (e) => { if (mine !== cap) return; setState('idle'); go.disabled = false; toast(`${micToast(e)} vou usar a tela`); jogo(f, { modo: 'tela' }); });
        return;
      }
      calaClicks(); setState('play'); t0 = c.currentTime + 0.2 + 4 * q; for (let i = 0; i < 4; i++) oscs.push(click(t0 - (4 - i) * q, i === 0 ? 2 : 1, 0.5));
      for (let b = 0; b * q < total; b++) oscs.push(click(t0 + b * q, b % 4 === 0 ? 2 : 1, 0.22));
      info.textContent = 'contando… esquerda E (caixa), direita D (bumbo)'; go.disabled = true;
      try { el.querySelector('.rd-stage').scrollIntoView({ block: 'nearest', behavior: 'auto' }); } catch { /* sem rolagem */ }
    };
    // clique em jogar: a contagem 3-2-1 + PLAY do kit roda ANTES (fora do relógio musical, sem metrônomo); só depois começa a tocada de sempre (4 cliques de contagem e as notas)
    const comecar = () => {
      if (state !== 'idle' || gone) return; audio(); precarregaSons(); calaClicks(); limpaFx(root);
      chart = buildChart(sq, bpm, por); res.hidden = true; extra.replaceChildren(); pop = null; ultimo = -1; vis = { combo: 0, erros: 0, falhas: 0, falhasLado: 0 }; ultErro = -9; M.zera(); paulImg.src = pecaSrc(PAUL.foco); clearTimeout(rt);
      setState('intro'); go.disabled = true; info.textContent = 'prepare as mãos…';
      try { el.querySelector('.rd-stage').scrollIntoView({ block: 'nearest', behavior: 'auto' }); } catch { /* sem rolagem */ }
      cnt = contagem(root, { passos: 3, intervaloMs: 700 }); cnt.promessa.then(() => { cnt = null; if (state === 'intro' && !gone) start(); });
    };
    const tap = (side, ts) => {
      const c = audio(); padFx(side);
      if (state !== 'play') { soa(side, c.currentTime + 0.01); return; }
      soa(side, c.currentTime + 0.005); const now = c.currentTime; const t = (ts ? perfToCtx(ts) : now) - t0;
      const r = judgeTap(chart, Math.abs(t - (now - t0)) > 0.25 ? now - t0 : t, side, win, late);
      pop = { at: now, txt: r.kind === 'perfeito' ? 'perfeito!' : r.kind === 'bom' ? 'bom' : r.kind === 'lado' ? 'outra mão!' : '', cor: r.kind === 'lado' ? '#ff3d57' : COR[side] };
      if (r.kind === 'perfeito' || r.kind === 'bom') faisca(side, now, r.kind === 'perfeito' ? 12 : 6); else if (r.kind === 'lado') flash[side] = now;
    };
    for (const pd of pads) pd.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(pd.dataset.side, e.timeStamp); });
    const onKey = (e) => { if (e.repeat || /input|textarea|select/i.test(e.target.tagName)) return; const k = e.key.toLowerCase(); const s = ['arrowleft', 'f', 'a'].includes(k) ? LADO_E : ['arrowright', 'j', 'l'].includes(k) ? LADO_D : null; if (s) { e.preventDefault(); tap(s, e.timeStamp); } };
    document.addEventListener('keydown', onKey); go.addEventListener('click', () => { comecar(); });
    window.__rud = { get chart() { return chart; }, tap, get t0() { return t0; }, get state() { return state; }, get fase() { return f.n; }, get bpm() { return bpm; }, get por() { return por; }, get modo() { return modo; }, get ajuda() { return ajuda; }, get win() { return win; }, get late() { return late; } }; // só pra teste
    raf = requestAnimationFrame(draw);
    off = () => { cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); calaClicks(); if (cnt) { cnt.cancela(); cnt = null; } if (cap) { try { cap.cancel(); } catch { /* ok */ } cap = null; } tm.forEach(clearTimeout); tm.clear(); unGuard(); limpaFx(root); state = 'idle'; delete window.__rud; };
    stateRef.get = () => state; stateRef.recomeca = () => { calaClicks(); if (cnt) { cnt.cancela(); cnt = null; } if (cap) { try { cap.cancel(); } catch { /* ok */ } cap = null; } setState('idle'); limpaFx(root); res.hidden = true; go.disabled = false; comecar(); };
    stateRef.voltaFase = () => jogo(f, { tempo: tempoIdx, fig: figIdx, modo, grave: graveEm });
    stateRef.stop = () => { calaClicks(); if (cnt) { cnt.cancela(); cnt = null; } if (state === 'play' || state === 'intro') { setState('idle'); if (cap) { try { cap.cancel(); } catch { /* ok */ } cap = null; } limpaFx(root); go.disabled = false; go.textContent = '▶ jogar'; info.textContent = 'parou. toque em jogar pra começar de novo'; spans.forEach((s) => s.classList.remove('now')); prog.firstChild.style.width = '0%'; clearTimeout(rt); paulImg.src = pecaSrc(PAUL.foco); } };
  };
  lista();
  return {
    inProgress: () => jogando && stateRef.get() === 'play',
    pause: () => { estavaJogando = ['play', 'intro'].includes(stateRef.get()); stateRef.stop(); },
    // continuar depois da pausa: a tocada recomeça do começo (o metrônomo e o microfone não congelam no meio); se não estava tocando, só volta pra tela
    resume: () => { if (estavaJogando && stateRef.recomeca) { musicaPausa(); stateRef.recomeca(); } estavaJogando = false; },
    pausaNota: 'a tocada recomeça do começo quando você continuar.',
    // botões extras do menu de pausa (o resto, "continuar" e "sair do jogo", vem do próprio menu dos jogos)
    pausaExtras: () => [...(stateRef.recomeca ? [['↻ recomeçar', () => stateRef.recomeca()], ['‹ voltar (andamento, figura e microfone)', () => stateRef.voltaFase()]] : []), ['🥁 escolher rudimento', () => lista()]],
    restart: () => { if (!gone) lista(); },
    destroy() { gone = true; limpa(); musicaVolta(); },
  };
}
