// Coleção Nagano × Tagima: página de figurinhas especiais, SÓ para 5 códigos (os 4 convidados + a Bea). Nenhum aluno vê.
// Não mexe no álbum, nas contagens nem no Supabase: é uma tela à parte; o aparelho só lembra (localStorage) quais figurinhas a pessoa já colou.
// Os códigos ficam só como hash (SHA-256 do código sem traços/espaços, maiúsculo), então a lista não aparece no código-fonte.
import { h } from './util.js';

const HASHES = new Set([
  'f28f15876f75a15e9a695bd288349e1e55a8461b19cb17d06fb566073d05620f', 'e697a843d40aa987b41e493ad03996ab9ea28ac75c563a394a3add455a6dff5f',
  '9b70d176246b912e7431f2a4167ca08f5cdb0590989c53f00877ad71e0509981', 'afb2369e016253750a5a07d75b3880031254cb8a634e3946ab374ba6eea47387',
  '5a0ce61d1f29a271eb7916f64f17674cd758d45e3325e42c81ccbe925724e315',
]);
const SLOTS = [{ k: 'vitoria', x: 14.3, y: 17.4, r: -1.4 }, { k: 'bianca', x: 51.2, y: 17.4, r: 1.2 }, { k: 'mychel', x: 14.3, y: 48.4, r: 1.1 }, { k: 'leandro', x: 51.2, y: 48.4, r: -1.2 }];
const W = 34.5, H = 29.2;
const norm = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
// Depois de colar, a trilha chama a pessoa para o resto do app, uma etapa de cada vez.
const TRILHA = [['#/tocar', 'ir para o Palco', 'toque, grave e mostre o que você sabe'], ['#/jogos', 'ir para os Jogos', 'ganhe estrelas e figurinhas jogando'], ['#/estudos', 'ir para os Estudos', 'aprenda com o Paul no seu ritmo']];

export async function permitido(code) {
  try {
    const c = norm(code); if (!c || !(crypto && crypto.subtle)) return false;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(c));
    return HASHES.has([...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join(''));
  } catch { return false; }
}
const chave = (code) => `beaterista-nt-colados:${norm(code)}`;
export const colados = (code) => { try { const v = JSON.parse(localStorage.getItem(chave(code)) || '[]'); return Array.isArray(v) ? v.filter((k) => SLOTS.some((s) => s.k === k)) : []; } catch { return []; } };
const guardar = (code, k) => { try { const v = new Set(colados(code)); v.add(k); localStorage.setItem(chave(code), JSON.stringify([...v])); } catch { /* ok */ } };
export const completo = (code) => colados(code).length >= SLOTS.length;
let cssOk = false;
const carregaCss = () => { if (cssOk) return; cssOk = true; document.head.append(h('link', { rel: 'stylesheet', href: 'css/colecao-nt.css' })); };
const irPara = (hash) => { try { location.hash = hash; } catch { /* ok */ } };

/** Abre a página em tela cheia: as 4 figurinhas esperam apagadinhas nos espaços; a pessoa toca em cada uma para colar. */
export function abrir(code) {
  carregaCss();
  const reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const st = h('div', { class: 'nt-st' }); const tag = h('div', { class: 'nt-tag' }); const fin = h('div', { class: 'nt-fin' });
  const trilha = h('div', { class: 'nt-trilha' });
  const ov = h('div', { class: 'nt-ov', role: 'dialog', 'aria-label': 'Coleção Nagano × Tagima' }, st);
  let vivo = true;
  const fechar = () => { vivo = false; ov.remove(); };
  const x = h('button', { type: 'button', class: 'nt-x', onclick: fechar }, 'fechar');
  st.append(fin, tag); ov.append(x, trilha); document.body.append(ov);
  const U = () => st.getBoundingClientRect().height / 100;
  const sombra = (a, b, o) => `drop-shadow(0 ${a * U()}px ${b * U()}px rgba(0,0,0,${o}))`;
  const feitas = new Set(colados(code));
  const dizer = (t) => { tag.textContent = t; tag.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none', offset: 0.2 }, { opacity: 1 }], { duration: 900, fill: 'forwards' }); };
  const peças = SLOTS.map((s) => {
    const slot = h('div', { class: 'nt-slot', style: `left:${s.x}%;top:${s.y}%;width:${W}%;height:${H}%`, role: 'button', tabindex: '0', 'aria-label': 'colar figurinha' });
    const ring = h('div', { class: 'nt-ring' });
    const ghost = h('div', { class: 'nt-ghost' }, h('img', { src: `assets/nt/${s.k}.webp`, alt: '', draggable: 'false' }));
    const hint = h('div', { class: 'nt-hint' }, 'colar');
    const el = h('div', { class: 'nt-stk' }, h('img', { src: `assets/nt/${s.k}.webp`, alt: '', draggable: 'false' }), h('div', { class: 'nt-shine' }, h('i')));
    slot.append(ghost, hint, ring, el); st.append(slot); return { ...s, slot, ring, el };
  });
  const brilho = (p) => { for (let n = 0; n < 14; n++) { const sz = U() * 1.4; const d = h('div', { class: 'nt-spk', style: `width:${sz}px;height:${sz}px` }); p.slot.append(d); const a = (n / 14) * Math.PI * 2, r = U() * (8 + Math.random() * 6); d.animate([{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: `translate(calc(-50% + ${Math.cos(a) * r}px),calc(-50% + ${Math.sin(a) * r}px)) scale(.2)` }], { duration: 650, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => d.remove(); } };
  const assentada = (p) => { p.slot.classList.add('on'); p.el.style.opacity = 1; p.el.style.transform = `rotate(${p.r}deg)`; p.el.style.filter = sombra(0.25, 0.5, 0.5); };
  const mostrarTrilha = () => {
    if (!feitas.size || feitas.size < SLOTS.length) return;
    trilha.replaceChildren(h('b', {}, 'coleção completa! agora vem o resto'), ...TRILHA.map(([hash, txt, sub], i) => h('button', { type: 'button', class: `nt-go${i === 0 ? ' p' : ''}`, onclick: () => { fechar(); irPara(hash); } }, i === 0 ? `1 · ${txt} ›` : `${i + 1} · ${txt}`)), h('small', {}, TRILHA[0][2] + '. depois, a gente te chama para os jogos.'));
    requestAnimationFrame(() => trilha.classList.add('on'));
  };
  const colar = (p) => {
    if (!vivo || feitas.has(p.k)) return;
    feitas.add(p.k); guardar(code, p.k); p.slot.classList.add('on');
    const el = p.el; el.style.opacity = 1;
    if (reduz) { assentada(p); } else {
      el.animate([{ transform: `scale(1.35) rotate(${p.r * 4}deg)`, opacity: 0, filter: sombra(3, 3, 0.6) }, { transform: `scale(1.1) rotate(${p.r}deg)`, opacity: 1, filter: sombra(2.4, 2.4, 0.5), offset: 0.4 }, { transform: `scale(.96) rotate(${p.r}deg)`, opacity: 1, filter: sombra(0.1, 0.2, 0.6), offset: 0.7 }, { transform: `scale(1) rotate(${p.r}deg)`, opacity: 1, filter: sombra(0.25, 0.5, 0.5) }], { duration: 560, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
      st.animate([{ transform: 'none' }, { transform: 'translate(3px,4px)', offset: 0.3 }, { transform: 'translate(-2px,-2px)', offset: 0.6 }, { transform: 'none' }], { duration: 260, delay: 300 });
      p.ring.animate([{ opacity: 0.95, transform: 'scale(.96)' }, { opacity: 0, transform: 'scale(1.12)' }], { duration: 700, delay: 300, easing: 'ease-out' });
      el.querySelector('.nt-shine i').animate([{ left: '-50%', opacity: 1 }, { left: '130%', opacity: 1 }], { duration: 700, delay: 380, easing: 'ease-in-out' });
      setTimeout(() => { if (vivo) brilho(p); }, 300);
    }
    if (feitas.size >= SLOTS.length) {
      setTimeout(() => { if (!vivo) return; fin.animate([{ opacity: 1, transform: 'translateX(-120%)' }, { opacity: 1, transform: 'translateX(120%)' }], { duration: 1300, easing: 'ease-in-out', fill: 'forwards' }); dizer('coleção completa'); mostrarTrilha(); }, 800);
    } else dizer(`${feitas.size} de ${SLOTS.length} coladas`);
  };
  peças.forEach((p) => { p.slot.addEventListener('click', () => colar(p)); p.slot.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); colar(p); } }); if (feitas.has(p.k)) assentada(p); });
  if (feitas.size >= SLOTS.length) { tag.style.opacity = 1; tag.textContent = 'coleção completa'; mostrarTrilha(); }
  else dizer(feitas.size ? `${feitas.size} de ${SLOTS.length} coladas` : 'toque em cada figurinha para colar');
  return fechar;
}

/** Cartão no topo do álbum, só para quem tem permissão. */
export async function ofertar(host, code) {
  if (!(await permitido(code))) return null;
  carregaCss();
  const cta = h('button', { type: 'button', class: 'nt-cta', onclick: () => abrir(code) },
    h('span', { 'aria-hidden': 'true' }, '✨'), h('span', {}, 'Coleção Nagano × Tagima', h('small', {}, completo(code) ? 'sua coleção está completa · toque para ver' : 'suas 4 figurinhas chegaram · toque para colar')));
  host.prepend(cta);
  return () => cta.remove();
}

/** Ao abrir o app com um dos 5 códigos: um aviso "colar agora" até a coleção estar completa. */
export async function aoEntrar(code) {
  if (!code || completo(code) || !(await permitido(code))) return;
  carregaCss();
  const pop = h('div', { class: 'nt-pop', role: 'dialog', 'aria-label': 'Coleção Nagano × Tagima' });
  const fecha = () => pop.remove();
  pop.append(h('div', {}, h('h3', {}, '✨ chegou uma coleção para você'), h('p', {}, 'são 4 figurinhas especiais Nagano × Tagima, feitas com a Beaterista. toque e cole no seu álbum.'),
    h('button', { type: 'button', class: 'nt-go p', onclick: () => { fecha(); abrir(code); } }, 'colar agora'),
    h('button', { type: 'button', class: 'nt-go', onclick: fecha }, 'depois')));
  setTimeout(() => document.body.append(pop), 1200);
}
