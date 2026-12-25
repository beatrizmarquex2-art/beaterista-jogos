// Rush: endless runner 2D de 3 pistas com desafios musicais. Regras puras (sem tela), testadas em tests/paulrush-logic.test.mjs.
// 12 fases em 4 mundos. A tela (paulrush.js) só desenha e lê os toques; tudo que decide (percurso, perguntas, pontos, estrelas, giros) mora aqui.
import { FIGS, FIG_BY, beatsLabel } from '../kids/figs.js';

export const PISTAS = 3;
export const ESTRELAS_PERCURSO = 8; // espalhadas pela pista
export const ESTRELAS_PROGRESSO = 4; // pelo quanto da fase foi percorrido
export const ESTRELAS_MAX_PARTIDA = ESTRELAS_PERCURSO + ESTRELAS_PROGRESSO; // 12 (era 20: Rush dava estrela demais, pedido da Bea 18/dez)
export const LIMITE_ESTRELAS_DIA = 40; // vale no mesmo contador dos jogos de mesa (LIMITES em mesa-logic.js)
export const GIROS_DIA = 5;
export const VIDAS = { vidas: 3, uma: 1 }; // modos: 3 vidas ou uma só
export const PODERES = ['ima', 'escudo', 'lenta', 'dobro'];
export const ESPECIAIS = { rampa: { nome: 'rampa', pontos: 50, rara: 'rara' }, arco: { nome: 'arco musical', pontos: 100, rara: 'exclusiva' }, bonus: { nome: 'case bônus', pontos: 150, rara: 'exclusiva' } };
export const NOME_PODER = { ima: 'ímã de estrelas', escudo: 'escudo', lenta: 'câmera lenta', dobro: 'pontos em dobro' };
export const DURACAO_PODER = { ima: 8, lenta: 6, dobro: 8, escudo: 5 }; // segundos (o escudo dura pouco: 5 s, ou até levar uma batida)

export const MUNDOS = [
  { id: 'cidade', nome: 'Cidade do Ritmo', tema: 'figuras e quanto elas valem', ceu: ['#1b2a6b', '#e0527a'], chao: '#2b2f4a', faixa: '#ffd23f', det: '#0f1740', baixo: 'cone', alto: 'faixa', bloco: 'caixa' },
  { id: 'floresta', nome: 'Floresta dos Sons', tema: 'pausas: os silêncios', ceu: ['#0f4d3a', '#9ad06b'], chao: '#3b2f22', faixa: '#f2e2a0', det: '#0a2e22', baixo: 'tronco', alto: 'galho', bloco: 'pedra' },
  { id: 'galaxia', nome: 'Galáxia das Notas', tema: 'contas de tempo e ritmo', ceu: ['#0a0720', '#5b2a9e'], chao: '#1a1440', faixa: '#6ee7ff', det: '#241a5e', baixo: 'asteroide', alto: 'laser', bloco: 'cometa' },
  { id: 'castelo', nome: 'Castelo das Claves', tema: 'símbolos e figuras difíceis', ceu: ['#3a1230', '#e08a3c'], chao: '#3c2a3a', faixa: '#f4c542', det: '#22101f', baixo: 'pedra', alto: 'viga', bloco: 'muralha' },
];
export const NFASES = 12;
export const mundoDe = (n) => MUNDOS[Math.floor((clampFase(n) - 1) / 3)];
export const subDe = (n) => (clampFase(n) - 1) % 3; // 0, 1, 2 dentro do mundo
export const clampFase = (n) => Math.max(1, Math.min(NFASES, Math.round(Number(n)) || 1));

/* ---------- VELOCIDADE: sobe de meio em meio (x1 → x1,5 → x2 …). Fases: até x3 (só nas últimas). Maratona: até x4. ---------- */
export const VEL_BASE = 9; // m/s = x1
export const PASSO_X = 0.5;
export const X_MAX_FASES = 3;
export const X_MAX_MARATONA = 4;
const frac01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));
/** Degrau de velocidade pelo quanto do caminho (0..1) já foi andado: 5 degraus de 0,5 → x1 … x3 (o x3 chega a ~80% do caminho, nas últimas fases). */
export const escadaX = (p) => Math.min(X_MAX_FASES, 1 + PASSO_X * Math.min(4, Math.floor(frac01(p) * 5)));
/** Velocidade (x) da fase n quando a pessoa andou `frac` (0..1) dela. Dentro da mesma fase ela também sobe. */
export const xDaFase = (n, frac) => escadaX(((clampFase(n) - 1) + frac01(frac)) / NFASES);
/** Maratona: u = trechos já feitos + fração do atual. Igual às fases até o trecho 12 (x3); depois x3,5 (trecho 13) e x4 (trecho 15). */
export const xDaMaratona = (u) => { u = Math.max(0, Number(u) || 0); if (u < NFASES + 1) return escadaX(u / NFASES); return u < NFASES + 3 ? X_MAX_FASES + PASSO_X : X_MAX_MARATONA; };
export const velocidade = (x) => VEL_BASE * x;
/** Velocidade INICIAL escolhida pela pessoa (piso): x1, x1,5, x2, x2,5 ou x3. */
export const PISOS_X = [1, 1.5, 2, 2.5, 3];
export const pisoValido = (v) => { const n = Number(v); return PISOS_X.includes(n) ? n : 1; };
/** Velocidade da partida = a maior entre a escolhida e a da escada normal: com o piso em x3 ela fica em x3 até onde a escada chegaria ao x3 e, dali em diante, segue subindo sozinha (maratona: x3,5 e x4). */
export const xComPiso = (xEscada, piso) => Math.max(Number(xEscada) || 1, pisoValido(piso));
export const rotuloX = (x) => `x${String(Math.round(x * 10) / 10).replace('.', ',')}`;
/** Maior velocidade (x) que a fase/trecho pode ter, pra espaçar os obstáculos. */
export const xMaxDaFase = (n) => xDaFase(n, 1);
/** Regras de fim (pedido da Bea, dez/2026): errou UMA pergunta = acabou · 3 batidas em obstáculos = acabou (modo "1 vida": 1 batida). */
export const REGRAS = { erroPergunta: 1, batidas: 3 };

/** Parâmetros de uma fase: velocidade e tamanho crescem; cada fase dura ~1 minuto. */
export function fase(n) {
  n = clampFase(n);
  const vel = 9 + (n - 1) * 0.85; // m/s
  const dist = Math.round((62 + (n - 1) * 0.9) * vel); // ≈ 62–72 s de corrida
  return { n, mundo: mundoDe(n), sub: subDe(n), vel, dist, desafios: 4 + Math.floor((n - 1) / 2), espacoObst: Math.max(28, Math.round(46 - n * 1.3)) };
}

/* ---------- desafios musicais ---------- */
const POOL = [['semibreve', 'minima', 'seminima', 'colcheia'], ['semibreve', 'minima', 'seminima', 'colcheia', 'semicolcheia'], ['semibreve', 'minima', 'seminima', 'colcheia', 'semicolcheia', 'fusa']];
const PAUSAS = [['semibreve', 'minima', 'seminima', 'colcheia'], ['semibreve', 'minima', 'seminima', 'colcheia', 'semicolcheia'], ['semibreve', 'minima', 'seminima', 'colcheia', 'semicolcheia', 'fusa']];
const SIMBOLOS = [['formula', 'a fórmula de compasso'], ['final', 'a barra final'], ['acento', 'o acento']];
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];
const embaralha = (arr, rnd) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sorteia = (arr, k, rnd) => embaralha(arr, rnd).slice(0, k);
const nomeFig = (id) => FIG_BY[id].name;
const tempoTxt = (b) => beatsLabel(b);
/** monta a pergunta: opts já embaralhadas, `certa` = pista (0..2) da resposta certa */
function monta(texto, correta, erradas, rnd, tipo, dica) {
  const lista = embaralha([{ ...correta, ok: true }, ...erradas.map((e) => ({ ...e, ok: false }))], rnd);
  return { tipo, texto, dica: dica || '', opts: lista, certa: lista.findIndex((o) => o.ok) };
}
const valoresDistintos = (ids) => { const seen = new Set(); return ids.filter((id) => { const b = FIG_BY[id].beats; if (seen.has(b)) return false; seen.add(b); return true; }); };

const DICA_TEMPO = (sub) => `dica: semínima = 1 tempo · mínima = 2 · semibreve = 4 · colcheia = meio${sub >= 1 ? ' · semicolcheia = ¼' : ''}`;
const GERADORES = {
  /** “Encontre a semínima” */
  figNome(sub, rnd) {
    const ids = sorteia(POOL[sub], 3, rnd); const alvo = pick(ids, rnd);
    return monta(`Encontre a ${nomeFig(alvo)}`, { k: 'fig', id: alvo }, ids.filter((i) => i !== alvo).map((id) => ({ k: 'fig', id })), rnd, 'figNome');
  },
  /** “Qual figura vale 2 tempos?” */
  figTempos(sub, rnd) {
    const ids = sorteia(valoresDistintos(POOL[sub]), 3, rnd); const alvo = pick(ids, rnd);
    return monta(`Qual figura vale ${tempoTxt(FIG_BY[alvo].beats)}?`, { k: 'fig', id: alvo }, ids.filter((i) => i !== alvo).map((id) => ({ k: 'fig', id })), rnd, 'figTempos', DICA_TEMPO(sub));
  },
  /** “Encontre a pausa correta” */
  pausaNome(sub, rnd) {
    const ids = sorteia(PAUSAS[sub], 3, rnd); const alvo = pick(ids, rnd);
    return monta(`Encontre a pausa de ${nomeFig(alvo)}`, { k: 'pausa', id: alvo }, ids.filter((i) => i !== alvo).map((id) => ({ k: 'pausa', id })), rnd, 'pausaNome');
  },
  pausaTempos(sub, rnd) {
    const ids = sorteia(valoresDistintos(PAUSAS[sub]), 3, rnd); const alvo = pick(ids, rnd);
    return monta(`Qual pausa vale ${tempoTxt(FIG_BY[alvo].beats)}?`, { k: 'pausa', id: alvo }, ids.filter((i) => i !== alvo).map((id) => ({ k: 'pausa', id })), rnd, 'pausaTempos', DICA_TEMPO(sub));
  },
  /** “Qual símbolo está certo?” */
  simbolo(sub, rnd) {
    const alvo = pick(SIMBOLOS, rnd);
    return monta(`Qual símbolo é ${alvo[1]}?`, { k: 'simbolo', id: alvo[0] }, SIMBOLOS.filter((s) => s !== alvo).map((s) => ({ k: 'simbolo', id: s[0] })), rnd, 'simbolo');
  },
  /** “Quantas colcheias cabem numa semínima?” */
  razao(sub, rnd) {
    const ids = ['semibreve', 'minima', 'seminima', 'colcheia']; const pares = [];
    for (const a of ids) for (const b of ids) { const r = FIG_BY[a].beats / FIG_BY[b].beats; if (r === 2 || r === 4) pares.push([a, b, r]); }
    const [a, b, r] = pick(pares, rnd); const outros = sorteia([2, 3, 4, 8].filter((x) => x !== r), 2, rnd);
    return monta(`Quantas ${nomeFig(b)}s cabem em uma ${nomeFig(a)}?`, { k: 'txt', t: String(r) }, outros.map((t) => ({ k: 'txt', t: String(t) })), rnd, 'razao', 'dica: cada figura vale a metade da anterior (semibreve → mínima → semínima → colcheia)');
  },
};
// (as perguntas de SOMAR — "qual ritmo dura N tempos?" — saíram de todos os níveis a pedido da Bea, 28/nov)
export const TIPOS_DO_MUNDO = [['figNome', 'figTempos'], ['pausaNome', 'pausaTempos', 'figNome'], ['figNome', 'razao', 'figTempos'], ['simbolo', 'pausaNome', 'pausaTempos', 'figNome']];
/** Pergunta nova do mundo/fase. `ultimo` = tipo anterior (evita repetir duas seguidas). */
/** Cidade do Ritmo (fases 1 a 3): só figuras na fase 1; as PAUSAS entram já na fase 2 (pedido da Bea, 15/dez: ficava tempo demais só com figuras) e na 3 aparecem os dois tipos de pausa. */
export const TIPOS_CIDADE = [['figNome', 'figTempos'], ['figNome', 'figTempos', 'pausaNome'], ['figNome', 'figTempos', 'pausaNome', 'pausaTempos']];
export function desafio(n, rnd = Math.random, ultimo) {
  n = clampFase(n); const w = Math.floor((n - 1) / 3); const sub = subDe(n);
  const lista = w === 0 ? TIPOS_CIDADE[sub] : TIPOS_DO_MUNDO[w];
  const tipos = lista.filter((t) => t !== ultimo); const t = pick(tipos.length ? tipos : lista, rnd);
  return GERADORES[t](sub, rnd);
}
/** Duas opções iguais (mesma figura, mesmo valor) tornariam a pergunta injusta: a tela e o teste usam isto. */
export const opcoesDistintas = (q) => new Set(q.opts.map((o) => JSON.stringify([o.k, o.id, o.t, o.ids]))).size === q.opts.length;

/* ---------- percurso ---------- */
/** Gera o percurso da fase: lista de eventos ordenada por distância (m). Sempre dá pra passar (nunca fecha as 3 pistas com bloco). */
export function percurso(n, rnd = Math.random, espMin = velocidade(xMaxDaFase(n)) * 0.95, escala = 1) {
  let f = fase(n); if (escala !== 1) f = { ...f, dist: Math.round(f.dist * escala), desafios: Math.max(3, Math.round(f.desafios * escala)) }; // maratona: trecho mais curto (menos metros e menos perguntas)
  const ev = []; const D = f.dist; let ultimo; const espaco = Math.max(f.espacoObst, Math.round(espMin)); // espMin: em velocidade alta as fileiras de obstáculos ficam mais longe (sempre ~1 s entre elas)
  const gates = [];
  for (let i = 0; i < f.desafios; i++) { const d = Math.round(D * (0.16 + 0.78 * (i / Math.max(1, f.desafios - 1)))); gates.push(d); const q = desafio(n, rnd, ultimo); ultimo = q.tipo; ev.push({ d, k: 'gate', q }); }
  const livre = (d, margemAntes = 60, margemDepois = 24) => gates.every((g) => d < g - margemAntes || d > g + margemDepois);
  const linhas = [];
  for (let d = 26; d < D - 20; d += espaco + Math.floor(rnd() * 8)) {
    if (!livre(d)) continue;
    const tipos = ['baixo', 'alto', 'bloco']; const lanes = [null, null, null]; const k = rnd() < 0.12 + f.n * 0.015 ? 2 : 1;
    for (const p of sorteia([0, 1, 2], k, rnd)) lanes[p] = pick(tipos, rnd);
    if (lanes.every((x) => x === 'bloco')) lanes[0] = null;
    ev.push({ d, k: 'obst', lanes }); linhas.push(d);
  }
  // espaços livres ao longo da pista: longe das perguntas (40 m antes, 16 depois) e a 6 m ou mais de qualquer fileira de obstáculos
  const cand = []; for (let d = 30; d < D - 25; d += 5) if (livre(d, 40, 16) && linhas.every((l) => Math.abs(l - d) >= 6)) cand.push(d);
  const usados = []; const pega = () => { for (const d of embaralha(cand, rnd)) if (usados.every((u) => Math.abs(u - d) >= 7)) { usados.push(d); return d; } return null; };
  const esp = (tipo) => { const d = pega(); if (d != null) ev.push({ d, k: 'esp', tipo, pista: Math.floor(rnd() * 3) }); };
  esp('arco'); if (f.n >= 2) esp('bonus'); for (let i = 0; i < 1 + Math.floor((f.n - 1) / 4); i++) esp('rampa');
  for (let i = 0; i < ESTRELAS_PERCURSO; i++) { const d = pega(); if (d != null) ev.push({ d, k: 'star', pista: Math.floor(rnd() * 3) }); }
  // se faltou espaço pra 8 estrelas, completa em qualquer ponto livre (sem colar em outro evento)
  let extra = 0; while (ev.filter((e) => e.k === 'star').length < ESTRELAS_PERCURSO && extra < 200) { const d = 30 + Math.floor(rnd() * (D - 60)); extra++; if (livre(d, 40, 16) && !ev.some((e) => Math.abs(e.d - d) < 5)) ev.push({ d, k: 'star', pista: Math.floor(rnd() * 3) }); }
  for (let i = 0; i < 3; i++) { const d = pega(); if (d != null) ev.push({ d, k: 'pu', pista: Math.floor(rnd() * 3), poder: PODERES[(i + Math.floor(rnd() * 4)) % 4] }); }
  ev.sort((a, b) => a.d - b.d);
  return { fase: f, eventos: ev };
}

/* ---------- pontos, combo, estrelas ---------- */
export const PONTOS = { estrela: 10, certa: 100, erro: -50, obstaculoDesviado: 0, porMetro: 1 };
export const multCombo = (combo) => Math.min(5, 1 + Math.floor((combo || 0) / 3)); // x1 .. x5
/** Soma pontos com combo e o poder "dobro". */
export const ganha = (base, combo, dobro) => Math.round(base * multCombo(combo) * (dobro ? 2 : 1));
/** Estrelas da partida: coletadas na pista (≤ 8) + progresso (≤ 12). Nunca passa de 20. */
export const ESTRELAS_BONUS_FASE = 2; // fase PASSADA: +3 ★ além das da corrida (pedido da Bea, dez/2026)
export function estrelasDaPartida(coletadas, progresso, completo = false) {
  const c = Math.max(0, Math.min(ESTRELAS_PERCURSO, Math.round(coletadas) || 0)); const p = Math.round(ESTRELAS_PROGRESSO * Math.max(0, Math.min(1, progresso || 0)));
  const bonus = completo ? ESTRELAS_BONUS_FASE : 0;
  return { coletadas: c, progresso: p, bonus, total: Math.min(ESTRELAS_MAX_PARTIDA, c + p) + bonus };
}
/** Desbloqueio: a fase n+1 abre quando a n foi concluída. */
export const abertas = (concluidas) => { const c = Array.isArray(concluidas) ? concluidas : []; let max = 1; for (let n = 1; n <= NFASES; n++) if (c.includes(n)) max = Math.min(NFASES, n + 1); return max; };

/* ---------- giro especial (Caça 777) ---------- */
/** O giro só vale se a pessoa foi pelo menos até a metade da fase (senão dava pra "farmar" giro batendo de propósito). Máx. 5 por dia. */
export const PROGRESSO_MINIMO_GIRO = 0.5;
export function giroDoDia(estado, dia, progresso) {
  const e = estado && estado.giroDia === dia ? estado : { giroDia: dia, giros: 0 };
  const jaTem = e.giros | 0;
  if (jaTem >= GIROS_DIA) return { ganha: false, motivo: 'limite', estado: { giroDia: dia, giros: jaTem }, id: null, restam: 0 };
  if ((progresso || 0) < PROGRESSO_MINIMO_GIRO) return { ganha: false, motivo: 'progresso', estado: { giroDia: dia, giros: jaTem }, id: null, restam: GIROS_DIA - jaTem };
  const k = jaTem + 1;
  return { ganha: true, motivo: 'ok', estado: { giroDia: dia, giros: k }, id: `epico:rush${String(dia).replace(/-/g, '')}n${k}`, restam: GIROS_DIA - k };
}
/** Pedido da Bea (dez/2026): o giro épico (com figurinha exclusiva) sai UMA vez, ao terminar TODOS os mundos (as 12 fases). O giro de 7 dias seguidos é o check-in da semana. */
export const giroFinal = (concluidas) => { const c = Array.isArray(concluidas) ? concluidas : []; const todas = Array.from({ length: NFASES }, (_, i) => i + 1).every((n) => c.includes(n)); return todas ? { ganha: true, motivo: 'ok', id: 'epico:rushfim' } : { ganha: false, motivo: 'semana', id: null }; };
export { FIGS };

/* ---------- MARATONA (modo infinito): as 12 fases emendadas sem parar e, depois do 12, os mundos de novo com a velocidade subindo ---------- */
export const MARATONA = { estrelasMax: 15, metrosGiro: 600, trechoBase: 4, escalaTrecho: 0.6 }; // escalaTrecho: cada trecho tem 60% da fase (o mundo muda a cada ~2 min em vez de ~3; pedido da Bea, 15/dez)
/** Estrelas pela pontuação: cresce bem devagar (raiz quadrada) e para em 15 por maratona. 1600 pts = 2 ★ · 10000 = 5 ★ · 40000 = 10 ★ · 90000 = 15 ★. O limite de ★ por dia continua valendo. */
export const estrelasMaratona = (pontos) => Math.min(MARATONA.estrelasMax, Math.floor(Math.sqrt(Math.max(0, Number(pontos) || 0) / 400)));
/** Trecho s (0, 1, 2…): nos 12 primeiros é a fase s+1; depois sorteia entre as fases 4 a 12 e a velocidade continua subindo até x4 (`xDaMaratona`). `f.vel` = velocidade média do trecho. */
export function trecho(s) {
  s = Math.max(0, Math.floor(s) || 0); const n = s < NFASES ? s + 1 : MARATONA.trechoBase + (s % (NFASES - MARATONA.trechoBase + 1)); const f = fase(n);
  return { s, n, f: { ...f, vel: velocidade(xDaMaratona(s + 0.5)) } };
}
/** Eventos do trecho (distâncias já somadas a `ini`) e onde ele termina. */
export function percursoTrecho(s, ini, rnd = Math.random) {
  const t = trecho(s); const { fase: f, eventos } = percurso(t.n, rnd, velocidade(xDaMaratona(s + 1)) * 0.95, MARATONA.escalaTrecho);
  return { ...t, ini, fim: ini + f.dist, eventos: eventos.map((e) => ({ ...e, d: e.d + ini })) };
}
