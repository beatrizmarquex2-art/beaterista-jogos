// Sons do Giro Especial (Paul & Billie): rufo de bateria, cada rolo parando, brilho dourado e fanfarra. Tudo sintetizado aqui, pelo áudio central (respeita o botão de som).
import { audio, destino, isMuted, snare, kick, now } from '../audio.js';
import { sfx } from '../play-sfx.js';

const pronto = () => { if (isMuted()) return null; try { return audio() && destino() ? now() + 0.02 : null; } catch { return null; } };
export const giroSfx = {
  /** rufo: caixa acelerando por `seg` segundos, terminando num bumbo. */
  rufo(seg = 2.2) { const t0 = pronto(); if (t0 == null) return; let t = t0; let gap = 0.14; let v = 0.35; while (t < t0 + seg) { try { snare(t, v); } catch { /* ok */ } t += gap; gap = Math.max(0.045, gap * 0.93); v = Math.min(0.95, v + 0.02); } try { kick(t0 + seg, 1); } catch { /* ok */ } },
  /** um rolo parou: clique seco + toque curto */
  rolo(i = 0) { if (isMuted()) return; try { sfx.selecao(); if (i === 2) sfx.acerto(); } catch { /* ok */ } },
  /** revelação: brilho dourado + fanfarra */
  revelar() { try { sfx.vitoria(); } catch { /* ok */ } },
  clique() { try { sfx.clique(); } catch { /* ok */ } },
  carta() { try { sfx.acerto(); } catch { /* ok */ } },
};
