// Efeitos sonoros ORIGINAIS do Beaterista Play (pacote visual 01/02): clique, seleção, acerto, erro, combo, vitória, derrota, contagem, pacotinho, conquista e recompensa.
// Tudo é sintetizado aqui no aparelho (osciladores e ruído filtrado), sem arquivo de áudio de terceiros e funciona offline.
// Passa SEMPRE pelo áudio central do app (js/audio.js: limitador, botão de som e "misturar com outros apps"): com o som desligado, nada toca.
// Importante: NÃO ligue estes sons em jogos de ritmo ou de microfone (o microfone ouviria o efeito). Só em telas de menu, prêmio e resultado.
import { audio, destino, isMuted, noise } from './audio.js';

const NOTAS = { C4: 261.63, E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51, G6: 1567.98 };
const ultimo = {};
const livre = (nome, ms = 40) => { const t = performance.now(); if (ultimo[nome] && t - ultimo[nome] < ms) return false; ultimo[nome] = t; return true; };

function pronto() { if (isMuted()) return null; try { const c = audio(); const d = destino(); return c && d ? { c, d, t: c.currentTime + 0.01 } : null; } catch { return null; } }
/** Uma nota com envelope curto (ataque rápido, decaimento suave). */
function nota(ctx, freq, quando, dur, { tipo = 'sine', vol = 0.13, deslizaPara = 0 } = {}) {
  const o = ctx.c.createOscillator(); const g = ctx.c.createGain(); const t = ctx.t + quando;
  o.type = tipo; o.frequency.setValueAtTime(freq, t); if (deslizaPara) o.frequency.exponentialRampToValueAtTime(deslizaPara, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.d); o.start(t); o.stop(t + dur + 0.03);
}
/** Brilho: nota + o mesmo tom uma oitava acima, bem fraquinho (som de "cintilar"). */
const brilho = (ctx, freq, quando, dur, vol = 0.11) => { nota(ctx, freq, quando, dur, { vol }); nota(ctx, freq * 2, quando, dur * 0.7, { vol: vol * 0.35, tipo: 'triangle' }); };

export const sfx = {
  /** toque leve em botão */
  clique() { if (!livre('clique', 60)) return; const x = pronto(); if (!x) return; nota(x, 900, 0, 0.05, { tipo: 'triangle', vol: 0.07, deslizaPara: 640 }); },
  /** escolher/selecionar uma opção (duas notas subindo, bem curtas) */
  selecao() { if (!livre('selecao', 80)) return; const x = pronto(); if (!x) return; nota(x, NOTAS.G5, 0, 0.07, { vol: 0.08, tipo: 'triangle' }); nota(x, NOTAS.C6, 0.06, 0.09, { vol: 0.08, tipo: 'triangle' }); },
  /** acerto: nota musical clara */
  acerto() { if (!livre('acerto', 80)) return; const x = pronto(); if (!x) return; brilho(x, NOTAS.E5, 0, 0.22); brilho(x, NOTAS.B5, 0.09, 0.3, 0.1); },
  /** erro: som suave e curto, descendo (nada de buzina) */
  erro() { if (!livre('erro', 120)) return; const x = pronto(); if (!x) return; nota(x, 246.94, 0, 0.2, { tipo: 'triangle', vol: 0.09, deslizaPara: 185 }); },
  /** combo x2, x3, x5…: arpejo que sobe, com mais notas quanto maior o combo */
  combo(n = 2) { if (!livre('combo', 150)) return; const x = pronto(); if (!x) return; const esc = [NOTAS.C5, NOTAS.D5, NOTAS.E5, NOTAS.G5, NOTAS.A5, NOTAS.C6, NOTAS.D6]; const q = Math.max(2, Math.min(esc.length, Number(n) || 2));
    for (let i = 0; i < q; i++) brilho(x, esc[i], i * 0.07, 0.2, 0.1); },
  /** vitória: fanfarra curta (acorde de dó subindo) */
  vitoria() { if (!livre('vitoria', 300)) return; const x = pronto(); if (!x) return; [NOTAS.C5, NOTAS.E5, NOTAS.G5].forEach((f, i) => brilho(x, f, i * 0.11, 0.28, 0.12));
    [NOTAS.C5, NOTAS.E5, NOTAS.G5, NOTAS.C6].forEach((f) => nota(x, f, 0.42, 0.7, { vol: 0.07, tipo: 'triangle' })); brilho(x, NOTAS.G6, 0.5, 0.6, 0.08); },
  /** derrota: três notas suaves descendo, acolhedor (não desanima) */
  derrota() { if (!livre('derrota', 300)) return; const x = pronto(); if (!x) return; [NOTAS.G4, NOTAS.E4, NOTAS.C4].forEach((f, i) => nota(x, f, i * 0.2, 0.42, { vol: 0.09, tipo: 'sine' })); },
  /** contagem 3, 2, 1 (bipes iguais) e PLAY! (mais agudo e mais longo) */
  contagem(n) { if (!livre('contagem', 200)) return; const x = pronto(); if (!x) return; if (n === 'play' || n === 0) { brilho(x, NOTAS.C6, 0, 0.45, 0.13); nota(x, NOTAS.G5, 0, 0.45, { vol: 0.07, tipo: 'triangle' }); } else nota(x, NOTAS.E5, 0, 0.14, { vol: 0.11, tipo: 'triangle' }); },
  /** abrir pacotinho: papel rasgando (ruído filtrado) + cintilar */
  pacote() { if (!livre('pacote', 300)) return; const x = pronto(); if (!x) return;
    try { const buf = noise(); if (buf) { const s = x.c.createBufferSource(); s.buffer = buf; const f = x.c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(2600, x.t); f.frequency.exponentialRampToValueAtTime(5200, x.t + 0.28); f.Q.value = 0.9; const g = x.c.createGain(); g.gain.setValueAtTime(0.0001, x.t); g.gain.exponentialRampToValueAtTime(0.16, x.t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, x.t + 0.3); s.connect(f).connect(g).connect(x.d); s.start(x.t); s.stop(x.t + 0.32); } } catch { /* sem ruído: só o cintilar */ }
    [NOTAS.E5, NOTAS.G5, NOTAS.C6, NOTAS.E6].forEach((f, i) => brilho(x, f, 0.28 + i * 0.07, 0.3, 0.09)); },
  /** conquista: sequência que sobe e brilha no fim */
  conquista() { if (!livre('conquista', 400)) return; const x = pronto(); if (!x) return; [NOTAS.G5, NOTAS.B5, NOTAS.D6, NOTAS.G6].forEach((f, i) => brilho(x, f, i * 0.1, 0.34, 0.11)); nota(x, NOTAS.G6, 0.5, 0.8, { vol: 0.05, tipo: 'triangle' }); },
  /** recompensa recebida (estrela, ficha): dois toques de moeda */
  recompensa() { if (!livre('recompensa', 200)) return; const x = pronto(); if (!x) return; nota(x, NOTAS.B5, 0, 0.1, { vol: 0.1, tipo: 'square' }); nota(x, NOTAS.E6, 0.09, 0.32, { vol: 0.1, tipo: 'square' }); brilho(x, NOTAS.E6, 0.09, 0.3, 0.05); },
};
export default sfx;
