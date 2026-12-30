// Brinde Amizade automático (pedido da Bea, 30/dez/2026): o aluno digita o código do amigo; o servidor confere o pagamento (supabase/035).
import { CONFIG } from './config.js';
import * as CODE from './codigo.js';
import * as L from './figurinhas/album-logic.js';

export const ESTRELAS_AMIZADE = 50;
const rpc = async (nome, corpo) => {
  const r = await fetch(`${CONFIG.SUPABASE_URL}/rest/v1/rpc/${nome}`, { method: 'POST', headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  if (!r.ok) throw new Error(String(r.status)); return r.json();
};
export const MENSAGEM = {
  ok: 'deu certo! os prêmios já são de vocês dois.', pendente: 'recebemos! a Bea vai conferir o pagamento do seu amigo.', codigo: 'precisa do seu código de aluno.',
  amigo: 'não achei esse código. confira com o seu amigo.', mesmo: 'esse é o seu próprio código.', ja_usado: 'esse amigo já foi indicado.', espere: 'muitas tentativas. tente daqui a pouco.',
};
export const indicar = (amigo) => (CODE.saved() ? rpc('amizade_indicar', { p_meu: CODE.saved(), p_amigo: String(amigo || '').trim() }) : Promise.resolve('codigo'));
/** Só o 1º amigo de quem indica paga este pacote; os próximos ficam guardados no servidor até a Bea mandar os prêmios deles. Puro. */
export const prontosPraEntregar = (linhas) => (linhas || []).filter((x) => x.status === 'aprovado' && !x.entregue && (x.papel === 'amigo' || x.ordem === 1));
/** Entrega o que está aprovado. Devolve { state, ganhou }. */
export async function receber(state) {
  let st = state; let ganhou = 0;
  if (!CODE.saved()) return { state: st, ganhou };
  for (const x of prontosPraEntregar(await rpc('amizade_meus', { p_code: CODE.saved() }))) {
    if (!(await rpc('amizade_entregar', { p_code: CODE.saved(), p_id: x.id }))) continue;
    st = { ...L.grantPack(st, `epico:am${x.id}`), amz: { card: true } }; ganhou += 1;
    try { const M = await import('./figurinhas/mesa.js'); await M.vitoria('amizade', ESTRELAS_AMIZADE); } catch { /* sem perfil */ }
    try { const MO = await import('./molduras.js'); MO.dar('amizade'); } catch { /* sem perfil */ }
  }
  return { state: st, ganhou };
}
