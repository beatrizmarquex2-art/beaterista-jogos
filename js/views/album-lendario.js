// ÁLBUM LENDÁRIO: vitrine em tela cheia só das figurinhas lendárias (preto e ouro), com carrossel, cartas em 3D com brilho holográfico,
// cor de fundo que muda com a carta, poeira de ouro e cartas trancadas em silhueta. Puro de rede: quem monta passa a lista e quem tem.
import { h } from '../util.js';

/** O CSS do álbum só é pedido quando alguém abre o álbum (não pesa no resto do app). */
let cssOk = false; const garanteCss = () => { if (cssOk || typeof document === 'undefined') return; cssOk = true; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/album-lendario.css'; document.head.append(l); };

const ICO_CAD = '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor"/></svg>';
const ICO_COROA = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>';
const RUN = (() => { let s = ''; for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, r1 = i % 6 === 0 ? 452 : 462, x1 = 500 + Math.cos(a) * r1, y1 = 500 + Math.sin(a) * r1, x2 = 500 + Math.cos(a) * 475, y2 = 500 + Math.sin(a) * 475; s += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`; } return s; })();
const ANEL = `<svg viewBox="0 0 1000 1000" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="500" cy="500" r="480"/><circle cx="500" cy="500" r="440" stroke-dasharray="3 9"/><circle cx="500" cy="500" r="380" stroke-opacity=".5"/>${RUN}<path d="M500 90L860 710H140z" stroke-opacity=".35"/><path d="M500 910L140 290H860z" stroke-opacity=".35"/></svg>`;
const ico = (svg, cls) => { const s = h('span', { class: cls, 'aria-hidden': 'true' }); s.innerHTML = svg; return s; };
const TONS = ['#3d6bff', '#b04cff', '#ffa21c', '#18d6ff', '#5a7cff', '#ff7a2e']; // cor de cada carta (do L01 ao L06): tinge a luz do fundo

/** Quantas lendárias a pessoa tem. Puro. */
export const contaLendarias = (lista, tem) => lista.filter((c) => tem(c)).length;

export function visorLendario({ lista, tem, inicio = 0, onVoltar, onLoja, reduzMovimento = false }) {
  const n = lista.length, tot = contaLendarias(lista, tem), completo = tot === n;
  const reduz = reduzMovimento || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let ativo = 0; let raf = 0; let fim = false;

  const nevoa = h('div', { class: 'lg-nevoa', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const anel = h('div', { class: 'lg-anel', 'aria-hidden': 'true' }); anel.innerHTML = ANEL;
  const poeira = h('canvas', { class: 'lg-poeira', 'aria-hidden': 'true' });
  const gemas = h('div', { class: 'lg-gemas', role: 'tablist', 'aria-label': 'cartas lendárias' });
  const trilho = h('div', { class: 'lg-trilho', tabindex: '0', 'aria-label': 'álbum lendário, passe pro lado pra ver as cartas' });

  const slides = lista.map((c, i) => {
    const mine = tem(c);
    const foil = h('i', { class: 'lg-foil', 'aria-hidden': 'true' });
    const carta = h('button', { type: 'button', class: `lg-carta${mine ? ' on' : ' off'}`, 'aria-label': `${c.nome}, ${mine ? 'lendária sua' : 'trancada'}` },
      h('img', { src: c.img, alt: '', draggable: 'false', loading: i < 2 ? 'eager' : 'lazy' }), mine ? foil : h('span', { class: 'lg-cad' }, ico(ICO_CAD, 'lg-cad-i'), h('small', {}, 'trancada')));
    const placa = h('div', { class: 'lg-placa' }, h('small', {}, `nº ${String(i + 1).padStart(2, '0')} de ${String(n).padStart(2, '0')}`), h('b', {}, mine ? c.nome : '???'), h('span', {}, mine ? 'lendária sua' : 'o combo da Lojinha libera'));
    const chao = h('div', { class: 'lg-chao', 'aria-hidden': 'true' });
    const slide = h('section', { class: 'lg-slide', 'data-i': String(i), style: `--tom:${TONS[i % TONS.length]}`, 'aria-roledescription': 'carta' }, h('div', { class: 'lg-palco' }, h('div', { class: 'lg-luz', 'aria-hidden': 'true' }), carta, chao), placa);
    if (mine) inclina(carta, foil, reduz);
    carta.addEventListener('click', () => { slide.classList.remove('lg-pulso'); void slide.offsetWidth; slide.classList.add('lg-pulso'); rajada(carta); });
    return slide;
  });
  trilho.append(...slides);
  slides.forEach((s, i) => { s.style.setProperty('--d', `${0.12 * i + 0.25}s`); gemas.append(h('button', { type: 'button', class: `lg-gema${tem(lista[i]) ? ' on' : ''}`, role: 'tab', 'aria-label': `carta ${i + 1}`, onclick: () => ir(i) }, h('i'))); });

  const prog = h('div', { class: 'lg-prog', 'aria-label': `${tot} de ${n} lendárias` }, ...lista.map((c) => h('i', { class: tem(c) ? 'on' : '' })));
  const topo = h('header', { class: 'lg-topo' },
    h('button', { type: 'button', class: 'lg-voltar', 'aria-label': 'voltar', onclick: () => onVoltar && onVoltar() }, '‹'),
    h('p', { class: 'lg-sobre' }, 'coleção exclusiva'),
    h('h1', { class: 'lg-tit' }, completo ? ico(ICO_COROA, 'lg-coroa') : null, 'álbum lendário'),
    h('div', { class: 'lg-cont' }, h('b', {}, `${tot}`), h('small', {}, `/${n}`), prog));
  const rodape = h('footer', { class: 'lg-rodape' }, gemas,
    completo ? h('p', { class: 'lg-ok' }, 'coleção completa. você é lenda.') : h('button', { type: 'button', class: 'lg-loja', onclick: () => onLoja && onLoja() }, 'ver o combo na Lojinha'));

  const raiz = h('div', { class: `lg${completo ? ' lg-completo' : ''}${reduz ? ' lg-reduz' : ''}`, style: `--tom:${TONS[0]}` }, nevoa, h('div', { class: 'lg-raios', 'aria-hidden': 'true' }), anel, poeira, h('div', { class: 'lg-grao', 'aria-hidden': 'true' }), h('div', { class: 'lg-cena' }, topo, trilho, rodape), h('div', { class: 'lg-vinheta', 'aria-hidden': 'true' }));

  function marca() {
    const w = trilho.clientWidth || 1, c = Math.round(trilho.scrollLeft / (slides[0].offsetWidth || w));
    const i = Math.max(0, Math.min(n - 1, c)); if (i !== ativo || !raiz.dataset.pronto) { ativo = i; raiz.dataset.pronto = '1'; raiz.style.setProperty('--tom', TONS[i % TONS.length]); }
    slides.forEach((s, k) => s.classList.toggle('ativo', k === ativo)); [...gemas.children].forEach((g, k) => { g.classList.toggle('atual', k === ativo); g.setAttribute('aria-selected', k === ativo ? 'true' : 'false'); });
  }
  function ir(i) { const s = slides[i]; if (s) trilho.scrollTo({ left: s.offsetLeft - (trilho.clientWidth - s.offsetWidth) / 2, behavior: reduz ? 'auto' : 'smooth' }); }
  let tick = 0; trilho.addEventListener('scroll', () => { cancelAnimationFrame(tick); tick = requestAnimationFrame(marca); }, { passive: true });
  trilho.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') ir(Math.min(n - 1, ativo + 1)); if (e.key === 'ArrowLeft') ir(Math.max(0, ativo - 1)); });

  /* poeira de ouro */
  const pc = poeira.getContext('2d'); let W = 0, H = 0;
  const pts = Array.from({ length: 56 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.7 + .4, v: Math.random() * .00006 + .00002, f: Math.random() * 6 }));
  function dim() { const r = poeira.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = poeira.width = Math.max(1, r.width * d); H = poeira.height = Math.max(1, r.height * d); }
  const faiscas = [];
  function rajada(el) { const r = el.getBoundingClientRect(), b = poeira.getBoundingClientRect(), d = W / (b.width || 1); const cx = (r.left + r.width / 2 - b.left) * d, cy = (r.top + r.height / 2 - b.top) * d; for (let k = 0; k < 34; k++) { const a = Math.random() * 6.283, v = (Math.random() * 3.2 + 1.2) * d; faiscas.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, l: 1, r: (Math.random() * 2 + 1) * d }); } }
  function quadro(t) {
    if (fim) return; if (!W) dim(); pc.clearRect(0, 0, W, H);
    for (const p of pts) { p.y -= p.v * 16; p.x += Math.sin(t / 2400 + p.f) * .00022; if (p.y < 0) p.y = 1; pc.fillStyle = `rgba(255,214,140,${.16 + .3 * Math.sin(t / 900 + p.f) ** 2})`; pc.beginPath(); pc.arc(p.x * W, p.y * H, p.r * (W / 400), 0, 7); pc.fill(); }
    for (let k = faiscas.length - 1; k >= 0; k--) { const f = faiscas[k]; f.x += f.vx; f.y += f.vy; f.vy += .05; f.l -= .018; if (f.l <= 0) { faiscas.splice(k, 1); continue; } pc.fillStyle = `rgba(255,226,150,${f.l})`; pc.beginPath(); pc.arc(f.x, f.y, f.r * f.l, 0, 7); pc.fill(); }
    raf = reduz ? 0 : requestAnimationFrame(quadro);
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { W = 0; if (reduz) quadro(0); }) : null; if (ro) ro.observe(poeira);
  raf = requestAnimationFrame((t) => { quadro(t); marca(); });
  setTimeout(() => { marca(); const p = inicio || (tem(lista[0]) ? 0 : Math.max(0, lista.findIndex((c) => tem(c)))); if (p > 0) ir(p); }, 60);

  raiz.cleanup = () => { fim = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); };
  return raiz;
}

/** Inclina a carta seguindo o dedo/mouse e move o brilho holográfico (--mx/--my); sozinha balança de leve quando ninguém toca. */
function inclina(carta, foil, reduz) {
  if (reduz) return;
  const set = (x, y) => { carta.style.setProperty('--rx', `${((0.5 - y) * 16).toFixed(2)}deg`); carta.style.setProperty('--ry', `${((x - 0.5) * 18).toFixed(2)}deg`); foil.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); foil.style.setProperty('--my', `${(y * 100).toFixed(1)}%`); };
  const mov = (e) => { const r = carta.getBoundingClientRect(); set(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))); carta.classList.add('lg-toque'); };
  const solta = () => { carta.classList.remove('lg-toque'); carta.style.removeProperty('--rx'); carta.style.removeProperty('--ry'); foil.style.removeProperty('--mx'); foil.style.removeProperty('--my'); };
  carta.addEventListener('pointermove', mov); carta.addEventListener('pointerdown', mov); carta.addEventListener('pointerleave', solta); carta.addEventListener('pointerup', solta); carta.addEventListener('pointercancel', solta);
}


/* ================= O ÁLBUM DE COLAR: espaços numerados + bandeja; a carta voa da bandeja e é colada no espaço dela ================= */
const CAD_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>';
let AC = null;
function somCola() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const n = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(140, n); o.frequency.exponentialRampToValueAtTime(48, n + .22); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.4, n + .01); g.gain.exponentialRampToValueAtTime(.0001, n + .3); o.connect(g).connect(AC.destination); o.start(n); o.stop(n + .35); [1318, 1760, 2637].forEach((f, i) => { const b = AC.createOscillator(), k = AC.createGain(); b.type = 'triangle'; b.frequency.value = f; k.gain.setValueAtTime(0, n + .12 + i * .07); k.gain.linearRampToValueAtTime(.05, n + .13 + i * .07); k.gain.exponentialRampToValueAtTime(.0001, n + .9 + i * .07); b.connect(k).connect(AC.destination); b.start(n + .12 + i * .07); b.stop(n + 1.1 + i * .07); }); } catch { /* sem áudio: segue sem som */ } }

/**
 * Tela cheia do álbum. `tem(c)`: a pessoa tem a lendária; `colada(c)`: já está colada; `onColar(codigo)`: grava (quem chama salva o estado);
 * `onVoltar()`: fecha; `onLoja()`: abre a Lojinha. O estado interno acompanha o que `colada` responde depois de cada colagem.
 */
export function albumLendario({ lista, tem, colada, onColar, onVoltar, onLoja, auto = false, reduzMovimento = false }) {
  garanteCss();
  const n = lista.length; const reduz = reduzMovimento || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const local = new Set(lista.filter((c) => colada(c)).map((c) => c.codigo)); // o que já está colado (cresce a cada colagem)
  let ocupado = false; let fim = false; let raf = 0; let visor = null;
  const anel = h('div', { class: 'lg-anel', 'aria-hidden': 'true' }); anel.innerHTML = ANEL;
  const poeira = h('canvas', { class: 'lg-poeira', 'aria-hidden': 'true' });
  const cont = h('b', {}), prog = h('div', { class: 'lg-prog' }), tit = h('h1', { class: 'lg-tit' }, 'álbum lendário');
  const topo = h('header', { class: 'lg-topo' }, h('button', { type: 'button', class: 'lg-voltar', 'aria-label': 'voltar', onclick: () => fechar() }, '‹'), h('p', { class: 'lg-sobre' }, 'coleção exclusiva'), tit, h('div', { class: 'lg-cont' }, cont, h('small', {}, `/${n} coladas`), prog));
  const grade = h('div', { class: 'al-grade' });
  const livro = h('div', { class: 'al-livro' }, h('p', { class: 'al-pg' }, 'página I · cartas lendárias'), grade);
  const slots = lista.map((c, i) => {
    const vz = h('div', { class: 'al-vazio' }, (() => { const d = h('span', { 'aria-hidden': 'true' }); d.innerHTML = CAD_SVG; return d; })(), h('small', {}, `Nº ${String(i + 1).padStart(2, '0')}`));
    const s = h('button', { type: 'button', class: 'al-slot', 'aria-label': `espaço ${i + 1}` }, h('img', { src: c.img, alt: '', draggable: 'false' }), vz, h('i', { class: 'al-brilho', 'aria-hidden': 'true' }), h('div', { class: 'al-cantos', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i')));
    s.addEventListener('click', () => { if (local.has(c.codigo)) abreVisor(i); });
    grade.append(s); return s;
  });
  const bandeja = h('div', { class: 'al-bandeja' });
  const rodape = h('div', { class: 'al-rodape' });
  const raiz = h('div', { class: `lg al-tela${reduz ? ' lg-reduz' : ''}`, style: `--tom:${TONS[0]}`, role: 'dialog', 'aria-label': 'álbum lendário' },
    h('div', { class: 'lg-nevoa', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('div', { class: 'lg-raios', 'aria-hidden': 'true' }), anel, poeira, h('div', { class: 'lg-grao', 'aria-hidden': 'true' }),
    h('div', { class: 'al-cena' }, topo, livro, bandeja), h('div', { class: 'lg-vinheta', 'aria-hidden': 'true' }));

  function marca() {
    const t = local.size; cont.textContent = String(t);
    prog.replaceChildren(...lista.map((c) => h('i', { class: local.has(c.codigo) ? 'on' : '' })));
    slots.forEach((s, i) => { const on = local.has(lista[i].codigo); s.classList.toggle('on', on); s.setAttribute('aria-label', on ? `${lista[i].nome}, colada. toque pra ver` : `espaço ${i + 1}, vazio`); });
    raiz.classList.toggle('lg-completo', t === n);
    if (t === n && !tit.querySelector('.lg-coroa')) { const d = h('span', { class: 'lg-coroa', 'aria-hidden': 'true' }); d.innerHTML = ICO_COROA; tit.prepend(d); }
  }
  const fila = () => lista.filter((c) => tem(c) && !local.has(c.codigo));
  function bandejaDesenha() {
    const f = fila(); bandeja.replaceChildren(); slots.forEach((s) => s.classList.remove('alvo'));
    if (!f.length) {
      bandeja.append(h('p', { class: 'al-vazia' }, local.size === n ? 'coleção completa. você é lenda.' : 'nada pra colar agora. o combo da Lojinha libera as outras.'));
      if (local.size < n && onLoja) bandeja.append(h('button', { type: 'button', class: 'lg-loja', onclick: () => { fechar(); onLoja(); } }, 'ver o combo na Lojinha'));
      return;
    }
    const pilha = h('div', { class: 'al-pilha' });
    f.slice(0, 3).reverse().forEach((c, k, a) => { const pos = a.length - 1 - k; const b = h('button', { type: 'button', class: `al-carta${pos === 1 ? ' atras' : pos === 2 ? ' atras2' : ''}`, 'aria-label': `colar ${c.nome}` }, h('img', { src: c.img, alt: '', draggable: 'false' })); if (pos === 0) b.addEventListener('click', () => cola(c, b)); pilha.append(b); });
    const c0 = f[0];
    bandeja.append(pilha, h('div', { class: 'al-txt' }, h('small', {}, `nova no seu baú · ${f.length}`), h('b', {}, c0.nome), h('span', {}, 'toque na carta pra colar no espaço dela'),
      h('button', { type: 'button', class: 'al-colar', onclick: () => cola(c0, pilha.querySelector('.al-carta:last-child')) }, 'colar no álbum')));
    slots[lista.indexOf(c0)].classList.add('alvo');
  }
  function cola(c, btn) {
    if (ocupado || fim) return; ocupado = true;
    const i = lista.indexOf(c), slot = slots[i], de = btn.getBoundingClientRect(), para = slot.getBoundingClientRect();
    raiz.style.setProperty('--tom', TONS[i % TONS.length]); slot.classList.remove('alvo'); btn.style.visibility = 'hidden';
    const fim1 = () => {
      local.add(c.codigo); onColar(c.codigo); marca(); somCola(); try { if (navigator.vibrate) navigator.vibrate(20); } catch { /* sem vibração */ }
      if (reduz) { ocupado = false; bandejaDesenha(); return; }
      slot.classList.add('cola'); const cx = para.left + para.width / 2, cy = para.top + para.height / 2;
      const o = h('div', { class: 'al-onda', style: `left:${cx}px;top:${cy}px;width:${para.width}px;height:${para.width}px` }); document.body.append(o); setTimeout(() => o.remove(), 900);
      const f = h('div', { class: 'al-flash', style: `--fx:${cx}px;--fy:${cy}px` }); document.body.append(f); setTimeout(() => f.remove(), 700);
      livro.classList.remove('tremor'); void livro.offsetWidth; livro.classList.add('tremor'); rajada(cx, cy);
      setTimeout(() => { slot.classList.remove('cola'); ocupado = false; bandejaDesenha(); }, 650);
    };
    if (reduz || !btn.animate) { fim1(); return; }
    const v = h('div', { class: 'al-voa' }, h('img', { src: c.img, alt: '' })); Object.assign(v.style, { left: `${para.left}px`, top: `${para.top}px`, width: `${para.width}px`, height: `${para.height}px` }); document.body.append(v);
    const sx = de.width / para.width, dx = de.left - para.left, dy = de.top - para.top, mx = dx * .35, my = dy * .35 - 70;
    const a = v.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sx}) rotate(-4deg)`, offset: 0 }, { transform: `translate(${mx}px,${my}px) scale(${((sx + 1.45) / 2 * 1.1).toFixed(3)}) rotate(-8deg)`, offset: .38 }, { transform: 'translate(0,-14px) scale(1.22) rotate(2deg)', offset: .72 }, { transform: 'translate(0,0) scale(1) rotate(0)', offset: 1 }], { duration: 1050, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards' });
    a.onfinish = () => { v.remove(); fim1(); }; a.oncancel = () => { v.remove(); fim1(); };
  }
  function abreVisor(i) { if (visor) return; visor = visorLendario({ lista, tem: (c) => local.has(c.codigo), inicio: i, onVoltar: () => { visor.cleanup(); visor.remove(); visor = null; }, onLoja: null, reduzMovimento: reduz }); document.body.append(visor); }
  function fechar() { fim = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (visor) { visor.cleanup(); visor.remove(); visor = null; } raiz.remove(); if (onVoltar) onVoltar(); }

  /* poeira de ouro + faíscas da colagem */
  const pc = poeira.getContext('2d'); let W = 0; let H = 0; let dd = 1;
  const pts = Array.from({ length: 56 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.7 + .4, v: Math.random() * .00006 + .00002, f: Math.random() * 6 })); const fa = [];
  const dim = () => { const r = poeira.getBoundingClientRect(); dd = Math.min(devicePixelRatio || 1, 2); W = poeira.width = Math.max(1, r.width * dd); H = poeira.height = Math.max(1, r.height * dd); };
  function rajada(cx, cy) { for (let k = 0; k < 46; k++) { const a = Math.random() * 6.283, v = (Math.random() * 3.6 + 1.2) * dd; fa.push({ x: cx * dd, y: cy * dd, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, l: 1, r: (Math.random() * 2.2 + 1) * dd }); } }
  function quadro(t) {
    if (fim) return; if (!W) dim(); pc.clearRect(0, 0, W, H);
    for (const p of pts) { p.y -= p.v * 16; p.x += Math.sin(t / 2400 + p.f) * .00022; if (p.y < 0) p.y = 1; pc.fillStyle = `rgba(255,214,140,${.16 + .3 * Math.sin(t / 900 + p.f) ** 2})`; pc.beginPath(); pc.arc(p.x * W, p.y * H, p.r * (W / 400), 0, 7); pc.fill(); }
    for (let k = fa.length - 1; k >= 0; k--) { const f = fa[k]; f.x += f.vx; f.y += f.vy; f.vy += .05; f.l -= .017; if (f.l <= 0) { fa.splice(k, 1); continue; } pc.fillStyle = `rgba(255,226,150,${f.l})`; pc.beginPath(); pc.arc(f.x, f.y, f.r * f.l, 0, 7); pc.fill(); }
    raf = reduz ? 0 : requestAnimationFrame(quadro);
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { W = 0; if (reduz) quadro(0); }) : null; if (ro) ro.observe(poeira);
  raiz.cleanup = () => { fim = true; cancelAnimationFrame(raf); if (ro) ro.disconnect(); };
  raf = requestAnimationFrame(quadro); marca(); bandejaDesenha();
  /* `auto`: as cartas do baú são coladas sozinhas, uma atrás da outra, sem precisar tocar */
  if (auto) { raiz.classList.add('al-auto'); const passo = () => { if (fim) return; const f = fila(); if (!f.length) return; const b = bandeja.querySelector('.al-carta:last-child'); if (!ocupado && b) cola(f[0], b); setTimeout(passo, 450); }; setTimeout(passo, 1100); }
  return raiz;
}


/* ================= A FESTA DA LENDÁRIA: carta fechada sobe, toque revela (giro 3D, luz, faíscas), uma por vez ================= */
const COSTA = '<svg viewBox="0 0 200 270" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="fo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".4" stop-color="#e2a93a"/><stop offset="1" stop-color="#8a5c14"/></linearGradient><radialGradient id="fb" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#1b2468"/><stop offset="1" stop-color="#05081e"/></radialGradient></defs><rect x="3" y="3" width="194" height="264" rx="14" fill="url(#fb)" stroke="url(#fo)" stroke-width="4"/><rect x="14" y="14" width="172" height="242" rx="9" fill="none" stroke="url(#fo)" stroke-width="1.3" opacity=".7"/><g stroke="url(#fo)" fill="none" stroke-width="1.4" opacity=".75"><circle cx="100" cy="135" r="52"/><circle cx="100" cy="135" r="40" stroke-dasharray="2 5"/><path d="M100 83L145 161H55z"/><path d="M100 187L55 109H145z"/></g><path d="M112 96L84 140h19l-9 34 32-46h-20z" fill="url(#fo)"/><text x="100" y="40" text-anchor="middle" font-family="Bodoni Moda,Georgia,serif" font-size="13" letter-spacing="5" fill="#e9c46a">BEATERISTA</text><text x="100" y="244" text-anchor="middle" font-family="Hanken Grotesk,sans-serif" font-size="10" letter-spacing="7" fill="#e9c46a">LENDÁRIA</text></svg>';

/**
 * `cartas`: as lendárias que vão ser reveladas (na ordem). `onFim()`: quando a pessoa termina ou pula.
 * Uma carta por vez: toque pra revelar, toque pra seguir. Termina com o botão "colar no álbum".
 */
export function festaLendaria({ cartas, onFim, reduzMovimento = false }) {
  garanteCss();
  const reduz = reduzMovimento || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let i = 0; let revelada = false; let fim = false; let raf = 0; const faiscas = [];
  const anel = h('div', { class: 'lg-anel', 'aria-hidden': 'true' }); anel.innerHTML = ANEL;
  const poeira = h('canvas', { class: 'lg-poeira', 'aria-hidden': 'true' });
  const palco = h('div', { class: 'ft-palco' });
  const raiz = h('div', { class: `lg ft${reduz ? ' lg-reduz' : ''}`, style: `--tom:${TONS[0]}`, role: 'dialog', 'aria-label': 'uma carta lendária chegou' },
    h('div', { class: 'lg-nevoa', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('div', { class: 'ft-raios', 'aria-hidden': 'true' }), anel, poeira, h('div', { class: 'lg-grao', 'aria-hidden': 'true' }),
    h('div', { class: 'ft-cena' }, palco), h('div', { class: 'lg-vinheta', 'aria-hidden': 'true' }));
  const pc = poeira.getContext('2d'); let W = 0; let H = 0; let dd = 1;
  const dim = () => { const r = poeira.getBoundingClientRect(); dd = Math.min(devicePixelRatio || 1, 2); W = poeira.width = Math.max(1, r.width * dd); H = poeira.height = Math.max(1, r.height * dd); };
  const pts = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + .4, v: Math.random() * .00007 + .00002, f: Math.random() * 6 }));
  function chuva(cx, cy, k = 90) { for (let q = 0; q < k; q++) { const a = Math.random() * 6.283, v = (Math.random() * 5 + 1.5) * dd; faiscas.push({ x: cx * dd, y: cy * dd, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5 * dd, l: 1, r: (Math.random() * 2.6 + 1) * dd }); } }
  function quadro(t) {
    if (fim) return; if (!W) dim(); pc.clearRect(0, 0, W, H);
    for (const p of pts) { p.y -= p.v * 16; p.x += Math.sin(t / 2400 + p.f) * .0002; if (p.y < 0) p.y = 1; pc.fillStyle = `rgba(255,214,140,${.16 + .32 * Math.sin(t / 900 + p.f) ** 2})`; pc.beginPath(); pc.arc(p.x * W, p.y * H, p.r * (W / 400), 0, 7); pc.fill(); }
    for (let k = faiscas.length - 1; k >= 0; k--) { const f = faiscas[k]; f.x += f.vx; f.y += f.vy; f.vy += .07 * dd; f.l -= .014; if (f.l <= 0) { faiscas.splice(k, 1); continue; } pc.fillStyle = `rgba(255,226,150,${f.l})`; pc.beginPath(); pc.arc(f.x, f.y, f.r * f.l, 0, 7); pc.fill(); }
    raf = reduz ? 0 : requestAnimationFrame(quadro);
  }
  function termina() { if (fim) return; fim = true; cancelAnimationFrame(raf); raiz.classList.add('ft-sai'); setTimeout(() => { raiz.remove(); }, reduz ? 0 : 450); if (onFim) onFim(); }
  function mostra() {
    const c = cartas[i], total = cartas.length; revelada = false; raiz.style.setProperty('--tom', TONS[(parseInt(String(c.codigo).slice(1), 10) - 1) % TONS.length] || TONS[0]);
    const costa = h('div', { class: 'ft-face ft-costa' }); costa.innerHTML = COSTA;
    const frente = h('div', { class: 'ft-face ft-frente' }, h('img', { src: c.img, alt: c.nome, draggable: 'false' }), h('i', { class: 'lg-foil', 'aria-hidden': 'true' }));
    const carta = h('button', { type: 'button', class: 'ft-carta', 'aria-label': `carta lendária ${i + 1} de ${total}, toque pra revelar` }, h('div', { class: 'ft-giro' }, costa, frente));
    const sobre = h('p', { class: 'lg-sobre ft-sobre' }, i === 0 ? 'uma lenda chegou' : 'mais uma lenda');
    const nome = h('div', { class: 'ft-nome' }, h('small', {}, `lendária ${i + 1} de ${total}`), h('b', {}, c.nome));
    const dica = h('p', { class: 'ft-dica' }, 'toque pra revelar');
    const pular = total > 1 ? h('button', { type: 'button', class: 'ft-pular', onclick: termina }, 'pular') : null;
    palco.replaceChildren(sobre, h('div', { class: 'ft-luz', 'aria-hidden': 'true' }), carta, nome, dica, pular);
    palco.classList.remove('ft-entra'); void palco.offsetWidth; palco.classList.add('ft-entra');
    carta.addEventListener('click', () => {
      if (!revelada) {
        revelada = true; carta.classList.add('revelada'); raiz.classList.add('ft-luzmax'); sobre.textContent = 'lendária'; dica.textContent = i + 1 < total ? 'toque pra próxima' : 'toque pra continuar'; carta.setAttribute('aria-label', `${c.nome}, lendária`);
        const r = carta.getBoundingClientRect(), b = poeira.getBoundingClientRect(); chuva(r.left + r.width / 2 - b.left, r.top + r.height / 2 - b.top);
        const o = h('div', { class: 'al-onda', style: `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${r.width}px;height:${r.width}px` }); document.body.append(o); setTimeout(() => o.remove(), 900);
        try { if (navigator.vibrate) navigator.vibrate([18, 40, 30]); } catch { /* sem vibração */ } somCola();
        return;
      }
      raiz.classList.remove('ft-luzmax');
      if (i + 1 < total) { i += 1; mostra(); } else fechaComBotao();
    });
  }
  function fechaComBotao() {
    palco.replaceChildren(h('p', { class: 'lg-sobre ft-sobre' }, 'coleção exclusiva'), h('h2', { class: 'lg-tit ft-tit' }, cartas.length > 1 ? `${cartas.length} lendárias suas` : 'lendária sua'),
      h('div', { class: 'ft-leque' }, ...cartas.slice(0, 6).map((c, k) => h('img', { src: c.img, alt: '', draggable: 'false', style: `--k:${k};--n:${Math.min(cartas.length, 6)}` }))),
      h('p', { class: 'ft-dica' }, 'agora é só colar cada uma no seu espaço'), h('button', { type: 'button', class: 'lg-loja ft-colar', onclick: termina }, 'colar no álbum'));
    palco.classList.remove('ft-entra'); void palco.offsetWidth; palco.classList.add('ft-entra'); chuva(poeira.getBoundingClientRect().width / 2, poeira.getBoundingClientRect().height * .4, 60);
  }
  raiz.cleanup = () => { fim = true; cancelAnimationFrame(raf); };
  raf = requestAnimationFrame(quadro); mostra();
  return raiz;
}
