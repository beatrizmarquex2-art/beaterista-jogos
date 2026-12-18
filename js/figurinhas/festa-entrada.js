// Festa da lendária ao entrar: se o aluno tem lendária que ainda não viu a revelação, ela abre sozinha assim que o app abre (uma vez por carta).
import * as A from './acesso.js';
import * as D from './dono.js';
import * as L from './album-logic.js';
import * as LEND from './lendarias.js';
import * as store from '../store.js';

const livre = () => /^#\/?(jogos|inicio|estudos|tocar|album|lojinha|perfil|palco)?(\/.*)?$/.test(location.hash || '') && !document.querySelector('.sheet-back, .pf, .sf-fundo, .login, .al-entry, .fig-gate, .rf-ouro, .rf, .ft, .al-tela');

export async function iniciar() {
  const cod = A.lembrado(); if (!cod) return;
  let r; try { r = await A.entrar(cod); } catch { return; } // sem internet: não abre festa
  if (!r || !r.ok) return;
  const ID = D.albumId();
  let state = { ...L.emptyState(), ...D.albumDados() }; if (r.estado) state = L.mergeStates(state, r.estado);
  const pend = LEND.festaPendentes(state); if (!pend.length) return;
  let n = 0;
  const tenta = async () => {
    if (!livre()) { if (n++ < 40) setTimeout(tenta, 3000); return; } // não atrapalha jogo, aula ou outro aviso
    const M = await import('../views/album-lendario.js');
    document.body.append(M.festaLendaria({ cartas: pend, onFim: () => {
      state = LEND.marcarFesta(state, pend.map((c) => c.codigo)); store.upsert('figurinhas', ID, state); try { A.salvar(cod, state); } catch { /* fica no aparelho */ }
      location.hash = `#/album/${encodeURIComponent('Lendárias')}`;
    } }));
  };
  setTimeout(tenta, 1800);
}
