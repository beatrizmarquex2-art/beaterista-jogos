// Tema de Natal do app (só de 1 a 26/dez, usa o calendário de sazonal-boot.js): luzes no topo, neve caindo e uma musiquinha (Jingle Bells, domínio público,
// sintetizada no aparelho) na 1ª vez que a pessoa toca na tela. Neve e luzes só nas telas calmas (início, álbum, perfil, lojinha), nunca dentro dos jogos.
// Respeita "reduzir movimento", o som do alto-falante do topo e some sozinho no dia 27. ?sazonal=off desliga tudo.
import { audio, destino, isMuted } from './audio.js';

const natalAgora = () => { try { const e = window.BtSazonal && window.BtSazonal.estacaoDe(new Date()); return !!(e && e.id === 'natal'); } catch { return false; } };
const telaCalma = () => /^#\/(inicio|album|perfil|lojinha)?(\/|$)/.test(location.hash || '#/inicio');
const reduz = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

export function iniciar() {
  if (!natalAgora() || /[?&]sazonal=off/.test(location.search) || document.documentElement.hasAttribute('data-natal')) return;
  document.documentElement.setAttribute('data-natal', '1');
  const luzes = document.createElement('img'); luzes.className = 'nt-luzes'; luzes.src = 'assets/natal/luzes.webp'; luzes.alt = ''; luzes.setAttribute('aria-hidden', 'true'); luzes.draggable = false;
  document.body.append(luzes);
  const cv = document.createElement('canvas'); cv.className = 'nt-neve'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  const g = cv.getContext('2d'); let W = 0, H = 0, flocos = [], raf = 0, rodando = false;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const medir = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const novo = (topo) => ({ x: Math.random() * W, y: topo ? -10 : Math.random() * H, r: 1.2 + Math.random() * 2.6, v: 18 + Math.random() * 34, o: Math.random() * 6.28, a: 0.45 + Math.random() * 0.45 });
  medir(); flocos = Array.from({ length: reduz() ? 0 : (W < 600 ? 34 : 60) }, () => novo(false));
  let ult = 0;
  const quadro = (t) => {
    raf = 0; if (!rodando) return; const dt = Math.min(0.05, (t - ult) / 1000 || 0.016); ult = t; g.clearRect(0, 0, W, H);
    for (const f of flocos) {
      f.y += f.v * dt; f.o += dt * 0.9; f.x += Math.sin(f.o) * 14 * dt; if (f.y > H + 6) Object.assign(f, novo(true));
      g.globalAlpha = f.a; g.fillStyle = '#fff'; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fill();
    }
    raf = requestAnimationFrame(quadro);
  };
  const atualiza = () => {
    const ok = telaCalma() && !document.hidden; luzes.hidden = !telaCalma(); cv.hidden = !telaCalma();
    if (ok && !rodando && flocos.length) { rodando = true; ult = performance.now(); raf = requestAnimationFrame(quadro); } else if (!ok && rodando) { rodando = false; if (raf) cancelAnimationFrame(raf); raf = 0; g.clearRect(0, 0, W, H); }
  };
  addEventListener('hashchange', atualiza); document.addEventListener('visibilitychange', atualiza); addEventListener('resize', () => { medir(); });
  atualiza();

  // musiquinha: Jingle Bells (refrão), sino sintetizado, baixinho, 1 vez por sessão, depois do 1º toque (regra do navegador)
  const M = { C: 60, D: 62, E: 64, F: 65, G: 67 };
  const NOTAS = [['E', 1], ['E', 1], ['E', 2], ['E', 1], ['E', 1], ['E', 2], ['E', 1], ['G', 1], ['C', 1.5], ['D', 0.5], ['E', 4],
    ['F', 1], ['F', 1], ['F', 1.5], ['F', 0.5], ['F', 1], ['E', 1], ['E', 1], ['E', 0.5], ['E', 0.5], ['E', 1], ['D', 1], ['D', 1], ['E', 1], ['D', 2], ['G', 2]];
  let tocou = false; try { tocou = sessionStorage.getItem('bt-natal-musica') === '1'; } catch { /* sem armazenamento */ }
  const tocar = () => {
    if (tocou || isMuted() || !natalAgora()) return; tocou = true; try { sessionStorage.setItem('bt-natal-musica', '1'); } catch { /* ok */ }
    const c = audio(false), out = destino(); if (!c || !out) return; if (c.state === 'suspended') c.resume().catch(() => {});
    let t = c.currentTime + 0.15; const beat = 0.4;
    for (const [n, d] of NOTAS) {
      const f = 440 * Math.pow(2, (M[n] + 12 - 69) / 12); const dur = d * beat;
      for (const [mult, vol, tail] of [[1, 0.16, 1.1], [2.76, 0.05, 0.5], [5.4, 0.02, 0.25]]) {
        const o = c.createOscillator(), a = c.createGain(); o.type = 'sine'; o.frequency.value = f * mult;
        a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + dur * tail + 0.25);
        o.connect(a); a.connect(out); o.start(t); o.stop(t + dur * tail + 0.3);
      }
      t += dur;
    }
  };
  const primeiro = () => { removeEventListener('pointerdown', primeiro, true); removeEventListener('keydown', primeiro, true); tocar(); };
  if (!tocou) { addEventListener('pointerdown', primeiro, true); addEventListener('keydown', primeiro, true); }
}
