// "Tutorial do Play": apresentação guiada pelo Paul. Escurece a tela, destaca o elemento REAL de cada passo, balão com efeito de digitação,
// progresso, Voltar / Continuar / Pular. Não mexe em rota, login nem funcionalidade: só navega pelas telas que já existem (e pode ser pulado a qualquer hora).
import { h } from './util.js';
import { PASSOS } from './tutorial-textos.js';

const KEY = 'beaterista-tutorial-visto';
/** Se o css do tutorial não pegou (cópia velha guardada no aparelho): o tutorial NUNCA pode entrar no fluxo da página (tela branca com o Paul e a seta soltos).
 *  Aplica o layout mínimo direto nos elementos e baixa o css de novo; quando o css chega, tira o estilo direto. */
function garanteCss(el, p) {
  try {
    if (getComputedStyle(el).position === 'fixed') return;
    const base = new Map([[el, 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:9000'], [p.luz, 'position:fixed'], [p.seta, 'position:fixed;width:76px;height:auto;pointer-events:none;z-index:2'],
      [p.caixa, 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);width:min(560px,calc(100vw - 14px));display:flex;align-items:flex-end;gap:6px;z-index:3'],
      [p.pose, 'flex:0 0 auto;width:clamp(64px,18vw,130px);height:auto'], [p.bPula, 'position:fixed;right:14px;top:12px;z-index:4']]);
    base.forEach((css, n) => { n.style.cssText += `;${css}`; });
    if (document.getElementById('tut-css')) return;
    fetch(`css/tutorial.css?fresh=${Date.now()}`, { cache: 'reload' }).then((r) => (r.ok ? r.text() : '')).then((t) => {
      if (!t || document.getElementById('tut-css')) return;
      const st = document.createElement('style'); st.id = 'tut-css'; st.textContent = t.replace(/url\(\.\.\//g, 'url('); document.head.append(st);
      if (getComputedStyle(el).position === 'fixed') base.forEach((_, n) => { if (n !== p.luz && n !== p.seta) n.style.cssText = n.style.cssText.replace(/(position|left|top|right|bottom|z-index|transform|width|display|align-items|gap|flex|height|pointer-events):[^;]*;?/g, ''); });
    }).catch(() => {});
  } catch { /* sem css extra: segue */ }
}
export const jaViu = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };
const marcaVisto = () => { try { localStorage.setItem(KEY, '1'); } catch { /* sem armazenamento */ } };
const reduz = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let aberto = null;
export const aberta = () => !!aberto;
/** Abas que têm passos (o "?" do Paul só aparece nelas). */
export const abasComAjuda = (temInicio = true) => new Set(PASSOS.filter((p) => p.aba && p.aba !== 'perfil' && (temInicio || p.rota !== '#/inicio')).map((p) => p.aba));

async function achar(sel) {
  for (let t = 0; t < 12; t++) { for (const s of sel || []) { const e = document.querySelector(s); if (e && e.getBoundingClientRect().width > 0) return e; } await sleep(150); }
  return null;
}

/** Abre o tutorial. aba = null: apresentação inteira; aba = 'jogos' etc.: só os passos daquela aba. temInicio: a aba Início existe? */
export function abrir({ aba = null, temInicio = true, aoFechar = () => {} } = {}) {
  if (aberto) return;
  const passos = PASSOS.filter((p) => (aba ? p.aba === aba && !p.curto : !!p.curto) && (temInicio || p.rota !== '#/inicio'));
  if (!passos.length) return;
  const completo = !aba; const antes = document.activeElement; const hashAntes = location.hash;
  let i = 0; let digitando = 0; let vivo = true;
  const pose = h('img', { class: 'tut-paul', alt: '', draggable: 'false', src: 'assets/tutorial/paul-boas-vindas.webp' });
  const titulo = h('b', { class: 'tut-titulo' }); const icone = h('img', { class: 'tut-ic', alt: '', draggable: 'false', hidden: true }); const texto = h('p', { class: 'tut-fala', 'aria-hidden': 'true' }); const leitor = h('span', { class: 'tut-leitor', role: 'status', 'aria-live': 'polite' });
  const lista = h('ul', { class: 'tut-lista' }); const prog = h('div', { class: 'tut-prog', 'aria-hidden': 'true' }); const cont = h('small', { class: 'tut-cont' });
  const bVolta = h('button', { type: 'button', class: 'tut-b tut-volta', onclick: () => ir(i - 1) }, '‹ Voltar');
  const bVai = h('button', { type: 'button', class: 'tut-b tut-vai', onclick: () => (i >= passos.length - 1 ? fechar(true) : ir(i + 1)) }, 'Continuar ›');
  const bPula = h('button', { type: 'button', class: 'tut-pula', onclick: () => fechar(false) }, 'Pular tutorial');
  const balao = h('div', { class: 'tut-balao' }, h('div', { class: 'tut-topo' }, h('span', { class: 'tut-tt' }, icone, titulo), cont), texto, lista, leitor, h('div', { class: 'tut-bts' }, bVolta, bVai));
  const luz = h('div', { class: 'tut-luz', 'aria-hidden': 'true' }); const seta = h('img', { class: 'tut-seta', alt: '', draggable: 'false', src: 'assets/tutorial/seta-vermelha.webp', 'aria-hidden': 'true' });
  const caixa = h('div', { class: 'tut-caixa' }, pose, balao);
  const el = h('div', { id: 'tut', class: 'tut', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Tutorial do Play' }, luz, seta, caixa, bPula);
  document.body.append(el); document.body.classList.add('tut-aberto'); aberto = el;
  garanteCss(el, { luz, seta, caixa, pose, bPula }); /* estilo velho/faltando no aparelho: busca o css de novo (o tutorial nunca fica solto no meio da página) */ requestAnimationFrame(() => el.classList.add('on'));
  const pinta = (alvo) => {
    if (!alvo) { el.classList.add('sem-alvo'); luz.style.cssText = ''; seta.hidden = true; caixa.classList.remove('em-cima'); return; }
    el.classList.remove('sem-alvo'); const r = alvo.getBoundingClientRect(); const p = 8;
    luz.style.cssText = `left:${Math.max(0, r.left - p)}px;top:${Math.max(0, r.top - p)}px;width:${r.width + p * 2}px;height:${r.height + p * 2}px`;
    const meio = r.top + r.height / 2; const baixo = meio > innerHeight * 0.55; // alvo embaixo: o balão vai pra cima; alvo em cima: balão embaixo
    caixa.classList.toggle('em-cima', baixo); seta.hidden = false;
    seta.style.cssText = `left:${Math.min(innerWidth - 40, Math.max(40, r.left + r.width / 2))}px;top:${baixo ? r.top - 34 : r.bottom + 34}px;--rot:${baixo ? 90 : -90}deg`; // a setinha da Bea aponta pro elemento
  };
  let alvoAtual = null; const remede = () => pinta(alvoAtual);
  addEventListener('resize', remede); addEventListener('scroll', remede, true);
  function digita(s) {
    clearInterval(digitando); leitor.textContent = s; texto.textContent = '';
    if (reduz()) { texto.textContent = s; return; }
    let n = 0; digitando = setInterval(() => { n += 1; texto.textContent = s.slice(0, n); if (n >= s.length) clearInterval(digitando); }, 16);
  }
  balao.addEventListener('click', () => { clearInterval(digitando); texto.textContent = leitor.textContent; });
  async function ir(n) {
    if (!vivo) return; i = Math.max(0, Math.min(passos.length - 1, n)); const p = passos[i]; el.classList.add('troca');
    if (p.rota && location.hash.replace(/\?.*/, '') !== p.rota) { location.hash = p.rota; await sleep(650); }
    if (!vivo) return;
    pose.src = p.animado && !reduz() ? 'assets/tutorial/paul-guia.webp' : `assets/tutorial/paul-${p.pose}.webp`; /* Paul animado só na abertura e no fim; sem movimento se a pessoa pediu menos animação */ titulo.textContent = p.titulo; if (p.icone) { icone.src = p.icone.startsWith('tab:') ? `assets/tabs/${p.icone.slice(4)}.webp` : `assets/tutorial/ic-${p.icone}.webp`; icone.hidden = false; } else icone.hidden = true; cont.textContent = `${i + 1} de ${passos.length}`;
    prog.replaceChildren(...passos.map((_, k) => h('i', { class: k < i ? 'f' : k === i ? 'a' : '' })));
    lista.replaceChildren(...(p.itens || []).map(([ic, nome, desc]) => h('li', {}, h('img', { src: `assets/tabs/${ic}.webp`, alt: '', draggable: 'false' }), h('b', {}, nome), h('span', {}, desc)))); bVolta.hidden = i === 0; bVai.textContent = p.botao || 'Continuar ›'; bVai.classList.toggle('final', !!p.botao);
    alvoAtual = p.alvo ? await achar(p.alvo) : null; if (!vivo) return;
    if (alvoAtual && !alvoAtual.closest('.bottom-nav')) { try { alvoAtual.scrollIntoView({ block: 'center', behavior: reduz() ? 'auto' : 'smooth' }); } catch { /* ok */ } await sleep(reduz() ? 0 : 380); }
    pinta(alvoAtual); digita(p.fala); el.classList.remove('troca'); bVai.focus({ preventScroll: true });
  }
  balao.append(prog);
  function fechar(terminou) {
    if (!vivo) return; vivo = false; clearInterval(digitando); removeEventListener('resize', remede); removeEventListener('scroll', remede, true); document.removeEventListener('keydown', tecla, true);
    if (completo) marcaVisto();
    el.classList.remove('on'); setTimeout(() => { el.remove(); document.body.classList.remove('tut-aberto'); aberto = null; if (antes && antes.isConnected && antes.focus) { try { antes.focus({ preventScroll: true }); } catch { /* ok */ } } }, 260);
    if (completo && terminou) location.hash = temInicio ? '#/inicio' : '#/jogos'; else if (completo && hashAntes) location.hash = hashAntes;
    aoFechar();
  }
  const tecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); fechar(false); } else if (e.key === 'ArrowRight') { e.preventDefault(); bVai.click(); } else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); bVolta.click(); } };
  document.addEventListener('keydown', tecla, true);
  ir(0);
}

/** 1º acesso: abre sozinho (uma vez), esperando sumirem boas-vindas, folhas e avisos. Quem pular não vê de novo. */
export function primeiraVez({ temInicio = true } = {}) {
  if (jaViu()) return;
  let n = 0; const tenta = () => {
    if (jaViu() || aberto) return; if (++n > 40) return;
    const ocupado = document.body.classList.contains('bv-aberta') || document.querySelector('#overlay > *') || document.querySelector('.sheet, .sheet-back, .login, .sf-fundo');
    if (ocupado) { setTimeout(tenta, 1500); return; } abrir({ temInicio });
  };
  setTimeout(tenta, 2500);
}
