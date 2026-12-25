// Tema de Natal do app (só de 1 a 31/dez, usa o calendário de sazonal-boot.js): luzes no topo, neve caindo e uma musiquinha (Jingle Bells, domínio público,
// sintetizada no aparelho) na 1ª vez que a pessoa toca na tela. Neve e luzes só nas telas calmas (início, álbum, perfil, lojinha), nunca dentro dos jogos.
// Respeita "reduzir movimento", o som do alto-falante do topo e some sozinho no dia 1/jan. ?sazonal=off desliga tudo.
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
      g.globalAlpha = f.a; g.fillStyle = '#fff'; g.strokeStyle = 'rgba(110,140,190,.55)'; g.lineWidth = 0.8; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.283); g.fill(); g.stroke(); // contorno azulado: a neve também aparece em fundo creme
    }
    raf = requestAnimationFrame(quadro);
  };
  const atualiza = () => {
    const ok = telaCalma() && !document.hidden; luzes.hidden = !telaCalma(); cv.hidden = !telaCalma();
    if (ok && !rodando && flocos.length) { rodando = true; ult = performance.now(); raf = requestAnimationFrame(quadro); } else if (!ok && rodando) { rodando = false; if (raf) cancelAnimationFrame(raf); raf = 0; g.clearRect(0, 0, W, H); }
  };
  addEventListener('hashchange', atualiza); document.addEventListener('visibilitychange', atualiza); addEventListener('resize', () => { medir(); });
  atualiza();

  // musiquinhas de Natal (domínio público, sintetizadas no aparelho): revezam a cada visita (Jingle Bells, Noite Feliz, We Wish You a Merry Christmas, Deck the Halls).
  // Tocam baixinho no 1º toque numa tela calma; saem de cena sozinhas ao abrir um jogo (os jogos seguem com as músicas deles).
  const NT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, 'F#': 6 };
  const p = (arr, oit) => arr.map(([n, o, d]) => [n, o + (oit || 0), d]);
  const JB = [['E', 4, 1], ['E', 4, 1], ['E', 4, 2], ['E', 4, 1], ['E', 4, 1], ['E', 4, 2], ['E', 4, 1], ['G', 4, 1], ['C', 4, 1.5], ['D', 4, 0.5], ['E', 4, 4], ['F', 4, 1], ['F', 4, 1], ['F', 4, 1.5], ['F', 4, 0.5], ['F', 4, 1], ['E', 4, 1], ['E', 4, 1], ['E', 4, 0.5], ['E', 4, 0.5], ['E', 4, 1], ['D', 4, 1], ['D', 4, 1], ['E', 4, 1], ['D', 4, 2], ['G', 4, 2]];
  const NF = [['G', 4, 1.5], ['A', 4, 0.5], ['G', 4, 1], ['E', 4, 3], ['G', 4, 1.5], ['A', 4, 0.5], ['G', 4, 1], ['E', 4, 3], ['D', 5, 2], ['D', 5, 1], ['B', 4, 3], ['C', 5, 2], ['C', 5, 1], ['G', 4, 3],
    ['A', 4, 2], ['A', 4, 1], ['C', 5, 1.5], ['B', 4, 0.5], ['A', 4, 1], ['G', 4, 1.5], ['A', 4, 0.5], ['G', 4, 1], ['E', 4, 3], ['A', 4, 2], ['A', 4, 1], ['C', 5, 1.5], ['B', 4, 0.5], ['A', 4, 1], ['G', 4, 1.5], ['A', 4, 0.5], ['G', 4, 1], ['E', 4, 3],
    ['D', 5, 2], ['D', 5, 1], ['F', 5, 1.5], ['D', 5, 0.5], ['B', 4, 1], ['C', 5, 3], ['E', 5, 3], ['C', 5, 1.5], ['G', 4, 0.5], ['E', 4, 1], ['G', 4, 1.5], ['F', 4, 0.5], ['D', 4, 1], ['C', 4, 3]];
  const WW = [['D', 4, 1], ['G', 4, 1], ['G', 4, 0.5], ['A', 4, 0.5], ['G', 4, 0.5], ['F#', 4, 0.5], ['E', 4, 1], ['E', 4, 1], ['E', 4, 1], ['A', 4, 1], ['A', 4, 0.5], ['B', 4, 0.5], ['A', 4, 0.5], ['G', 4, 0.5], ['F#', 4, 1], ['D', 4, 1], ['D', 4, 1],
    ['B', 4, 1], ['B', 4, 0.5], ['C', 5, 0.5], ['B', 4, 0.5], ['A', 4, 0.5], ['G', 4, 1], ['E', 4, 1], ['D', 4, 0.5], ['D', 4, 0.5], ['E', 4, 1], ['A', 4, 1], ['F#', 4, 1], ['G', 4, 3]];
  const DH = [['G', 5, 1.5], ['F', 5, 0.5], ['E', 5, 1], ['D', 5, 1], ['C', 5, 1], ['D', 5, 1], ['E', 5, 1], ['C', 5, 1], ['D', 5, 0.5], ['E', 5, 0.5], ['F', 5, 0.5], ['D', 5, 0.5], ['E', 5, 1.5], ['D', 5, 0.5], ['C', 5, 1], ['B', 4, 1], ['C', 5, 2]];
  const MUSICAS = [
    { nome: 'jingle bells', notas: p(JB, 1), beat: 0.36, voz: 'sino' },
    { nome: 'noite feliz', notas: NF, beat: 0.78, voz: 'caixa' },
    { nome: 'we wish you a merry christmas', notas: p(WW, 1), beat: 0.45, voz: 'sino' },
    { nome: 'deck the halls', notas: DH, beat: 0.42, voz: 'sino', bate: true, vezes: 2 },
  ];
  const KV = 'bt-natal-vez'; // qual música toca nesta visita (vai passando uma a uma)
  const proxima = () => { let n = 0; try { n = (parseInt(localStorage.getItem(KV) || '-1', 10) + 1) % MUSICAS.length; localStorage.setItem(KV, String(n)); } catch { n = Math.floor(Math.random() * MUSICAS.length); } return MUSICAS[n]; };
  let tocou = false; try { tocou = sessionStorage.getItem('bt-natal-musica') === '1'; } catch { /* sem armazenamento */ }
  let saida = null; // volume geral da música atual: some ao entrar num jogo
  const parar = () => { if (!saida) return; try { const c = saida.context; saida.gain.cancelScheduledValues(c.currentTime); saida.gain.setValueAtTime(saida.gain.value, c.currentTime); saida.gain.linearRampToValueAtTime(0.0001, c.currentTime + 0.4); } catch { /* ok */ } saida = null; };
  const tocar = () => {
    if (tocou || isMuted() || !natalAgora() || !telaCalma()) return;
    const c = audio(false), dest = destino(); if (!c || !dest) return; tocou = true; try { sessionStorage.setItem('bt-natal-musica', '1'); } catch { /* ok */ }
    if (c.state === 'suspended') c.resume().catch(() => {});
    const m = proxima(); const out = c.createGain(); out.gain.value = 0.28; out.connect(dest); saida = out;
    const soa = (t, f, d, tipo) => {
      const parts = tipo === 'caixa' ? [[1, 0.18, 4.5], [3, 0.07, 9], [5, 0.03, 14]] : [[1, 0.16, 3.2], [2.76, 0.05, 6], [5.4, 0.02, 10]];
      for (const [mult, vol, dec] of parts) {
        const o = c.createOscillator(), a = c.createGain(); o.type = 'sine'; o.frequency.value = f * mult; const fim = t + (tipo === 'caixa' ? 1.6 : d * 1.2 + 1.2);
        a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(vol, t + 0.008); a.gain.setTargetAtTime(0.0001, t + 0.01, 1 / dec); o.connect(a); a.connect(out); o.start(t); o.stop(fim);
      }
    };
    const bate = (t, tipo) => { // bumbo (grave que cai) e caixa (ruído curto) bem baixinhos
      const o = c.createOscillator(), a = c.createGain(); o.type = tipo === 'bumbo' ? 'sine' : 'triangle'; o.frequency.setValueAtTime(tipo === 'bumbo' ? 150 : 220, t); o.frequency.exponentialRampToValueAtTime(tipo === 'bumbo' ? 45 : 140, t + 0.12);
      a.gain.setValueAtTime(tipo === 'bumbo' ? 0.35 : 0.12, t); a.gain.exponentialRampToValueAtTime(0.0001, t + (tipo === 'bumbo' ? 0.2 : 0.12)); o.connect(a); a.connect(out); o.start(t); o.stop(t + 0.25);
    };
    let t0 = c.currentTime + 0.15; const reps = m.vezes || 1;
    for (let r = 0; r < reps; r++) {
      let t = t0; let total = 0;
      for (const [n, o, d] of m.notas) { const mid = 12 * (o + 1) + NT[n]; soa(t, 440 * Math.pow(2, (mid - 69) / 12), d * m.beat, m.voz); t += d * m.beat; total += d; }
      if (m.bate) for (let b = 0; b < Math.round(total); b++) bate(t0 + b * m.beat, b % 2 ? 'caixa' : 'bumbo');
      t0 = t;
    }
  };
  const primeiro = () => { if (!telaCalma()) return; removeEventListener('pointerdown', primeiro, true); removeEventListener('keydown', primeiro, true); tocar(); };
  addEventListener('hashchange', () => { if (!telaCalma()) parar(); });
  window.addEventListener('bt-mute', (e) => { if (e && e.detail) parar(); }); // silenciou: a música para na hora (as notas já agendadas somem junto)
  if (!tocou) { addEventListener('pointerdown', primeiro, true); addEventListener('keydown', primeiro, true); }
}
