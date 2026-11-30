// Central de Participação · conversa com o servidor. Só chama funções cp_* (supabase/025_central_participacao.sql); nunca lê tabela direto.
// O código do aluno vai em toda chamada e é validado no servidor. Sem internet ou sem a função ainda no banco (404): devolve { ok:false, motivo:'rede' } — a tela mostra um aviso, nada quebra.
import { CONFIG } from '../config.js';
import * as CODE from '../codigo.js';

const base = () => `${CONFIG.SUPABASE_URL}/rest/v1`;
const cab = () => ({ apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' });
export const codigo = () => CODE.saved();

export async function chamar(nome, args = {}, { comCodigo = true, ms = 15000 } = {}) {
  const corpo = comCodigo ? { p_code: codigo(), ...args } : args;
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null; const t = ctl ? setTimeout(() => ctl.abort(), ms) : 0;
  try {
    const r = await fetch(`${base()}/rpc/${nome}`, { method: 'POST', headers: cab(), body: JSON.stringify(corpo), signal: ctl ? ctl.signal : undefined });
    if (!r.ok) return { ok: false, motivo: 'rede', status: r.status };
    const j = await r.json();
    return j && typeof j === 'object' ? j : { ok: false, motivo: 'rede' };
  } catch { return { ok: false, motivo: 'rede' }; } finally { if (t) clearTimeout(t); }
}

/** A Central só aparece pra quem usa se o banco já tem as funções cp_* (migração 025). Sem elas (404), a Lojinha esconde a faixa "Participe". */
let _disp = null;
export async function disponivel() {
  if (_disp !== null) return _disp;
  try { const r = await fetch(`${base()}/rpc/cp_dep_publicos`, { method: 'POST', headers: cab(), body: '{}' }); _disp = r.ok; } catch { _disp = false; }
  return _disp;
}
export const pesquisaEstado = () => chamar('cp_pesquisa_estado');
export const pesquisaEnviar = (r) => chamar('cp_pesquisa_enviar', { p_nota: r.nota, p_jogo: r.jogo || null, p_aprendendo: r.aprendendo, p_instrumento: r.instrumento || null, p_nps: r.nps, p_melhorar: r.melhorar || null, p_conteudo: r.conteudo || null, p_curso: r.curso || null });
export const girosPendentes = () => chamar('cp_giros_pendentes');
export const giroAbrir = (id) => chamar('cp_giro_abrir', { p_id: id });
export const girosAbertos = () => chamar('cp_giros_abertos');
export const depMeus = () => chamar('cp_dep_meus');
export const depEnviar = (d) => chamar('cp_dep_enviar', { p_tipo: d.tipo, p_texto: d.texto || null, p_resp: d.resp || {}, p_path: d.path || null, p_bytes: d.bytes || null, p_menor: !!d.menor, p_resp_nome: d.respNome || null, p_resp_contato: d.respContato || null });
export const depAutorizar = (id, sim) => chamar('cp_dep_autorizar', { p_id: id, p_autoriza: !!sim });
export const depExcluir = (id) => chamar('cp_dep_excluir', { p_id: id });
export const depReservar = (tipo, mime, bytes) => chamar('cp_dep_reservar', { p_tipo: tipo, p_mime: mime, p_bytes: bytes });
export const pedidosLista = () => chamar('cp_pedidos_lista');
export const pedidoEnviar = (p) => chamar('cp_pedido_enviar', { p_categoria: p.categoria, p_titulo: p.titulo, p_descricao: p.descricao || null });
export const pedidoVotar = (id, voto = true) => chamar('cp_pedido_votar', { p_id: id, p_voto: voto });
export const artistaPedir = (a) => chamar('cp_artista_pedir', { p_nome: a.nome, p_musica: a.musica || null, p_jogo: a.jogo || null, p_comentario: a.comentario || null });
export const artistasLista = () => chamar('cp_artistas_lista');

/** Envia o arquivo gravado/escolhido pro armazenamento PRIVADO (só no caminho que o servidor reservou). Devolve true/false. */
export async function subirArquivo(path, blob, mime) {
  try {
    const r = await fetch(`${CONFIG.SUPABASE_URL}/storage/v1/object/depoimentos/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'POST', headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`, 'Content-Type': mime, 'x-upsert': 'false' }, body: blob });
    return r.ok;
  } catch { return false; }
}
