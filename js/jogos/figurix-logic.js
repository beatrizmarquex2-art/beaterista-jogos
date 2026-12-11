// Figurix (regras puras, sem tela): 12 fases com as ideias da Bea sobre as figuras rítmicas. Testado em tests/figurix.test.mjs.
import { FIGS, FIG_BY } from '../kids/figs.js';
import { starsFor } from '../kids/levels.js';
import { regioesDoTema } from './mundos-tema.js';
import { quizVariado, chaveQuiz } from './figurix-perguntas.js';

/** As 12 primeiras fases (a ordem é a da lista de ideias da Bea) e mais 50 no mesmo estilo, com a dificuldade (`nivel`) subindo de 10 em 10. */
const BASE = [
  { n: 1, tipo: 'rapida', nivel: 1, titulo: 'qual é a mais rápida?' },
  { n: 2, tipo: 'lenta', nivel: 1, titulo: 'qual é a mais lenta?' },
  { n: 3, tipo: 'monte', nivel: 1, titulo: 'monte a figura' },
  { n: 4, tipo: 'ligar', nivel: 1, k: 3, titulo: 'ligue as 3 figuras' },
  { n: 5, tipo: 'ligar', nivel: 1, k: 5, titulo: 'ligue as 5 figuras' },
  { n: 6, tipo: 'memoria', nivel: 1, titulo: 'atenção e memória' },
  { n: 7, tipo: 'quiz', nivel: 1, titulo: 'quiz' },
  { n: 8, tipo: 'caca', nivel: 1, titulo: 'caça-palavras' },
  { n: 9, tipo: 'notas', nivel: 1, titulo: 'monte as notas' },
  { n: 10, tipo: 'tetris', nivel: 1, titulo: 'tetris do Roboterista' },
  { n: 11, tipo: 'quiz', nivel: 2, titulo: 'quiz difícil' },
  { n: 12, tipo: 'tetris', nivel: 2, titulo: 'tetris rápido' },
];
export const CICLO = ['rapida', 'lenta', 'monte', 'ligar', 'memoria', 'quiz', 'caca', 'notas', 'tetris', 'detetive'];
const TITULOS = { rapida: 'qual é a mais rápida?', lenta: 'qual é a mais lenta?', monte: 'monte a figura', ligar: 'ligue', memoria: 'atenção e memória', detetive: 'detetive: ouça e monte', quiz: 'quiz', caca: 'caça-palavras', notas: 'monte as notas', tetris: 'tetris do Roboterista' };
export const PHASES = [...BASE, ...Array.from({ length: 50 }, (_, i) => { const tipo = CICLO[i % 10]; return { n: 13 + i, tipo, nivel: 3 + Math.floor(i / 10), titulo: TITULOS[tipo] }; })];
export const FASES = PHASES.length; // 62
export const ids = FIGS.map((f) => f.id);
const shuffle = (a, rnd = Math.random) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
export { shuffle };
const pick = (a, n, rnd) => shuffle(a, rnd).slice(0, n);

/** "qual é a mais rápida/lenta?": 3 figuras com valores diferentes. A 1ª pergunta de cada fase é a da Bea (semínima/colcheia/semicolcheia; mínima/semibreve/semínima). */
export function rapidaLenta(tipo, i, rnd = Math.random) {
  const fixa = tipo === 'rapida' ? ['seminima', 'colcheia', 'semicolcheia'] : ['minima', 'semibreve', 'seminima'];
  const figs = i === 0 ? fixa : pick(ids.slice(0, i < 3 ? 5 : 7), 3, rnd);
  const ordem = figs.slice().sort((a, b) => FIG_BY[a].beats - FIG_BY[b].beats); // mais curta primeiro
  return { figs: i === 0 ? shuffle(fixa, rnd) : figs, ok: tipo === 'rapida' ? ordem[0] : ordem[2] }; // rápida = a que dura MENOS; lenta = a que dura MAIS
}
/** "monte a figura": cada rodada pede uma figura; o aluno escolhe a cabeça, a haste e os colchetes. A 1ª é a colcheia (ideia da Bea). */
export const MONTES = ['colcheia', 'seminima', 'minima', 'semicolcheia', 'semibreve'];
export const peçasDe = (id) => ({ cabeca: FIG_BY[id].open ? 'vazia' : 'cheia', haste: FIG_BY[id].stem, colchetes: FIG_BY[id].flags });
export const confereMonte = (id, m) => { const p = peçasDe(id); return { cabeca: m.cabeca === p.cabeca, haste: m.haste === p.haste, colchetes: m.colchetes === p.colchetes }; };
/** "ligar": k figuras de um lado e os nomes embaralhados do outro. */
export function paresLigar(k, rnd = Math.random) { const fs = pick(ids, k, rnd); return { figs: fs, nomes: shuffle(fs, rnd) }; }
/** "memória das pausas": k pares figura ↔ pausa dela (as 4 pausas que mais aparecem primeiro). */
export function paresPausa(k = 4, rnd = Math.random) {
  const f = pick(['seminima', 'colcheia', 'semicolcheia', 'minima', 'semibreve'], k, rnd);
  const cartas = f.flatMap((id) => [{ id, tipo: 'fig', par: id }, { id, tipo: 'pausa', par: id }]);
  return shuffle(cartas, rnd).map((c, i) => ({ ...c, k: i }));
}
export const mesmoPar = (a, b) => a.k !== b.k && a.par === b.par && a.tipo !== b.tipo;
/** Quiz: valor (quanto vale), nome (qual é o nome) e pausa (qual é a pausa dela). */
export function quizQ(nivel, rnd = Math.random) {
  const pool = nivel === 1 ? ids.slice(0, 5) : ids; const tipo = pick(nivel === 1 ? ['valor', 'nome'] : ['valor', 'nome', 'pausa'], 1, rnd)[0]; const fig = pick(pool, 1, rnd)[0];
  if (tipo === 'nome') return { tipo, fig, opcoes: shuffle([fig, ...pick(pool.filter((x) => x !== fig), 2, rnd)], rnd), ok: fig };
  if (tipo === 'pausa') return { tipo, fig, opcoes: shuffle([fig, ...pick(pool.filter((x) => x !== fig), 2, rnd)], rnd), ok: fig }; // mostra a pausa; escolhe de qual figura ela é
  const valores = [...new Set(pool.map((x) => FIG_BY[x].beats))]; const ok = FIG_BY[fig].beats;
  return { tipo, fig, opcoes: shuffle([ok, ...pick(valores.filter((v) => v !== ok), 2, rnd)], rnd), ok };
}
/** "monte as notas" (árvore): quantas figuras de cada cabem em UMA semibreve. A semibreve e a mínima já vêm certas. */
export const ARVORE = ['semibreve', 'minima', 'seminima', 'colcheia', 'semicolcheia'].map((id) => ({ id, cabem: 4 / FIG_BY[id].beats, pronto: id === 'semibreve' || id === 'minima' }));
export function opcoesArvore(cabem, rnd = Math.random) { const base = [1, 2, 4, 8, 16, 32]; return shuffle([cabem, ...pick(base.filter((v) => v !== cabem), 3, rnd)], rnd).sort((a, b) => a - b); }
/** Caça-palavras da fase 8. */
export const PALAVRAS = ['fusa', 'semifusa', 'silencio', 'pausa', 'oito', 'minima'];
/** Tetris do Roboterista: a figura cai, de um lado o nome certo e do outro um errado. */
export function itensTetris(nivel, n = 8, rnd = Math.random) {
  const pool = nivel === 1 ? ids.slice(0, 4) : ids; const out = [];
  for (let i = 0; i < n; i++) { const fig = pick(pool, 1, rnd)[0]; const outro = pick(pool.filter((x) => x !== fig), 1, rnd)[0]; const certoEsq = rnd() < 0.5; out.push({ fig, esq: certoEsq ? fig : outro, dir: certoEsq ? outro : fig, ok: certoEsq ? 'esq' : 'dir' }); }
  return out;
}
export const SEG_QUEDA = { 1: 6, 2: 3.6 }; // segundos que cada figura leva pra cair
/** Estrelas da fase, igual à pauLta: % de acertos (cada acerto e cada tentativa errada contam). 60% = 1 estrela, 80% = 2, 100% = 3; abaixo de 60% = 0 (quase lá, tenta de novo). */
export const estrelasFigurix = (acertos, erros) => starsFor(acertos, acertos + erros);

/* ================= variações por nível (fases 13 a 62) ================= */
const NOMES_VAL = [1, 2, 4, 8, 16, 32, 64];
/** Quantas perguntas tem cada fase de escolher cartões (rápida, lenta, quiz). */
export const totalRL = (nivel) => 5 + (nivel >= 4 ? 1 : 0) + (nivel >= 6 ? 1 : 0);
export const totalQuiz = (nivel) => 8 + (nivel >= 4 ? 2 : 0) + (nivel >= 6 ? 2 : 0);
/** rápida/lenta por nível: mais figuras no jogo e mais opções (3, 4 ou 5). */
export function rapidaLentaN(tipo, i, nivel, rnd = Math.random) {
  if (nivel <= 2) return rapidaLenta(tipo, i, rnd);
  const no = nivel >= 6 ? 5 : nivel >= 4 ? 4 : 3; const figs = pick(ids, no, rnd); const ord = figs.slice().sort((a, b) => FIG_BY[a].beats - FIG_BY[b].beats);
  return { figs, ok: tipo === 'rapida' ? ord[0] : ord[ord.length - 1] };
}
/** "monte a figura": quais figuras pedir em cada nível. */
const ORDEM_MONTES = ['seminima', 'colcheia', 'semicolcheia', 'fusa', 'semifusa', 'semibreve', 'minima']; // ordem da Bea: monte a semínima, a colcheia, a semicolcheia, fusa, semifusa, semibreve
const revezaMontes = (l) => l.slice().sort((a, b) => ORDEM_MONTES.indexOf(a) - ORDEM_MONTES.indexOf(b));
export const montesDe = (nivel) => revezaMontes(({ 1: ['colcheia', 'seminima', 'minima'], 2: ['seminima', 'colcheia', 'semicolcheia', 'minima'], 3: ['semicolcheia', 'semibreve', 'colcheia', 'fusa'], 4: ['fusa', 'semicolcheia', 'minima', 'semifusa'], 5: ['semifusa', 'fusa', 'semibreve', 'colcheia', 'semicolcheia'] }[Math.min(5, nivel)] || ['semifusa', 'fusa', 'semicolcheia', 'colcheia', 'seminima', 'minima', 'semibreve'])); // a Bea: começa na colcheia, semínima, mínima e REVEZA com as outras figuras (nunca todas em ordem)
export const maxColchetes = (nivel) => (nivel >= 3 ? 4 : 2);
/* "monte a figura" — a cada rodada NOVA as figuras mudam (pedido da Bea, dez/2026): não repete as da rodada anterior na mesma posição e a ordem é sorteada, pra ninguém decorar.
   O nível continua o mesmo: a figura mais difícil do nível sempre entra (a "assinatura") e as outras vêm de um grupo de mesma dificuldade. */
const DIFIC_MONTE = ['semibreve', 'minima', 'seminima', 'colcheia', 'semicolcheia', 'fusa', 'semifusa'];
const EXTRAS_MONTE = { 1: ['semibreve'], 2: ['semibreve'], 3: ['minima', 'seminima'], 4: ['colcheia', 'seminima'], 5: ['minima', 'seminima'] };
const embaralhaM = (a, rnd) => { const l = a.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** Figuras de UMA rodada de "monte a figura". `anterior` = lista da rodada passada (evita igualar posição a posição). Mesmo tamanho e mesma dificuldade de `montesDe(nivel)`. */
export function montesRodada(nivel, anterior = null, rnd = Math.random) {
  const base = montesDe(nivel); const n = base.length; const chave = Math.min(5, nivel);
  const pool = nivel >= 6 ? base : [...base, ...(EXTRAS_MONTE[chave] || [])];
  const sig = base.slice().sort((a, b) => DIFIC_MONTE.indexOf(b) - DIFIC_MONTE.indexOf(a))[0];
  let melhor = null; let melhorDif = -1;
  for (let t = 0; t < 60; t++) {
    const outros = embaralhaM(pool.filter((x) => x !== sig), rnd).slice(0, n - 1); const cand = embaralhaM([sig, ...outros], rnd);
    const dif = anterior ? cand.filter((f, i) => f !== anterior[i]).length : n; // quantas posições mudaram
    if (dif > melhorDif) { melhor = cand; melhorDif = dif; } if (dif === n) break;
  }
  return melhor;
}
const KU = 'bt-ult-montes';
const lerUlt = () => { try { return JSON.parse(localStorage.getItem(KU) || '{}'); } catch { return {}; } };
/** Rodada nova pro app: lembra a última de cada nível (no aparelho) pra nunca repetir seguida. */
export function proximaRodadaMonte(nivel, rnd = Math.random) {
  const u = lerUlt(); const r = montesRodada(nivel, u[nivel] || null, rnd);
  try { localStorage.setItem(KU, JSON.stringify({ ...u, [nivel]: r })); } catch { /* sem armazenamento */ }
  return r;
}
/** "ligar" por nível: quantos pares e o que liga com o quê (nome, valor em tempos, pausa↔nome, figura↔pausa). */
export function ligarCfg(p) {
  if (p.nivel <= 1) return { k: p.k || 3, tipo: 'nome' };
  if (p.nivel >= 7) return { k: 5, tipo: 'tres' };
  return { 2: { k: 4, tipo: 'nome' }, 3: { k: 5, tipo: 'valor' }, 4: { k: 5, tipo: 'pausa' }, 5: { k: 6, tipo: 'figpausa' }, 6: { k: 6, tipo: 'mista' } }[Math.min(6, p.nivel)];
}
/** Pares do "ligar": esquerda = desenho (figura ou pausa), direita = o que combina (nome, valor, pausa). Cada item tem `id` (o mesmo nos dois lados quando combinam). */
export function paresLigarN(k, tipo, rnd = Math.random) {
  const fs = pick(ids, k, rnd);
  const esq = fs.map((id, i) => ({ id, face: tipo === 'pausa' || (tipo === 'mista' && i % 2 === 1) ? 'pausa' : 'fig' }));
  const dir = shuffle(fs, rnd).map((id) => ({ id, face: tipo === 'valor' ? 'valor' : tipo === 'figpausa' ? 'pausa' : 'nome' }));
  return { esq, dir };
}
/** Memória por nível: o que casa com o quê e quantos pares (figura↔pausa, figura↔valor, pausa↔nome, figura↔nome). */
export function memCfg(nivel) { return { k: 4 + (nivel >= 4 ? 1 : 0) + (nivel >= 6 ? 1 : 0), modo: ['fp', 'fp', 'fp', 'fv', 'pn', 'fn'][Math.min(6, Math.max(1, nivel)) - 1] }; }
export function paresMem(k, modo, rnd = Math.random) {
  const pool = modo === 'fp' && k <= 5 ? ['seminima', 'colcheia', 'semicolcheia', 'minima', 'semibreve', 'fusa'] : ids; const f = pick(pool, k, rnd);
  const lados = { fp: ['fig', 'pausa'], fv: ['fig', 'valor'], pn: ['pausa', 'nome'], fn: ['fig', 'nome'] }[modo];
  return shuffle(f.flatMap((id) => [{ id, par: id, tipo: lados[0], lado: 0 }, { id, par: id, tipo: lados[1], lado: 1 }]), rnd).map((c, i) => ({ ...c, k: i }));
}
export const mesmoParN = (a, b) => a.k !== b.k && a.par === b.par && a.lado !== b.lado;
/** Quiz por nível: nível 3 inclui "metade", nível 4+ inclui "quantas cabem", nível 6 tem 4 opções. */
export function quizClassico(nivel, rnd = Math.random) {
  if (nivel <= 2) return quizQ(nivel, rnd);
  const tipos = ['valor', 'nome', 'pausa', 'metade', ...(nivel >= 4 ? ['cabem'] : [])]; const tipo = pick(tipos, 1, rnd)[0]; const no = nivel >= 6 ? 4 : 3;
  if (tipo === 'metade') { const i = 1 + Math.floor(rnd() * (ids.length - 1)); const base = ids[i - 1]; const ok = ids[i]; return { tipo, fig: base, opcoes: shuffle([ok, ...pick(ids.filter((x) => x !== ok), no - 1, rnd)], rnd), ok }; }
  if (tipo === 'cabem') { const i = Math.floor(rnd() * 3); const grande = ids[i]; const j = i + 1 + Math.floor(rnd() * Math.min(4, ids.length - 1 - i)); const peq = ids[Math.min(j, ids.length - 1)]; const ok = FIG_BY[grande].beats / FIG_BY[peq].beats; return { tipo, fig: grande, peq, opcoes: shuffle([ok, ...pick(NOMES_VAL.filter((v) => v !== ok), no - 1, rnd)], rnd), ok }; }
  const q = quizQ(2, rnd); if (no === 4 && q.opcoes.length === 3) { const extra = tipo === 'valor' ? pick([...new Set(ids.map((x) => FIG_BY[x].beats))].filter((v) => !q.opcoes.includes(v)), 1, rnd)[0] : pick(ids.filter((x) => !q.opcoes.includes(x)), 1, rnd)[0]; if (extra != null) q.opcoes = shuffle([...q.opcoes, extra], rnd); }
  return q;
}
/** Quiz do Figurix: mistura as perguntas de sempre com as novas (comparar, somar, completar o compasso, verdade ou mentira, pausas, dobro e perguntas escritas). */
export const quizN = (nivel, rnd = Math.random) => quizVariado(nivel, quizClassico, rnd);
export { chaveQuiz };
/** Caça-palavras: uma lista de 6 palavras por nível, grade maior e (a partir do nível 3) também na diagonal. */
export const LISTAS = {
  1: PALAVRAS_BASE(), 2: ['colcheia', 'semibreve', 'seminima', 'tempo', 'pulso', 'compasso'], 3: ['ritmo', 'batida', 'bateria', 'caixa', 'bumbo', 'chimbal'],
  4: ['partitura', 'pauta', 'clave', 'nota', 'figura', 'valor'], 5: ['semicolcheia', 'tercina', 'sextina', 'ponto', 'ligadura', 'silencio'], 6: ['groove', 'andamento', 'compasso', 'metronomo', 'acento', 'fantasma'],
};
function PALAVRAS_BASE() { return ['fusa', 'semifusa', 'silencio', 'pausa', 'oito', 'minima']; }
export const palavrasDe = (nivel) => LISTAS[Math.min(6, Math.max(1, nivel))];
export const grandeCaca = (nivel) => (nivel <= 3 ? 10 : nivel === 4 ? 11 : 12);
/** "monte as notas" por nível: quantas figuras de cada cabem numa figura-base (semibreve, mínima ou semínima). */
export function arvore(nivel) {
  const cfg = { 1: ['semibreve', ['semibreve', 'minima', 'seminima', 'colcheia', 'semicolcheia'], 2], 2: ['semibreve', ids, 2], 3: ['minima', ['minima', 'seminima', 'colcheia', 'semicolcheia', 'fusa'], 2], 4: ['seminima', ['seminima', 'colcheia', 'semicolcheia', 'fusa', 'semifusa'], 1], 5: ['semibreve', ['semibreve', 'minima', 'seminima', 'colcheia', 'semicolcheia', 'fusa'], 1] }[Math.min(5, nivel)] || ['semibreve', ids, 1];
  const [base, lista, prontos] = cfg; return { base, linhas: lista.map((id, i) => ({ id, cabem: FIG_BY[base].beats / FIG_BY[id].beats, pronto: i < prontos })) };
}
export const opcoesCabem = (cabem, rnd = Math.random) => shuffle([cabem, ...pick(NOMES_VAL.filter((v) => v !== cabem), 3, rnd)], rnd).sort((a, b) => a - b);
/** Tetris por nível: velocidade, quantidade e o jeito (nome, valor em tempos, ou uma PAUSA caindo). */
export function tetrisCfg(nivel) { return { itens: 8 + (nivel >= 4 ? 2 : 0) + (nivel >= 6 ? 2 : 0), queda: [6, 3.6, 3.4, 3.1, 2.8, 2.5][Math.min(6, Math.max(1, nivel)) - 1], jeito: nivel <= 2 ? 'nome' : ['nome', 'valor', 'pausa', 'valor', 'pausa'][(nivel - 3) % 5] }; }
export function itensTetrisN(nivel, rnd = Math.random) {
  const c = tetrisCfg(nivel); const pool = nivel <= 1 ? ids.slice(0, 4) : ids; const out = [];
  // "saco embaralhado": todas as figuras aparecem antes de qualquer uma repetir, e a mesma figura NUNCA vem duas vezes seguidas
  let saco = []; let ultima = null;
  const proxima = () => { if (!saco.length) { saco = shuffle(pool.slice(), rnd); if (saco.length > 1 && saco[0] === ultima) saco.push(saco.shift()); } const f = saco.shift(); ultima = f; return f; };
  for (let i = 0; i < c.itens; i++) {
    const f = proxima(); const outro = pick(pool.filter((x) => x !== f), 1, rnd)[0]; const certoEsq = rnd() < 0.5;
    out.push({ fig: f, face: c.jeito === 'pausa' ? 'pausa' : 'fig', rot: c.jeito === 'valor' ? 'valor' : 'nome', esq: certoEsq ? f : outro, dir: certoEsq ? outro : f, ok: certoEsq ? 'esq' : 'dir' });
  }
  return { itens: out, queda: c.queda, jeito: c.jeito };
}

/* ================= os 4 mundos ================= */
/** 4 mundos do Figurix: cada um é um mapa com cenário próprio (tema em js/jogos/mundos-tema.js); as 62 fases se repartem entre eles. Todos abertos (a Bea escolhe por onde começar). */
export const MUNDOS = [
  { id: 'floresta', tema: 'floresta', nome: 'Floresta das Semínimas', curto: 'floresta', sub: 'onde tudo começa', de: 1, ate: 15, regioes: regioesDoTema('floresta', [['clareira', 'Clareira do Pulso', 'a semínima manda'], ['trilha', 'Trilha das Figuras', 'quem é quem']]) },
  { id: 'deserto', tema: 'deserto', nome: 'Deserto das Pausas', curto: 'deserto', sub: 'o silêncio também conta', de: 16, ate: 31, regioes: regioesDoTema('deserto', [['dunas', 'Dunas do Silêncio', 'pausa também é música'], ['oasis', 'Oásis dos Valores', 'quanto vale cada uma']]) },
  { id: 'mar', tema: 'mar', nome: 'Mar das Colcheias', curto: 'mar', sub: 'tudo mais rápido', de: 32, ate: 47, regioes: regioesDoTema('mar', [['praia', 'Praia das Colcheias', 'ondas de duas em duas'], ['recife', 'Recife das Semicolcheias', 'quatro por tempo']]) },
  { id: 'espaco', tema: 'espaco', nome: 'Espaço das Semifusas', curto: 'espaço', sub: 'o mais rápido de todos', de: 48, ate: 62, regioes: regioesDoTema('espaco', [['orbita', 'Órbita das Fusas', 'rápido como um foguete'], ['estacao', 'Estação do Ritmo', 'só quem treinou chega']]) },
];
export const mundoDe = (n) => MUNDOS.find((m) => n >= m.de && n <= m.ate) || MUNDOS[0];

/** Regra das 3 estrelas (alunos): quantas fases do mundo ainda não têm 3 ★. `est` = { fase: estrelas }. */
export const faltam3Mundo = (est, id) => { const m = MUNDOS.find((x) => x.id === id); return m ? PHASES.slice(m.de - 1, m.ate).filter((p) => ((est || {})[p.n] || 0) < 3).length : 0; };
/** O mundo abre quando o anterior tem 3 ★ em todas as fases (o 1º sempre abre). */
export const mundoLiberado = (est, id) => { const i = MUNDOS.findIndex((x) => x.id === id); return i <= 0 || faltam3Mundo(est, MUNDOS[i - 1].id) === 0; };
/** Aulinha das 3 primeiras fases: a "colinha" (tabela das figuras) e a frase do Paul pra cada tipo de fase. */
export const COLINHA = [['semibreve', '4 tempos'], ['minima', '2 tempos'], ['seminima', '1 tempo'], ['colcheia', 'meio tempo'], ['semicolcheia', 'um quarto de tempo']];
export const FALA_AULINHA = { rapida: 'quanto MENOS tempo a figura dura, mais RÁPIDA ela é. a semicolcheia é a mais rápida desta tabela.', lenta: 'quanto MAIS tempo a figura dura, mais LENTA ela é. a semibreve é a mais lenta desta tabela.', monte: 'toda figura tem até 3 partes: a cabeça (cheia ou vazia), a haste e os colchetes. cada colchete deixa a figura mais rápida.' };
/** Só a fase 1 tem aulinha; depois o aluno pergunta pro Paul (aba nos jogos → Estudos). */
export const temAulinha = (n) => n <= 1;

/** Tempo (s) pra responder a pergunta `i` (0, 1, 2…) do nível: começa folgado e encurta a cada pergunta, até o piso do nível. */
export function tempoPergunta(i, nivel = 1) {
  const [ini, piso] = nivel <= 1 ? [10, 5] : nivel === 2 ? [9, 4.5] : nivel <= 4 ? [8, 4] : [7, 3.5];
  return Math.max(piso, ini - i * 0.6);
}
/** Lugar da resposta certa: nunca o mesmo da pergunta anterior. `atual` = onde ela caiu no sorteio; `anterior` = lugar da pergunta passada; `n` = quantas opções. */
export function novoLugar(atual, anterior, n, rnd = Math.random) {
  if (atual < 0 || n < 2 || atual !== anterior) return atual;
  const livres = Array.from({ length: n }, (_, k) => k).filter((k) => k !== anterior); return livres[Math.floor(rnd() * livres.length)];
}

/* ================= jogos novos (a Bea escolheu): atenção/memória em 3 formatos, Detetive Note e quiz de instrumentos ================= */
/** As fases de "memória" giram entre 3 jeitos: toque nos pares (tudo à vista), olhe e vire (espiada) e quem sumiu. */
export const FORMATOS_MEMORIA = ['pares', 'espiada', 'sumiu'];
export const memoriaDe = (n) => FORMATOS_MEMORIA[n % FORMATOS_MEMORIA.length];
/** Segundos da espiada (e de "quem sumiu"): cai com o nível. */
export const previaSeg = (nivel) => (nivel <= 2 ? 5 : nivel <= 4 ? 4 : 3);
/** "quem sumiu?": mostra N figuras, uma some e a criança escolhe qual era (a certa nunca é a única fora da tela: as erradas saem das que não apareceram, e só completam com as visíveis se faltar). */
export function sumiuRodada(nivel, rnd = Math.random) {
  const nMostra = nivel <= 2 ? 4 : 5; const nOp = nivel >= 5 ? 4 : 3;
  const mostradas = pick(ids, nMostra, rnd); const sumiu = mostradas[Math.floor(rnd() * mostradas.length)];
  const fora = ids.filter((x) => !mostradas.includes(x)); const erradas = shuffle(fora, rnd).slice(0, nOp - 1);
  for (const x of shuffle(mostradas.filter((m) => m !== sumiu), rnd)) { if (erradas.length >= nOp - 1) break; erradas.push(x); }
  return { mostradas, sumiu, opcoes: shuffle([sumiu, ...erradas], rnd) };
}
/** Sons do quiz "que instrumento é esse?": do mais conhecido pro menos conhecido (o nível libera mais). */
export const INSTR = {
  bateria: { nome: 'bateria', emoji: '🥁' }, violao: { nome: 'violão', emoji: '🪕' }, piano: { nome: 'piano', emoji: '🎹' }, triangulo: { nome: 'triângulo', emoji: '🔺' },
  guitarra: { nome: 'guitarra', emoji: '🎸' }, cajon: { nome: 'cajón', emoji: '🪘' }, recoreco: { nome: 'reco-reco', emoji: '🪵' }, xilofone: { nome: 'xilofone', emoji: '🎶' },
};
export const INSTR_IDS = Object.keys(INSTR);
export function quizInstr(nivel, rnd = Math.random) {
  const pool = INSTR_IDS.slice(0, nivel <= 1 ? 4 : nivel <= 3 ? 6 : 8); const ok = pool[Math.floor(rnd() * pool.length)]; const nOp = nivel <= 2 ? 3 : 4;
  return { ok, opcoes: shuffle([ok, ...shuffle(pool.filter((x) => x !== ok), rnd).slice(0, nOp - 1)], rnd) };
}
/** Fase do Detetive Note (mundo 1) que cada nível do Figurix usa: sobe de 2 (pausa de semínima) até 12 (tudo, andamento rápido). */
export const detFase = (nivel) => [2, 4, 6, 8, 10, 11, 12][Math.min(7, Math.max(1, nivel)) - 1];
