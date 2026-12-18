// Recado do Robôterista Paul (18/dez/2026, pedido da Bea): só para 2 códigos (o aluno Felipe e a Bea, que vê a prévia).
// Ao entrar: cartão "assunto sério" → toque → pergaminho → 7 adesivos de resposta, um de cada vez (1/7 … 7/7) → salvar / compartilhar / guardar no baú.
// Os códigos ficam só como hash (SHA-256 do código maiúsculo, sem traços), igual à coleção Nagano × Tagima: a lista não aparece no código-fonte.
import { h } from './util.js';
import * as CODE from './codigo.js';

/* Felipe e Bea veem o recado ao entrar (a Bea aprovou em 18/dez/2026). Para desligar o dele, troque para false. */
const LIGADO_ALUNO = true;
// o pergaminho fala de "hoje até as 18:00": o aluno só vê neste dia (Bea sempre vê).
const DIA_ALUNO = '2026-12-18';
const hojeStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const HASH_ALUNO = 'fbb5855b3c3828d79400171f0953803d9f72edcd3186701f6acfb46556812ebc';
const HASH_BEA = '5a0ce61d1f29a271eb7916f64f17674cd758d45e3325e42c81ccbe925724e315';
const IMG = 'assets/recado-felipe/';
const ADESIVOS = [['s1-combinado.webp', 'Combinado!'], ['s2-obrigada.webp', 'Obrigada!'], ['s3-ufa.webp', 'Ufaaaaa!'], ['s4-entendido.webp', 'Entendido!'], ['s5-pode-deixar.webp', 'Pode deixar!'], ['s6-farei-isso.webp', 'Farei isso!'], ['s7-ok.webp', 'OK!']];
const norm = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
const sha = async (c) => { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(norm(c))); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); };
const kVisto = (c) => `beaterista-recado-felipe:${norm(c)}`; const kBau = (c) => `beaterista-bau-recados:${norm(c)}`;
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
export const guardadoNoBau = (c) => lsGet(kBau(c)) === '1';

/** 'aluno' | 'bea' | '' conforme o código salvo neste aparelho. */
export async function quem(code = CODE.saved()) {
  try { if (!code || !(crypto && crypto.subtle)) return ''; const s = await sha(code); return s === HASH_ALUNO && LIGADO_ALUNO ? 'aluno' : s === HASH_BEA ? 'bea' : ''; } catch { return ''; }
}
let cssOk = false; const carregaCss = () => { if (cssOk) return; cssOk = true; document.head.append(h('link', { rel: 'stylesheet', href: 'css/recado-felipe.css' })); };
const blobPng = async () => { const r = await fetch(`${IMG}pergaminho.webp`); const bm = await createImageBitmap(await r.blob()); const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; c.getContext('2d').drawImage(bm, 0, 0); return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('png'))), 'image/png')); };

const ICO = {
  baixar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v11"/><path d="M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 19.5h15"/></svg>',
  enviar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5"/><path d="M7.5 8 12 3.5 16.5 8"/><path d="M5 12.5v6a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-6"/></svg>',
  bau: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11V8.5A4.5 4.5 0 0 1 8.5 4h7A4.5 4.5 0 0 1 20 8.5V11"/><rect x="3" y="11" width="18" height="9" rx="1.8"/><path d="M12 11v9"/><rect x="10.3" y="13.6" width="3.4" height="3" rx=".8"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7"/></svg>',
  seta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5.5 15.5 12 9 18.5"/></svg>',
};
const svgEl = (k, cls) => { const s = h('span', { class: `rf-ico ${cls || ''}`, 'aria-hidden': 'true' }); s.innerHTML = ICO[k]; return s; };
/* anel arcano que gira atrás do cartão: círculos finos, 72 marcas, losangos e notas */
const ANEL = (() => { let t = ''; for (let i = 0; i < 72; i++) { const a = (i * 5 * Math.PI) / 180, r1 = i % 6 === 0 ? 452 : 462, r2 = 474; t += `<line x1="${(500 + Math.cos(a) * r1).toFixed(1)}" y1="${(500 + Math.sin(a) * r1).toFixed(1)}" x2="${(500 + Math.cos(a) * r2).toFixed(1)}" y2="${(500 + Math.sin(a) * r2).toFixed(1)}"/>`; }
  for (let i = 0; i < 12; i++) { const a = (i * 30 * Math.PI) / 180, x = 500 + Math.cos(a) * 400, y = 500 + Math.sin(a) * 400; t += `<path d="M${x.toFixed(1)} ${(y - 11).toFixed(1)}l8 11-8 11-8-11z" transform="rotate(${i * 30 + 90} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }
  return `<svg viewBox="0 0 1000 1000" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="500" cy="500" r="478"/><circle cx="500" cy="500" r="446"/><circle cx="500" cy="500" r="372" stroke-dasharray="3 9"/><circle cx="500" cy="500" r="330"/>${t}</svg>`; })();
const RUN = '<svg viewBox="0 0 1000 1000" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><circle cx="500" cy="500" r="296" stroke-dasharray="1 7"/><path d="M500 220 780 500 500 780 220 500Z"/><path d="M500 262 738 500 500 738 262 500Z" opacity=".55"/></svg>';

/** Poeira dourada + explosão de brilho: um canvas leve que para sozinho quando o recado fecha. */
function poeira(fundo) {
  const cv = h('canvas', { class: 'rf-poeira', 'aria-hidden': 'true' }); fundo.prepend(cv); const g = cv.getContext('2d'); if (!g) return { burst() {} };
  const reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; const dpr = Math.min(2, window.devicePixelRatio || 1);
  let W = 0, H = 0; const P = []; const ajusta = () => { W = fundo.clientWidth; H = fundo.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  ajusta(); window.addEventListener('resize', ajusta);
  const nova = (y) => ({ x: Math.random() * W, y: y == null ? Math.random() * H : y, r: 0.5 + Math.random() * 1.7, v: 0.12 + Math.random() * 0.4, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.6, vida: 1, tipo: 0 });
  for (let i = 0; i < (reduz ? 0 : 54); i++) P.push(nova());
  let raf = 0; const quadro = (t) => { if (!fundo.isConnected) { window.removeEventListener('resize', ajusta); return; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i];
      if (p.tipo === 1) { p.x += p.vx; p.y += p.vy; p.vy += 0.045; p.vida -= 0.018; if (p.vida <= 0) { P.splice(i, 1); continue; } g.fillStyle = `rgba(255,214,120,${Math.max(0, p.vida).toFixed(2)})`; g.beginPath(); g.arc(p.x, p.y, p.r * p.vida + 0.4, 0, 6.28); g.fill(); continue; }
      p.y -= p.v; p.x += Math.sin(t / 1800 + p.ph) * 0.18; if (p.y < -6) { P[i] = nova(H + 6); continue; }
      const a = 0.16 + 0.34 * (0.5 + 0.5 * Math.sin(t / 700 * p.sp + p.ph)); g.fillStyle = `rgba(255,208,130,${a.toFixed(2)})`; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.28); g.fill(); }
    raf = requestAnimationFrame(quadro); };
  raf = requestAnimationFrame(quadro);
  return { burst(x, y, n = 34) { if (reduz) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 1.4 + Math.random() * 4.2; P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.6, r: 1 + Math.random() * 2.2, vida: 1, tipo: 1 }); } }, parar() { cancelAnimationFrame(raf); } };
}

export function abrir({ code = CODE.saved(), aoFechar } = {}) {
  carregaCss();
  lsSet(kVisto(code), '1'); lsSet(kBau(code), '1'); // pedido da Bea (18/dez): aparece UMA vez só; abriu, já fica guardado no baú (Perfil) mesmo se fechar sem terminar
  const fundo = h('div', { class: 'rf-fundo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'recado do Robôterista Paul' });
  const cena = h('div', { class: 'rf-cena' }); const nevoa = h('div', { class: 'rf-nevoa', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const raios = h('div', { class: 'rf-raios', 'aria-hidden': 'true' }); const grao = h('div', { class: 'rf-grao', 'aria-hidden': 'true' }); const vinheta = h('div', { class: 'rf-vinheta', 'aria-hidden': 'true' });
  const anel = h('div', { class: 'rf-anel', 'aria-hidden': 'true' }); anel.innerHTML = `<div class="rf-anel-a">${ANEL}</div><div class="rf-anel-b">${RUN}</div>`;
  fundo.append(nevoa, raios, anel, grao, vinheta, cena); document.body.append(fundo); document.documentElement.classList.add('rf-aberto');
  const fx = poeira(fundo);
  let passo = 0; // 0 cartão · 1 pergaminho · 2..8 adesivos · 9 fim
  const fecha = (completo) => { try { fx.parar(); } catch { /* ok */ } fundo.remove(); document.documentElement.classList.remove('rf-aberto'); aoFechar && aoFechar(completo); };
  const msg = h('p', { class: 'rf-msg', role: 'status', 'aria-live': 'polite' });
  const feito = async (fn, ok) => { try { await fn(); msg.textContent = ok; } catch (e) { if (e && e.name === 'AbortError') return; msg.textContent = 'não consegui agora. tente de novo.'; } };
  const salvar = () => feito(async () => { const b = await blobPng(); const u = URL.createObjectURL(b); const a = h('a', { href: u, download: 'recado-do-paul.png' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }, 'imagem salva. se não abrir, procure em Arquivos ou Downloads.');
  const compartilhar = () => feito(async () => { const b = await blobPng(); const f = new File([b], 'recado-do-paul.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'recado do Robôterista Paul' }); else if (navigator.share) await navigator.share({ title: 'recado do Robôterista Paul', text: 'olha o recado que eu recebi do Robôterista Paul!', url: 'https://jogos.beaterista.com.br/' }); else throw new Error('sem compartilhar'); }, 'enviado.');
  const bau = () => { lsSet(kBau(code), '1'); msg.textContent = 'guardado no baú. ele fica no seu Perfil.'; try { const b = cena.querySelector('[data-bau]'); b.disabled = true; b.classList.add('guardado'); b.querySelector('.rf-rot').textContent = 'guardado no baú'; b.querySelector('.rf-ico').innerHTML = ICO.ok; } catch { /* ok */ } };
  const centro = () => { const r = cena.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.42]; };
  const prox = (n) => { fundo.classList.add('rf-troca'); setTimeout(() => { passo = n; desenha(); fundo.classList.remove('rf-troca'); }, 220); };
  const botao = (ico, rot, fn, extra = {}) => h('button', { type: 'button', class: 'rf-acao', onclick: fn, ...extra }, svgEl(ico), h('span', { class: 'rf-rot' }, rot), svgEl('seta', 'rf-ir'));
  const desenha = () => {
    msg.textContent = ''; cena.className = `rf-cena rf-p${passo <= 1 ? passo : passo <= 8 ? 'a' : 'f'}`;
    if (passo === 0) {
      cena.replaceChildren(h('p', { class: 'rf-sobre' }, 'uma mensagem chegou'),
        h('button', { type: 'button', class: 'rf-cartao', 'aria-label': 'abrir o recado do Paul', onclick: () => { const [x, y] = centro(); fx.burst(x, y, 46); prox(1); } },
          h('span', { class: 'rf-moldura' }, h('img', { src: `${IMG}card.webp`, alt: 'Hey Felipe Morbeck, assunto sério pra tratar com você! Clica aqui!', draggable: 'false' }))),
        h('p', { class: 'rf-dica' }, 'toque para revelar'));
    } else if (passo === 1) {
      cena.replaceChildren(h('button', { type: 'button', class: 'rf-perg', 'aria-label': 'ler o recado e continuar', onclick: () => prox(2) }, h('img', { src: `${IMG}pergaminho.webp`, alt: 'Recado do Robôterista Paul: a professora Bea ativou o seu "aparecer no ranking"', draggable: 'false' })),
        h('button', { type: 'button', class: 'rf-ouro', onclick: () => prox(2) }, h('span', {}, 'responder'), svgEl('seta')));
    } else if (passo <= 8) {
      const i = passo - 2, n = ADESIVOS.length; const [src, nome] = ADESIVOS[i]; const ultimo = i === n - 1; const C = 2 * Math.PI * 34;
      const anelP = h('div', { class: 'rf-cont', role: 'img', 'aria-label': `adesivo ${i + 1} de ${n}` }); anelP.innerHTML = `<svg viewBox="0 0 80 80" aria-hidden="true"><circle class="rf-c0" cx="40" cy="40" r="34"/><circle class="rf-c1" cx="40" cy="40" r="34" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - (i + 1) / n)).toFixed(1)}" transform="rotate(-90 40 40)"/></svg><b>${i + 1}<small>/${n}</small></b>`;
      cena.replaceChildren(anelP, h('div', { class: 'rf-palco' }, h('i', { class: 'rf-luz', 'aria-hidden': 'true' }),
        h('button', { type: 'button', class: 'rf-adesivo', 'aria-label': `${nome} - toque para ${ultimo ? 'terminar' : 'ver o próximo'}`, onclick: () => { const [x, y] = centro(); fx.burst(x, y, 26); prox(passo + 1); } }, h('img', { src: IMG + src, alt: nome, draggable: 'false' })), h('i', { class: 'rf-chao', 'aria-hidden': 'true' })),
        h('p', { class: 'rf-dica' }, ultimo ? 'toque para terminar' : 'toque para o próximo'));
      requestAnimationFrame(() => { const [x, y] = centro(); fx.burst(x, y, 18); });
    } else {
      cena.replaceChildren(h('p', { class: 'rf-sobre' }, 'recado completo'), h('h2', { class: 'rf-tit' }, 'guarde esse momento'),
        h('div', { class: 'rf-vitrine' }, h('i', { class: 'rf-luz', 'aria-hidden': 'true' }), h('img', { class: 'rf-mini', src: `${IMG}pergaminho.webp`, alt: 'recado do Robôterista Paul', draggable: 'false' })),
        h('div', { class: 'rf-acoes' }, botao('baixar', 'salvar imagem', salvar), botao('enviar', 'compartilhar imagem', compartilhar), botao('bau', 'guardar imagem no baú', bau, { 'data-bau': '1', disabled: guardadoNoBau(code) })), msg,
        h('button', { type: 'button', class: 'rf-ouro', onclick: () => fecha(true) }, h('span', {}, 'fechar')));
      if (guardadoNoBau(code)) { const b = cena.querySelector('[data-bau]'); b.classList.add('guardado'); b.querySelector('.rf-rot').textContent = 'guardado no baú'; b.querySelector('.rf-ico').innerHTML = ICO.ok; }
    }
  };
  desenha(); return { fecha };
}
const emTelaPrincipal = () => /^#\/?(jogos|inicio|estudos|tocar|album|lojinha|perfil|palco)?\/?$/.test(location.hash || '') && !document.querySelector('.sheet-back, .pf, .sf-fundo, .login, .al-entry, .rf-fundo');
/** Chamado depois de entrar. Aparece UMA vez só (Felipe e Bea): depois fica só no baú do Perfil. A Bea revê a prévia com ?recado no endereço. */
export async function iniciar() {
  const code = CODE.saved(); const q = await quem(code); if (!q) return;
  if (q === 'aluno' && hojeStr() !== DIA_ALUNO) return;
  const forca = q === 'bea' && /[?&]recado\b/.test(location.search + location.hash);
  if (!forca && lsGet(kVisto(code)) === '1') return;
  let tentou = 0; const tenta = () => { if (document.querySelector('.rf-fundo')) return; if (!emTelaPrincipal() && tentou++ < 10) { setTimeout(tenta, 4000); return; } abrir({ code }); };
  setTimeout(tenta, 2800);
}
/** Cartão no Perfil: reabre o recado guardado no baú. */
export async function cartaoBau() {
  const code = CODE.saved(); if (!code || !(await quem(code)) || !guardadoNoBau(code)) return null;
  return h('section', { class: 'card pad' }, h('b', {}, '🧰 meu baú de recados'), h('p', { class: 'muted' }, 'o recado do Robôterista Paul está guardado aqui.'), h('button', { type: 'button', class: 'btn', onclick: () => abrir({ code }) }, 'abrir o recado'));
}
