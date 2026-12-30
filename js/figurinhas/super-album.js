// SUPER ÁLBUM BEATERISTA: o livro de capa premium, com o NOME do aluno. Capa, página das exclusivas do Show (filmes 2026) e página das lendárias do Paul.
// Puro de regra: quem decide o que o aluno tem é o chamador (figurinhas.js); aqui só desenha. Posições em % da arte, então a página escala em qualquer tela.
import * as EVL from '../eventos/logic.js';
import { h } from '../util.js';

const A = 'assets/album/';
// slots em % da arte: [esquerda, topo, largura, altura]
const P = (x, y, w, hh, W, H) => [x / W * 100, y / H * 100, w / W * 100, hh / H * 100];
const LEND_W = 618, LEND_H = 809, SHOW_W = 1199, SHOW_H = 1312;
const LEND_SLOTS = [[32, 238], [221, 238], [411, 238], [32, 460], [221, 460], [411, 460]].map(([x, y]) => P(x, y, 175, 208, LEND_W, LEND_H));
const SHOW_SLOTS = [[326, 372], [692, 372], [336, 730], [692, 730]].map(([x, y]) => P(x, y, 322, 322, SHOW_W, SHOW_H));
const css = (b) => `left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%`;
const nomeTam = (n) => (n.length <= 12 ? 1 : Math.max(0.55, 12 / n.length)); // nome comprido encolhe pra caber no campo

/** Nome de quem está no álbum: o que veio do acesso, senão o do aparelho. */
export function nomeDoAluno(nome) {
  let n = String(nome || '').trim();
  if (!n) { try { n = (localStorage.getItem('beaterista-aluno-nome') || '').trim(); } catch { /* sem nome */ } }
  return n.replace(/\s+/g, ' ').slice(0, 40);
}

function campo(nome, box, cls, tam) {
  return h('div', { class: `sa-campo ${cls}`, style: css(box) }, h('span', { style: `font-size:${(tam * nomeTam(nome)).toFixed(3)}em` }, nome));
}

/**
 * @param {object} o
 * @param {string} o.nome  nome do aluno
 * @param {Array}  o.lendarias [{codigo,nome,img}] do Paul
 * @param {(c)=>boolean} o.temLendaria
 * @param {Array}  o.show [{codigo,nome,img}] exclusivas do Show
 * @param {boolean} o.showOk  já abriu o baú (tem as 4)
 * @param {boolean} o.codigo  tem código de aluno
 * @param {()=>void} o.abrirBau
 * @param {(c,bloqueada)=>void} o.ver
 * @param {()=>void} o.enviarPrint
 */
export function superAlbum(o) {
  const nome = nomeDoAluno(o.nome) || 'seu nome aqui';
  const nPaul = o.lendarias.filter(o.temLendaria).length;
  const nShow = o.showOk ? o.show.length : 0;

  /* ---- capa ---- */
  const capa = h('article', { class: 'sa-pg sa-capa', style: `--r:${LEND_W}/${LEND_H}`, 'aria-label': `capa do álbum Eventos Premium Beaterista Play de ${nome}` },
    h('img', { class: 'sa-bg', src: `${A}capa-eventos.webp`, alt: '', draggable: 'false' }),
    h('div', { class: 'sa-placa' }, h('b', {}, 'ALUNO'), h('span', { style: `font-size:${(1.7 * nomeTam(nome)).toFixed(3)}em` }, nome)));

  /* ---- página do Show (filmes 2026) ---- */
  const slotShow = (c, i) => {
    const bloq = !o.showOk;
    return h('button', { type: 'button', class: `sa-slot sa-card${bloq ? ' sa-bloq' : ''}`, style: css(SHOW_SLOTS[i]), 'aria-label': `${c.nome}, exclusiva do Show Beaterista${bloq ? ', trancada' : ''}`, onclick: () => (o.codigo && bloq ? o.abrirBau() : o.ver(c, bloq)) },
      h('img', { src: c.img, alt: '', loading: 'lazy', draggable: 'false' }), bloq ? h('span', { class: 'sa-cad', 'aria-hidden': 'true' }, o.codigo ? h('img', { class: 'sa-gift', src: 'assets/figurinhas/presente-vermelho.svg', alt: '', draggable: 'false' }) : '🔒') : null);
  };
  const show = h('article', { class: 'sa-pg sa-show', style: `--r:${SHOW_W}/${SHOW_H}`, 'aria-label': 'Show Beaterista, filmes 2026' },
    h('img', { class: 'sa-bg', src: `${A}pagina-show.webp`, alt: '', draggable: 'false' }),
    campo(nome, P(715, 38, 375, 50, SHOW_W, SHOW_H), 'sa-f-aluno', 1.5), campo('Show Filmes 2026', P(715, 103, 375, 50, SHOW_W, SHOW_H), 'sa-f-evento', 1.75),
    ...o.show.map(slotShow));

  /* ---- página das lendárias do Paul ---- */
  const slotPaul = (c, i) => {
    const tem = o.temLendaria(c);
    return h('button', { type: 'button', class: `sa-slot sa-card${tem ? '' : ' sa-bloq'}`, style: css(LEND_SLOTS[i]), 'aria-label': `${c.nome}, lendária${tem ? '' : ', trancada'}`, onclick: () => o.ver(c, !tem, 'paul') },
      h('img', { src: c.img, alt: '', loading: 'lazy', draggable: 'false' }), tem ? null : h('span', { class: 'sa-cad', 'aria-hidden': 'true' }, '🔒'));
  };
  const paul = h('article', { class: 'sa-pg sa-paul', style: `--r:${LEND_W}/${LEND_H}`, 'aria-label': 'Cartas lendárias do Paul' },
    h('img', { class: 'sa-bg', src: `${A}pagina-lendarias.webp`, alt: '', draggable: 'false' }),
    campo(nome, P(379, 22, 212, 33, LEND_W, LEND_H), 'sa-f-aluno', 0.92), campo('Combo de estudos', P(379, 65, 212, 33, LEND_W, LEND_H), 'sa-f-evento', 1.25),
    ...o.lendarias.map(slotPaul));

  /* ---- legendas embaixo de cada página (recado + ação) ---- */
  const nota = (cls, ...f) => h('div', { class: `sa-nota ${cls}` }, ...f);
  const notaCapa = nota('sa-n-capa', h('b', {}, `Eventos Premium – Beaterista Play`), h('div', { class: 'sa-chips' },
    h('span', { class: 'sa-chip' }, `🎬 Show Beaterista ${nShow}/${o.show.length}`), h('span', { class: 'sa-chip' }, Date.now() < Date.parse('2026-12-25T09:00:00-03:00') ? '🎄 evento de natal em breve' : Date.now() < Date.parse('2027-01-01T00:00:00-03:00') ? '🎄 evento de natal no ar' : '🎆 eventos do Paul')), h('small', {}, 'deslize pra virar a página →'));
  const notaShow = o.showOk ? nota('sa-n-ok', h('b', {}, `🎉 você já tem as ${o.show.length} do Show Beaterista!`), h('small', {}, 'exclusivas de quem é aluno, ganhas no Show de filmes 2026.'))
    : o.codigo ? nota('sa-n-av', h('b', {}, '🎁 um baú do Show Beaterista está esperando você'), h('button', { type: 'button', class: 'btn primary wide', onclick: o.abrirBau }, 'abrir o baú'))
      : nota('sa-n-av', h('b', {}, '🔒 entre com o seu código de aluno'), h('small', {}, 'as 4 figurinhas do Show são presente pra quem é aluno.'));
  const notaPaul = nPaul >= o.lendarias.length ? nota('sa-n-ok', h('b', {}, '🎉 você tem todas as lendárias do Paul!'))
    : nota('sa-n-av', h('b', {}, nPaul ? `⚡ ${nPaul} de ${o.lendarias.length} lendárias do Paul` : '🔒 as lendárias do Paul ainda estão trancadas'),
      h('small', {}, 'o combo da Lojinha libera todas as 6. as do Show você já pode ter!'),
      h('div', { class: 'sa-acoes' }, h('a', { class: 'btn primary', href: '#/lojinha' }, 'ver o combo'), h('button', { type: 'button', class: 'btn', onclick: o.enviarPrint }, 'já comprei: mandar o print')));

  const natal = h('small', { class: 'sa-natal' }, '🎄 Cards de Eventos: jogue o evento de natal e garanta as suas!');
  notaShow.append(natal);
  /* ---- página do evento de natal (cards à mostra, trancadas) ---- */
  const nNatal = (o.natal || []).filter((c) => o.temNatal && o.temNatal(c)).length;
  const natalPg = h('article', { class: 'sa-pg sa-natalpg', 'aria-label': 'Cards de Eventos: Natal' },
    h('div', { class: 'sa-nt-topo' }, h('b', {}, 'CARDS DE EVENTOS'), h('span', {}, '🎄 EVENTO DE NATAL'), h('small', {}, `aluno: ${nome}`)),
    h('div', { class: 'sa-nt-grade' }, ...(o.natal || []).map((c) => { const tem = o.temNatal && o.temNatal(c);
      return h('button', { type: 'button', class: `sa-nt-card${tem ? '' : ' sa-bloq'}`, 'aria-label': `${c.nome}, card de natal${tem ? '' : ', em breve'}`, onclick: () => o.ver(c, !tem, 'natal') },
        h('img', { src: c.img, alt: '', loading: 'lazy', draggable: 'false' }), tem ? null : h('span', { class: 'sa-cad', 'aria-hidden': 'true' }, '🔒')); })),
    h('p', { class: 'sa-nt-rod' }, nNatal === (o.natal || []).length ? 'coleção completa! 🎄' : 'jogue o evento de natal pra liberar'));
  const notaNatal = nota('sa-n-av', h('b', {}, '🎄 evento de natal'), h('small', {}, 'Cards de Eventos: jogue os 5 desafios (25/12 às 9h até 31/12) e libere as 4 figurinhas.'), h('small', {}, `${nNatal}/${(o.natal || []).length} liberadas`));
  /* ---- Ano Novo (arte da Bea, 4 espaços) e os próximos eventos ---- */
  const nAno = EVL.CARTAS.filter((c) => o.temEvento && o.temEvento(c)).length;
  const anoPg = h('article', { class: 'sa-pg sa-anopg', 'aria-label': 'Cards de Eventos: Ano Novo' },
    h('img', { class: 'sa-ano-bg', src: 'assets/eventos/pagina-anonovo.webp', alt: '', draggable: 'false' }),
    ...EVL.CARTAS.map((c, i) => (o.temEvento && o.temEvento(c) ? h('img', { class: `sa-ano-slot s${i}`, src: c.img, alt: c.nome, draggable: 'false' }) : null)));
  const notaAno = nota('sa-n-av', h('b', {}, '🎆 evento de ano novo'), h('small', {}, EVL.PRONTO && Date.now() >= EVL.AVISO_DE ? `a partir de 31/12, na aba Eventos do Início. vença os 6 jogos. ${nAno}/4 liberadas` : 'em breve'));
  const breve = (nome, sel) => [h('article', { class: 'sa-pg sa-natalpg sa-brevepg', 'aria-label': `${nome}, em breve` },
    h('div', { class: 'sa-nt-topo' }, h('b', {}, 'CARDS DE EVENTOS'), h('span', {}, `${sel} ${nome.toUpperCase()}`)), h('p', { class: 'sa-breve' }, 'em breve')),
  nota('sa-n-av', h('b', {}, `${sel} ${nome}`), h('small', {}, 'em breve no seu álbum')), nome];
  const paginas = [[capa, notaCapa, 'capa'], [show, notaShow, 'Show'], [natalPg, notaNatal, 'Natal'], [anoPg, notaAno, 'Ano Novo'], breve('Férias', '🌴'), breve('Volta às aulas', '🎒')];
  // as lendárias do Paul ficam na própria coleção (2º lugar do álbum)
  const trilho = h('div', { class: 'sa-trilho', role: 'list' }, ...paginas.map(([pg, nt]) => h('section', { class: 'sa-folha', role: 'listitem' }, pg, nt)));
  const pontos = h('div', { class: 'sa-pontos', role: 'tablist', 'aria-label': 'páginas do álbum' }, ...paginas.map(([, , nm], i) => h('button', { type: 'button', role: 'tab', 'aria-label': `página ${nm}`, onclick: () => ir(i) })));
  const atual = () => Math.round(trilho.scrollLeft / Math.max(1, trilho.clientWidth));
  const marca = () => { const a = atual(); [...pontos.children].forEach((d, i) => d.classList.toggle('on', i === a)); };
  const ir = (i) => trilho.scrollTo({ left: i * trilho.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  trilho.addEventListener('scroll', () => requestAnimationFrame(marca), { passive: true });
  const el = h('div', { class: 'sa' }, trilho, pontos);
  requestAnimationFrame(marca);
  return { el, ir };
}
