// Junta os números do aluno (mundos, fases, figurinhas, estudos, Eco) e manda pro ranking. Só quem tem CÓDIGO de aluno e deixou "aparecer no ranking" ligado.
// Manda só o nome público ("Ana C.") e os números; nada mais sai do aparelho. Falha em silêncio (sem internet manda depois). Contas em ranking-dados.js.
import * as RK from './ranking.js';
import * as CODE from './codigo.js';
import * as D from './figurinhas/dono.js';
import { jogosParaNuvem } from './jogos/base.js';
import * as P from './kids/progress.js';
import * as ESTRELAS from './figurinhas/estrelas.js';
import * as PL from './paulta/save.js';
import * as PLS from './paulta/score.js';
import { estudosMerito, totalMerito, nomePublico, mesDe, quadro, progressoDeJogos, contaEstudos, mundosPorJogo, estudosPorTipo, baseDoMes, sequenciaDeDias, CATEGORIAS } from './ranking-dados.js';

const K_NOME = 'beaterista-aluno-nome'; const K_ON = 'bt-rank-aparecer'; const K_BASE = 'bt-rank-base';
const ls = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
const json = (k) => { try { return JSON.parse(ls(k) || 'null'); } catch { return null; } };

export const temCodigo = () => !!CODE.saved();
export const aparecer = () => ls(K_ON) !== '0';
export const ligarAparecer = async (on) => { lsSet(K_ON, on ? '1' : '0'); const r = await RK.salvarPerfil(null, on); if (on) agendar(0); return r; }; // o servidor guarda a escolha (por código): quem desliga sai do ranking até dos quadros que o servidor calcula
export const nomeDoAluno = () => nomePublico(ls(K_NOME) || window.__alunoNome || '');

/** Os números de agora: { mundos, longe, figurinhas, estudos, estrelas, dias, eco, mes: { figurinhas, estudos, estrelas } }. */
export function coletar(agora = new Date()) {
  const jogos = jogosParaNuvem().games || {}; const pj = progressoDeJogos(jogos);
  let figurinhas = 0; try { const st = D.albumDados(); figurinhas = new Set([...Object.keys(st.pasted || {}), ...Object.keys(st.inv || {}).filter((c) => st.inv[c] > 0)]).size; } catch { /* sem álbum */ }
  const estudos = totalMerito(json('beaterista-teoria-feitas'), json('bt-estudos-provas')); // só prova com nota máxima conta (não abrir/ler)
  const recs = (jogos.genius && jogos.genius.recs) || {}; const eco = Math.max(0, ...Object.values(recs).map(Number).filter(Number.isFinite));
  let estrelas = 0; try { const me = P.active(); if (me) estrelas = ESTRELAS.estrelasTotais(me.id) || 0; } catch { /* sem perfil */ }
  const prRec = (jogos.paulrush && jogos.paulrush.recordes) || {}; const paulrush = Math.max(0, ...Object.values(prRec).map(Number).filter(Number.isFinite)); // melhor pontuação numa corrida (fases ou maratona)
  const dias = sequenciaDeDias(json('bt-inicio-dias'), agora);
  const m = baseDoMes(json(K_BASE), mesDe(agora), { figurinhas, estudos, estrelas }); lsSet(K_BASE, JSON.stringify(m.base));
  // pauLta: cada mundo de 12/15 fases todo concluído vale 1 mundo (antes só Fuga, Figurix, Toca e Detetive entravam: o Fernando fechou 3 mundos do pauLta e aparecia com 1)
  let plMundos = 0; let plFases = 0;
  try { const me = P.active(); if (me) { const pp = PL.getP(me.id); plMundos = ['drumF', 'drumI', 'drumD', 'sol', 'fa', 'duel'].filter((w) => PLS.worldDone(pp, w)).length; plFases = PLS.doneCount(pp); } } catch { /* sem pauLta */ }
  const detalhe = { mundos: mundosPorJogo(jogos, { paulta: plMundos }), estudos: estudosMerito(json('beaterista-teoria-feitas'), json('bt-estudos-provas')) }; // quais jogos/estudos formam o número (aparece junto do 1º lugar)
  return { mundos: pj.mundos + plMundos, longe: pj.fases + plFases, figurinhas, estudos, estrelas, dias, eco, paulrush, detalhe, mes: m.mes };
}
/** Valor do aluno em cada quadro (pra mostrar "você: 7"). */
export const meu = (n, catId, periodo) => (periodo === 'mes' ? (n.mes[catId] ?? 0) : (n[catId] ?? 0));

let t = 0;
export function agendar(ms = 4000) {
  clearTimeout(t);
  t = setTimeout(() => {
    if (!temCodigo() || !aparecer()) return; const nome = nomeDoAluno(); if (!nome) return; const n = coletar(); const agora = new Date();
    for (const c of CATEGORIAS) {
      const geral = meu(n, c.id, 'geral'); if (geral > 0) RK.enviar(quadro(c.id, 'geral', agora), geral);
      if (c.mensal) { const mes = meu(n, c.id, 'mes'); if (mes > 0) RK.enviar(quadro(c.id, 'mes', agora), mes); }
    }
    for (const id of ['mundos', 'estudos']) if (n.detalhe[id] && Object.keys(n.detalhe[id]).length) RK.enviarDetalhe(quadro(id, 'geral', agora), n.detalhe[id]);
  }, ms);
}

/** Giro especial de sexta 18h (o servidor premia o 1º de cada quadro; no máx. 3 por aluno): busca o que este aluno ganhou e entrega o giro épico (id fixo `epico:rk<sexta><quadro>`, nunca em dobro). Chamada a cada 10 min no máximo. */
let premioT = 0;
export async function buscarPremios(forcar = false) {
  if (!temCodigo() || (!forcar && Date.now() - premioT < 600000)) return 0; premioT = Date.now();
  RK.molduraSemana().then(async (m) => { if (m != null) (await import('./molduras.js')).definirSemana(m); }).catch(() => {});
  const ganhos = (await RK.premiosMeus()).filter((r) => /^\d{8}$/.test(String(r.semana)) && CATEGORIAS.some((c) => c.id === r.board)); if (!ganhos.length) return 0;
  try {
    const FR = await import('./figurinhas/rewards.js'); const st = FR.stateOf(); const novos = ganhos.filter((r) => { const id = `epico:rk${r.semana}${r.board}`; return !(st.granted || []).includes(id) && !(st.opened || {})[id]; });
    const n = await FR.grantPacks(ganhos.map((r) => `epico:rk${r.semana}${r.board}`));
    if (n) { const nomes = novos.map((r) => (CATEGORIAS.find((c) => c.id === r.board) || {}).titulo).filter(Boolean); const { toast } = await import('./ui.js'); toast(`🏆 você foi 1º no ranking${nomes.length ? ` (${nomes.join(', ')})` : ''}! ganhou ${n === 1 ? '1 giro especial' : `${n} giros especiais`} 🎡`, { ms: 6000, id: 'rk-premio' }); }
    return n;
  } catch { return 0; }
}
