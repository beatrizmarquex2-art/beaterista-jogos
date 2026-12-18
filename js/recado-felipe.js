// Recado do Robôterista Paul (18/dez/2026, pedido da Bea): só para 2 códigos (o aluno Felipe e a Bea, que vê a prévia).
// Ao entrar: cartão "assunto sério" → toque → pergaminho → 7 adesivos de resposta, um de cada vez (1/7 … 7/7) → salvar / compartilhar / guardar no baú.
// Os códigos ficam só como hash (SHA-256 do código maiúsculo, sem traços), igual à coleção Nagano × Tagima: a lista não aparece no código-fonte.
import { h } from './util.js';
import * as CODE from './codigo.js';

/* PRÉVIA: enquanto for false, só a Bea (código dela) vê o recado. Quando a Bea aprovar, troque para true e publique: aí o Felipe passa a ver ao entrar. */
const LIGADO_ALUNO = false;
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

export function abrir({ code = CODE.saved(), aoFechar } = {}) {
  carregaCss();
  const fundo = h('div', { class: 'rf-fundo', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'recado do Robôterista Paul' });
  document.body.append(fundo); document.documentElement.classList.add('rf-aberto');
  let passo = 0; // 0 cartão · 1 pergaminho · 2..8 adesivos · 9 fim
  const fecha = (completo) => { if (completo) lsSet(kVisto(code), '1'); fundo.remove(); document.documentElement.classList.remove('rf-aberto'); aoFechar && aoFechar(completo); };
  const msg = h('p', { class: 'rf-msg', role: 'status' });
  const feito = async (fn, ok) => { try { await fn(); msg.textContent = ok; } catch (e) { if (e && e.name === 'AbortError') return; msg.textContent = 'não consegui agora: tente de novo'; } };
  const salvar = () => feito(async () => { const b = await blobPng(); const u = URL.createObjectURL(b); const a = h('a', { href: u, download: 'recado-do-paul.png' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }, 'imagem salva ✓ (se não abrir, veja em Arquivos/Downloads)');
  const compartilhar = () => feito(async () => { const b = await blobPng(); const f = new File([b], 'recado-do-paul.png', { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'recado do Robôterista Paul' }); else if (navigator.share) await navigator.share({ title: 'recado do Robôterista Paul', text: 'olha o recado que eu recebi do Robôterista Paul!', url: 'https://jogos.beaterista.com.br/' }); else throw new Error('sem compartilhar'); }, 'compartilhado ✓');
  const bau = () => { lsSet(kBau(code), '1'); msg.textContent = 'guardado no baú ✓ (está no seu Perfil)'; try { fundo.querySelector('[data-bau]').disabled = true; } catch { /* ok */ } };
  const desenha = () => {
    msg.textContent = '';
    if (passo === 0) {
      fundo.replaceChildren(h('button', { type: 'button', class: 'rf-cartao', 'aria-label': 'abrir o recado do Paul', onclick: () => { passo = 1; desenha(); } }, h('img', { src: `${IMG}card.webp`, alt: 'Hey Felipe Morbeck, assunto sério pra tratar com você! Clica aqui!', draggable: 'false' })), h('p', { class: 'rf-dica' }, 'toque no cartão'));
    } else if (passo === 1) {
      fundo.replaceChildren(h('button', { type: 'button', class: 'rf-perg', 'aria-label': 'ler o recado e continuar', onclick: () => { passo = 2; desenha(); } }, h('img', { src: `${IMG}pergaminho.webp`, alt: 'Recado do Robôterista Paul: a professora Bea ativou o seu "aparecer no ranking"', draggable: 'false' })), h('button', { type: 'button', class: 'rf-btn rf-prim', onclick: () => { passo = 2; desenha(); } }, 'responder ▶'));
    } else if (passo <= 8) {
      const i = passo - 2; const [src, nome] = ADESIVOS[i]; const ultimo = i === ADESIVOS.length - 1;
      fundo.replaceChildren(h('div', { class: 'rf-cont', 'aria-label': `adesivo ${i + 1} de ${ADESIVOS.length}` }, `${i + 1}/${ADESIVOS.length}`),
        h('div', { class: 'rf-pontos', 'aria-hidden': 'true' }, ...ADESIVOS.map((_, k) => h('i', { class: k <= i ? 'on' : '' }))),
        h('button', { type: 'button', class: 'rf-adesivo', key: i, 'aria-label': `${nome}: toque para ${ultimo ? 'terminar' : 'ver o próximo'}`, onclick: () => { passo += 1; desenha(); } }, h('img', { src: IMG + src, alt: nome, draggable: 'false' })),
        h('p', { class: 'rf-dica' }, ultimo ? 'toque pra terminar' : 'toque pro próximo'));
    } else {
      fundo.replaceChildren(h('h2', { class: 'rf-tit' }, 'recado completo! 🎉'), h('img', { class: 'rf-mini', src: `${IMG}pergaminho.webp`, alt: 'recado do Robôterista Paul', draggable: 'false' }),
        h('div', { class: 'rf-acoes' }, h('button', { type: 'button', class: 'rf-btn', onclick: salvar }, '⬇️ salvar imagem'), h('button', { type: 'button', class: 'rf-btn', onclick: compartilhar }, '📤 compartilhar imagem'),
          h('button', { type: 'button', class: 'rf-btn', 'data-bau': '1', disabled: guardadoNoBau(code), onclick: bau }, '🧰 guardar imagem no baú')), msg,
        h('button', { type: 'button', class: 'rf-btn rf-prim', onclick: () => fecha(true) }, 'fechar'));
    }
  };
  desenha(); return { fecha };
}
const emTelaPrincipal = () => /^#\/?(jogos|inicio|estudos|tocar|album|lojinha|perfil|palco)?\/?$/.test(location.hash || '') && !document.querySelector('.sheet-back, .pf, .sf-fundo, .login, .al-entry, .rf-fundo');
/** Chamado depois de entrar. Felipe: aparece até ele terminar. Bea: prévia, aparece em toda entrada (ou com ?recado). */
export async function iniciar() {
  const code = CODE.saved(); const q = await quem(code); if (!q) return;
  if (q === 'aluno' && lsGet(kVisto(code)) === '1') return;
  let tentou = 0; const tenta = () => { if (document.querySelector('.rf-fundo')) return; if (!emTelaPrincipal() && tentou++ < 10) { setTimeout(tenta, 4000); return; } abrir({ code }); };
  setTimeout(tenta, 2800);
}
/** Cartão no Perfil: reabre o recado guardado no baú. */
export async function cartaoBau() {
  const code = CODE.saved(); if (!code || !(await quem(code)) || !guardadoNoBau(code)) return null;
  return h('section', { class: 'card pad' }, h('b', {}, '🧰 meu baú de recados'), h('p', { class: 'muted' }, 'o recado do Robôterista Paul está guardado aqui.'), h('button', { type: 'button', class: 'btn', onclick: () => abrir({ code }) }, 'abrir o recado'));
}
