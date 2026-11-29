// GIRO ESPECIAL · Paul & Billie: máquina de três janelas (arcade musical). Recompensa surpresa: o servidor sorteia a quantidade (1 a 3) ANTES da animação;
// a tela só revela. Nada de estrelas, moedas ou giros comuns; sem aposta; nada comprável. Respeita o botão de som e o "reduzir movimento".
import { h, reducedMotion } from '../util.js';
import { img, aviso, botao } from './ui.js';
import * as API from './api.js';
import { entregarGiro } from './album.js';
import { giroSfx } from './giro-sfx.js';
import { msgMotivo } from './logic.js';
import { cardSVG } from '../figurinhas/card.js';

const SIMBOLOS = ['nota', 'estrela', 'coroa', 'coracao', 'raio', 'brilho'];
const JANELAS = [{ l: 18.9, w: 18.4 }, { l: 40.9, w: 18.4 }, { l: 62.6, w: 18.4 }]; // % do cartaz (545×915): interior das três janelas
const TOPO = 51.0, ALTO = 13.6;

export function mount(host, parts = []) {
  let vivo = true; const quer = parts[0] ? Number(parts[0]) : null;
  const raiz = h('div', { class: 'cp bmr cp-giro-tela' }, h('div', { class: 'cp-topo' }, h('a', { class: 'cp-voltar', href: '#/participa' }, '‹ voltar'), h('h1', { class: 'cp-titulo' }, 'Giro Especial')));
  host.append(raiz); const corpo = h('div', { class: 'cp-giro-corpo' }, aviso('carregando…')); raiz.append(corpo);
  API.girosPendentes().then((r) => {
    if (!vivo) return;
    if (!r.ok) { corpo.replaceChildren(aviso(r.motivo === 'rede' ? 'sem internet agora. volte quando conectar.' : msgMotivo(r.motivo), 'erro')); return; }
    const lista = r.giros || []; const escolhido = lista.find((g) => g.id === quer) || lista[0] || null;
    corpo.replaceChildren(maquina(escolhido, lista.length, () => vivo));
  });
  return () => { vivo = false; };
}

function simbolo(nome) { return h('span', { class: 'cp-sim' }, img(nome, '')); }

function maquina(giro, total, vivo) {
  const rolos = JANELAS.map((j) => { const fita = h('div', { class: 'cp-fita' }); const caixa = h('div', { class: 'cp-rolo', style: `left:${j.l}%;width:${j.w}%;top:${TOPO}%;height:${ALTO}%` }, fita); return { caixa, fita }; });
  const reset = (r, final = 'nota') => { r.fita.replaceChildren(simbolo(final)); r.fita.style.transition = 'none'; r.fita.style.transform = 'translateY(0)'; };
  rolos.forEach((r) => reset(r));
  const luzes = h('div', { class: 'cp-luzes', 'aria-hidden': 'true' }); const brilho = h('div', { class: 'cp-brilho', 'aria-hidden': 'true' });
  const msg = h('p', { class: 'cp-aviso', role: 'status', hidden: true });
  const girar = h('button', { type: 'button', class: 'cp-girar', 'aria-label': 'girar o Giro Especial', disabled: giro ? null : '' });
  const palco = h('div', { class: 'cp-cartaz', style: `--aspect:545/915` }, h('img', { src: 'assets/participacao/cartaz-giro.webp', alt: 'Máquina de Giro Especial do Paul e da Billie, com três janelas de notas musicais e o botão Girar', class: 'cp-cartaz-img', decoding: 'async' }), luzes, ...rolos.map((r) => r.caixa), brilho, girar);
  const vazio = giro ? null : h('div', { class: 'cp-giro-vazio' }, h('b', {}, 'nenhum Giro Especial agora'), h('p', {}, 'você ganha um respondendo a pesquisa (uma por mês) e outro no seu primeiro depoimento.'), h('div', { class: 'cp-acoes duas' }, h('a', { class: 'cp-btn verm', href: '#/participa/pesquisa' }, 'pesquisa'), h('a', { class: 'cp-btn amar', href: '#/participa/depoimento' }, 'depoimento')));
  const painel = h('div', { class: 'cp-giro-wrap' }, palco, msg, total > 1 ? h('p', { class: 'cp-peq cp-giro-mais' }, `você tem ${total} giros esperando. depois deste, é só voltar aqui.`) : null, vazio);
  let girando = false;

  girar.addEventListener('click', async () => {
    if (!giro || girando) return; girando = true; girar.disabled = true; msg.hidden = true; giroSfx.clique();
    const r = await API.giroAbrir(giro.id);                      // 1) o SERVIDOR já decidiu: abrir só revela (e é o mesmo resultado se abrir de novo)
    if (!r.ok) { girando = false; girar.disabled = false; msg.hidden = false; msg.className = 'cp-aviso erro'; msg.textContent = msgMotivo(r.motivo); return; }
    let entrega = null; const pronta = entregarGiro(giro.id, r.qtd).then((x) => { entrega = x; }).catch(() => { entrega = { cartas: [], codes: [], erro: true }; });
    const quieto = reducedMotion();
    palco.classList.add('girando'); if (!quieto) giroSfx.rufo(2.2);
    const finais = ['nota', 'nota', 'nota'];
    if (quieto) { rolos.forEach((x, i) => reset(x, finais[i])); } else await rolar(rolos, finais, vivo);
    await pronta; if (!vivo()) return;
    palco.classList.remove('girando'); palco.classList.add('ganhou'); giroSfx.revelar();
    await revelar(painel, entrega, quieto, vivo);
  });
  return painel;
}

/** Os rolos giram (fita de símbolos descendo) e param um por um, da esquerda pra direita. */
function rolar(rolos, finais, vivo) {
  return new Promise((ok) => {
    const duracoes = [1500, 2100, 2700];
    rolos.forEach((r, i) => {
      const fita = r.fita; const n = 14; const seq = Array.from({ length: n }, (_, k) => SIMBOLOS[(k * 3 + i) % SIMBOLOS.length]); seq.push(finais[i]);
      fita.replaceChildren(...seq.map(simbolo)); fita.style.transition = 'none'; fita.style.transform = 'translateY(0)'; void fita.offsetHeight;
      fita.style.transition = `transform ${duracoes[i]}ms cubic-bezier(.2,.7,.2,1)`; fita.style.transform = `translateY(-${(n / (n + 1)) * 100}%)`;
      fita.classList.add('turva'); setTimeout(() => { fita.classList.remove('turva'); if (vivo()) giroSfx.rolo(i); }, duracoes[i] - 260);
    });
    setTimeout(ok, duracoes[2] + 250);
  });
}

/** Revelação: as figurinhas viram uma a uma, com confete e luzes. A quantidade só aparece agora. */
async function revelar(painel, entrega, quieto, vivo) {
  const cartas = (entrega && entrega.cartas) || []; let n = 0;
  const fundo = h('div', { class: 'cp-rev', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'resultado do Giro Especial' });
  const grade = h('div', { class: 'cp-rev-cartas' });
  const titulo = h('h2', { class: 'cp-rev-t' }, 'seu Giro Especial!'); const sub = h('p', { class: 'cp-rev-s' }, '');
  const fechar = botao('amar', 'continuar', () => { fundo.remove(); location.hash = '#/participa'; });
  const album = h('a', { class: 'cp-btn verm', href: '#/album' }, 'ver no álbum');
  const confete = h('div', { class: 'cp-confete', 'aria-hidden': 'true' }, ...Array.from({ length: quieto ? 0 : 26 }, (_, i) => h('i', { style: `--x:${(i * 37) % 100}%;--d:${(i % 7) * 0.12}s;--c:${['#f2c230', '#d6283a', '#fbf3df', '#2f64c2'][i % 4]};--r:${(i * 53) % 360}deg` })));
  const heroi = h('div', { class: 'cp-rev-paul', 'aria-hidden': 'true' });
  fundo.append(confete, heroi, titulo, sub, grade, h('div', { class: 'cp-acoes duas' }, album, fechar)); painel.append(fundo);
  if (entrega && entrega.erro) { sub.textContent = 'seu prêmio está guardado! abra o álbum pra ver as figurinhas.'; return; }
  sub.textContent = cartas.length === 1 ? 'uma figurinha especial!' : `${cartas.length} figurinhas especiais!`;
  for (const c of cartas) {
    if (!vivo()) return; const carta = h('div', { class: 'cp-carta' }, h('div', { class: 'cp-carta-v' }, h('div', { class: 'cp-carta-frente' }), h('div', { class: 'cp-carta-verso' }))); carta.querySelector('.cp-carta-frente').innerHTML = cardSVG(c, { url: c.foto, aspect: c.largura_px / c.altura_px, uid: `giro${c.codigo}` });
    grade.append(carta); if (!quieto) await new Promise((r) => setTimeout(r, 520)); carta.classList.add('virada'); giroSfx.carta(); n++; if (!quieto) await new Promise((r) => setTimeout(r, 380));
  }
}
