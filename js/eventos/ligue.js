// Ligue os instrumentos (artes da Bea): 2 fases. Toque no desenho e depois no nome, ou arraste de um ao outro.
import { h } from '../util.js';
import { tela, festa, vibra } from './jogo-base.js';

export const FASES = [
  { topo: 'assets/eventos/ligue1-topo.webp', figuras: ['bateria', 'violao', 'guitarra', 'teclado', 'microfone'], nomes: ['violao', 'teclado', 'bateria', 'microfone', 'guitarra'] },
  { topo: 'assets/eventos/ligue2-topo.webp', figuras: ['harpa', 'timpano', 'vibrafone', 'violino', 'violoncelo'], nomes: ['violoncelo', 'vibrafone', 'harpa', 'timpano', 'violino'] },
];
export const NOME = { bateria: 'bateria', violao: 'violão', guitarra: 'guitarra', teclado: 'teclado', microfone: 'microfone', harpa: 'harpa', timpano: 'tímpano', vibrafone: 'vibrafone', violino: 'violino', violoncelo: 'violoncelo' };
const CORES = ['#c3192b', '#e0a100', '#12897a', '#5b3fc4', '#2f7d32'];
const SVG = 'http://www.w3.org/2000/svg';

export function abrirLigue({ aoVencer = () => {}, fase = 0 } = {}) {
  let n = fase, escolhido = null, feitos = 0, arrasto = null;
  const quadro = h('div', { class: 'lg-quadro' });
  const aviso = h('p', { class: 'cp-aviso', role: 'status' });
  const el = tela({ rotulo: 'ligue os instrumentos', topo: FASES[n].topo, corpo: h('div', {}, quadro, aviso) });
  const fios = document.createElementNS(SVG, 'svg'); fios.setAttribute('class', 'lg-fios');
  const ponto = (b) => { const q = quadro.getBoundingClientRect(), p = b.querySelector('.lg-no').getBoundingClientRect(); return [p.x + p.width / 2 - q.x, p.y + p.height / 2 - q.y]; };
  const fio = (a, b, cor) => { const l = document.createElementNS(SVG, 'path'); const m = (a[0] + b[0]) / 2; l.setAttribute('d', `M${a[0]} ${a[1]} C${m} ${a[1]} ${m} ${b[1]} ${b[0]} ${b[1]}`); l.setAttribute('stroke', cor); fios.append(l); return l; };
  const marca = (b) => { quadro.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); escolhido = b; b?.classList.add('sel'); };
  const tenta = (fig, nome) => {
    if (fig.dataset.k !== nome.dataset.k) { [fig, nome].forEach((x) => { x.classList.remove('erro'); void x.offsetWidth; x.classList.add('erro'); }); aviso.textContent = 'quase! tenta outro nome'; vibra(80); marca(null); return; }
    const cor = CORES[feitos % CORES.length]; fio(ponto(fig), ponto(nome), cor).classList.add('ok');
    [fig, nome].forEach((x) => { x.classList.add('ok'); x.disabled = true; x.style.setProperty('--cor', cor); });
    marca(null); vibra(25); feitos++; aviso.textContent = `${feitos} de 5`;
    if (feitos < 5) return;
    if (n < FASES.length - 1) { aviso.textContent = 'fase 1 completa! agora a orquestra'; setTimeout(() => { n++; monta(); }, 1100); return; }
    aoVencer(); festa(el, 'você ligou os 10 instrumentos.');
  };
  const toca = (b) => { if (b.disabled) return; if (!escolhido || escolhido.dataset.lado === b.dataset.lado) return marca(b); const [fig, nome] = b.dataset.lado === 'f' ? [b, escolhido] : [escolhido, b]; tenta(fig, nome); };
  const item = (k, lado) => h('button', { type: 'button', class: `lg-it lg-${lado}`, 'data-k': k, 'data-lado': lado, 'aria-label': NOME[k] },
    lado === 'f' ? h('img', { src: `assets/eventos/ins-${k}.webp`, alt: '', draggable: 'false' }) : h('span', {}, NOME[k]), h('i', { class: 'lg-no' }));
  function monta() {
    feitos = 0; escolhido = null; fios.replaceChildren(); el.querySelector('.cp-topo').src = FASES[n].topo;
    const F = FASES[n];
    quadro.replaceChildren(fios, ...F.figuras.flatMap((k, i) => [item(k, 'f'), item(F.nomes[i], 'n')]));
    aviso.textContent = `fase ${n + 1} de 2 · toque no desenho e depois no nome`;
  }
  quadro.addEventListener('pointerdown', (e) => { const b = e.target.closest('.lg-it'); if (!b || b.disabled) return; e.preventDefault(); arrasto = { b, x: e.clientX, y: e.clientY, l: null }; quadro.setPointerCapture(e.pointerId); });
  quadro.addEventListener('pointermove', (e) => {
    if (!arrasto || Math.hypot(e.clientX - arrasto.x, e.clientY - arrasto.y) < 10) return;
    const q = quadro.getBoundingClientRect(); arrasto.l?.remove(); arrasto.l = fio(ponto(arrasto.b), [e.clientX - q.x, e.clientY - q.y], '#b9892a');
  });
  quadro.addEventListener('pointerup', (e) => {
    if (!arrasto) return; const { b, l } = arrasto; arrasto = null; l?.remove();
    if (!l) return toca(b);
    const alvo = document.elementFromPoint(e.clientX, e.clientY)?.closest('.lg-it');
    if (alvo && alvo.dataset.lado !== b.dataset.lado && !alvo.disabled) { marca(b); toca(alvo); }
  });
  // teclado: Enter/Espaço num botão (o toque já é tratado pelos eventos de ponteiro)
  quadro.addEventListener('click', (e) => { if (e.detail === 0) { const b = e.target.closest('.lg-it'); if (b) toca(b); } });
  monta();
  return el;
}
