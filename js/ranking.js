// Ranking que todos veem (área do aluno). Fala com duas funções do Supabase (ranking_top / ranking_add):
// a tabela em si é fechada, então só dá pra ver o top 10 e gravar um nome + pontuação (a melhor de cada nome vale).
import { CONFIG } from './config.js';

const cache = new Map(); // quadro -> { at, rows }
const url = (fn) => `${CONFIG.SUPABASE_URL}/rest/v1/rpc/${fn}`;
const head = { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' };

/** Top 10 do quadro (do cache por 20 s). Devolve [] se estiver sem internet. */
export async function top(board, { fresh = false } = {}) {
  const c = cache.get(board);
  if (c && !fresh && Date.now() - c.at < 20000) return c.rows;
  try {
    const r = await fetch(url('ranking_top'), { method: 'POST', headers: head, body: JSON.stringify({ p_board: board }) });
    if (!r.ok) throw new Error(String(r.status));
    const rows = (await r.json()).map((x) => ({ name: x.name, score: x.score, acc: x.acc, grade: x.grade || '' }));
    cache.set(board, { at: Date.now(), rows }); return rows;
  } catch { return c ? c.rows : []; }
}
export const cached = (board) => (cache.get(board) || { rows: [] }).rows;

/** Manda a pontuação (só vale se for maior que a anterior do mesmo nome). Sem internet, não faz nada. */
export async function add(board, name, score, acc = null, grade = null) {
  const n = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 20); score = Math.round(Number(score) || 0);
  if (!n || score <= 0) return false;
  // já mostra na hora pra quem jogou
  const c = cache.get(board) || { at: 0, rows: [] };
  const rows = c.rows.filter((x) => x.name !== n); const prev = c.rows.find((x) => x.name === n);
  rows.push(prev && prev.score >= score ? prev : { name: n, score, acc, grade: grade || '' });
  cache.set(board, { at: c.at, rows: rows.sort((a, b) => b.score - a.score).slice(0, 10) });
  try {
    const r = await fetch(url('ranking_add'), { method: 'POST', headers: head, body: JSON.stringify({ p_board: board, p_name: n, p_score: score, p_acc: acc, p_grade: grade }) });
    const k = cache.get(board); if (k) k.at = 0; return r.ok;
  } catch { return false; }
}

/* ---------- RANKING POR CÓDIGO (30/nov/2026): conta PESSOAS, não nomes; o servidor calcula sozinho o que já sabe de todos os alunos ativos ---------- */
import * as CODE from './codigo.js';
const rpc = async (fn, body) => { const r = await fetch(url(fn), { method: 'POST', headers: head, body: JSON.stringify(body) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
const cacheC = new Map();
/** Top 10 do quadro (uma linha por pessoa). Devolve [{ name, score, eu }]; [] sem internet ou sem código. */
export async function topCodigo(board, { fresh = false } = {}) {
  const c = cacheC.get(board); if (c && !fresh && Date.now() - c.at < 20000) return c.rows;
  const code = CODE.saved(); if (!code) return c ? c.rows : [];
  try { const rows = (await rpc('ranking_top_codigo', { p_code: code, p_board: board })).map((x) => ({ name: x.nome, score: x.score, eu: !!x.eu })); cacheC.set(board, { at: Date.now(), rows }); return rows; } catch { return c ? c.rows : []; }
}
/** Manda o número do aluno pelo CÓDIGO (o servidor aplica os limites). Falha em silêncio. */
export async function enviar(board, score) {
  const code = CODE.saved(); score = Math.round(Number(score) || 0); if (!code || score <= 0) return false;
  try { const r = await rpc('ranking_enviar', { p_code: code, p_board: board, p_score: score }); const k = cacheC.get(board); if (k) k.at = 0; return !!(r && r.ok); } catch { return false; }
}
/** Manda o detalhe de um quadro (ex.: mundos por jogo) pra aparecer junto do 1º lugar. Só `rk|mundos|geral` e `rk|estudos|geral`. Falha em silêncio. */
export async function enviarDetalhe(board, detalhe) {
  const code = CODE.saved(); if (!code || !detalhe || typeof detalhe !== 'object') return false;
  try { const r = await rpc('ranking_detalhe_salvar', { p_code: code, p_board: board, p_detalhe: detalhe }); return !!(r && r.ok); } catch { return false; }
}
/** Detalhe do 1º lugar do quadro: { nome, detalhe } ou null (sem internet, sem código, sem detalhe ainda). */
export async function top1Detalhe(board) {
  const code = CODE.saved(); if (!code) return null;
  try { const r = await rpc('ranking_top1_detalhe', { p_code: code, p_board: board }); return r && r.detalhe && typeof r.detalhe === 'object' ? { nome: String(r.nome || ''), detalhe: r.detalhe } : null; } catch { return null; }
}
/** { ok, nome, aparecer, padrao, nomes:[...] } — os nomes que a pessoa já usou, pra escolher um. */
export async function meuPerfil() { const code = CODE.saved(); if (!code) return { ok: false }; try { return await rpc('ranking_meu_perfil', { p_code: code }); } catch { return { ok: false }; } }
export async function salvarPerfil(nome, aparecer = true) { const code = CODE.saved(); if (!code) return { ok: false }; try { const r = await rpc('ranking_perfil_salvar', { p_code: code, p_nome: nome || null, p_aparecer: !!aparecer }); cacheC.clear(); return r; } catch { return { ok: false }; } }

/** Registra o acesso do aluno (id aleatório guardado no aparelho + nome + de onde veio). `novo` = conta uma visita nova. Falha em silêncio. */
export async function visit(id, name, novo, origem = '') {
  const body = { p_id: id, p_name: name || '', p_ua: (navigator.userAgent || '').slice(0, 160), p_new: !!novo };
  try {
    let r = await fetch(url('aluno_visit'), { method: 'POST', headers: head, body: JSON.stringify({ ...body, p_origem: origem || '' }) });
    // banco ainda sem a coluna "origem": registra do jeito antigo
    if (!r.ok) r = await fetch(url('aluno_visit'), { method: 'POST', headers: head, body: JSON.stringify(body) });
  } catch { /* sem internet: tenta na próxima */ }
}
/** Giros especiais de sexta (1º lugar em algum quadro) que o servidor registrou pra este código nas últimas 5 sextas: [{ semana:'AAAAMMDD', board:'mundos' }]. [] sem internet ou sem código. */
export async function premiosMeus() {
  const code = CODE.saved(); if (!code) return [];
  try { const r = await rpc('ranking_premios_meus', { p_code: code }); return Array.isArray(r) ? r : []; } catch { return []; }
}

/** Mesma lista do quadro, com o pódio (quantas vezes top 1, 2 e 3) e a moldura de cada pessoa. */
export async function topPodio(board) { const code = CODE.saved(); if (!code) return []; try { return await rpc('ranking_top_podio', { p_code: code, p_board: board }); } catch { return []; } }
/** Guarda qual moldura a pessoa está usando, pra turma ver no ranking. */
export async function salvarMoldura(id) { const code = CODE.saved(); if (!code) return false; try { const r = await rpc('moldura_salvar', { p_code: code, p_moldura: id || '' }); return !!(r && r.ok); } catch { return false; } }
/** Hall da fama: top 3 de estrelas, figurinhas e mundos, da semana e de sempre. */
export async function hall() { const code = CODE.saved(); if (!code) return []; try { return await rpc('ranking_hall', { p_code: code }); } catch { return []; } }
/** Há quantas semanas o atual 1º está no topo (eco e rush). */
export async function reinado(cat) { const code = CODE.saved(); if (!code) return null; try { return (await rpc('ranking_reinado', { p_code: code, p_board: cat }))[0] || null; } catch { return null; } }
/** Moldura que a pessoa ganhou no pódio da semana ('ouro', 'prata', 'bronze' ou ''). null = não deu pra saber. */
export async function molduraSemana() { const code = CODE.saved(); if (!code) return null; try { const r = await rpc('moldura_da_semana', { p_code: code }); return typeof r === 'string' ? r : null; } catch { return null; } }
/** Recordes do Eco por instrumento (bateria e teclado) de quem está no quadro. */
export async function ecoInstrumentos() { const code = CODE.saved(); if (!code) return []; try { return await rpc('ranking_eco', { p_code: code }); } catch { return []; } }
