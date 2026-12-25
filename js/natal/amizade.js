// Brinde Amizade (Natal 2026): o amigo joga o evento e a sala de Natal de graça; se ele comprar o Passe com desconto, os dois mandam o comprovante
// no WhatsApp da escola com o código de cada um e ganham +50 ★ cada, 1 giro épico e até 5 figurinhas. A Bea libera à mão (aba "Brinde Amizade" do app dela).
import { h } from '../util.js';
import { toast } from '../ui.js';
import { saved as codigoSalvo } from '../codigo.js';

export const WHATS = '5518991804150'; export const WHATS_VISIVEL = '(18) 99180-4150';
export const ARTE = 'assets/natal-sala/brinde-amizade.webp';
const SITE = 'https://jogos.beaterista.com.br';
export function carregaCss() {
  for (const [href, k] of [['css/natal.css', 'natal'], ['css/natal-sala.css', 'natalSala']]) {
    if (document.querySelector(`link[data-${k === 'natal' ? 'natal' : 'natal-sala'}]`)) continue;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.dataset[k] = '1'; document.head.append(l);
  }
}
/** Link do WhatsApp da escola já com a mensagem pronta (o aluno só completa o código do amigo e anexa o comprovante). */
export function linkWhats() {
  let meu = ''; try { meu = codigoSalvo() || ''; } catch { /* sem código */ }
  const texto = `Oi! Comprei o Passe do Beaterista Play com desconto (Brinde Amizade).\nMeu código: ${meu}\nCódigo do meu amigo: \n(vou anexar o comprovante aqui)`;
  return `https://wa.me/${WHATS}?text=${encodeURIComponent(texto)}`;
}
async function compartilharArte() {
  const texto = `Brinde Amizade do Beaterista Play: o evento de Natal é de graça pro seu amigo e vocês ainda ganham brinde! ${SITE}`;
  try {
    const r = await fetch(ARTE); const blob = await r.blob(); const f = new File([blob], 'brinde-amizade.webp', { type: blob.type || 'image/webp' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Brinde Amizade · Beaterista Play', text: texto }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  if (navigator.share) { navigator.share({ title: 'Brinde Amizade · Beaterista Play', text: texto }).catch(() => {}); return; }
  if (navigator.clipboard) navigator.clipboard.writeText(texto).then(() => toast('texto copiado! cole numa conversa', { ms: 4000 })).catch(() => toast(texto));
}
/** Cartão do Brinde Amizade: a arte + enviar comprovante + compartilhar a arte. */
export function cartaoAmizade() {
  carregaCss();
  return h('section', { class: 'ns-amiz bmr', 'aria-label': 'Brinde Amizade' },
    h('img', { class: 'ns-amiz-arte', src: ARTE, alt: 'Brinde Amizade: o evento de Natal é grátis pro seu amigo, jogo da memória online, e se ele comprar o Passe com desconto os dois ganham +50 estrelas cada, 1 giro épico e até 5 figurinhas. Comprovante no WhatsApp da escola (18) 99180-4150.', loading: 'lazy', decoding: 'async', draggable: 'false' }),
    h('div', { class: 'ns-amiz-acoes' },
      h('a', { class: 'nev-btn verde', href: linkWhats(), target: '_blank', rel: 'noopener noreferrer' }, 'ENVIAR COMPROVANTE NO WHATSAPP'),
      h('button', { type: 'button', class: 'nev-btn amarelo', onclick: compartilharArte }, 'COMPARTILHAR COM UM AMIGO')),
    h('small', { class: 'ns-amiz-nota' }, `Mande o comprovante, o seu código e o código do amigo para o WhatsApp da escola, ${WHATS_VISIVEL}. A Bea confere e libera o brinde pros dois.`));
}
