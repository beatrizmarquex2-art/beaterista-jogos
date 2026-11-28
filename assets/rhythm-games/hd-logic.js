/* Hero Drum 2.0 · lógica pura (sem tela e sem áudio), usada por rhythm-games.js e testada em tests/hd-logic.test.mjs.
   Funciona no navegador (window.HDLogic) e no Node (module.exports). Tempo sempre em segundos; desvios em milissegundos (+ = tarde, − = cedo). */
(function (g) {
  'use strict';
  var clamp = function (x, a, b) { return Math.min(b, Math.max(a, x)); };
  var median = function (a) { var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };

  /* ---------- 1. pontuação de nota sustentada pela duração REAL segurada ---------- */
  var HOLD_PTS_S = 120; // pontos por segundo segurado (antes: 2 por quadro a 60 qps = 120/s, mas mudava com o aparelho)
  /** segundos de música em que a nota [t, t+sus) foi segurada entre o quadro anterior (s0) e o atual (s1). */
  function holdSeg(t, sus, s0, s1) { return Math.max(0, Math.min(s1, t + sus) - Math.max(s0, t)); }
  function holdPoints(seg, mult) { return HOLD_PTS_S * seg * (mult || 1); }

  /* ---------- 2. diagnóstico adiantado / atrasado ---------- */
  var BINS = 13, BIN_MS = 20; // histograma de −130 a +130 ms
  var ON_MS = 15; // até 15 ms pra qualquer lado conta como "no ponto"
  function binOf(ms) { return clamp(Math.round(ms / BIN_MS), -(BINS - 1) / 2, (BINS - 1) / 2) + (BINS - 1) / 2; }
  /** devs: [ms] ou [[ms, pista]] (pista 0 = bumbo = pé). */
  function diagnose(devs) {
    var all = (devs || []).map(function (x) { return Array.isArray(x) ? { d: +x[0], lane: x[1] } : { d: +x, lane: null }; }).filter(function (x) { return isFinite(x.d); });
    var n = all.length; if (n < 8) return { ok: false, n: n };
    var d = all.map(function (x) { return x.d; }), mean = d.reduce(function (a, b) { return a + b; }, 0) / n, med = median(d);
    var sd = Math.sqrt(d.reduce(function (a, b) { return a + (b - mean) * (b - mean); }, 0) / n);
    var early = d.filter(function (x) { return x < -ON_MS; }).length, late = d.filter(function (x) { return x > ON_MS; }).length, on = n - early - late;
    var bins = Array.from({ length: BINS }, function () { return 0; }); d.forEach(function (x) { bins[binOf(x)]++; });
    var tend = Math.abs(med) <= ON_MS ? 'no-ponto' : med < 0 ? 'adiantada' : 'atrasada';
    var cons = sd <= 22 ? 'muito-constante' : sd <= 38 ? 'boa' : 'irregular';
    var feet = all.filter(function (x) { return x.lane === 0; }).map(function (x) { return x.d; }), hands = all.filter(function (x) { return x.lane != null && x.lane !== 0; }).map(function (x) { return x.d; });
    var limbs = feet.length >= 6 && hands.length >= 6 ? { pe: Math.round(median(feet)), maos: Math.round(median(hands)) } : null;
    var tip;
    if (tend === 'atrasada') tip = cons === 'irregular' ? 'Você tende a chegar depois do tempo e varia bastante. Treine mais devagar (andamento 70%) e conte "1 e 2 e" em voz alta.' : 'Você chega um pouquinho depois do tempo, sempre igual. Tente "puxar" a mão um tiquinho antes. Se o som dos seus fones atrasa, use Calibrar atraso do som.';
    else if (tend === 'adiantada') tip = cons === 'irregular' ? 'Você tende a se adiantar e varia bastante. Treine mais devagar (andamento 70%) e deixe o clique guiar, sem correr.' : 'Você chega um pouquinho antes do tempo, sempre igual. Deixe a baqueta "cair" na batida, sem empurrar. Se tudo parece adiantado, calibre o atraso do som.';
    else tip = cons === 'irregular' ? 'Seu tempo médio está no ponto, mas varia de uma batida pra outra. Treine em loop de 2 compassos até ficar parelho.' : 'Seu tempo está no ponto e constante. Suba o andamento ou o nível pra se desafiar.';
    if (limbs && Math.abs(limbs.pe - limbs.maos) >= 25) tip += limbs.pe > limbs.maos ? ' O pé está mais atrasado que as mãos: treine o bumbo sozinho com o clique.' : ' O pé está mais adiantado que as mãos: treine o bumbo sozinho com o clique.';
    return { ok: true, n: n, mean: Math.round(mean), median: Math.round(med), sd: Math.round(sd), early: Math.round(early / n * 100), late: Math.round(late / n * 100), on: Math.round(on / n * 100), bins: bins, tend: tend, cons: cons, limbs: limbs, tip: tip };
  }
  var tendText = function (dg) { return dg.tend === 'no-ponto' ? 'no ponto' : Math.abs(dg.median) + ' ms ' + dg.tend; };
  var consText = function (c) { return c === 'muito-constante' ? 'muito constante' : c === 'boa' ? 'constância boa' : 'irregular'; };

  /* ---------- 3. loop de compassos ---------- */
  /** compassos disponíveis (sem contar a contagem inicial). */
  function barsOf(dur, lead, st) { return Math.max(1, Math.floor((dur - lead * 16 * st - 0.5) / (16 * st))); }
  /** janela do loop em segundos de música; a/b são compassos 1..n (b incluído). Garante a ≤ b dentro de [1, n]. */
  function loopWin(a, b, lead, st, nbars) {
    var n = Math.max(1, nbars | 0 || 1); a = clamp(a | 0 || 1, 1, n); b = clamp(b | 0 || a, a, n); var bar = 16 * st;
    return { a: a, b: b, lo: (lead + a - 1) * bar, hi: (lead + b) * bar };
  }
  /** nota entra na rodada do loop? */
  var inWin = function (t, w) { return t >= w.lo - 1e-6 && t < w.hi - 1e-6; };
  /** precisão ponderada de uma lista de notas já julgadas (mesma conta do fim da música). */
  function accOf(notes) {
    var tot = notes.length; if (!tot) return 0; var s = 0;
    notes.forEach(function (n) { s += { pp: 1, perfect: 1, great: .9, good: .75 }[n.res] || 0; });
    return s / tot;
  }

  /* ---------- 4. rudimentos ---------- */
  // padrões de 16 passos (semicolcheias) por compasso; R/L = mão, . = pausa
  var RUDIMENTS = [
    { id: 'simples8', nome: 'Simples (colcheias)', pat: 'R.L.R.L.R.L.R.L.', bpm: 70, dica: 'uma mão de cada vez, bem parelho' },
    { id: 'simples16', nome: 'Simples (semicolcheias)', pat: 'RLRLRLRLRLRLRLRL', bpm: 60, dica: 'mãos alternadas, sem parar' },
    { id: 'duplo', nome: 'Duplo (RRLL)', pat: 'RRLLRRLLRRLLRRLL', bpm: 60, dica: 'duas batidas de cada mão' },
    { id: 'paradiddle', nome: 'Paradiddle', pat: 'RLRRLRLLRLRRLRLL', bpm: 60, dica: 'a mão que começa troca a cada 4 batidas' },
    { id: 'paradiddle-inv', nome: 'Paradiddle invertido', pat: 'RLLRLRRLRLLRLRRL', bpm: 55, dica: 'o "dobrado" fica no meio' },
    { id: 'marcha', nome: 'Marcha (3 e pausa)', pat: 'RLR.LRL.RLR.LRL.', bpm: 65, dica: 'três batidas e uma pausa, trocando de mão' },
  ];
  var rudiment = function (id) { return RUDIMENTS.filter(function (r) { return r.id === id; })[0] || RUDIMENTS[3]; };
  // R = caixa na pista da direita (tom), L = caixa na pista da esquerda: a mão fica visível pela coluna
  var RUD_LANE = { L: 1, R: 3 };
  /** notas do rudimento: `bars` compassos depois de `lead` de contagem. */
  function rudChart(rud, bpm, bars, lead) {
    var st = 60 / bpm / 4, out = [];
    for (var b = 0; b < bars; b++) for (var i = 0; i < 16; i++) {
      var h = rud.pat.charAt(i); if (h !== 'R' && h !== 'L') continue;
      out.push({ t: (lead + b) * 16 * st + i * st, lane: RUD_LANE[h], snd: h === 'R' ? 'tom1' : 'snare', v: i % 4 === 0 ? .95 : .8, hand: h });
    }
    return out;
  }
  /** cliques do metrônomo: um por tempo, do começo da contagem até o fim. */
  function clicks(bpm, dur) { var spb = 60 / bpm, out = []; for (var k = 0; k * spb < dur; k++) out.push({ t: k * spb, k: 'drum', snd: 'click', v: k % 4 === 0 ? 1 : .6 }); return out; }

  /* ---------- 5. partitura (bateria) ---------- */
  // posição na pauta em meios-espaços: 0 = linha de baixo, 8 = linha de cima
  var VOICE_POS = { kick: 1, snare: 5, tom1: 7, tom2: 6, floor: 3, hhc: 9, hho: 9, ride: 8, crash: 10 };
  var isX = function (snd) { return snd === 'hhc' || snd === 'hho' || snd === 'ride' || snd === 'crash'; };
  /** notas do compasso `bar` (0 = começo da música) já em passos 0..15 */
  function barSlots(notes, bar, st) {
    var lo = bar * 16 * st, hi = lo + 16 * st, out = [];
    notes.forEach(function (n) { if (n.cpu || n.t < lo - st * .45 || n.t >= hi - st * .45) return; var slot = clamp(Math.round((n.t - lo) / st), 0, 15); out.push({ slot: slot, pos: VOICE_POS[n.snd] != null ? VOICE_POS[n.snd] : 5, x: isX(n.snd), hand: n.hand || '', ref: n }); });
    return out;
  }

  var api = { HOLD_PTS_S: HOLD_PTS_S, holdSeg: holdSeg, holdPoints: holdPoints, diagnose: diagnose, tendText: tendText, consText: consText, BINS: BINS, BIN_MS: BIN_MS, ON_MS: ON_MS, barsOf: barsOf, loopWin: loopWin, inWin: inWin, accOf: accOf, RUDIMENTS: RUDIMENTS, rudiment: rudiment, rudChart: rudChart, clicks: clicks, VOICE_POS: VOICE_POS, barSlots: barSlots, isX: isX };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  g.HDLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
