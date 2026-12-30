// Tela do Ranking dos alunos: setinhas pro lado trocam o quadro (mundos terminados, chegou mais longe, mais figurinhas, quem mais estudou, Eco);
// pódio com 1º, 2º e 3º lugar e o nome, e a lista até o 10º. Quadros de figurinhas e estudos têm "este mês" e "de sempre". Dados em ranking-dados.js / ranking-envio.js.
import { h } from '../util.js';
import { banner, sheet, toast } from '../ui.js';
import * as RK from '../ranking.js';
import { CATEGORIAS, anda, podio, quadro, textoUnidade, MEDALHAS, degrau, legendaDetalhe, NOME_JOGO, NOME_ESTUDO } from '../ranking-dados.js';
import * as EV from '../ranking-envio.js';
import { icone } from '../ranking-icones.js';
// medalhas, coroa, taça e selo Top 10: artes da Bea (assets/ranking/*.webp)
const MEDALHA_IMG = { 1: 'assets/ranking/medalha-ouro.webp', 2: 'assets/ranking/medalha-prata.webp', 3: 'assets/ranking/medalha-bronze.webp' };
const IMG = (n, cls, w, hh) => h('img', { class: cls, src: `assets/ranking/${n}.webp`, alt: '', width: w, height: hh, decoding: 'async', draggable: 'false' });

export function mount(view, { semBanner = false } = {}) {
  let i = 0; let periodo = 'mes'; let gone = false; let nums = null; let req = 0;
  const raiz = h('section', { class: 'rk', 'aria-label': 'ranking' });
  const cab = h('div', { class: 'rk-cab' }); const abas = h('div', { class: 'rk-abas', role: 'radiogroup', 'aria-label': 'período' }); const corpo = h('div', { class: 'rk-corpo', 'aria-live': 'polite' }); const pontos = h('div', { class: 'rk-pts', role: 'tablist', 'aria-label': 'quadros' }); const rodape = h('div', { class: 'rk-eu' });
  raiz.append(cab, pontos, abas, corpo, rodape);
  // duas vistas: os quadros de sempre e o hall da fama (semana com as molduras, de sempre com os selos)
  const palco = h('div', { class: 'rk-hall', hidden: true }); const vistas = h('div', { class: 'rk-vistas', role: 'radiogroup', 'aria-label': 'ver' });
  let vista = 'quadros'; let quando = 'semana'; let linhas = null;
  raiz.prepend(vistas); raiz.append(palco);
  function mostra() {
    const noHall = vista === 'hall';
    for (const el of [cab, pontos, abas, corpo, rodape]) el.hidden = noHall; palco.hidden = !noHall;
    vistas.replaceChildren(...[['quadros', 'quadros'], ['hall', 'hall da fama']].map(([v, t]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === vista), class: v === vista ? 'on' : '', onclick: () => { vista = v; mostra(); if (v === 'hall') RK.hall().then((r) => { linhas = r; if (!gone) pintaHall(); }); } }, t)));
    if (noHall) pintaHall();
  }
  function pintaHall() {
    const troca = h('div', { class: 'rk-abas', role: 'radiogroup', 'aria-label': 'período' }, ...[['semana', 'da semana'], ['sempre', 'de sempre']].map(([v, t]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === quando), class: v === quando ? 'on' : '', onclick: () => { quando = v; pintaHall(); } }, t)));
    if (!linhas) { palco.replaceChildren(troca, h('p', { class: 'rk-vazio' }, 'carregando…')); return; }
    const blocos = [['estrelas', 'Mais estrelas', ['estrela', 'estrelas']], ['figurinhas', 'Mais figurinhas', ['figurinha', 'figurinhas']], ['mundos', 'Mundos completos', ['mundo', 'mundos']]].map(([id, titulo, un]) => {
      const l = linhas.filter((r) => r.periodo === quando && r.board === id).sort((a, b) => a.posicao - b.posicao);
      const texto = (n) => `${n} ${un[n === 1 ? 0 : 1]}`;
      let dentro;
      if (!l.length) dentro = h('p', { class: 'rk-vazio' }, 'ninguém ainda nesta semana. seja o primeiro!');
      else if (quando === 'sempre') dentro = h('ol', { class: 'rk-selos' }, ...l.map((r) => h('li', { class: `p${r.posicao}${r.eu ? ' eu' : ''}` }, h('img', { src: `assets/ranking/selo-${r.posicao}.webp`, alt: `${r.posicao}º`, width: 72, height: 72 }), h('b', {}, r.nome), h('strong', {}, String(r.score)))));
      else dentro = h('div', { class: 'rk-fama' }, ...[l[1], l[0], l[2]].map((r) => (r ? h('div', { class: `p${r.posicao}${r.eu ? ' eu' : ''}` }, h('span', { class: 'rk-fav' }, h('em', {}, r.nome.slice(0, 1).toUpperCase()), h('img', { src: `assets/ranking/moldura-${['ouro', 'prata', 'bronze'][r.posicao - 1]}.webp`, alt: `${r.posicao}º` })), h('b', {}, r.nome), h('small', {}, texto(r.score))) : h('div', {}))));
      const meu = quando === 'semana' && l.find((r) => r.eu && !r.parcial);
      const postar = meu ? h('button', { type: 'button', class: 'btn primary wide rk-postar', onclick: () => import('../podio-card.js').then((P) => P.abrir({ posicao: meu.posicao, board: id, nome: meu.nome, score: meu.score })).catch(() => toast('não deu pra abrir agora.')) }, 'compartilhar meu pódio') : null;
      return h('section', { class: `rk-bloco b-${id}` }, h('h3', {}, titulo), dentro, postar);
    });
    const parcial = quando === 'semana' && linhas.some((r) => r.parcial);
    palco.replaceChildren(troca, ...blocos, h('p', { class: 'rk-nota' }, quando === 'sempre' ? 'atualiza sozinho' : parcial ? 'parcial: fecha sexta às 18h' : 'pódio da última sexta. usam a moldura a semana toda'));
  }
  const cat = () => CATEGORIAS[i]; const per = () => (cat().mensal ? periodo : 'geral');
  const vai = (d) => { i = anda(i, d); desenha(); };
  const seta = (d, rot) => h('button', { type: 'button', class: 'rk-seta', 'aria-label': rot, onclick: () => vai(d) }, icone(d < 0 ? 'seta_esq' : 'seta_dir', 'rk-seta-i'));

  const trono = h('p', { class: 'rk-det rk-trono', hidden: true });
  function mostraTrono(c) {
    trono.hidden = true; if (c.id !== 'eco' && c.id !== 'paulrush') return;
    RK.reinado(c.id).then((r) => { if (gone || !r || cat().id !== c.id) return; trono.textContent = `👑 ${r.nome} está há ${r.semanas} ${r.semanas === 1 ? 'semana' : 'semanas'} no topo`; trono.hidden = false; }).catch(() => {});
  }
  let ecoDe = new Map();
  function desenha() {
    queueMicrotask(() => mostraTrono(cat()));
    const c = cat(); nums = EV.coletar();
    cab.replaceChildren(seta(-1, 'quadro anterior'), h('div', { class: 'rk-tit' }, h('span', { class: 'rk-emo', 'aria-hidden': 'true' }, icone(c.id, 'rk-i rk-i-tit')), h('b', {}, c.titulo), h('small', {}, c.sub)), seta(1, 'próximo quadro'));
    pontos.replaceChildren(...CATEGORIAS.map((x, k) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === i), 'aria-label': x.titulo, class: k === i ? 'on' : '', onclick: () => { i = k; desenha(); } })));
    abas.replaceChildren(...(c.mensal ? [['mes', 'este mês'], ['geral', 'de sempre']] : [['geral', 'de sempre']]).map(([v, t]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(v === per()), class: v === per() ? 'on' : '', onclick: () => { periodo = v; desenha(); } }, t)));
    corpo.replaceChildren(h('p', { class: 'rk-vazio' }, 'carregando…')); const eu = Number(EV.meu(nums, c.id, per())) || 0; const minha = ++req;
    Promise.all([RK.topCodigo(quadro(c.id, per()), { fresh: true }), c.id === 'eco' ? RK.ecoInstrumentos() : []]).then(([rows, ed]) => { if (gone || minha !== req) return; ecoDe = new Map((Array.isArray(ed) ? ed : []).map((r) => [r.nome, r])); pinta(rows, c, eu); });
    rodape.replaceChildren(...(EV.aparecer() ? [h('span', {}, `você: ${textoUnidade(c, eu)}`), h('button', { type: 'button', class: 'btn small ghost rk-nome-b', onclick: () => escolherNome() }, 'meu nome no ranking')] : []), h('label', { class: 'rk-toggle' }, h('input', { type: 'checkbox', checked: EV.aparecer(), onchange: async (e) => { await EV.ligarAparecer(e.target.checked); desenha(); } }), h('span', {}, `aparecer no ranking como “${EV.nomeDoAluno() || 'seu nome'}”`)));
  }
  /** O ranking conta PESSOAS (pelo código): aqui a pessoa escolhe UM dos nomes que já usou pra aparecer (ex.: "Bê" ou "Beatriz M."). */
  async function escolherNome() {
    const p = await RK.meuPerfil(); if (!p || !p.ok) { toast('não consegui abrir agora. tente de novo com internet.', { ms: 3500 }); return; }
    const nomes = [...new Set([p.nome, p.padrao, ...(p.nomes || [])].filter(Boolean))]; let sel = p.nome || p.padrao || nomes[0] || '';
    sheet('Meu nome no ranking', (close) => {
      const lista = h('div', { class: 'rk-nomes', role: 'radiogroup', 'aria-label': 'nome que aparece' }, ...nomes.map((n) => h('button', { type: 'button', role: 'radio', class: `btn wide${n === sel ? ' primary' : ''}`, 'aria-checked': String(n === sel), onclick: (e) => { sel = n; lista.querySelectorAll('button').forEach((b) => { b.classList.toggle('primary', b === e.currentTarget); b.setAttribute('aria-checked', String(b === e.currentTarget)); }); } }, n)));
      const outro = h('input', { class: 'field', type: 'text', maxlength: 24, placeholder: 'ou escreva outro nome (aparece como "Maria S.")', 'aria-label': 'outro nome', oninput: (e) => { if (e.target.value.trim()) { sel = e.target.value.trim(); lista.querySelectorAll('button').forEach((b) => { b.classList.remove('primary'); b.setAttribute('aria-checked', 'false'); }); } } });
      return h('div', { class: 'sheet-body' }, h('p', { class: 'muted' }, 'o ranking conta você uma vez só, não importa quantos nomes você já usou. escolha qual aparece pros outros.'), lista, outro,
        h('button', { type: 'button', class: 'btn primary wide', onclick: async () => { const r = await RK.salvarPerfil(sel, true); if (r && r.ok) { toast(`pronto: você aparece como "${r.nome}"`, { ms: 3200 }); close(); desenha(); } else toast('esse nome não serve. use letras.', { ms: 3200 }); } }, 'salvar'));
    });
  }
  function fraseDegrau(d, c) {
    if (!d) return null;
    const t = d.tipo === 'topo' ? ['você está em 1º', d.vantagem > 0 ? `${textoUnidade(c, d.vantagem)} de vantagem` : 'empatado: faça mais 1 e dispare']
      : d.tipo === 'passar' ? [`faltam ${textoUnidade(c, d.falta)}`, `para passar ${d.nome}`] : [`faltam ${textoUnidade(c, d.falta)}`, 'para entrar no top 10'];
    if (d.tipo !== 'topo' && d.falta === 1) t[0] = `falta ${textoUnidade(c, 1)}`;
    return h('p', { class: 'rk-degrau' }, h('b', {}, t[0]), h('span', {}, t[1]));
  }
  /** Toque num nome: moldura e quantas vezes já fez top 1, 2 e 3. */
  function verPerfil(pos, nome) {
    const board = quadro(cat().id, per());
    sheet(nome, () => {
      const corpoP = h('div', { class: 'sheet-body rk-perfil' }, h('p', { class: 'muted' }, 'carregando…'));
      Promise.all([RK.topPodio(board), import('../molduras.js')]).then(([rows, M]) => {
        const r = (rows[pos - 1] && rows[pos - 1].nome === nome) ? rows[pos - 1] : rows.find((x) => x.nome === nome);
        if (!r) { corpoP.replaceChildren(h('p', { class: 'muted' }, 'não consegui abrir agora. tente de novo com internet.')); return; }
        const m = M.info(r.moldura);
        const degrau = (n, v) => h('div', { class: `rk-deg d${n}` }, h('b', {}, String(v)), h('i', {}, `top ${n}`));
        corpoP.replaceChildren(
          h('div', { class: `rk-av${m ? ' com' : ''}` }, h('span', { 'aria-hidden': 'true' }, nome.slice(0, 1).toUpperCase()), m ? h('img', { src: m.img, alt: '' }) : null),
          h('p', { class: 'rk-mnome' }, m ? `moldura ${m.nome}` : 'ainda sem moldura'),
          h('div', { class: 'rk-degs' }, degrau(2, r.top2), degrau(1, r.top1), degrau(3, r.top3)),
          h('p', { class: 'muted rk-desde' }, 'conta a cada sexta às 18h, somando todos os quadros'));
      });
      return corpoP;
    });
  }
  const toque = (x) => ({ role: 'button', tabindex: '0', 'aria-label': `ver o perfil de ${x.nome}`, onclick: () => verPerfil(x.pos, x.nome), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); verPerfil(x.pos, x.nome); } } });
  /** No Eco cada pessoa mostra os dois recordes: bateria e teclado. */
  function marca(c, x) {
    const e = c.id === 'eco' && ecoDe.get(x.nome);
    if (!e || !(e.bateria || e.teclado)) return textoUnidade(c, x.pontos);
    return h('span', { class: 'rk-eco' }, h('span', {}, `bateria ${e.bateria || '–'}`), h('span', {}, `teclado ${e.teclado || '–'}`));
  }
  function pinta(rows, c, eu) {
    const p = podio(rows); const euNomes = new Set((rows || []).filter((r) => r.eu).map((r) => String(r.name).toLowerCase())); const souEu = (nm) => euNomes.has(String(nm).toLowerCase());
    const passo = EV.aparecer() ? fraseDegrau(degrau(rows, eu), c) : null;
    if (!p.top3.length) { corpo.replaceChildren(h('div', { class: 'rk-vazio' }, IMG('taca', 'rk-taca', 84, 84), h('p', {}, per() === 'mes' ? 'ninguém pontuou neste mês ainda. seja o primeiro! o ranking do mês atualiza na hora que alguém pontua.' : 'ninguém ainda. seja o primeiro!'))); return; }
    const ordem = [p.top3[1], p.top3[0], p.top3[2]]; // 2º à esquerda, 1º no meio, 3º à direita
    const pod = h('div', { class: 'rk-podio' }, ...ordem.map((x) => (x ? h('div', { class: `rk-lugar l${x.pos}${souEu(x.nome) ? ' eu' : ''}`, ...toque(x) }, h('span', { class: 'rk-mold', 'aria-hidden': 'true' }, h('span', { class: 'rk-ini' }, x.nome.charAt(0).toLocaleUpperCase('pt-BR')), IMG(`moldura-${x.pos}`, 'rk-mold-img', 160, 160)), h('b', { class: 'rk-nome' }, x.nome), h('small', {}, marca(c, x)), h('i', { class: 'rk-base' }, h('img', { class: 'rk-i rk-i-med', src: MEDALHA_IMG[x.pos], alt: `${x.pos}º lugar`, width: 84, height: 84, decoding: 'async' }))) : h('div', { class: 'rk-lugar vazio' }))));
    const lista = p.resto.length ? h('div', { class: 'rk-top10' }, IMG('selo-top10', 'rk-selo', 30, 30), h('b', {}, 'top 10')) : null;
    const lista2 = p.resto.length ? h('ol', { class: 'rk-lista', start: 4 }, ...p.resto.map((x) => h('li', { class: souEu(x.nome) ? 'eu' : '', ...toque(x) }, h('span', { class: 'rk-pos' }, `${x.pos}º`), h('span', { class: 'rk-nm' }, x.nome), h('b', {}, marca(c, x))))) : null;
    const dentro = [...p.top3, ...p.resto].some((x) => souEu(x.nome));
    // 1º lugar de "mundos" e "estudos": em quais jogos / estudos ele conseguiu esse número (vem do aparelho dele; some se ainda não mandou)
    const det = (c.id === 'mundos' || c.id === 'estudos') && per() === 'geral' ? h('p', { class: 'rk-det', hidden: true }) : null;
    if (det) RK.top1Detalhe(quadro(c.id, 'geral')).then((r) => { if (gone || !det.isConnected || !r) return; const t = legendaDetalhe(r.detalhe, c.id === 'mundos' ? NOME_JOGO : NOME_ESTUDO); if (!t) return; det.textContent = `🥇 ${p.top3[0].nome} ${c.id === 'mundos' ? 'fechou mundos em' : 'estudou'}: ${t}`; det.hidden = false; }).catch(() => {});
    corpo.replaceChildren(...[trono, pod, passo, det, lista, lista2, !passo && !dentro && eu > 0 && EV.aparecer() ? h('p', { class: 'rk-fora' }, 'você ainda não está entre os 10. continua que chega lá!') : null].filter(Boolean));
  }
  // ao vivo: enquanto a tela está aberta e visível, busca o quadro de novo a cada 20 s e repinta sem piscar (sem 'carregando…')
  const ao_vivo = setInterval(() => {
    if (gone || document.hidden) return; const c = cat(); const eu = Number(EV.meu(nums || EV.coletar(), c.id, per())) || 0; const minha = ++req;
    RK.topCodigo(quadro(c.id, per()), { fresh: true }).then((rows) => { if (gone || minha !== req || !Array.isArray(rows)) return; pinta(rows, c, eu); }).catch(() => {});
  }, 20000);
  // deslizar o dedo pro lado também troca o quadro
  let x0 = null; raiz.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  raiz.addEventListener('touchend', (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) vai(dx < 0 ? 1 : -1); }, { passive: true });
  const tecla = (e) => { if (e.key === 'ArrowLeft') vai(-1); else if (e.key === 'ArrowRight') vai(1); }; document.addEventListener('keydown', tecla);
  view.append(semBanner ? null : banner('Ranking', 'os melhores do app'), h('div', { class: semBanner ? '' : 'pad-x' }, raiz)); desenha(); mostra(); EV.agendar(500);
  import('../aviso-podio.js').then((A) => A.talvez()).catch(() => {});
  return () => { gone = true; clearInterval(ao_vivo); document.removeEventListener('keydown', tecla); };
}
