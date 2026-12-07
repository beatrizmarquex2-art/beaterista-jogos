// Jogos das 30 dicas: quiz, caça-palavras e cruzadinha. Quando a palavra é achada, aparece a explicação (a dica inteira).
// Os textos vêm dos registros privados "tip" (os mesmos do Plano de Estudo); sem eles os jogos avisam em vez de inventar texto.
import { h } from '../util.js';
import * as store from '../store.js';
import { banner, confirmSheet, sheet } from '../ui.js';
import * as T from '../tips.js';
import * as FB from '../feedback.js';
import { TERMS } from '../glossary.js';
const MESA = { vitoria: (j, n) => import('../figurinhas/mesa.js').then((M) => M.vitoria(j, n)).catch(() => 0), pct: (c, t) => (t ? (c / t >= 0.9 ? 3 : c / t >= 0.7 ? 2 : c / t >= 0.4 ? 1 : 0) : 0), erros: (e) => (e === 0 ? 3 : e <= 2 ? 2 : 1) }; // estrelas só quando termina (carrega sob demanda)
import { alunoSemCodigo, GRATIS, avisoCodigo, cacaUsadas, cacaUsar, cruzUsadas, cruzUsar } from '../amostra.js';

const KEY = 'setting-dicas';
const conf = () => ({ kw: {}, best: {}, ...(store.get(KEY) ? store.get(KEY).data : {}) });
const save = (p) => store.upsert('setting', KEY, p);
import { tipList } from '../tipbox.js';
import { LETRAS as NOMES_LETRAS, nomeLetras } from '../letras-nomes.js';
import { carregaBanco, comoDicas } from '../banco.js';
// as dicas do método + o banco verificado (cartas e livros da Bea); o banco carrega sob demanda e fica vazio até chegar (nunca quebra)
const items = () => [...T.keywords(tipList(), conf().kw), ...comoDicas()];
// amostra grátis (sem código): a caça-palavras usa palavras do dicionário musical, não as dicas do método
const termItems = () => TERMS.filter((x) => /^\p{L}+$/u.test(x.t)).map((x, i) => ({ n: i + 1, text: x.d, w: T.norm(x.t), shown: x.t, termo: true })).filter((x) => x.w.length >= 4 && x.w.length <= 8);
const TABS = ['quiz', 'caca', 'cruzadinha'].map((k) => [k, nomeLetras(k)]); // 'duelo' (jogar com código) não é mais aba: vive dentro de cada jogo (#/dicas/<jogo>/codigo); #/dicas/duelo segue abrindo pra quem entra numa sala por código
const JOGOS_LETRAS = ['quiz', 'caca', 'cruzadinha'];
const total = () => Math.max(30, tipList().length);

/** A dica inteira, pra quando a palavra é achada. */
const explain = (it) => h('div', { class: 'card pad dc-explain', role: 'status' }, h('p', { class: 'dc-n' }, it.termo ? `termo musical · a palavra é ${it.shown}` : `dica ${it.n} de ${total()} · a palavra é ${it.shown}`), h('p', { class: 'dc-text' }, it.text));

/* ---------- quiz (mesma cara do caça-palavras e da cruzadinha: bolinhas coloridas, opções com letra, progresso) ---------- */
const LETRAS = ['A', 'B', 'C', 'D'];
function quiz(box, kinds, key, D) { // D (duelo em 2 celulares): { qs: perguntas iguais nos dois celulares, fim() } — sem estrela própria, sem recorde e sem tela final
  const its = D ? [] : items(); const ROUNDS = D ? D.qs.length : Math.min(10, its.length);
  let i = 0; let score = 0; let q = null; let answered = false; let picked = null; let hist = []; let ajudou = false; let puladas = 0; // ajudou: gastou o "desistir das minhas ⭐⭐⭐" (só no quiz da Fuga, D.ajuda): tira 2 alternativas erradas e a nota máxima cai pra 2 ★
  // "desistir das minhas ⭐⭐⭐": antes de pular, o app pergunta "quer uma dica? ou quer mesmo pular?". Dica (1 por quiz) tira 2 alternativas erradas e o quiz passa a valer no máximo 2 ★;
  // pular conta como erro (a resposta certa aparece). Em qualquer dos dois, ainda precisa de 3 acertos pra abrir a porta.
  const estourou = () => !!((D && D.maxErros != null && hist.filter((x) => !x).length > D.maxErros) || (D && D.minimo != null && hist.filter((x) => !x).length > ROUNDS - D.minimo)); // desafio: errou além do limite · porta: já não dá mais pra chegar no mínimo de acertos (ex.: 2 de 3) = acaba na hora // desafio: errou além do limite = acaba na hora
  const pedeDica = () => { ajudou = true; q.escondidas = q.options.filter((o) => o.id !== q.ans).sort(() => Math.random() - 0.5).slice(0, 2).map((o) => o.id); draw(); };
  const desistir3 = () => {
    if (answered) return; const segunda = puladas >= 1;
    sheet(segunda ? 'tem certeza? use a dica!' : 'quer uma dica?', (close) => h('div', { class: 'sheet-body dc-desistir-sheet' },
      h('p', { class: 'muted' }, segunda
        ? `você já pulou uma pergunta. se pular de novo, fica sem ★ e a porta NÃO abre: precisa acertar ${D && D.minimo ? D.minimo : 2} de ${ROUNDS}. ${ajudou ? 'a dica desse quiz já foi usada.' : 'use a dica: ela tira 2 alternativas erradas.'}`
        : `pular custa 1 ★ e mostra a resposta. ${ajudou ? 'a dica desse quiz já foi usada.' : 'a dica tira 2 alternativas erradas, mas o quiz passa a valer no máximo 2 ★.'}`),
      h('div', { class: 'dc-desistir-btns' },
        ajudou ? null : h('button', { type: 'button', class: 'btn primary', 'data-acao': 'dica', onclick: () => { close(); pedeDica(); } }, '💡 quero uma dica'),
        h('button', { type: 'button', class: 'btn', 'data-acao': 'pular', onclick: () => { close(); puladas++; done(false, null); } }, segunda ? '⏭️ pular mesmo (sem ★)' : '⏭️ pular (perde 1 ★)'),
        h('button', { type: 'button', class: 'btn ghost', 'data-acao': 'voltar', onclick: close }, 'voltar'))));
  };
  const next = () => { if (D) q = D.qs[i]; else { const k = kinds[Math.floor(Math.random() * kinds.length)]; q = T.question(its, k); } answered = false; picked = null; draw(); };
  const dots = () => h('div', { class: 'dc-prog', role: 'img', 'aria-label': `pergunta ${i + 1} de ${ROUNDS}, ${score} certas` }, ...Array.from({ length: ROUNDS }, (_, n) => h('i', { class: n < hist.length ? (hist[n] ? 'ok' : 'no') : n === i ? 'now' : '' })));
  const finish = () => {
    if (D) { D.fim(); return; }
    if (!alunoSemCodigo()) MESA.vitoria('quiz', MESA.pct(score, ROUNDS));
    const b = conf().best; const best = Math.max(b[key] || 0, score); if (score > (b[key] || 0)) save({ best: { ...b, [key]: score } });
    const frase = score >= ROUNDS * 0.9 ? 'você é fera! 🏆' : score >= ROUNDS * 0.7 ? 'mandou muito bem!' : score >= ROUNDS * 0.4 ? 'tá evoluindo, bora de novo!' : 'sem stress, errar faz parte';
    box.replaceChildren(h('section', { class: 'card pad ft-center dc-fim' }, h('div', { class: 'dc-score' }, h('b', {}, String(score)), h('small', {}, `de ${ROUNDS}`)), h('p', { class: 'dc-clue' }, frase), h('p', { class: 'muted' }, `seu melhor: ${best}`),
      h('button', { class: 'btn primary', type: 'button', onclick: () => { i = 0; score = 0; hist = []; next(); } }, 'jogar de novo')));
    (score >= ROUNDS * 0.7 ? FB.great : FB.win)(box.firstChild);
  };
  const done = (ok, el) => { answered = true; hist.push(ok); if (ok) score++; draw(); FB.result(ok, el && el.isConnected ? el : box.querySelector('.dc-q'), { live: null }); };
  function draw() {
    const head = h('p', { class: 'tr-count' }, `pergunta ${i + 1} de ${ROUNDS} · ${score} certas`);
    const ask = q.ask || (q.kind === 'blank' ? 'qual palavra completa a dica?' : null);
    const body = [dots(), head, h('p', { class: 'dc-clue' }, q.prompt), ask ? h('p', { class: 'muted' }, ask) : null,
      D && D.ajuda && !answered ? h('button', { type: 'button', class: 'btn small ghost dc-desistir', onclick: desistir3 }, '⏭️ pular pergunta') : null,
      D && D.ajuda && ajudou ? h('small', { class: 'muted' }, 'você pegou a dica: esse quiz vale no máximo 2 ★') : null,
      h('div', { class: `dc-opts${q.options.some((o) => o.label.length > 18) ? ' long' : ''}` }, ...q.options.filter((o) => !(q.escondidas || []).includes(o.id)).map((o, n) => h('button', { type: 'button', class: `tr-pal dc-opt dc-op${answered ? (o.id === q.ans ? ' ok' : picked === o.id ? ' no' : '') : ''}`, disabled: answered, onclick: (e) => { picked = o.id; done(o.id === q.ans, e.currentTarget); } },
        h('span', { class: `dc-bd dc-k${n}` }, answered && o.id === q.ans ? '✓' : answered && picked === o.id ? '✕' : LETRAS[n]), h('span', { class: 'dc-ot' }, o.label))))];
    box.replaceChildren(...[h('section', { class: 'card pad dc-q' }, ...body.filter(Boolean)),
      answered ? explain(q.item) : null,
      answered ? h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; if (i >= ROUNDS || estourou()) finish(); else next(); } }, i + 1 >= ROUNDS || estourou() ? (D ? 'terminar' : 'ver o resultado') : 'próxima') : null].filter(Boolean));
  }
  next();
  return { stats: () => ({ found: score, total: ROUNDS, erros: hist.filter((x) => !x).length, ajuda: ajudou, puladas }) };
}

/* ---------- caça-palavras (fácil: grade 9×9, 6 palavras curtas, só → e ↓, palavras à vista e cada uma de uma cor) ---------- */
const COLORS = 6; // classes dc-k0..dc-k5 (css/jogos.css)
function caca(box, D) { // D (duelo): { pick, mk(): sorteio com semente igual nos dois celulares, fim() }
  const free = !D && alunoSemCodigo();
  if (free && cacaUsadas() >= GRATIS.caca) { box.replaceChildren(avisoCodigo(`você já jogou ${GRATIS.caca === 1 ? 'a partida grátis' : `as ${GRATIS.caca} partidas grátis`} de caça-palavras. com o código de aluno tem caça-palavras sem limite, quiz e cruzadinha com as dicas do método.`)); return; }
  let counted = false; // a partida grátis conta quando a aluna faz a primeira jogada
  const pick = D ? D.pick : T.easyPick(free ? termItems() : items(), 6); const byWord = Object.fromEntries(pick.map((x) => [x.w, x]));
  const ws = T.wordsearch(pick.map((x) => x.w), (D && D.size) || 9, D ? D.mk() : Math.random, D && D.dirs === 1 ? [[1, 0], [0, 1], [1, 1]] : D && D.dirs === 2 ? T.DIRS : T.EASY_DIRS); // D.size / D.dirs: nível da Fuga (0 = → ↓, 1 = + ↘, 2 = todas)
  const words = ws.placed.map((p) => p.w);
  const colorOf = Object.fromEntries(words.map((w, i) => [w, i % COLORS]));
  let erros = 0; let pagou = false;
  // 💡 dica (2 por grade): a 1ª mostra só a SETINHA (pra que lado a palavra vai) e a 2ª a INICIAL (pisca a 1ª letra). Cada dica tira 1 ★ da partida (3 → 2 → 1, nunca abaixo de 1).
  // Não existe no duelo de 2 celulares; na Fuga do Estúdio (D.dica) existe.
  const MAX_DICAS = 2; let dicasUsadas = 0; let dicaDe = null; let dicaAlvo = null; const podeDica = !D || !!D.dica; const estrelasCaca = () => Math.max(1, 3 - dicasUsadas); const SETA = (dx, dy) => (dx === 1 && dy === 0 ? '→' : dx === 0 && dy === 1 ? '↓' : dx === 1 && dy === 1 ? '↘' : dx === 1 && dy === -1 ? '↗' : dx === -1 ? '←' : '↑');
  const pedirDica = () => {
    const faltam = ws.placed.filter((p) => !found.has(p.w)); if (!faltam.length || dicasUsadas >= MAX_DICAS) return;
    if (free && !counted) { counted = true; cacaUsar(); }
    const p = (dicaAlvo && faltam.find((q) => q.w === dicaAlvo)) || faltam[Math.floor(Math.random() * faltam.length)]; dicaAlvo = p.w; dicasUsadas++; start = null;
    dicaDe = { x: p.x, y: p.y, w: p.w, seta: SETA(p.dx, p.dy), nivel: dicasUsadas }; draw();
    const mine = dicaDe; setTimeout(() => { if (dicaDe === mine) { dicaDe = null; draw(); } }, 6000);
  };
  let start = null; const found = new Map(); let last = null; // found: palavra -> casas
  const key = (x, y) => `${x},${y}`;
  const cellColor = new Map(); // casa -> cor da palavra achada
  const cellEnd = new Set(); // última letra de cada palavra achada (leva a estrelinha do modelo figurinha)
  let drag = null; let grid = null;
  const cellAt = (el) => { const c = el && el.closest && el.closest('.dc-c'); return c && c.dataset.x != null ? { x: +c.dataset.x, y: +c.dataset.y, el: c } : null; };
  const preview = (line) => { grid.querySelectorAll('.dc-c.sel').forEach((e) => e.classList.remove('sel')); if (line) line.forEach((c) => grid.children[c.y * ws.size + c.x].classList.add('sel')); };
  const attempt = (line, el) => {
    const str = line.map((c) => ws.grid[c.y][c.x]).join(''); const rev = [...str].reverse().join('');
    const w = words.find((k) => !found.has(k) && (k === str || k === rev));
    if (w) { try { FB.sound(found.size + 1 === words.length ? 'great' : 'win'); } catch { /* sem áudio */ } found.set(w, line); line.forEach((c) => cellColor.set(key(c.x, c.y), colorOf[w])); { const e = line[line.length - 1]; cellEnd.add(key(e.x, e.y)); } last = byWord[w]; draw(); const els = box.querySelectorAll('.dc-c.found'); const done = found.size === words.length; if (D && done) D.fim(); if (done && !pagou && !free && !D) { pagou = true; MESA.vitoria('caca', estrelasCaca()); } (done ? FB.great : FB.win)(els[els.length - 1] || box, { msg: done ? 'achou todas! 🏆' : `achou: ${byWord[w].shown}!` }); }
    else { erros++; draw(); FB.lose(box.querySelector('.dc-grid') || el, { paul: false }); }
  };
  const up = () => {
    const d = drag; drag = null; if (!d) return; preview(null);
    if (free && !counted) { counted = true; cacaUsar(); }
    if (d.end && (d.end.x !== d.x0 || d.end.y !== d.y0)) { // arrastou: a linha vai da casa do dedo até onde soltou
      start = null; const line = T.lineCells(d.x0, d.y0, d.end.x, d.end.y); if (line) attempt(line, d.end.el); else { draw(); FB.lose(box.querySelector('.dc-grid'), { paul: false }); } return;
    }
    // só tocou: toca na primeira letra e depois na última
    if (!start) { start = { x: d.x0, y: d.y0 }; draw(); return; }
    const s0 = start; start = null;
    if (s0.x === d.x0 && s0.y === d.y0) { draw(); return; }
    const line = T.lineCells(s0.x, s0.y, d.x0, d.y0);
    if (!line) { start = { x: d.x0, y: d.y0 }; draw(); FB.lose(box.querySelector('.dc-grid'), { paul: false }); return; }
    attempt(line, d.el);
  };
  const draw = () => {
    grid = h('div', { class: 'dc-grid dc-easy', style: `--n:${ws.size}` }, ...ws.grid.flatMap((row, y) => row.map((l, x) => {
      const ck = cellColor.get(key(x, y));
      return h('button', { type: 'button', 'data-x': String(x), 'data-y': String(y), class: `dc-c${ck != null ? ` found dc-k${ck}${cellEnd.has(key(x, y)) ? ' fe' : ''}` : ''}${start && start.x === x && start.y === y ? ' start' : ''}${dicaDe && dicaDe.nivel === 2 && dicaDe.x === x && dicaDe.y === y ? ' dica' : ''}`, 'aria-label': `${l}, linha ${y + 1}, coluna ${x + 1}` }, l);
    })));
    grid.addEventListener('pointerdown', (e) => { const c = cellAt(e.target); if (!c) return; drag = { x0: c.x, y0: c.y, el: c.el, end: null }; });
    grid.addEventListener('pointermove', (e) => {
      if (!drag) return; const c = cellAt(document.elementFromPoint(e.clientX, e.clientY)); if (!c) return;
      drag.end = c; preview(T.lineCells(drag.x0, drag.y0, c.x, c.y));
    });
    grid.addEventListener('pointerup', up); grid.addEventListener('pointercancel', () => { drag = null; preview(null); });
    const chips = h('div', { class: 'dc-chips' }, ...words.map((w) => found.has(w)
      ? h('button', { type: 'button', class: `dc-chip ok dc-k${colorOf[w]}`, onclick: () => { last = byWord[w]; draw(); } }, `✓ ${byWord[w].shown}`)
      : h('span', { class: `dc-chip dc-k${colorOf[w]}` }, byWord[w].shown)));
    const dica = !found.size ? h('p', { class: 'muted' }, 'ache as palavras na grade: arraste o dedo por cima ou toque na primeira e na última letra. quando achar, aparece a dica!') : null;
    const btnDica = !podeDica ? null : h('div', { class: 'dc-dicabar' }, h('button', { type: 'button', class: 'btn small', disabled: dicasUsadas >= MAX_DICAS || found.size === words.length, onclick: pedirDica }, `💡 dica (${MAX_DICAS - dicasUsadas})`),
      dicaDe ? h('span', { class: 'dc-dicatxt', role: 'status' }, h('span', {}, `“${byWord[dicaDe.w].shown}” vai pra `, h('b', { class: 'dc-seta', 'aria-label': 'direção' }, dicaDe.seta), dicaDe.nivel === 2 ? ' · começa na letra que pisca' : '')) : h('small', { class: 'muted' }, 'ganhe 3 ★ sem dica · 1ª dica: 2 ★ (a setinha) · 2ª dica: 1 ★ (a letra)'));
    box.replaceChildren(...[h('section', { class: 'card pad dc-cacabox' }, ...[h('p', { class: 'tr-count' }, `${found.size} de ${words.length} palavras${free ? ` · partida grátis ${counted ? cacaUsadas() : cacaUsadas() + 1} de ${GRATIS.caca}` : ''}`), dica, btnDica, chips, grid].filter(Boolean)), last ? explain(last) : null,
      found.size === words.length && !D ? h('button', { class: 'btn primary', type: 'button', onclick: () => { box.replaceChildren(); caca(box); } }, 'outra grade') : null].filter(Boolean));
  };
  draw();
  return { stats: () => ({ found: found.size, total: words.length, erros, dicas: dicasUsadas, estrelas: estrelasCaca() }) };
}

/* ---------- cruzadinha (fácil: 5 palavras curtas, banco de palavras à vista, 1ª letra de cada uma já na grade, cores) ---------- */
function cruzadinha(box, D) {
  const free = !D && alunoSemCodigo(); // sem código: a criança vê como é, com palavras do dicionário (2 cruzadinhas grátis)
  if (free && cruzUsadas() >= GRATIS.cruzadinha) { box.replaceChildren(avisoCodigo(`você já jogou ${GRATIS.cruzadinha === 1 ? 'a cruzadinha grátis' : `as ${GRATIS.cruzadinha} cruzadinhas grátis`}. com o código de aluno tem cruzadinha sem limite, quiz e ${nomeLetras('caca')} com as dicas do método.`)); return; }
  let counted = false; // a cruzadinha grátis conta quando a aluna tenta a primeira resposta
  const pick = D ? D.pick : T.easyPick(free ? termItems() : items(), 5, { min: 4, max: 8 });
  const cw = T.crossword(pick.map((x) => x.w), D ? D.mk() : Math.random, 12); const solved = new Set(); let last = null; let erros = 0; let pagou = false;
  const cellsOf = (e) => Array.from({ length: e.w.length }, (_, k) => ({ x: e.x + (e.dir === 'h' ? k : 0), y: e.y + (e.dir === 'v' ? k : 0), ch: e.w[k] }));
  const shown = new Map(); // casa -> { ch, k } letra revelada e a cor da palavra
  const hintOf = new Map(); // casa -> 1ª letra de cada palavra (já aparece clarinha)
  cw.entries.forEach((e) => { const c = cellsOf(e)[0]; hintOf.set(`${c.x},${c.y}`, { ch: c.ch, k: e.idx % COLORS }); });
  const draw = (focus) => {
    const nums = new Map(); for (const e of cw.entries) nums.set(`${e.x},${e.y}`, e.n);
    const live = new Map(); for (const e of cw.entries) for (const c of cellsOf(e)) live.set(`${c.x},${c.y}`, c.ch);
    const grid = h('div', { class: 'dc-cw', style: `--cols:${cw.w}` }, ...Array.from({ length: cw.h }, (_, y) => Array.from({ length: cw.w }, (_, x) => {
      const k = `${x},${y}`; if (!live.has(k)) return h('i', { class: 'dc-blank', 'aria-hidden': 'true' });
      const s = shown.get(k); const hint = hintOf.get(k);
      return h('span', { class: `dc-cell${s ? ` on dc-k${s.k}` : hint ? ' hint' : ''}` }, nums.has(k) ? h('small', {}, String(nums.get(k))) : null, s ? s.ch : hint ? hint.ch : '');
    })).flat());
    const bank = h('div', { class: 'dc-chips' }, ...T.shuffle(cw.entries.map((e) => e.idx), () => 0.5).map((idx) => h('span', { class: `dc-chip dc-k${idx % COLORS}${solved.has(idx) ? ' done' : ''}` }, solved.has(idx) ? `✓ ${pick[idx].shown}` : pick[idx].shown)));
    const clues = h('ol', { class: 'dc-clues' }, ...cw.entries.map((e) => { const it = pick[e.idx]; const ok = solved.has(e.idx);
      const inp = h('input', { type: 'text', maxlength: e.w.length, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', disabled: ok, placeholder: e.w[0] + '·'.repeat(e.w.length - 1), 'aria-label': `Resposta da ${e.n} ${e.dir === 'h' ? 'horizontal' : 'vertical'}`, value: ok ? it.w : '' });
      inp.addEventListener('input', () => {
        if (free && !counted) { counted = true; cruzUsar(); }
        const v = T.norm(inp.value).replace(/[^A-Z]/g, ''); if (v.length < e.w.length) return;
        if (v === e.w) { try { FB.sound(solved.size + 1 === cw.entries.length ? 'great' : 'win'); } catch { /* sem áudio */ } solved.add(e.idx); cellsOf(e).forEach((c) => shown.set(`${c.x},${c.y}`, { ch: c.ch, k: e.idx % COLORS })); last = it; draw(); const all = solved.size === cw.entries.length; if (D && all) D.fim(); if (all && !pagou && !free && !D) { pagou = true; MESA.vitoria('cruzadinha', MESA.erros(erros)); } (all ? FB.great : FB.win)(box.querySelector('.dc-explain') || box, { msg: all ? 'cruzadinha completa! 🏆' : `isso: ${it.shown}!` }); }
        else { erros++; FB.lose(inp, { paul: false }); inp.select(); }
      });
      return h('li', { class: `${ok ? 'ok ' : ''}dc-k${e.idx % COLORS}`, value: e.n }, h('span', { class: 'dc-dir' }, `${e.dir === 'h' ? '→' : '↓'} ${e.w.length} letras · começa com ${e.w[0]}`), h('p', {}, T.clueOf(it)), inp); }));
    box.replaceChildren(...[h('section', { class: 'card pad' }, h('p', { class: 'tr-count' }, `${solved.size} de ${cw.entries.length} palavras`), h('p', { class: 'muted dc-como' }, h('b', {}, 'como jogar: '), 'leia uma pista lá embaixo ↓, ache a resposta nas palavras desta lista e ', h('b', {}, 'escreva a palavra no campo da pista'), '. ela aparece na grade!'), bank, grid), last ? explain(last) : null, h('section', { class: 'card pad' }, h('h3', { class: 'tag' }, 'pistas'), clues),
      solved.size === cw.entries.length && !D ? h('button', { class: 'btn primary', type: 'button', onclick: () => { box.replaceChildren(); cruzadinha(box); } }, 'outra cruzadinha') : null].filter(Boolean));
    if (focus != null) { const el = box.querySelectorAll('.dc-clues input')[focus]; el && el.focus(); }
  };
  draw();
  return { stats: () => ({ found: solved.size, total: cw.entries.length, erros }) };
}

/** Pro duelo em 2 celulares (js/jogos/duelo-letras.js): os 3 jogos com puzzle preparado e as dicas do aluno. */
export const _duelo = { caca, cruzadinha, quiz, items };
const ICON = { quiz: 'quiz.svg', caca: 'caca.svg', cruzadinha: 'cruza.svg', duelo: 'cara-a-cara.webp' };
const SUB = Object.fromEntries(Object.entries(NOMES_LETRAS).map(([k, v]) => [k, v[1]]));

export function mount(host, parts = []) {
  carregaBanco(); // o banco de conteúdo verificado (assets/jogos/banco) chega em segundo plano
  if (parts[0] === 'fuga') { let off = () => {}; import('../jogos/fuga.js').then((m) => { off = m.mount(host); }); return () => off(); } // A Fuga do Estúdio: portas de jogos (mesa de som, memória, caça, cruzadinha…); os quizzes ficam só aqui na aba Estudos
  const limited = alunoSemCodigo(); // sem código: só a caça-palavras (2 partidas, com palavras do dicionário)
  const tab = TABS.some(([k]) => k === parts[0]) || parts[0] === 'duelo' ? parts[0] : limited ? 'caca' : 'quiz';
  const porCodigo = tab === 'duelo' || (JOGOS_LETRAS.includes(tab) && parts[1] === 'codigo'); // duelo de 2 celulares por código de sala
  const box = h('div', { class: 'dc-box' });
  // modo claro/escuro: lembra a escolha; sem escolha, segue o aparelho
  const KM = 'beaterista-dicas-modo';
  let modo = ''; try { modo = localStorage.getItem(KM) || ''; } catch { /* sem armazenamento: segue o aparelho */ }
  if (modo !== 'claro' && modo !== 'escuro') modo = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
  const wrap = h('div', { class: `jg jg-wrap dc-wrap${modo === 'escuro' ? ' escuro' : ''}` });
  const tg = h('button', { type: 'button', class: 'dc-modo', 'aria-label': 'trocar entre modo claro e escuro' });
  const paint = () => { wrap.classList.toggle('escuro', modo === 'escuro'); tg.textContent = modo === 'escuro' ? '☀️ claro' : '🌙 escuro'; tg.setAttribute('aria-pressed', String(modo === 'escuro')); };
  tg.addEventListener('click', () => { modo = modo === 'escuro' ? 'claro' : 'escuro'; try { localStorage.setItem(KM, modo); } catch { /* ok */ } paint(); });
  paint();
  host.append(banner(tab === 'duelo' ? 'jogar com código' : nomeLetras(tab), limited ? `partidas grátis de ${nomeLetras('caca')} e de ${nomeLetras('cruzadinha')}` : 'com as dicas do método'),
    wrap);
  wrap.append(
      h('div', { class: 'jg-top' }, h('a', { class: 'jg-link', href: '#/jogos' }, '‹ jogos'), h('span', { style: 'flex:1' }), tg),
      ICON[tab] ? h('div', { class: 'dc-atual' }, h('img', { src: `assets/jogos/icones/${ICON[tab]}`, alt: '', draggable: 'false' }), h('b', {}, nomeLetras(tab)), h('small', {}, SUB[tab])) : null, // só o jogo escolhido (antes abria junto a fileira dos 3 jogos; eles já têm cartão próprio na lista)
      JOGOS_LETRAS.includes(tab) ? h('div', { class: 'jg-seg dc-modos', role: 'radiogroup', 'aria-label': 'como jogar' },
        h('button', { type: 'button', role: 'radio', 'aria-checked': String(!porCodigo), class: porCodigo ? '' : 'on', onclick: () => { location.hash = `#/dicas/${tab}`; } }, 'sozinho'),
        h('button', { type: 'button', role: 'radio', 'aria-checked': String(porCodigo), class: porCodigo ? 'on' : '', onclick: () => { location.hash = `#/dicas/${tab}/codigo`; } }, limited ? 'com código (alunos)' : 'com código · 2 celulares')) : null,
      box);
  const run = () => {
    box.replaceChildren();
    if (limited) { if ((tab === 'caca' || tab === 'cruzadinha') && !porCodigo) (tab === 'caca' ? caca : cruzadinha)(box); else box.append(avisoCodigo(`${porCodigo ? 'jogar com código' : nomeLetras('quiz')} é pra alunos da Beaterista: usa as dicas do método. ${nomeLetras('caca')} e ${nomeLetras('cruzadinha')} têm ${GRATIS.caca} partidas grátis cada.`)); return; }
    const n = items().length;
    if (n < 6) { box.append(h('div', { class: 'empty' }, h('p', { class: 'hand' }, 'as dicas ainda não chegaram.'), h('p', { class: 'muted' }, 'elas vêm do seu Plano de Estudo quando sincronizar. abre o app com internet uma vez e volta aqui.'), h('a', { class: 'btn', href: '#/plano' }, 'abrir o Plano de Estudo'))); return; }
    if (porCodigo) { import('../jogos/duelo-letras.js').then((m) => { if (!gone) stopDuelo = m.mountDueloLetras(box, JOGOS_LETRAS.includes(tab) ? tab : null); }); return; }
    ({ quiz: () => quiz(box, ['blank', 'continua'], 'quiz'), caca: () => caca(box), cruzadinha: () => cruzadinha(box) })[tab]();
  };
  let gone = false; let stopDuelo = null;
  run();
  const off = store.subscribe((i) => { if (i.kind === 'tip' && !box.children.length) run(); });
  return () => { gone = true; off(); if (stopDuelo) stopDuelo(); };
}
