// "Compartilhe e ganhe 15 estrelas": o convite que aparece onde dá pra compartilhar, o prêmio na hora (1 vez por jogo, máximo 7 por semana)
// e o caminho até a aba resgate, onde o print aprovado pela Bea vale 1 giro da Roleta Premium.
import { h, todayKey } from './util.js';
import { toast } from './ui.js';

export const ESTRELAS_SHARE = 15;
export const MAX_SEMANA = 7;
const KEY = 'bt-premio-share';
/** Segunda-feira da semana de um dia 'aaaa-mm-dd'. Puro. */
export const semanaDe = (dia) => { const d = new Date(`${dia}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
/** Pode pagar? 1 vez por jogo na semana e no máximo 7 na semana. Devolve o registro novo, ou null. Puro. */
export function contarShare(reg, jogo, dia) {
  const semana = semanaDe(dia); const jogos = reg && reg.semana === semana ? reg.jogos || [] : [];
  return jogos.includes(jogo) || jogos.length >= MAX_SEMANA ? null : { semana, jogos: [...jogos, jogo] };
}
const ler = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

export function irResgate() {
  try { sessionStorage.setItem('bt-area', 'resgate'); } catch { /* abre na área de sempre */ }
  document.querySelector('#overlay .sheet [aria-label="fechar"]')?.click();
  location.hash = '#/figurinhas/Pacotes'; window.dispatchEvent(new Event('bt-ir-resgate'));
}

/** O quadrinho que fica junto dos botões de compartilhar. */
export function chamada() {
  return h('div', { class: 'ps-box' },
    h('img', { class: 'ps-ic', src: 'assets/area/maquina.webp', alt: '', width: 58, height: 58, draggable: 'false' }),
    h('div', {}, h('b', {}, `Compartilhe e ganhe ${ESTRELAS_SHARE} estrelas agora`), h('span', {}, 'tire print para comprovar na aba resgate e ganhe um giro na Roleta Premium'), h('small', {}, `as estrelas valem 1 vez por jogo · máximo ${MAX_SEMANA} por semana`)),
    h('button', { type: 'button', class: 'ps-bt', onclick: irResgate }, 'ver os prêmios'));
}

/** Chame depois que a pessoa compartilhou de verdade (não no "baixar" nem no cancelar). */
export async function premiar(jogo = 'outro') {
  try {
    const novo = contarShare(ler(), jogo, todayKey());
    if (!novo) { toast('tire print e mande na aba resgate: vale 1 giro na Roleta Premium!', { action: 'resgate', onAction: irResgate, ms: 8000, id: 'premio-share' }); return 0; }
    const M = await import('./figurinhas/mesa.js'); const n = await M.vitoria(`share:${jogo}`, ESTRELAS_SHARE);
    if (n > 0) localStorage.setItem(KEY, JSON.stringify(novo));
    toast(n > 0 ? `+${n} estrelas! agora tire print e mande no resgate: ganhe 1 giro na Roleta Premium` : 'tire print e mande na aba resgate: vale 1 giro na Roleta Premium!', { action: 'resgate', onAction: irResgate, ms: 9000, id: 'premio-share' });
    return n;
  } catch { return 0; }
}
