// Central de Participação · integração com o álbum. O servidor decide a quantidade (1 a 3); aqui o giro vira o pacote `giro:<id>:<qtd>` no álbum do aluno.
// Mesmo id = no máximo 1 pacote em qualquer aparelho (grantPack/openPack já ignoram id repetido), e as figurinhas saem sempre iguais (sem semente do aparelho).
import * as store from '../store.js';
import * as L from '../figurinhas/album-logic.js';
import * as D from '../figurinhas/dono.js';
import * as FR from '../figurinhas/rewards.js';
import * as A from '../figurinhas/acesso.js';
import * as CODE from '../codigo.js';
import { giroPackId } from './logic.js';

let cat = null;
export const catalogo = async () => (cat ||= (await Promise.all([fetch('assets/figurinhas/catalogo.json').then((r) => r.json()), fetch('assets/figurinhas/catalogo-paul.json').then((r) => (r.ok ? r.json() : [])).catch(() => []), fetch('assets/figurinhas/catalogo-bea.json').then((r) => (r.ok ? r.json() : [])).catch(() => [])])).flat());

/** Estado do álbum = o deste aparelho + o da nuvem (o que o outro aparelho já colou). nuvemOk = deu pra ler a nuvem (só então é seguro devolver o estado pra lá). */
async function estadoAtual() {
  const local = FR.stateOf(); let nuvem = null; let nuvemOk = false;
  try { const r = await A.entrar(CODE.saved()); if (r && r.ok) { nuvem = r.estado || null; nuvemOk = true; } } catch { /* sem internet: segue só com o local */ }
  return { estado: nuvem ? L.mergeStates(local, nuvem) : local, nuvemOk };
}

/** Entrega e ABRE o giro no álbum (as figurinhas vão pra "mão", prontas pra colar). Idempotente. Devolve { packId, codes, cartas, fresh }. */
export async function entregarGiro(id, qtd) {
  const packId = giroPackId(id, qtd); const c = await catalogo(); const { estado, nuvemOk } = await estadoAtual();
  const r = L.openPack(L.grantPack(estado, packId), c, packId);
  await store.upsert('figurinhas', D.albumId(), r.state);
  if (nuvemOk) { try { await A.salvar(CODE.saved(), r.state); } catch { /* tenta de novo no próximo salvamento do álbum */ } }
  const codes = r.codes || (r.state.opened && r.state.opened[packId]) || [];
  return { packId, codes, cartas: codes.map((k) => c.find((x) => x.codigo === k)).filter(Boolean), fresh: r.fresh };
}

/** Outro aparelho abriu giros que este ainda não tem: entrega os que faltam (sem animação). Devolve quantos giros novos entraram. */
export async function sincronizar(abertos = []) {
  let n = 0; const loc = FR.stateOf();
  for (const g of abertos) { const pid = giroPackId(g.id, g.qtd); if (loc.opened && loc.opened[pid]) continue; const r = await entregarGiro(g.id, g.qtd); if (r.fresh) n++; }
  return n;
}
