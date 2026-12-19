// Vitrine da Lojinha Beaterista (nova, nov/2026): carrossel de banners, Passe, Universo Robôterista, A banca do Paul, combos, músicos e "experimente grátis".
// Produtos, preços e links vêm de js/loja-config.js (nada muda lá); a ARRUMAÇÃO vem de js/loja-vitrine-config.js.
import { h } from '../util.js';
import { toast } from '../ui.js';
import { PASSE, PRODUTOS, AVISO_DIGITAL, DENTRO, BANNER_COMBOS } from '../loja-config.js';
import { precoPasse } from '../passe-preco.js';
import { URL_CARTAO, URL_PIX, pixAtivo } from '../oferta.js';
import { abrirEscolha } from '../escolha-pagamento.js';
import { GRATIS } from '../amostra.js';
import * as AC from '../acesso.js';
import { premios } from './premios.js';
import { BANNERS, TELAS_PASSE, PILARES_PASSE, UNIVERSO, BANCA, MUSICOS, COMECE, COMBOS, COMBO_ITENS, GRATIS_ITENS, LOJA_ENXUTA, COMBOS_VISIVEIS, TOCA_VISIVEIS } from '../loja-vitrine-config.js';

const CONTATO = 'fale com a equipe #BeateristaTeam pelo WhatsApp (18) 99180-4150';
const prod = (id) => PRODUTOS.find((p) => p.id === id);
const num = (s) => parseFloat(String(s || '').replace('R$', '').replace(/\./g, '').replace(',', '.').trim());
const brl = (n) => `R$ ${n.toFixed(2).replace('.', ',')}`;
const reduzido = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rolar = (el) => el && el.scrollIntoView({ behavior: reduzido() ? 'auto' : 'smooth', block: 'start' });

// ---------- compra (sempre por um adulto) ----------
let adultoOk = false;
function abrirPagamento(item) {
  if (item.link) { const w = window.open(item.link, '_blank', 'noopener'); if (!w) location.href = item.link; return; }
  toast(`esse material chega em breve na Lojinha. ${CONTATO}`, { ms: 5200 });
}
/** Pagamento é com um responsável: uma confirmação simples antes de abrir a página de compra (vale pra sessão inteira). */
function comAdulto(item) {
  if (adultoOk || !item.link) { abrirPagamento(item); return; }
  const dlg = h('dialog', { class: 'lj-dlg ljv-adulto', 'aria-label': 'Compra com um responsável' },
    h('div', { class: 'ljv-adulto-i' }, h('img', { src: paulLoja(), alt: '', width: 96, height: 96 }),
      h('h3', {}, 'a compra é com um adulto'),
      h('p', {}, 'o pagamento é feito por um responsável, na página de pagamento. ', AVISO_DIGITAL),
      h('button', { type: 'button', class: 'lj-btn amarelo', onclick: () => { adultoOk = true; dlg.close(); abrirPagamento(item); } }, 'sou responsável, continuar'),
      h('button', { type: 'button', class: 'ljv-sec', onclick: () => dlg.close() }, 'voltar')));
  dlg.addEventListener('close', () => dlg.remove()); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  document.body.append(dlg); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
}
/** Abre a janela "como você quer pagar?" (Pix ou cartão, js/escolha-pagamento.js); sem Pix liberado, vai direto pro cartão (Hotmart). */
const escolhaPasse = () => { if (pixAtivo()) { abrirEscolha('lojinha'); return; } const w = window.open(URL_CARTAO, '_blank', 'noopener'); if (!w) location.href = URL_CARTAO; };
const botao = (txt, item, cls = '') => (item.link
  ? h('button', { type: 'button', class: `lj-btn ${cls}`.trim(), onclick: () => comAdulto(item), 'data-id': item.id || 'passe' }, txt, h('b', { 'aria-hidden': 'true' }, '›'))
  : h('button', { type: 'button', class: `lj-btn breve ${cls}`.trim(), onclick: () => abrirPagamento(item), 'data-id': item.id || 'passe' }, 'em breve'));

// ---------- fotos grandes (zoom das páginas) ----------
function ampliar(p, inicio = 0) {
  const fotos = p.fotos && p.fotos.length ? p.fotos : [p.img];
  const dlg = h('dialog', { class: 'lj-dlg', 'aria-label': p.nome },
    h('div', { class: 'lj-dtop' }, h('b', {}, p.nome), h('button', { type: 'button', class: 'lj-x', 'aria-label': 'fechar', onclick: () => dlg.close() }, '✕')),
    (DENTRO[p.id] || []).length ? h('ul', { class: 'ljv-dentro' }, ...DENTRO[p.id].slice(0, 4).map((x) => h('li', {}, x))) : null,
    h('div', { class: 'lj-fotos' }, ...fotos.slice(0, 3).map((f, i) => h('div', { class: `lj-foto${i > 0 ? ' marca' : ''}`, oncontextmenu: (e) => e.preventDefault() }, h('img', { src: f, alt: `${p.nome}, página ${i + 1}`, decoding: 'async', draggable: 'false' })))),
    h('div', { class: 'lj-dbot' }, botao('Adquirir', p)));
  dlg.addEventListener('close', () => dlg.remove()); dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  document.body.append(dlg); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  if (inicio) requestAnimationFrame(() => { const f = dlg.querySelectorAll('.lj-foto')[inicio]; if (f) f.scrollIntoView({ block: 'start' }); });
}

// ---------- carrossel horizontal (deslize + setas + pontinhos) ----------
function carrossel(itens, { rotulo, cls = '', pontos = true } = {}) {
  const trilho = h('div', { class: 'ljv-trilho', tabindex: '0', role: 'group', 'aria-label': rotulo }, ...itens);
  const passo = () => { const a = trilho.firstElementChild, b = a && a.nextElementSibling; return a && b ? b.offsetLeft - a.offsetLeft : trilho.clientWidth * 0.8; };
  const mover = (d) => trilho.scrollBy({ left: d * passo(), behavior: reduzido() ? 'auto' : 'smooth' });
  const ant = h('button', { type: 'button', class: 'ljv-seta ant', 'aria-label': 'anterior', onclick: () => mover(-1) }, '‹');
  const prox = h('button', { type: 'button', class: 'ljv-seta prox', 'aria-label': 'próximo', onclick: () => mover(1) }, '›');
  const pts = pontos && itens.length > 1 ? h('div', { class: 'ljv-pts', 'aria-hidden': 'true' }, ...itens.map(() => h('i', {}))) : null;
  let raf = 0;
  const atualiza = () => {
    raf = 0;
    const filhos = [...trilho.children]; if (!filhos.length) return;
    const x = trilho.scrollLeft + trilho.clientWidth / 2;
    let i = 0, melhor = Infinity; filhos.forEach((f, k) => { const d = Math.abs(f.offsetLeft + f.offsetWidth / 2 - x); if (d < melhor) { melhor = d; i = k; } });
    if (pts) [...pts.children].forEach((p, k) => p.classList.toggle('on', k === i));
    ant.disabled = trilho.scrollLeft < 4; prox.disabled = trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 4;
    ant.hidden = prox.hidden = trilho.scrollWidth <= trilho.clientWidth + 4;
  };
  trilho.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(atualiza); }, { passive: true });
  trilho.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); mover(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); mover(-1); } });
  window.addEventListener('resize', atualiza);
  setTimeout(atualiza, 60); setTimeout(atualiza, 600);
  return h('div', { class: `ljv-car ${cls}`.trim() }, trilho, ant, prox, pts);
}

const precoEl = (p) => (p.preco ? h('b', { class: 'ljv-preco' }, p.precoDe ? [h('s', { class: 'lj-de', 'aria-label': `de ${p.precoDe}` }, p.precoDe), ' por '] : null, p.preco) : null);

// ---------- produtos: capas grandes + painel com as páginas por dentro ----------
function produtos(ids, { classe = '' } = {}) {
  const raiz = h('div', { class: `ljv-prods ${classe}`.trim() });
  const painel = h('article', { class: 'ljv-painel', 'aria-live': 'polite' });
  let sel = '';
  function desenharPainel(p) {
    const fotos = p.fotos && p.fotos.length ? p.fotos : [p.img];
    painel.replaceChildren(
      h('div', { class: 'ljv-p-top' }, h('h3', {}, p.nome), p.tag ? h('span', { class: 'lj-selo' }, p.tag) : null),
      p.selo ? h('span', { class: 'ljv-selo' }, p.selo) : null,
      fotos.length ? h('button', { type: 'button', class: 'ljv-dentro-link', 'aria-expanded': 'false', onclick: (e) => { const ab = painel.classList.toggle('aberto'); e.currentTarget.setAttribute('aria-expanded', String(ab)); e.currentTarget.textContent = ab ? 'esconder o por dentro ▴' : 'ver por dentro ▾'; } }, 'ver por dentro ▾') : null,
      fotos.length ? carrossel(fotos.slice(0, 3).map((f, i) => h('button', { type: 'button', class: `ljv-pag${i > 0 ? ' marca' : ''}`, 'aria-label': `ver a página ${i + 1} de ${p.nome}`, onclick: () => ampliar(p, i), oncontextmenu: (e) => e.preventDefault() },
        h('img', { src: f, alt: `${p.nome}, página ${i + 1}`, loading: 'lazy', draggable: 'false', onerror: (e) => { const b = e.target.closest('.ljv-pag'); if (b) b.remove(); } }))), { rotulo: `páginas de ${p.nome}`, cls: 'ljv-paginas' }) : null,
      h('div', { class: 'ljv-compra' }, precoEl(p), botao('Adquirir', p, 'amarelo')));
    painel.classList.remove('pop'); void painel.offsetWidth; painel.classList.add('pop');
  }
  function escolher(p, el) {
    sel = p.id;
    raiz.querySelectorAll('.ljv-cap').forEach((c) => { c.classList.toggle('on', c === el); c.setAttribute('aria-pressed', String(c === el)); });
    desenharPainel(p);
  }
  function montar(lista) {
    const ps = lista.map(prod).filter(Boolean);
    const capas = ps.map((p) => {
      const b = h('button', { type: 'button', class: 'ljv-cap', 'aria-pressed': 'false', 'aria-label': `ver ${p.nome}`, 'data-id': p.id }, h('img', { src: p.img, alt: p.nome, width: p.w || 640, height: p.h || 800, loading: 'lazy', draggable: 'false' }));
      b.addEventListener('click', () => { b.classList.remove('toque'); void b.offsetWidth; b.classList.add('toque'); escolher(p, b); });
      return b;
    });
    raiz.replaceChildren(carrossel(capas, { rotulo: 'materiais', cls: 'ljv-capas' }), painel);
    if (ps.length) escolher(ps.find((p) => p.id === sel) || ps[0], capas[Math.max(0, ps.findIndex((p) => p.id === sel))]);
  }
  montar(ids);
  raiz.trocar = (lista) => { sel = ''; montar(lista); };
  return raiz;
}

// ---------- partes da página ----------
const secao = (id, titulo, sub, paul, ...filhos) => h('section', { class: `ljv-s ljv-s-${id}`, id: `lj-${id}`, 'aria-labelledby': `lj-${id}-t` },
  h('header', { class: 'ljv-s-top' }, h('div', {}, h('h2', { id: `lj-${id}-t` }, titulo), sub ? h('p', {}, sub) : null), paul ? h('img', { class: 'ljv-host', src: paul.src, alt: paul.alt || '', width: 64, height: 64, loading: 'lazy' }) : null), ...filhos);

function banners() {
  const acao = (b) => (b.tipo === 'passe' ? escolhaPasse() : rolar(document.getElementById(`lj-${b.alvo}`)));
  const slides = BANNERS.filter((b) => b.tipo !== 'passe' || !AC.liberado()).map((b) => (b.arte
    ? h('button', { type: 'button', class: 'ljv-banner arte', 'aria-label': b.alt, 'data-id': b.id, onclick: () => acao(b) }, h('img', { src: b.img, alt: b.alt, width: b.w, height: b.h, draggable: 'false' }))
    : h('button', { type: 'button', class: `ljv-banner faixa f-${b.id}`, 'aria-label': b.alt, 'data-id': b.id, onclick: () => acao(b) },
      h('img', { src: b.img, alt: '', width: 96, height: 96, draggable: 'false' }),
      h('span', { class: 'ljv-faixa-t' }, h('small', {}, b.rotulo), h('b', {}, b.titulo), b.tipo === 'passe' ? h('em', {}, precoPasse().atual) : null), h('i', { 'aria-hidden': 'true' }, '›'))));
  return carrossel(slides, { rotulo: 'destaques da lojinha', cls: 'ljv-banners' });
}

function passe() {
  const pr = precoPasse();
  const telas = TELAS_PASSE.map((t) => h('figure', { class: `ljv-tela k-${t.k}` }, h('img', { src: t.img, alt: `Tela real do app: ${t.legenda}`, width: t.w, height: t.h, loading: 'lazy', draggable: 'false' }), h('figcaption', {}, t.legenda)));
  return secao('passe', 'Dentro do passe', 'jogos, instrumentos virtuais, desafios e figurinhas', { src: paulLoja(), alt: 'Paul' },
    carrossel(telas, { rotulo: 'telas reais do app', cls: 'ljv-telas', pontos: false }),
    h('div', { class: 'ljv-chips' }, ...PILARES_PASSE.map(([k, t]) => h('span', { class: `ljv-chip k-${k}` }, t))),
    h('div', { class: 'ljv-passe' },
      h('div', { class: 'ljv-passe-info' }, h('b', { class: 'ljv-doze' }, h('span', {}, '12'), ' meses de acesso'), h('p', {}, 'pagamento único, sem mensalidade')),
      h('div', { class: 'ljv-passe-preco' }, h('b', { class: 'ljv-preco grande' }, pr.atual), pr.oferta ? h('small', { class: 'lj-de' }, `de ${pr.de} · até ${pr.ate}`) : null),
      h('button', { type: 'button', class: 'lj-btn amarelo', 'data-id': 'passe', onclick: escolhaPasse }, 'Adquirir o passe', h('b', { 'aria-hidden': 'true' }, '›'))));
}

const FRASES_COMBO = {
  'combo-ensina': 'o caminho completo: teoria, ritmo e prática. mais de 200 páginas e 48 atividades pra imprimir',
  'combo-brincando': 'jogo da memória, colorir e jogo de cartas: a criança aprende música brincando, sem tela',
  'combo-cards': '360 cartas pra imprimir, recortar e revisar: estudar fica um jogo',
};
/** Cupom do combo (ex.: BEATERISTAPLAY, 20%): só aparece depois da data de início, com o preço final calculado. */
function cupomEl(c, alvo) {
  const k = c.cupom; if (!k || Date.now() < Date.parse(k.desde) || !alvo.preco) return null;
  const v = parseFloat(String(alvo.preco).replace(/[^\d,]/g, '').replace(',', '.')); if (!v) return null;
  const fim = `R$ ${(Math.round(v * (100 - k.off)) / 100).toFixed(2).replace('.', ',')}`;
  return h('small', { class: 'ljv-cupom' }, `com o cupom `, h('b', {}, k.codigo), `: ${k.off}% off, fica ${fim}`);
}
function combo(c) {
  const itens = (COMBO_ITENS[c.id] || []).map(prod).filter(Boolean);
  const alvo = c.link ? c : c.provisorio ? { id: c.id, nome: c.provisorio.nome, preco: c.provisorio.preco, link: c.provisorio.link } : c;
  // sem conta de economia (pedido da Bea): em vez disso uma frase que mostra aos pais por que vale a pena
  const frase = FRASES_COMBO[c.id] || '';
  const breve = !alvo.link;
  return h('article', { class: 'ljv-combo', 'data-id': c.id },
    h('div', { class: 'ljv-combo-itens', style: `--n:${itens.length}`, 'aria-label': 'o que vem no combo' }, ...itens.map((p) => h('button', { type: 'button', class: 'ljv-mini', 'aria-label': `ver ${p.nome}`, onclick: () => ampliar(p) }, h('img', { src: p.img, alt: p.nome, loading: 'lazy', draggable: 'false' })))),
    h('div', { class: 'ljv-combo-fim' },
      h('div', { class: 'ljv-combo-nome' }, h('b', {}, c.nome), h('small', {}, frase || `${c.itens.length || itens.length} materiais`)),
      h('div', { class: 'ljv-combo-preco' }, alvo.preco ? h('b', { class: 'ljv-preco' }, c.precoDe ? [h('s', { class: 'lj-de' }, c.precoDe), ' ', alvo.preco] : alvo.preco) : null, cupomEl(c, alvo))),
    breve ? h('button', { type: 'button', class: 'lj-btn breve', onclick: () => abrirPagamento({}) }, 'em breve') : botao(c.link ? 'Adquirir' : 'Levar o jogo', alvo, 'amarelo'));
}

function banca() {
  const prateleira = produtos(BANCA[0].ids, { classe: 'ljv-banca-prods' });
  const chips = h('div', { class: 'ljv-cats', role: 'group', 'aria-label': 'prateleiras da banca' }, ...BANCA.map((c, i) => h('button', { type: 'button', class: `ljv-cat${i === 0 ? ' on' : ''}`, 'aria-pressed': String(i === 0), onclick: (e) => {
    chips.querySelectorAll('.ljv-cat').forEach((b) => { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-pressed', String(b === e.currentTarget)); });
    prateleira.trocar(c.ids);
  } }, c.nome)));
  return secao('banca', 'A banca do Paul', 'colorir, jogos e cartas pra imprimir: a coleção do Paul pra aprender brincando', { src: 'assets/entrada/paul-na-lojinha.webp', alt: 'Paul na banca' }, chips, prateleira);
}

function gratis() {
  const pl = (n, um, varios) => (n === 1 ? `1 ${um}` : `${n} ${varios}`);
  const g = `${pl(GRATIS.termos, 'termo do dicionário', 'termos do dicionário')}, ${pl(GRATIS.aulinha, 'passo da aulinha', 'passos da aulinha')}, ${pl(GRATIS.caca, 'partida de caça-palavras', 'partidas de caça-palavras')}, ${pl(GRATIS.cruzadinha, 'cruzadinha', 'cruzadinhas')} e o xilofone`;
  return secao('gratis', 'Experimente uma prova de cada', `sem código você já prova: ${g}`, { src: 'assets/paul/animacoes/web/paul-aceno.webp', alt: 'Paul acenando' },
    h('div', { class: 'ljv-gratis-grade' }, ...GRATIS_ITENS.filter((it) => !(LOJA_ENXUTA && it.enxuta === false)).map((it) => h('a', { class: 'ljv-gratis', href: it.href, onclick: it.href.startsWith('#lj-') ? (e) => { e.preventDefault(); rolar(document.getElementById(it.href.slice(1))); } : null }, h('img', { src: it.img, alt: '', loading: 'lazy', draggable: 'false' }), h('span', {}, h('b', {}, it.titulo), h('small', {}, it.frase))))));
}


// ---------- visual azul (pedido da Bea, 28/nov/2026): topo que vende, lendárias e barra de compra ----------
const irPara = (url) => { const w = window.open(url, '_blank', 'noopener'); if (!w) location.href = url; };
const comprarPix = () => (pixAtivo() ? irPara(URL_PIX) : escolhaPasse()); // alunos: a página de Pix (/pix/); sem Pix liberado, cai no caminho antigo (cartão)
const comprarCartao = () => irPara(URL_CARTAO);
const LENDARIAS_IMG = ['L01', 'L02', 'L03', 'L04', 'L05', 'L06'].map((c) => `assets/figurinhas/lendarias/${c}.webp`);

// Pauls animados da Lojinha (pedido da Bea, dez/2026): os 3 novos se revezam nos destaques (o de comemoração com confete saiu daqui).
const PAULS_LOJA = ['paul-oculos', 'paul-quadro', 'paul-colorindo'].map((n) => `assets/paul/animacoes/web/${n}.webp`);
let giroPaul = Math.floor(Math.random() * PAULS_LOJA.length);
const paulLoja = () => PAULS_LOJA[giroPaul++ % PAULS_LOJA.length];

/** ÁREA "Robôterista" (pra crianças): cabeçalho, a arte larga dos 3 combos, as frases de valor, os combos e a banca do Paul. Fica no topo da Lojinha. */
function areaRobo(combos, banca) {
  return h('section', { class: 'ljv-area ljv-area-robo', id: 'lj-robo', 'aria-label': 'Robôterista: materiais pra crianças' },
    h('div', { class: 'ljv-hero-top' },
      h('div', {}, h('small', { class: 'ljv-kick' }, 'área · pra crianças'), h('h1', {}, 'Robôterista'), h('p', { class: 'ljv-area-sub' }, 'o Paul ensina música brincando: apostilas, jogos e colorir pra imprimir')),
      h('img', { class: 'ljv-hero-paul', src: paulLoja(), alt: 'Paul', width: 140, height: 140 })),
    h('img', { class: 'ljv-combos-arte', src: BANNER_COMBOS.img, alt: BANNER_COMBOS.alt, width: BANNER_COMBOS.w, height: BANNER_COMBOS.h, draggable: 'false' }),
    h('ul', { class: 'ljv-vale' }, ...['pagamento único, sem mensalidade', 'PDF na hora: imprima quantas vezes quiser', 'feito pra imprimir com pouca tinta', 'brincar e aprender, sem tela'].map((t) => h('li', {}, t))),
    combos, banca);
}

/** Passe anual (acesso aos jogos): título, preço, botão do Pix e do cartão. Fica depois dos combos e da banca. */
function hero() {
  const pr = precoPasse();
  return h('section', { class: 'ljv-hero ljv-hero-passe', id: 'lj-acesso', 'aria-label': 'passe anual' },
    h('div', { class: 'ljv-hero-top' },
      h('div', {}, h('small', { class: 'ljv-kick' }, 'robôterista paul ensina'), h('h1', {}, 'Aprenda música ', h('br'), 'brincando com o Paul.')),
      h('img', { class: 'ljv-hero-paul', src: paulLoja(), alt: 'Paul', width: 140, height: 140 })),
    h('div', { class: 'ljv-hero-preco' },
      h('div', { class: 'ljv-hero-p' }, h('b', {}, pr.atual), h('small', {}, pr.oferta ? `no Pix · até ${pr.ate}` : 'no Pix')),
      h('div', { class: 'ljv-hero-chips' }, h('span', {}, '12 meses'), h('span', {}, 'até 2 aparelhos'), h('span', {}, 'código no e-mail'))),
    h('button', { type: 'button', class: 'ljv-cta', 'data-id': 'passe-pix', onclick: comprarPix }, 'Quero o passe · pagar no Pix'),
    h('button', { type: 'button', class: 'ljv-cta2', 'data-id': 'passe-cartao', onclick: comprarCartao }, `ou no cartão · ${pr.cartao}`));
}

/** Link da Lojinha dos alunos (quem recebe abre direto na aba do passe). */
const LINK_AMIGO = 'https://jogos.beaterista.com.br/#/lojinha/passe';
/** Pra quem já tem o passe: manda o convite pra um amigo (folha de compartilhar do celular; sem ela, copia o link). */
function convidar() {
  const texto = 'Olha o passe do Beaterista Play: jogos, aulas e figurinhas pra aprender música brincando com o Paul 🎧';
  const enviar = async () => {
    try { if (navigator.share) { await navigator.share({ title: 'Beaterista Play', text: texto, url: LINK_AMIGO }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${texto} ${LINK_AMIGO}`); toast('link copiado: cole na conversa do seu amigo'); } catch (e) { toast(LINK_AMIGO); }
  };
  return h('section', { class: 'ljv-convite', id: 'lj-convite', 'aria-label': 'mandar pra um amigo' },
    h('div', {}, h('small', { class: 'ljv-kick' }, 'passe aberto ✓'), h('b', {}, 'Manda pra um amigo'), h('p', {}, 'compartilhe o link do passe e ele escolhe Pix ou cartão.')),
    h('button', { type: 'button', class: 'ljv-cta', 'data-id': 'passe-compartilhar', onclick: enviar }, 'compartilhar'));
}

/** As 6 figurinhas lendárias (preto e dourado): só quem compra o combo ganha. */
function lendarias() {
  return h('section', { class: 'ljv-lend', id: 'lj-lendarias', 'aria-labelledby': 'lj-lendarias-t' },
    h('small', { class: 'ljv-kick' }, 'exclusivas · lendárias'), h('h2', { id: 'lj-lendarias-t' }, '6 figurinhas que só quem compra o combo ganha'),
    h('div', { class: 'ljv-fan', 'aria-hidden': 'true' }, ...LENDARIAS_IMG.map((src, i) => h('img', { src, alt: '', loading: 'lazy', draggable: 'false', style: `--i:${i}` }))),
    h('p', {}, 'preto e dourado, fora da roleta. aparecem no seu álbum depois da compra.'));
}


const ALVO = { cards: 'banca', ensina: 'universo', evoluir: 'comece' }; // rotas antigas #/lojinha/<seção>

/** CENTRAL DE PARTICIPAÇÃO na Lojinha (no lugar do "Bônus" repetido lá em cima): 4 opções pequenas + o Giro Especial. Os prêmios do passe continuam na aba Bônus. */
function participe() {
  const op = (href, ico, t, s) => h('a', { class: 'ljv-part-op', href }, h('img', { src: `assets/participacao/${ico}.webp`, alt: '', decoding: 'async', loading: 'lazy' }), h('span', {}, h('b', {}, t), h('small', {}, s)));
  // fechada por padrão (pedido da Bea): só o título e a frase aparecem; toca pra abrir as 4 opções. Assim a lojinha já aparece logo embaixo.
  const sec = h('details', { class: 'ljv-participe', id: 'lj-participe', hidden: true, 'aria-label': 'Central de Participação' },
    h('summary', { class: 'ljv-part-cab' }, h('h2', {}, 'Participe do Play'), h('small', {}, 'responda, conte e peça: ganhe um Giro Especial surpresa'), h('i', { class: 'ljv-part-seta', 'aria-hidden': 'true' }, '›')),
    h('div', { class: 'ljv-part-grade' }, op('#/participa/pesquisa', 'ico-pesquisa', 'Pesquisa', 'ganhe um Giro Especial'), op('#/participa/depoimento', 'ico-experiencia', 'Sua experiência', 'texto, áudio ou vídeo'), op('#/participa/pedidos', 'ico-pedidos', 'Pedidos', 'novos jogos e fases'), op('#/participa/artistas', 'ico-artistas', 'Bandas e artistas', 'quem você quer ver')),
    h('a', { class: 'ljv-part-giro', href: '#/participa/giro' }, h('img', { src: 'assets/participacao/estrela.webp', alt: '', decoding: 'async' }), 'ver meu Giro Especial ›'));
  import('../participacao/api.js').then((m) => m.disponivel()).then((ok) => { sec.hidden = !ok; }).catch(() => {}); // só aparece quando o banco já tem a Central (migração 025)
  return sec;
}

/** `secao` = rota antiga (cards | ensina | evoluir) ou id de seção: abre a vitrine já rolada até lá. `opts.abrirCodigo` = folha "já tenho meu código". */
export function vitrine(secao_ = '', { abrirCodigo, inicio = '#/inicio' } = {}) {
  const universo = secao('universo', 'Universo Robôterista', 'as apostilas do Paul: toque na capa e folheie por dentro', { src: 'assets/entrada/paul-professor.webp', alt: 'Paul professor' }, produtos(UNIVERSO));
  const comboLista = LOJA_ENXUTA ? COMBOS.filter((c) => COMBOS_VISIVEIS.includes(c.id)) : COMBOS;
  const comece = secao('comece', 'Comece por aqui', 'bateria, teclado e violão do zero, pra adolescentes e adultos', { src: 'assets/paul/animacoes/web/paul-pensativo.webp', alt: 'Paul pensando' }, produtos(LOJA_ENXUTA ? TOCA_VISIVEIS : COMECE));
  const combos = secao('combos', 'Combos completos', 'cada combo reúne tudo de um jeito de aprender', { src: 'assets/paul/animacoes/web/paul-bau.webp', alt: 'Paul com o baú' }, ...comboLista.map(combo));
  const resp = h('details', { class: 'ljv-resp' },
    h('summary', {}, 'para os responsáveis: pagamento e informações'),
    h('ul', {}, h('li', {}, AVISO_DIGITAL), h('li', {}, 'o passe: 12 meses de acesso, pagamento único por pix ou cartão, direto no link de pagamento (sem precisar do WhatsApp). os materiais são vendidos à parte, cada um na sua página da Hotmart.'), h('li', {}, CONTATO)),
    h('a', { class: 'ljv-link', href: '#/jogos/relatorio' }, 'ver o que cada jogo desenvolve ›'));
  const prem = premios(); // só quem tem o passe (código válido) vê os prêmios; quem não tem vê o Passe à venda
  const nav = [['participe', 'Participe'], ['lendarias', 'Lendárias'], ['acesso', 'Passe'], ['gratis', 'Grátis']];
  const topo = h('div', { class: 'ljv-topo' },
    h('div', { class: 'ljv-topo-l' }, h('a', { class: 'ljv-link', href: inicio }, '‹ voltar ao início'), h('button', { type: 'button', class: 'ljv-link', onclick: () => (abrirCodigo ? abrirCodigo() : toast('digite o código no fim da página')) }, 'já tenho um código')),
    h('nav', { class: 'ljv-nav', 'aria-label': 'seções da lojinha' }, ...nav.map(([id, t]) => h('button', { type: 'button', onclick: () => { if (id === 'premios') abrirAba('premios'); if (id === 'lendarias') abrirAba('robo'); if (id === 'acesso' && prem) { abrirAba('passe'); return; } { const alvo = document.getElementById(`lj-${id}`); if (id === 'participe' && alvo) alvo.open = true; rolar(alvo); }; } }, t))));
  const faixaParticipe = participe();
  // 2 abas (pedido da Bea): "Comece por aqui" (do zero, adolescentes e adultos) e "Robôterista Ensina" (combos, banca e apostilas pra crianças)
  const painelComece = h('div', { class: 'ljv-painel-aba', id: 'lj-aba-comece', role: 'tabpanel', hidden: true }, comece);
  const painelRobo = h('div', { class: 'ljv-painel-aba', id: 'lj-aba-robo', role: 'tabpanel' }, areaRobo(combos, LOJA_ENXUTA ? null : banca()), LOJA_ENXUTA ? null : universo);
  const painelPrem = prem ? h('div', { class: 'ljv-painel-aba', id: 'lj-aba-premios', role: 'tabpanel', hidden: true }, prem) : null; // 3ª aba, só pra quem tem o passe
  const painelPasse = prem ? h('div', { class: 'ljv-painel-aba', id: 'lj-aba-passe', role: 'tabpanel', hidden: true }, convidar(), hero(), passe()) : null; // 4ª aba, só pra quem já tem o passe: adquirir de novo + compartilhar
  const lend = lendarias(); // só aparece na aba Robôterista Ensina (só o combo do Robôterista libera essas figurinhas)
  const ABAS = LOJA_ENXUTA ? [['robo', 'Robôterista Ensina', painelRobo], ['comece', 'Comece por aqui', painelComece]] : [['comece', 'Comece por aqui', painelComece], ['robo', 'Robôterista Ensina', painelRobo]];
  const ABAS_MAIS = [ ...(prem ? [['premios', 'Brindes', painelPrem], ['passe', 'Passe', painelPasse]] : [])];
  ABAS.push(...ABAS_MAIS);
  const botoes = ABAS.map(([id, t]) => h('button', { type: 'button', class: 'ljv-aba', role: 'tab', 'data-aba': id, onclick: () => abrirAba(id) }, t));
  function abrirAba(id) { lend.hidden = id !== 'robo'; /* as lendárias vêm só com o combo do Robôterista */ ABAS.forEach(([k, , p], i) => { const on = k === id; p.hidden = !on; botoes[i].classList.toggle('on', on); botoes[i].setAttribute('aria-selected', String(on)); }); }
  const abasEl = h('div', { class: 'ljv-abas', role: 'tablist', 'aria-label': 'escolha por onde começar' }, ...botoes);
  const heroEl = prem ? null : hero(); // quem já tem o passe vê os prêmios no topo; quem não tem vê o passe depois das abas
  const raiz = h('div', { class: 'ljv ljv-azul bmr' }, topo, faixaParticipe, abasEl, painelRobo, painelComece, painelPrem, painelPasse, lend, heroEl, heroEl ? passe() : null, banners(), gratis(), resp);
  const NA_ABA = { premios: 'premios', passe: prem ? 'passe' : 'robo', acesso: prem ? 'passe' : 'robo', comece: 'comece', evoluir: 'comece', musicos: 'comece', adultos: 'comece', robo: 'robo', combos: 'robo', banca: 'robo', universo: 'robo', ensina: 'robo', cards: 'robo' };
  abrirAba(NA_ABA[secao_] || 'robo'); // abre a aba onde está o que a pessoa pediu (padrão: Robôterista Ensina, com os combos)
  const alvo = ALVO[secao_] || (secao_ && document.getElementById ? secao_ : '');
  if (alvo) setTimeout(() => rolar(raiz.querySelector(`#lj-${alvo}`)), 350);
  return raiz;
}
