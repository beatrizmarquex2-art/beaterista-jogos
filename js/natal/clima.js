// Clima de Natal: neve em 3 profundidades (canvas) e trilha em caixinha de música (WebAudio).
// Melodias em domínio público: "Jingle Bells" (J. Pierpont, 1857) e "Noite Feliz" (F. Gruber, 1818).
import { h, reducedMotion } from '../util.js';
import { audio, destino } from '../audio.js';

/* ---------- neve ---------- */
function neve() {
  if (reducedMotion()) return () => {};
  const cv = h('canvas', { class: 'nev-nevasca', 'aria-hidden': 'true' });
  document.body.append(cv);
  const cx = cv.getContext('2d'); let W = 0, H = 0, raf = 0, antes = 0;
  const R = Math.random;
  const flocos = [[70, 1.2, 18, .55], [38, 2.3, 32, .75], [14, 3.8, 52, .9]].flatMap(([n, r, v, a]) => Array.from({ length: n }, () => ({ x: R(), y: R(), r: r * (.7 + R() * .6), v: v * (.8 + R() * .4), a, f: R() * 6.28 })));
  const medir = () => { const d = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); };
  const passo = (t) => {
    const dt = Math.min(.05, (t - antes) / 1000 || 0); antes = t; cx.clearRect(0, 0, W, H);
    for (const f of flocos) {
      f.y += (f.v * dt) / H; f.f += dt; if (f.y > 1.02) { f.y = -.02; f.x = R(); }
      const x = f.x * W + Math.sin(f.f) * f.r * 5;
      cx.beginPath(); cx.arc(x, f.y * H, f.r, 0, 6.29);
      cx.fillStyle = `rgba(255,255,255,${f.a})`; cx.shadowColor = 'rgba(70,110,170,.55)'; cx.shadowBlur = 4; cx.fill();
    }
    raf = requestAnimationFrame(passo);
  };
  medir(); addEventListener('resize', medir); raf = requestAnimationFrame(passo);
  return () => { cancelAnimationFrame(raf); removeEventListener('resize', medir); cv.remove(); };
}

/* ---------- música ---------- */
const HZ = { G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784, A5: 880, Bb4: 466.2 };
const BAIXO = { C: 130.8, F: 174.6, G: 196, D: 146.8 };
// [nota, tempos]
const JINGLE = 'E5,1 E5,1 E5,2 E5,1 E5,1 E5,2 E5,1 G5,1 C5,1.5 D5,.5 E5,4 F5,1 F5,1 F5,1.5 F5,.5 F5,1 E5,1 E5,1 E5,.5 E5,.5 E5,1 D5,1 D5,1 E5,1 D5,2 G5,2 E5,1 E5,1 E5,2 E5,1 E5,1 E5,2 E5,1 G5,1 C5,1.5 D5,.5 E5,4 F5,1 F5,1 F5,1.5 F5,.5 F5,1 E5,1 E5,1 E5,.5 E5,.5 G5,1 G5,1 F5,1 D5,1 C5,4';
const NOITE = 'G4,1.5 A4,.5 G4,1 E4,3 G4,1.5 A4,.5 G4,1 E4,3 D5,2 D5,1 B4,3 C5,2 C5,1 G4,3 A4,2 A4,1 C5,1.5 B4,.5 A4,1 G4,1.5 A4,.5 G4,1 E4,3';
HZ.E4 = 329.6;
const le = (s) => s.split(' ').map((p) => { const [n, d] = p.split(','); return [n, Number(d)]; });
const FAIXAS = [{ notas: le(JINGLE), tempo: .27, sinos: true, baixos: ['C', 'C', 'C', 'C', 'F', 'C', 'D', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'], compasso: 4 },
  { notas: le(NOITE), tempo: .42, sinos: false, baixos: ['C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C'], compasso: 3 }];

const CHAVE = 'natal-musica';
function musica() {
  let ligada = true; try { ligada = localStorage.getItem(CHAVE) !== 'off'; } catch { /* segue ligada */ }
  let ganho = null, ruido = null, timer = 0, fila = [], quando = 0, faixa = 0, calada = false, comecou = false;
  const nota = (f, t, dur, vol, tipo = 'sine') => { const c = audio(); const o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(ganho); o.start(t); o.stop(t + dur + .05); };
  const guizo = (t) => { const c = audio(); if (!ruido) { ruido = c.createBuffer(1, c.sampleRate * .09, c.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; } const s = c.createBufferSource(), p = c.createBiquadFilter(), g = c.createGain(); s.buffer = ruido; p.type = 'bandpass'; p.frequency.value = 7600; p.Q.value = 3; g.gain.value = .12; s.connect(p).connect(g).connect(ganho); s.start(t); };
  const monta = () => { const F = FAIXAS[faixa]; let tempos = 0; const ev = F.notas.map(([n, d]) => { const e = { f: HZ[n], em: tempos, d, seg: F.tempo }; tempos += d; return e; });
    F.baixos.forEach((b, i) => { const em = i * F.compasso; if (em < tempos) ev.push({ baixo: BAIXO[b], em, d: F.compasso, seg: F.tempo }); });
    if (F.sinos) for (let b = 0; b < tempos; b += 1) ev.push({ guizo: true, em: b, seg: F.tempo });
    ev.sort((a, b) => a.em - b.em); fila = ev; const inicio = quando; fila.forEach((e) => { e.t = inicio + e.em * e.seg; }); quando = inicio + tempos * F.tempo + 1.2; faixa = (faixa + 1) % FAIXAS.length; };
  const agenda = () => { const c = audio(); if (!fila.length) { if (quando - c.currentTime > .4) return; quando = Math.max(quando, c.currentTime + .08); monta(); }
    while (fila.length && fila[0].t < c.currentTime + .25) { const e = fila.shift(); if (e.t < c.currentTime - .1) continue;
      if (e.guizo) guizo(e.t); else if (e.baixo) nota(e.baixo, e.t, e.d * e.seg, .1, 'triangle'); else { nota(e.f, e.t, Math.max(.5, e.d * e.seg * 1.3), .16, 'triangle'); nota(e.f * 2, e.t, .45, .05); } } };
  const ajusta = () => { if (!ganho) return; const c = audio(); ganho.gain.cancelScheduledValues(c.currentTime); ganho.gain.setTargetAtTime(ligada && !calada ? .55 : 0, c.currentTime, .15); };
  const liga = () => { try { const c = audio(); if (!ganho) { ganho = c.createGain(); ganho.gain.value = 0; ganho.connect(destino()); } if (!comecou && ligada) { comecou = true; quando = c.currentTime + .1; timer = setInterval(agenda, 60); } ajusta(); } catch { /* sem som */ } };
  const svg = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor"><path d="M9 3v11.3A3.5 3.5 0 1 0 11 17.5V7.6l7-1.6v6.3a3.5 3.5 0 1 0 2 3.2V1z"/><path class="corte" d="M3 3l18 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const bt = h('button', { type: 'button', class: 'nev-som' }); bt.innerHTML = svg;
  const pinta = () => { bt.classList.toggle('off', !ligada); bt.setAttribute('aria-pressed', String(ligada)); bt.setAttribute('aria-label', ligada ? 'desligar a música de Natal' : 'ligar a música de Natal'); };
  bt.addEventListener('click', () => { ligada = !ligada; try { localStorage.setItem(CHAVE, ligada ? 'on' : 'off'); } catch { /* ok */ } pinta(); liga(); });
  pinta();
  // o celular só libera som depois de um toque
  const primeiro = (e) => { if (!bt.contains(e.target)) liga(); };
  addEventListener('pointerup', primeiro); addEventListener('keydown', primeiro);
  const oculta = () => { calada = document.hidden || calada; if (!document.hidden) calada = ultima; ajusta(); };
  let ultima = false; document.addEventListener('visibilitychange', oculta);
  return { bt, calar: (v) => { ultima = calada = v; ajusta(); }, fim: () => { clearInterval(timer); if (ganho) ganho.disconnect(); bt.remove(); removeEventListener('pointerup', primeiro); removeEventListener('keydown', primeiro); document.removeEventListener('visibilitychange', oculta); } };
}

export function clima() {
  const tiraNeve = neve(); const m = musica();
  return { bt: m.bt, calar: m.calar, fim: () => { tiraNeve(); m.fim(); } };
}
