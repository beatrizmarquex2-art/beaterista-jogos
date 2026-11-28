// Pequenas animações nos ícones do pacote visual (assets/play): ao tocar numa opção o ícone dá um "pop", e o toque inicial liga o :active no iPhone.
// Leve de propósito: um único ouvinte de clique na página inteira, sem observar o DOM.
const reduz = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Dá uma animação curta ao elemento (pop | premio). Some sozinha ao terminar. */
export function animar(el, tipo = 'pop') {
  if (!el || reduz()) return;
  const cls = tipo === 'premio' ? 'pi-premio' : 'pi-pop';
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  el.addEventListener('animationend', (e) => { if (e.target === el && !/pi-brilho/.test(e.animationName)) el.classList.remove(cls); }, { once: true });
}
const SELETOR = 'button, a, [role="tab"], [role="button"]';
let ligado = false;
export function iniciar() {
  if (ligado) return; ligado = true;
  document.addEventListener('touchstart', () => {}, { passive: true }); // iOS só aplica :active se houver um ouvinte de toque
  document.addEventListener('click', (e) => {
    const alvo = e.target && e.target.closest ? e.target.closest(SELETOR) : null; if (!alvo || alvo.disabled) return;
    const ic = alvo.querySelector('.ic-play, .fig-bloco-ic img'); if (ic) animar(ic, 'pop'); // selecionar / confirmar
  }, { passive: true });
}
iniciar();
