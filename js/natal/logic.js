// Evento de Natal 2026 · regras puras (sem DOM): janela de datas, progresso, recompensas sem duplicar e a lógica de cada minijogo. Testado em tests/natal-evento.test.mjs.
import { PALAVRAS, FIGURAS, NOMES_FIGURAS, BONECO_SEQ, BONECO_OPCOES, BONECO_FALTAM, MEMORIA_PARES, SINOS, SINOS_SEQ, CARTAS, FASES } from './dados.js';

/** Janela do evento (horário de Brasília): de 24/12 às 13h até 25/12 às 23h. */
export const INICIO = Date.parse('2026-12-24T13:00:00-03:00');
export const FIM = Date.parse('2026-12-25T23:00:00-03:00');
/** 'antes' | 'aberto' | 'encerrado' */
export const janela = (agora = Date.now()) => (Number(agora) < INICIO ? 'antes' : Number(agora) < FIM ? 'aberto' : 'encerrado');
export const faltaParaInicio = (agora = Date.now()) => Math.max(0, INICIO - Number(agora));
export const faltaParaFim = (agora = Date.now()) => Math.max(0, FIM - Number(agora));

/* ---------- progresso (guardado em state.nat do álbum de figurinhas: { fases: {id:true}, cards: ['N01',…] }) ---------- */
const natOf = (s) => (s && s.nat && typeof s.nat === 'object' ? s.nat : {});
export const faseFeita = (s, id) => !!(natOf(s).fases || {})[id];
export const temCarta = (s, codigo) => Array.isArray(natOf(s).cards) && natOf(s).cards.includes(codigo);
export const cartasGanhas = (s) => CARTAS.filter((c) => temCarta(s, c.codigo));
export const fasesFeitas = (s) => FASES.filter((f) => faseFeita(s, f.id)).length;
/** O evento só conta como concluído com as 5 fases E as 4 figurinhas. */
export const concluido = (s) => FASES.every((f) => faseFeita(s, f.id)) && CARTAS.every((c) => temCarta(s, c.codigo));
/** Primeira fase ainda não feita (ou null). */
export const proximaFase = (s) => { const f = FASES.find((x) => !faseFeita(s, x.id)); return f ? f.id : null; };
/** Linear: só abre a fase se todas as anteriores já foram feitas; as feitas podem ser jogadas de novo. */
export function liberada(s, id) {
  const i = FASES.findIndex((f) => f.id === id); if (i < 0) return false;
  return FASES.slice(0, i).every((f) => faseFeita(s, f.id));
}
/** Fecha uma fase. Idempotente: repetir a fase ou recarregar a página nunca gera figurinha em dobro. Devolve { state, carta } (carta = a nova, ou null). */
export function concluirFase(s, id) {
  if (!FASES.some((f) => f.id === id)) return { state: s, carta: null };
  const n = natOf(s); const carta = CARTAS.find((c) => c.fase === id) || null;
  const nova = carta && !temCarta(s, carta.codigo) ? carta : null;
  if (faseFeita(s, id) && !nova) return { state: s, carta: null };
  const cards = nova ? [...(Array.isArray(n.cards) ? n.cards : []), nova.codigo] : (Array.isArray(n.cards) ? n.cards : []);
  return { state: { ...s, nat: { ...n, fases: { ...(n.fases || {}), [id]: true }, cards } }, carta: nova };
}
/** Pode jogar agora? Fase só vale com o evento aberto (quem terminou antes mantém as figurinhas pra sempre). */
export const podeJogar = (agora = Date.now()) => janela(agora) === 'aberto';

/* ---------- utilitários ---------- */
/** Fisher–Yates; `rng` injetável pros testes. */
export function embaralhar(lista, rng = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------- 1. caça-palavras ---------- */
/** Células de uma linha reta (horizontal, vertical ou diagonal, em qualquer sentido) entre dois pontos; null se não for reta. */
export function celulasEntre(l1, c1, l2, c2) {
  const dl = l2 - l1, dc = c2 - c1;
  if (!(dl === 0 || dc === 0 || Math.abs(dl) === Math.abs(dc))) return null;
  const n = Math.max(Math.abs(dl), Math.abs(dc)); const sl = Math.sign(dl), sc = Math.sign(dc);
  return Array.from({ length: n + 1 }, (_, i) => [l1 + sl * i, c1 + sc * i]);
}
const chave = (cells) => cells.map(([l, c]) => `${l},${c}`).join(';');
/** Índice da palavra que essa seleção forma (na ordem normal ou inversa), ignorando as já achadas; -1 se nenhuma. Errar não tem penalidade. */
export function palavraDaSelecao(cells, achadas = []) {
  if (!cells || cells.length < 2) return -1;
  const k = chave(cells), kr = chave([...cells].reverse());
  return PALAVRAS.findIndex((p, i) => !achadas.includes(i) && (chave(p.cells) === k || chave(p.cells) === kr));
}

/* ---------- 2. figuras musicais ---------- */
/** Perguntas e alternativas embaralhadas (não mostra o nome do arquivo). */
export const criarFiguras = (rng = Math.random) => embaralhar(FIGURAS, rng).map((q) => ({ ...q, opcoes: embaralhar(NOMES_FIGURAS, rng) }));
export const respostaFigura = (q, escolha) => q.resposta === escolha;

/* ---------- 3. boneco de neve ---------- */
export const criarBoneco = (rng = Math.random) => ({ seq: BONECO_SEQ, opcoes: embaralhar(BONECO_OPCOES, rng), slots: BONECO_SEQ.map((n) => n) });
/** Tenta colocar `nota` na lacuna `idx`. Só vale se for a nota certa de uma lacuna vazia. */
export function colocarNota(b, idx, nota) {
  if (!(idx in BONECO_FALTAM) || b.slots[idx] != null) return { b, ok: false };
  if (BONECO_FALTAM[idx] !== nota) return { b, ok: false };
  const slots = [...b.slots]; slots[idx] = nota; return { b: { ...b, slots }, ok: true };
}
export const bonecoCompleto = (b) => b.slots.every((n) => n != null);
export const lacunasAbertas = (b) => b.slots.map((n, i) => (n == null ? i : -1)).filter((i) => i >= 0);
/** Quantas lacunas já preenchidas (pra revelar o boneco aos poucos). */
export const lacunasPreenchidas = (b) => Object.keys(BONECO_FALTAM).filter((i) => b.slots[i] != null).length;

/* ---------- 4. jogo da memória ---------- */
export function criarMemoria(rng = Math.random) {
  const cartas = embaralhar(MEMORIA_PARES.flatMap((p) => [{ uid: `${p.id}-a`, par: p.id }, { uid: `${p.id}-b`, par: p.id }]), rng);
  return { cartas, viradas: [], achados: [], trava: false, jogadas: 0 };
}
/** Vira a carta i. r: 'ignorado' | 'virou' | 'par' | 'erro' | 'fim'. No 'erro' a mesa trava até `esconder`. */
export function virarCarta(m, i) {
  if (m.trava || i < 0 || i >= m.cartas.length || m.viradas.includes(i) || m.achados.includes(m.cartas[i].par)) return { m, r: 'ignorado' };
  const viradas = [...m.viradas, i];
  if (viradas.length === 1) return { m: { ...m, viradas }, r: 'virou' };
  const [a, b] = viradas; const jogadas = m.jogadas + 1;
  if (m.cartas[a].par === m.cartas[b].par) {
    const achados = [...m.achados, m.cartas[a].par];
    return { m: { ...m, viradas: [], achados, jogadas }, r: achados.length === MEMORIA_PARES.length ? 'fim' : 'par', par: m.cartas[a].par };
  }
  return { m: { ...m, viradas, trava: true, jogadas }, r: 'erro' };
}
/** Depois do breve intervalo: esconde as duas erradas e destrava. */
export const esconderErradas = (m) => ({ ...m, viradas: [], trava: false });
export const memoriaCompleta = (m) => m.achados.length === MEMORIA_PARES.length;

/* ---------- 5. sinos e árvore ---------- */
/** Toca o sino i com `prog` acertos. Fora de ordem: o som toca mas não avança, e devolve a dica da próxima nota. */
export function tocarSino(prog, i) {
  const sino = SINOS[i]; if (!sino) return { prog, ok: false, dica: SINOS_SEQ[prog] || null, fim: false };
  if (prog >= SINOS_SEQ.length) return { prog, ok: false, dica: null, fim: true };
  if (SINOS_SEQ[prog] === sino.nota) return { prog: prog + 1, ok: true, dica: null, fim: prog + 1 === SINOS_SEQ.length };
  return { prog, ok: false, dica: SINOS_SEQ[prog], fim: false };
}
/** Quantas das 5 camadas de luz estão acesas com `prog` notas certas da melodia (a 5ª, com a estrela, só no fim). */
export const nLuzes = (prog) => Math.floor((Math.max(0, Math.min(SINOS_SEQ.length, prog)) * SINOS.length) / SINOS_SEQ.length);
export const luzesAcesas = (prog) => SINOS.slice(0, nLuzes(prog)).map((s) => s.luz);

/* ---------- álbum: 4 posições fixas ---------- */
export const posicoesAlbum = (s) => CARTAS.map((c) => ({ ...c, tem: temCarta(s, c.codigo) }));
export const contagemAlbum = (s) => `${cartasGanhas(s).length}/${CARTAS.length}`;
