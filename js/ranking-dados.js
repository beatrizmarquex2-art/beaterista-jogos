// Ranking dos alunos (pedido da Bea, nov/2026): quadros com setinhas pro lado; pódio 1º, 2º e 3º com o nome. Aqui só as contas (puras, testadas em tests/ranking-dados.test.mjs).
// Sem mexer no servidor: usa os quadros livres do ranking que já existe (js/ranking.js: ranking_top / ranking_add, fica a melhor pontuação de cada nome).
// Quadro do mês = o mês faz parte do nome do quadro, então ele "zera" sozinho todo dia 1.

/** Cada quadro. `mensal`: tem versão "este mês" (quem mais juntou NESTE mês). `unidade`: como aparece ao lado do número. */
export const CATEGORIAS = [
  { id: 'mundos', titulo: 'Mundos terminados', sub: 'quem já fechou mundos inteiros', emoji: '🌎', unidade: ['mundo', 'mundos'], mensal: false },
  { id: 'longe', titulo: 'Chegou mais longe', sub: 'fases vencidas nos jogos de mapa', emoji: '🚀', unidade: ['fase', 'fases'], mensal: false },
  { id: 'estrelas', titulo: 'Mais estrelas', sub: 'estrelas ganhas nos jogos e nas fases', emoji: '', unidade: ['estrela', 'estrelas'], mensal: true },
  { id: 'figurinhas', titulo: 'Mais figurinhas', sub: 'quem tem mais figurinhas no álbum', emoji: '🃏', unidade: ['figurinha', 'figurinhas'], mensal: false },
  { id: 'estudos', titulo: 'Quem mais estudou', sub: 'quizzes com nota máxima: aulas, dicionário, acordes, ritmos e dicas', emoji: '📚', unidade: ['estudo', 'estudos'], mensal: false },
  { id: 'eco', titulo: 'Eco', sub: 'mais notas decoradas de uma vez', emoji: '🥁', unidade: ['nota', 'notas'], mensal: false },
  { id: 'paulrush', titulo: 'Rush', sub: 'maior pontuação numa corrida', emoji: '🏃', unidade: ['ponto', 'pontos'], mensal: false },
  { id: 'dias', titulo: 'Dias em sequência', sub: 'quem entrou mais dias seguidos', emoji: '', unidade: ['dia', 'dias'], mensal: false },
];
export const categoriaPorId = (id) => CATEGORIAS.find((c) => c.id === id) || CATEGORIAS.find((c) => c.id === 'mundos');
export const textoUnidade = (cat, n) => `${n} ${cat.unidade[n === 1 ? 0 : 1]}`;

/** "Maria Clara Souza" → "Maria S." (primeiro nome + inicial do último; um nome só fica como está). Nunca o nome completo. */
export function nomePublico(nome) {
  const p = String(nome || '').replace(/[^\p{L}\p{N} '’-]/gu, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean); if (!p.length) return '';
  const cap = (s) => s.charAt(0).toLocaleUpperCase('pt-BR') + s.slice(1).toLocaleLowerCase('pt-BR');
  const primeiro = cap(p[0]).slice(0, 14); return p.length === 1 ? primeiro : `${primeiro} ${p[p.length - 1].charAt(0).toLocaleUpperCase('pt-BR')}.`;
}
/** "2026-11" */
export const mesDe = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
/** Nome do quadro no servidor. */
export const quadro = (catId, periodo, d = new Date()) => `rk|${catId}|${periodo === 'mes' ? mesDe(d) : 'geral'}`;

/**
 * Das chaves dos jogos (getGame(x).est = { "mundo:fase": estrelas }) tira: fases vencidas (≥1 ★) e mundos terminados (as 12 fases).
 * `games` = { fuga, figurix, toca, detetive, … } (o que jogosParaNuvem().games devolve).
 */
export function progressoDeJogos(games, fasesPorMundo = 12) {
  let fases = 0; let mundos = 0;
  for (const jogo of ['fuga', 'figurix', 'toca', 'detetive']) {
    const est = games && games[jogo] && games[jogo].est; if (!est || typeof est !== 'object') continue;
    const por = {};
    for (const [k, v] of Object.entries(est)) { // Figurix guarda só o número da fase ("1".."62"): de 12 em 12 fases é um mundo (1-12, 13-24, …), pedido da Bea
      if (jogo !== 'figurix' || !/^\d+$/.test(k) || !(Number(v) >= 1)) continue; const f = Number(k); if (f < 1) continue; (por[`fx${Math.ceil(f / fasesPorMundo)}`] ||= new Set()).add(((f - 1) % fasesPorMundo) + 1);
    }
    for (const [k, v] of Object.entries(est)) { const m = /^(.+):(\d+)$/.exec(k); if (!m || !(Number(v) >= 1)) continue; const n = Number(m[2]); if (n < 1 || n > fasesPorMundo) continue; (por[m[1]] ||= new Set()).add(n); }
    for (const s of Object.values(por)) { fases += s.size; if (s.size >= fasesPorMundo) mundos++; }
  }
  const pr = games && games.paulrush && Array.isArray(games.paulrush.concluidas) ? new Set(games.paulrush.concluidas.map(Number).filter((n) => n >= 1 && n <= 12)) : null; // Rush: só vale 1 mundo quando as 12 fases estão feitas (pedido da Bea; ele já dá muita estrela)
  if (pr) { fases += pr.size; if (pr.size >= 12) mundos++; }
  return { fases, mundos };
}
/** Nome de cada jogo nos números do ranking (o "1º lugar fechou mundos em…"). */
export const NOME_JOGO = { fuga: 'Fuga', figurix: 'Figurix', toca: 'Toca Aqui', detetive: 'Detetive Note', paulrush: 'Rush', paulta: 'pauLta' };
export const NOME_ESTUDO = { teoria: 'aulas com quiz', dic: 'dicionário', acorde: 'acordes', ritmo: 'ritmos', dica: 'dicas do Paul', curio: 'curiosidades' };
/** Estudo vale por mérito: só prova com NOTA MÁXIMA (3 de 3 ★; as de 1 pergunta, a certa; pedido da Bea). `v` = estrelas*10 + máximo (ex.: 33 = 3 de 3; 11 = 1 de 1). Abrir/ler não conta. */
export const provaPassou = (v) => { const n = Number(v); if (!(n > 0)) return false; const est = Math.floor(n / 10); const max = n % 10; return max > 0 && est >= max; };
/** Aulas com quiz (teoria): `feitas` = { tema:fase: acertos 0-3 }; só vale com 3 acertos. */
export const aulasAprovadas = (feitas) => Object.values(feitas && typeof feitas === 'object' ? feitas : {}).filter((n) => Number(n) >= 3).length;
/** Estudos por mérito, por tipo: { teoria, dic, acorde, ritmo, dica, curio } (só os maiores que 0). `provas` = { 'dic|bloco1': 33, … }. */
export function estudosMerito(feitas, provas) {
  const out = {}; const t = aulasAprovadas(feitas); if (t > 0) out.teoria = t;
  for (const [k, v] of Object.entries(provas && typeof provas === 'object' ? provas : {})) { if (!provaPassou(v)) continue; const tipo = String(k).split('|')[0]; if (NOME_ESTUDO[tipo] && tipo !== 'teoria') out[tipo] = (out[tipo] || 0) + 1; }
  return out;
}
export const totalMerito = (feitas, provas) => Object.values(estudosMerito(feitas, provas)).reduce((a, b) => a + b, 0);
/** Mundos terminados em cada jogo: { fuga: 1, figurix: 2, … } (só os que têm ao menos 1). O pauLta entra por fora (`extra` = { paulta: n }). */
export function mundosPorJogo(games, extra = {}) {
  const out = {};
  for (const j of ['fuga', 'figurix', 'toca', 'detetive', 'paulrush']) { const n = progressoDeJogos({ [j]: games && games[j] }).mundos; if (n > 0) out[j] = n; }
  for (const [k, v] of Object.entries(extra)) if (Number(v) > 0) out[k] = Math.floor(Number(v));
  return out;
}
/** Estudos por tipo: `listas` = { teoria, vistos, caminhos } (valores guardados; mesma conta do contaEstudos). Só os maiores que 0. */
export function estudosPorTipo(listas) {
  const out = {}; for (const [k, v] of Object.entries(listas || {})) { const n = contaEstudos([v]); if (n > 0) out[k] = n; } return out;
}
/** Texto do detalhe: { figurix: 2, paulta: 3 } → "pauLta 3 · Figurix 2" (maior primeiro; nome desconhecido ou valor ruim some). */
export function legendaDetalhe(det, nomes) {
  return Object.entries(det && typeof det === 'object' ? det : {}).filter(([k, v]) => nomes[k] && Number(v) > 0).sort((a, b) => Number(b[1]) - Number(a[1]) || (nomes[a[0]] < nomes[b[0]] ? -1 : 1)).map(([k, v]) => `${nomes[k]} ${Math.floor(Number(v))}`).join(' · ');
}
/** Conta estudos feitos: valores guardados (lista = tamanho; objeto = nº de chaves; número = ele mesmo). */
export function contaEstudos(valores) {
  return (valores || []).reduce((t, v) => t + (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : Number(v) > 0 ? Math.floor(Number(v)) : 0), 0);
}
/** Dias seguidos até hoje (se hoje ainda não entrou, conta até ontem). `dias` = lista "AAAA-MM-DD" dos dias de uso. */
export function sequenciaDeDias(dias, hoje = new Date()) {
  const f = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const set = new Set(Array.isArray(dias) ? dias : []); const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()); let n = 0; if (!set.has(f(d))) d.setDate(d.getDate() - 1);
  while (set.has(f(d))) { n++; d.setDate(d.getDate() - 1); } return n;
}
/** Ponto de partida do mês: guarda as contagens de quando o mês começou a ser visto; "este mês" = agora − essa contagem (nunca negativo). `atual` = { figurinhas, estudos, estrelas }. */
export function baseDoMes(base, mes, atual) {
  const chaves = Object.keys(atual); const b = base && base.mes === mes ? { ...atual, ...base } : { mes, ...atual };
  for (const k of chaves) if ((Number(atual[k]) || 0) < (Number(b[k]) || 0)) b[k] = Number(atual[k]) || 0; // contagem caiu (regra nova de estudos): recomeça dali
  const feito = {}; for (const k of chaves) feito[k] = Math.max(0, (Number(atual[k]) || 0) - (Number(b[k]) || 0));
  return { base: b, mes: feito };
}
/** Pódio: 1º, 2º, 3º (com medalha) e o resto 4º a 10º. */
export const MEDALHAS = ['🥇', '🥈', '🥉'];
export function podio(rows) {
  const l = (rows || []).filter((r) => r && r.name && Number(r.score) > 0).slice(0, 10);
  return { top3: l.slice(0, 3).map((r, i) => ({ pos: i + 1, medalha: MEDALHAS[i], nome: r.name, pontos: Number(r.score) })), resto: l.slice(3).map((r, i) => ({ pos: i + 4, nome: r.name, pontos: Number(r.score) })) };
}
/** Próximo degrau do aluno: quanto falta pra passar quem está logo acima (ou pra entrar no top 10). `rows` = top 10 em ordem, com `eu`; `meu` = número do aluno no aparelho. */
export function degrau(rows, meu = 0) {
  const l = (rows || []).filter((r) => r && r.name && Number(r.score) > 0).slice(0, 10); const i = l.findIndex((r) => r.eu);
  if (i === 0) return { tipo: 'topo', vantagem: l[1] ? Number(l[0].score) - Number(l[1].score) : 0 };
  if (i > 0) return { tipo: 'passar', falta: Number(l[i - 1].score) - Number(l[i].score) + 1, nome: l[i - 1].name };
  const n = Number(meu) || 0; if (l.length === 10 && n > 0 && n <= Number(l[9].score)) return { tipo: 'entrar', falta: Number(l[9].score) - n + 1 };
  return null;
}
/** Próxima categoria andando `d` (+1/−1) com volta. */
export const anda = (i, d, n = CATEGORIAS.length) => (((i + d) % n) + n) % n;
