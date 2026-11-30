// Metas oficiais do perfil (Beaterista Play): 4 categorias, até 3 metas ao mesmo tempo, mais metas personalizadas. Funções puras (testadas em tests/metas.test.mjs).
// Uma meta guardada é o id do catálogo ("aprender-ler-partituras") ou "c:" + o texto que a pessoa escreveu. Quem confere o texto livre (palavras que não podem) é o inicio-perfil.js.
export const MAX_METAS = 3;
export const MAX_TEXTO = 40;
export const CATEGORIAS = [
  { id: 'aprendizado', titulo: 'Aprendizado musical', itens: [['tocar-favorita', 'tocar minha música favorita'], ['novo-instrumento', 'aprender um novo instrumento'], ['ler-partituras', 'aprender a ler partituras'], ['dominar-instrumento', 'dominar meu instrumento'], ['tocar-mais-rapido', 'tocar mais rápido'], ['tocar-com-outros', 'tocar com outros músicos']] },
  { id: 'carreira', titulo: 'Carreira musical', itens: [['montar-banda', 'montar minha banda'], ['compor', 'compor músicas'], ['ser-professor', 'ser professor de música'], ['ser-profissional', 'ser músico profissional']] },
  { id: 'evolucao', titulo: 'Evolução pessoal', itens: [['praticar-todo-dia', 'praticar todos os dias'], ['perder-vergonha', 'perder a vergonha'], ['mais-confianca', 'ter mais confiança'], ['surpreender-familia', 'surpreender minha família'], ['voltar-a-tocar', 'voltar a tocar'], ['superar-limites', 'superar meus limites']] },
  { id: 'play', titulo: 'Beaterista Play', itens: [['completar-album', 'completar meu álbum'], ['topo-ranking', 'chegar ao topo do ranking'], ['aprender-brincando', 'aprender brincando'], ['dominar-jogos', 'dominar todos os jogos'], ['superar-recordes', 'superar meus recordes']] },
];
const POR_ID = new Map(CATEGORIAS.flatMap((c) => c.itens.map(([id, t]) => [id, t])));
const POR_TEXTO = new Map([...POR_ID].map(([id, t]) => [t, id]));
export const idValido = (id) => POR_ID.has(id);
export const idDoTexto = (t) => POR_TEXTO.get(String(t || '').trim().toLowerCase()) || '';
/** Texto de uma meta guardada ('' se não vale). */
export const textoDe = (g) => (typeof g === 'string' ? (g.startsWith('c:') ? g.slice(2) : POR_ID.get(g) || '') : '');
export const ehPersonalizada = (g) => typeof g === 'string' && g.startsWith('c:');
const chaveIgual = (g) => (ehPersonalizada(g) ? `c:${g.slice(2).toLowerCase()}` : g);
/** Lista limpa: até 3, sem repetir; ids só do catálogo; texto livre passa por `limpaTexto(texto)` (devolve '' se não pode). Nunca confia no que vem de fora. */
export function limpaLista(lista, limpaTexto = (t) => String(t || '').trim()) {
  const vistos = new Set(); const fora = [];
  for (const g of Array.isArray(lista) ? lista : []) {
    if (fora.length >= MAX_METAS) break;
    let v = '';
    if (typeof g === 'string' && g.startsWith('c:')) { const t = limpaTexto(g.slice(2)).slice(0, MAX_TEXTO); v = t ? `c:${t}` : ''; } else if (idValido(g)) v = g;
    if (v && !vistos.has(chaveIgual(v))) { vistos.add(chaveIgual(v)); fora.push(v); }
  }
  return fora;
}
/** Meta antiga (texto único, "m"): vira a meta do catálogo se for igual, senão uma personalizada. */
export const daMetaAntiga = (m) => { const t = String(m || '').trim(); if (!t) return []; const id = idDoTexto(t); return [id || `c:${t}`]; };
/** Resumo curto pra etiqueta: "tocar minha música favorita +2". */
export const resumo = (lista) => { const t = (lista || []).map(textoDe).filter(Boolean); return t.length ? (t.length > 1 ? `${t[0]} +${t.length - 1}` : t[0]) : ''; };
