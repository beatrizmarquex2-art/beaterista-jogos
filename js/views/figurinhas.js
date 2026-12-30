// Álbum de figurinhas da Beaterista: coleções, espaços numerados, pacotes, colar, detalhe com zoom.
// Progresso salvo no registro 'figurinhas-album' do app (IndexedDB; sincroniza pela conta como o resto, quando há login).
import { premiosDasSemanas } from './premios-semana.js';
import { premioDaSemana } from '../premios-config.js';
import { ultimoJogo } from '../ultimo-jogo.js';
import { h, todayKey } from '../util.js';
import { banner, sheet, toast } from '../ui.js';
import * as store from '../store.js';
import { cardSVG } from '../figurinhas/card.js';
import * as L from '../figurinhas/album-logic.js';
import * as EST from '../figurinhas/estrelas.js';
import * as P from '../kids/progress.js';
import { createBook } from '../figurinhas/livro.js';
import { shareUI } from '../figurinhas/share-ui.js';
import * as Minhas from '../figurinhas/minhas.js';
import * as LEND from '../figurinhas/lendarias.js';
import * as NL from '../natal/logic.js';
import * as SHW from '../figurinhas/show-lendarias.js';
import * as NAT from '../figurinhas/natal-evento.js';
import { superAlbum } from '../figurinhas/super-album.js';
import * as RS from '../resgate.js';
import * as RM from '../figurinhas/roleta-maluca.js';
import { WALLPAPERS, PLANNERS, COLORIR_PAGINAS } from '../premios-config.js';
import * as CODE from '../codigo.js';
import * as D from '../figurinhas/dono.js';
import { rufo } from '../figurinhas/roleta-sfx.js';

const LENDARIAS_ON = true; // aba Lendárias liberada (pedido da Bea): por enquanto os espaços ficam trancados até as figurinhas chegarem
const TABS = ['Super Álbum', ...(LENDARIAS_ON ? ['Lendárias'] : []), 'Na mão', ...L.SECOES, 'Pacotes']; // "minhas figurinhas" é a primeira aba: as da mão (pra colar) e, embaixo, as que a pessoa criou (pedido da Bea: uma aba só, sem repetir)
const ROTULO = { 'Na mão': 'minhas figurinhas', Beaterista: 'exclusivas' }; // nome na aba (o resto usa o próprio nome)
const ABA_ANTIGA = { Minhas: 'Na mão' };
/** O Álbum abre numa LISTA compacta de coleções, cada uma com o seu nível (pedido da Bea, nov/2026). `tab` = qual livro/tela abre ao tocar. */
const COLECOES = [
  { tab: 'Super Álbum', nome: 'Super Álbum Beaterista', nivel: 'Cards de Eventos · com o seu nome', cor: '#7d1020', fg: '#ffd23f', ic: '👑' },
  { tab: 'Lendárias', nome: 'SUPER PAUL', nivel: 'Lendária', cor: '#0b0b10', fg: '#ffd23f', ic: '⚡' },
  { tab: 'Beatlemania', nome: 'Beatlemania', nivel: 'Clássico', cor: '#17224a', fg: '#ffd23f', ic: '🪲' },
  { tab: 'Bandas', nome: 'Bandas', nivel: 'Comum', cor: '#c4182c', fg: '#fff6e0', ic: '🎸' },
  { tab: 'Artistas', nome: 'Artistas', nivel: 'Raro', cor: '#e9b824', fg: '#17224a', ic: '🎤' },
  { tab: 'Beaterista', nome: 'Beaterista & Paul', nivel: 'Exclusivo', cor: '#2d3d7a', fg: '#ffd23f', ic: '⭐' },
  { tab: 'Na mão', nome: 'Minhas figurinhas', nivel: 'Épico', cor: '#5a2bb8', fg: '#ffffff', ic: '📸' },
]; // a aba "criadas por mim" foi pra dentro de "minhas figurinhas"
const NOTE = { Bandas: 'os grupos: todas comuns, pra encher o álbum rápido', Beatlemania: 'os quatro de Liverpool, a banda que deu nome ao Paul', Beaterista: 'as figurinhas da própria Bea e do Paul — todas exclusivas', Artistas: 'cantores são comuns; os músicos e alguns ídolos são raros (★)' };
let catalog = null;
// catálogo completo = as 125 originais + as figurinhas do Paul (arquivo separado, pra não mexer no catálogo original)
const loadCatalog = async () => (catalog ||= (await Promise.all([fetch('assets/figurinhas/catalogo.json').then((r) => r.json()), fetch('assets/figurinhas/catalogo-paul.json').then((r) => (r.ok ? r.json() : [])).catch(() => []), fetch('assets/figurinhas/catalogo-bea.json').then((r) => (r.ok ? r.json() : [])).catch(() => []), fetch('assets/figurinhas/catalogo-mais.json').then((r) => (r.ok ? r.json() : [])).catch(() => [])])).flat());
const aspectOf = (e) => e.largura_px / e.altura_px;
const svgOf = (e, uid) => cardSVG(e, { url: e.foto, aspect: aspectOf(e), uid });
const wantsLess = (s) => !!s.reduzir || matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mount(host, parts = [], opts = {}) {
  const wrap = h('div', { class: 'fig' });
  const ult = ultimoJogo(); // pra ninguém se perder: o Álbum mostra o caminho de volta pro jogo em que o aluno estava
  host.append(parts[0] === 'Pacotes' ? banner('Stars', 'suas estrelas, a roleta e o baú') : banner('Álbum', 'cole todas as figurinhas'), parts[0] === 'Pacotes' ? h('img', { class: 'fig-bau-paul', src: 'assets/paul/colorido/paul-bau.webp', alt: '', draggable: 'false', decoding: 'async' }) : null, ult ? h('div', { class: 'pad-x fig-volta' }, h('a', { class: 'btn primary wide fig-volta-btn', href: ult.href }, `‹ voltar pro jogo: ${ult.nome}`)) : null, wrap);
  const ID = D.albumId(); // o álbum é de quem está com o nome agora
  let state = { ...L.emptyState(), ...D.albumDados() };
  const nuvem = typeof opts.salvar === 'function'; let tSave = null;
  const guardarNaNuvem = () => { if (!nuvem) return; clearTimeout(tSave); tSave = setTimeout(() => opts.salvar(state), 700); };
  if (opts.estado) state = L.mergeStates(state, opts.estado); // junta o que está salvo no Supabase com o deste aparelho
  const explicita = TABS.includes(parts[0]) || !!L.SECAO_ANTIGA[parts[0]] || !!ABA_ANTIGA[parts[0]];
  let tab = TABS.includes(parts[0]) ? parts[0] : ABA_ANTIGA[parts[0]] || L.SECAO_ANTIGA[parts[0]] || '', artist = '';
  /** Troca de aba. Na área do aluno a roleta tem endereço próprio (#/album/Pacotes, a aba "roleta" lá de cima): entrar e sair dela muda o endereço,
   *  senão o botão "álbum" apontava pro endereço em que a pessoa já estava e não fazia nada. */
  const irAba = (t) => {
    const noAluno = /^#\/album(\/|$)/.test(location.hash), naRoleta = /^#\/album\/Pacotes/.test(location.hash);
    if (noAluno && t === 'Pacotes' && !naRoleta) { location.hash = '#/album/Pacotes'; return; }
    if (noAluno && t !== 'Pacotes' && naRoleta) { location.hash = `#/album/${encodeURIComponent(t)}`; return; }
    if (t !== 'Lendárias') delete wrap.dataset.la;
    tab = t; artist = ''; draw();
  };
  let alive = true; let io = null; let justPasted = null;

  const save = (next) => { state = next; store.upsert('figurinhas', ID, state); guardarNaNuvem(); draw(); };
  let semanaFesta = false; let rsLista = [];
  let rkLimpa = null; let area = null; // área aberta da aba roleta: null = automática (segue o que tem pra abrir) | 'roleta' | 'bau' | 'resgate'
  /** Resgates por print aprovados pela Bea: entrega a recompensa neste aparelho (uma vez; o servidor confirma). Também atualiza os status mostrados. */
  async function resgatesDoAluno() {
    if (!CODE.saved()) return;
    try { rsLista = await RS.minhas(); } catch { return; }
    for (const r of rsLista) {
      if (r.status !== 'aprovado' || r.entregue) continue;
      let ok = false; try { ok = await RS.entregar(r.id); } catch { /* tenta na próxima */ } if (!ok) continue; r.entregue = true;
      if (r.tipo === RS.TIPO_NATAL) { toast('a Bea aprovou o seu print do evento de natal! toque em atualizar e confira o baú ★', { ms: 6000 }); continue; } // as estrelas do evento a Bea credita no baú (sem giro, sem as 5 ★ da missão comum)
      if (RS.VALE_GIRO(r.tipo)) { // missão aprovada: 1 giro da ROLETA MALUCA (o id do resgate garante que só conta uma vez)
        const s2 = RM.ganharGiro(state, r.id, todayKey()); if (s2 !== state) save(s2);
        toast('a Bea aprovou o seu print: +1 giro na roleta maluca (vale só hoje)!', { ms: 5000 }); continue;
      }
      if (r.tipo === 'lendaria') continue; // a entrega das lendárias é o "completar" logo abaixo (cada produto = 1 · combo = todas)
      else { try { const M = await import('../figurinhas/mesa.js'); await M.vitoria('missao', RS.ESTRELAS_MISSAO); } catch { /* sem perfil */ } toast(`a Bea aprovou: +${RS.ESTRELAS_MISSAO} ★ pela missão!`); }
    }
    // lendárias: vale a maior compra aprovada; completa até esse total (sem repetir) e festeja só as novas
    const alvo = Math.max(0, ...rsLista.filter((r) => r.tipo === 'lendaria' && r.status === 'aprovado').map((r) => LEND.totalPorProdutos(LEND.produtosDoResgate(r.obs))));
    const comp = LEND.completarLendarias(state, alvo);
    if (comp.novas.length) {
      save(comp.state); const nomes = comp.novas.map((c) => LEND.LENDARIAS.find((x) => x.codigo === c).nome);
      const combo = comp.novas.length >= LEND.LENDARIAS.length; const quem = String((P.active() || {}).name || '').trim().split(/\s+/)[0];
      import('../paulta/festa.js').then((F) => F.festa(combo ? { titulo: `PARABÉNS${quem ? `, ${quem}` : ''}!`, sub: 'por adquirir o combo! suas cartas já estão liberadas!' } : { titulo: comp.novas.length > 1 ? 'figurinhas lendárias!' : 'figurinha lendária!', sub: `a Bea aprovou: você ganhou ${nomes.map((n) => `"${n}"`).join(' e ')}` })).catch(() => {});
    }
    if (alive) draw();
  }
  const statusRs = (tipo) => { const r = rsLista.find((x) => x.tipo === tipo && x.status !== 'recusado'); return r ? (r.status === 'aprovado' ? 'aprovado' : 'esperando a Bea') : ''; };
  function enviarPrint(tipo) {
    const inp = h('input', { type: 'file', accept: 'image/*', hidden: true }); document.body.append(inp);
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0]; inp.remove(); if (!f) return;
      if (!CODE.saved()) { toast('precisa do código de aluno pra mandar o print.'); return; }
      if (!RM.podeMandarPrint(RM.rmDe(state), todayKey())) { toast('já mandou 3 prints hoje. volte amanhã!'); return; }
      toast('enviando o print…', { id: 'rs-env', ms: 1500 });
      try { const r = await RS.enviar(tipo, f, (P.active() || {}).name || ''); if (r === 'ok') save(RM.contarPrint(state, todayKey())); toast(r === 'ok' ? 'print enviado! a Bea vai conferir.' : r === 'ja_enviado' ? 'esse resgate já foi enviado.' : r === 'codigo' ? 'seu código não está ativo.' : 'não consegui enviar esse print.'); if (r === 'ok') { try { rsLista = await RS.minhas(); } catch { /* ok */ } draw(); } } catch { toast('sem internet agora. tente de novo.'); }
    });
    inp.click();
  }
  async function semanaPremio() {
    try { const me = P.active(); if (me) { const M = await import('../figurinhas/mesa.js'); await M.vitoria('checkin', L.SEMANA_ESTRELAS); } } catch { /* sem perfil: ganha só o pacote */ }
    try { const F = await import('../paulta/festa.js'); F.festa({ titulo: '7 dias seguidos!', sub: `você ganhou ${L.SEMANA_ESTRELAS} ★, um giro épico (em Stars › roleta), o wallpaper “${premioDaSemana((state.sem && state.sem.ciclo) || 1).wallpaper.nome}” e 2 folhas de colorir (em Stars › check-in da semana)!`, bau: true }); } catch { /* sem animação */ }
  }
  load();
  async function load() {
    wrap.append(h('p', { class: 'fig-note' }, 'carregando álbum…'));
    try { await loadCatalog(); } catch { wrap.replaceChildren(h('p', { class: 'fig-note' }, 'não consegui abrir o catálogo agora. tente de novo com internet.')); return; }
    if (!alive) return;
    // sem pacote de boas-vindas. Check-in: 1 giro grátis da roleta por dia (id do dia, então abrir de novo não entrega outro); o resto vem jogando (roleta a cada 30 ★ e prêmio de jogo completo).
    { const t = L.trocarRepetidas(state, catalog); if (t.trocadas) { state = t.state; store.upsert('figurinhas', ID, state); guardarNaNuvem(); toast(`suas ${t.trocadas} repetida${t.trocadas === 1 ? ' virou carta nova' : 's viraram cartas novas'}! olha em minhas figurinhas`, { ms: 5000 }); } } // as repetidas de antes viram cartas que faltam
    let s = L.grantPack(state, L.checkinId(todayKey()));
    if (s !== state) { state = s; store.upsert('figurinhas', ID, state); }
    // check-in de 7 dias seguidos: 30 ★ + giro épico + 1 exclusiva da Bea + festa (só 1x por dia entra na conta)
    { const r = L.checkinSemana(state.sem, todayKey()); if (r.sem !== state.sem && JSON.stringify(r.sem) !== JSON.stringify(state.sem)) { state = { ...state, sem: r.sem }; if (r.completou) { state = L.grantSemana(state, r.sem.ciclo); semanaFesta = true; } store.upsert('figurinhas', ID, state); } }
    if (nuvem && (!opts.estado || !L.sameProgress(state, opts.estado))) guardarNaNuvem(); // o aparelho tinha coisa que o servidor ainda não tem
    if (semanaFesta) { semanaFesta = false; semanaPremio(); }
    resgatesDoAluno();
    if (!explicita) tab = ''; // o Álbum abre na lista de coleções
    draw();
  }
  /** Coleção onde tem figurinha na mão pra colar; senão a primeira com buraco; senão a primeira. */
  function abaInicial() {
    for (const sec of L.SECOES) if (catalog.some((c) => c.secao === sec && L.canPaste(state, c.codigo))) return sec;
    for (const sec of L.SECOES) if (L.stats(state, catalog, sec).missing > 0) return sec;
    return L.SECOES[0];
  }

  function draw() {
    if (!catalog) return;
    const pend = L.pendingPacks(state).length, hand = L.inHand(state), all = L.stats(state, catalog);
    const aviso = pend && tab !== 'Pacotes' ? h('button', { type: 'button', class: 'btn fig-giro', onclick: () => irAba('Pacotes') }, '🎡 você tem cartas para resgatar') : null;
    if (tab === 'Pacotes') { wrap.replaceChildren(starsHeader(), packsView()); return; }
    const voltar = tab ? h('button', { type: 'button', class: 'fig-lista-volta', onclick: () => irAba('') }, '‹ álbum') : null;
    wrap.replaceChildren(
      tab === '' ? h('p', { class: 'fig-total' }, h('b', {}, `${all.got}/${all.total}`), ' coladas no total · ', `${all.missing} faltam · ${hand} no baú`) : null,
      tab === '' ? h('p', { class: 'fig-vaimudar', role: 'note' }, '✨ o álbum ainda vai mudar: vão chegar figurinhas novas e, pra completar de verdade, serão ', h('b', { class: 'fig-300' }, '300 figurinhas!')) : null,
      voltar, tab === '' ? listaView() : tab === 'Na mão' ? maoView() : tab === 'Lendárias' ? (autoLend(), lendariasView()) : tab === 'Super Álbum' ? superView() : collectionView(), aviso);
    if (tab && tab !== 'Pacotes' && tab !== 'Lendárias' && tab !== 'Na mão' && tab !== 'Super Álbum') requestAnimationFrame(() => { const b = books[tab]; if (!b) return; if (b.novo) { b.novo = false; b.jump(b.firstTarget()); } else b.go(b.current(), false); }); // reanexar o livro zera a rolagem: volta pra mesma página
  }

  /** A lista de coleções: uma linha por coleção, com o nível e o progresso. */
  function listaView() {
    const prog = (c) => (c.tab === 'Super Álbum' ? `${SHW.temShow(!!CODE.saved()) && SHW.aberto() ? SHW.SHOW_LENDARIAS.length : 0}/${SHW.SHOW_LENDARIAS.length}` : c.tab === 'Lendárias' ? `${LEND.LENDARIAS.filter((x) => LEND.temLendaria(state, x.codigo)).length}/${LEND.LENDARIAS.length}` : c.tab === 'Na mão' ? 'criar e colar' : (() => { const st = L.stats(state, catalog, c.tab); return `${st.got}/${st.total}`; })());
    return h('nav', { class: 'fig-lista', 'aria-label': 'coleções do álbum' }, ...COLECOES.map((c) => h('button', { type: 'button', class: 'fig-li', style: `--c:${c.cor};--f:${c.fg}`, onclick: () => irAba(c.tab) },
      h('span', { class: 'fig-li-ic', 'aria-hidden': 'true' }, c.ic), h('span', { class: 'fig-li-txt' }, h('b', {}, c.nome), h('small', {}, c.nivel)), h('span', { class: 'fig-li-prog' }, prog(c)), h('i', { 'aria-hidden': 'true' }, '›'))));
  }

  /* ---------- coleção: o livro ---------- */
  const books = {};
  function collectionView() {
    const st = L.stats(state, catalog, tab);
    let bk = books[tab];
    if (!bk) { bk = books[tab] = createBook({ catalog, colecao: tab, state, onPaste: doPaste, onDetail: detail, reduzir: wantsLess(state) }); bk.novo = true; }
    else bk.update(state, justPasted);
    justPasted = null;
    const sel = h('select', { class: 'fig-filter', 'aria-label': 'Ir para um artista', onchange: (e) => { const i = bk.pageOfArtist(e.target.value); if (i >= 0) bk.go(i); e.target.value = ''; } },
      h('option', { value: '' }, 'ir para um artista…'), L.artistsOf(catalog, tab).map((a) => h('option', { value: a }, a)));
    const pct = Math.round((st.got / st.total) * 100);
    return h('section', { class: 'fig-col' },
      h('div', { class: 'fig-prog' }, h('div', { class: 'fig-bar', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i', { style: { width: `${pct}%` } })), h('span', {}, `${st.got} de ${st.total} · faltam ${st.missing}`)),
      sel, bk.el, h('p', { class: 'fig-note' }, NOTE[tab]));
  }

  function doPaste(e) {
    justPasted = e.codigo;
    save(L.paste(state, e.codigo));
    toast(`${e.artista_banda} colada no álbum`);
  }

  /* ---------- minhas figurinhas: as que estão na mão, pra colar no álbum ---------- */
  function maoView() {
    const hand = Object.keys(state.inv).map((c) => catalog.find((x) => x.codigo === c)).filter(Boolean);
    const pastable = hand.filter((e) => L.canPaste(state, e.codigo)), rep = hand.length - pastable.length;
    const cell = (e) => {
      const pode = L.canPaste(state, e.codigo); const th = h('button', { type: 'button', class: 'fig-mao-img', 'aria-label': `ver ${e.artista_banda}`, onclick: () => detail(e) }); th.innerHTML = svgOf(e, `m${e.codigo}`);
      return h('div', { class: `fig-mao-it${pode ? '' : ' rep'}` }, th, h('b', {}, e.artista_banda),
        pode ? h('button', { type: 'button', class: 'btn small primary', onclick: () => doPaste(e) }, 'colar no álbum') : h('em', {}, 'repetida · já está no álbum'));
    };
    return h('section', { class: 'fig-col fig-mao' },
      h('h2', { class: 'tag' }, 'minhas figurinhas · épico'),
      h('p', { class: 'muted' }, 'cole a sua figurinha, poste e marque a escola: 1 giro por postagem!'),
      h('a', { class: 'btn primary wide', href: '#/album/Pacotes' }, 'ver como ganhar giros'),
      minhasView(),
      h('h2', { class: 'tag fig-mao-sep' }, `guardadas no baú (${hand.length})`),
      h('p', { class: 'muted' }, hand.length ? `${pastable.length} pra colar · ${rep} repetida${rep === 1 ? '' : 's'}. toque na figurinha pra ver grande.` : 'nenhuma figurinha guardada. ganhe estrelas nos jogos e gire a roleta pra pegar mais!'),
      pastable.length ? h('button', { type: 'button', class: 'btn primary wide', onclick: () => { save(L.pasteAll(state)); toast('tudo colado!'); } }, `colar tudo no álbum (${pastable.length})`) : null,
      hand.length ? h('div', { class: 'fig-mao-grid' }, ...hand.map(cell)) : h('button', { type: 'button', class: 'btn wide', onclick: () => irAba('Pacotes') }, 'ir pra Stars'));
  }

  /* ---------- lendárias: exclusivas de quem compra na Lojinha (as figurinhas chegam depois; por enquanto os espaços ficam trancados) ---------- */
  // ---------- ROLETA MALUCA + tabela de missões (Stars › resgatar) ----------
  const ico = (nome, px = 22, pq = false) => h('img', { class: 'ic-loja', src: `assets/icones-loja/${nome}${pq ? '-32' : ''}.png`, alt: '', width: px, height: px, draggable: 'false' });
  const SURPRESAS = [...PLANNERS.map((x, i) => ({ chave: `planner:${i}`, k: 'planner', ...x })), ...COLORIR_PAGINAS.map((x, i) => ({ chave: `colorir:${i}`, k: 'colorir', ...x })), ...WALLPAPERS.map((x, i) => ({ chave: `wallpaper:${i}`, k: 'wallpaper', ...x }))];
  const rngSeguro = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296; } catch { return Math.random(); } };
  const ocupado = (t) => rsLista.some((x) => x.tipo === t && x.status !== 'recusado');
  const quantos = (pref) => rsLista.filter((x) => x.status !== 'recusado' && (x.tipo === pref || x.tipo.startsWith(`${pref}-`) || (pref === 'amigo' && x.tipo.startsWith('post:amigo-')))).length;
  function abrirRoleta() {
    const hoje = todayKey(); const res = RM.girar(state, hoje, rngSeguro, SURPRESAS); if (!res) { toast(RM.restantesHoje(RM.rmDe(state), hoje) ? 'sem giros: cumpra uma missão e mande o print.' : 'já girou 3 vezes hoje. volte amanhã!'); return; }
    save(res.state); const premio = res.premio; const idx = RM.PREMIOS.findIndex(([t]) => t === premio.tipo); const n = RM.PREMIOS.length; const ang = 360 / n;
    sheet('roleta maluca', (close) => {
      const rotulos = { epico: 'premio-giro-epico', estrelas: 'premio-estrelas', surpresa: 'premio-surpresa', exclusiva: 'premio-exclusiva', giros: 'premio-giros' };
      const roda = h('div', { class: 'rm-roda', 'aria-hidden': 'true' }, ...RM.PREMIOS.map(([t], i) => h('span', { class: `rm-seg s${i}`, style: `transform: rotate(${i * ang + ang / 2}deg) translateY(-58px) rotate(${-(i * ang + ang / 2)}deg)` }, ico(rotulos[t], 34))));
      const msg = h('p', { class: 'rm-msg', role: 'status', 'aria-live': 'polite' }, 'girando…'); const caixa = h('div', { class: 'rm-res' });
      const box = h('div', { class: 'rm-box' }, h('div', { class: 'rm-seta', 'aria-hidden': 'true' }, '▼'), roda, msg, caixa);
      const fim = async () => {
        msg.textContent = `deu: ${RM.NOME[premio.tipo]}!`; caixa.replaceChildren(ico(rotulos[premio.tipo], 64));
        if (premio.tipo === 'estrelas') { try { const M = await import('../figurinhas/mesa.js'); await M.vitoria('missao', premio.estrelas); } catch { /* sem perfil */ } caixa.append(h('p', {}, `+${premio.estrelas} ★ na sua conta`)); }
        else if (premio.tipo === 'surpresa') caixa.append(ico(`tipo-${premio.item.k}`, 56), h('p', {}, `${({ planner: 'planner', colorir: 'folha de colorir', wallpaper: 'wallpaper' })[premio.item.k]}: ${premio.item.nome}`), h('a', { class: 'rs-btn', href: premio.item.arquivo, download: '', target: '_blank', rel: 'noopener' }, 'baixar agora'));
        else if (premio.tipo === 'giros') caixa.append(h('p', {}, `você ganhou +${premio.giros} giros pra usar (até 3 por dia)`));
        else caixa.append(h('p', {}, premio.tipo === 'epico' ? 'o giro épico está no seu baú: abra na roleta' : 'a figurinha exclusiva chegou no seu baú'));
        const resta = RM.restantesHoje(RM.rmDe(state), todayKey()); const tem = RM.giros(RM.rmDe(state), todayKey());
        caixa.append(h('div', { class: 'rm-bt' }, RM.podeGirar(RM.rmDe(state), todayKey()) ? h('button', { type: 'button', class: 'rs-btn', onclick: () => { close(); setTimeout(abrirRoleta, 250); } }, resta > 0 && RM.girosDia(RM.rmDe(state), todayKey()) > 0 ? `girar de novo (${resta} hoje)` : `girar de novo (${tem} de bônus)`) : null, h('button', { type: 'button', class: 'rs-btn ghost', onclick: close }, 'fechar')));
      };
      requestAnimationFrame(() => requestAnimationFrame(() => { roda.style.transform = `rotate(${-(360 * 5 + idx * ang + ang / 2)}deg)`; }));
      setTimeout(fim, wantsLess(state) ? 200 : 3600);
      return box;
    });
  }
  function resgatarView() {
    const hoje = todayKey(); const rm = RM.rmDe(state); const resta = RM.restantesHoje(rm, hoje); const pode = RM.podeGirar(rm, hoje);
    const faltaPrint = !RM.podeMandarPrint(rm, hoje);
    const roleta = h('section', { class: 'rs-card rs-maluca' },
      h('div', { class: 'rs-t' }, h('b', {}, ico('roleta-maluca', 30), ' Roleta maluca'), h('em', {}, `${RM.giros(rm, hoje)} giro${RM.giros(rm, hoje) === 1 ? '' : 's'} · hoje ${LIMITE_USADOS(rm, hoje)}/3`)),
      h('small', {}, `cada missão aprovada = 1 giro, que vale só no dia (os giros de bônus do +3 não vencem). pode cair: giro épico · 30 ★ · prêmio surpresa · figurinha exclusiva · +3 giros. máximo ${RM.PRINTS_DIA} prints por dia${faltaPrint ? ' (hoje já foram 3: volte amanhã)' : ` (hoje ${RM.printsHoje(rm, hoje)}/${RM.PRINTS_DIA})`}`),
      h('button', { type: 'button', class: 'rs-btn', disabled: pode ? null : true, onclick: abrirRoleta }, pode ? 'girar' : RM.giros(rm, hoje) > 0 && !resta ? 'volte amanhã' : 'sem giros'));
    const ic = (tipo, rotulo) => (statusRs(tipo) ? h('span', { class: 'rs-st' }, statusRs(tipo) === 'aprovado' ? '✓' : '⏳') : h('button', { type: 'button', class: 'rs-ic', 'aria-label': `mandar print: ${rotulo}`, title: 'mandar print', onclick: () => enviarPrint(tipo) }, ico('acao-print', 24, true)));
    const link = (url, rotulo) => h('a', { class: 'rs-ic', href: url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `abrir ${rotulo}`, title: 'abrir' }, ico('acao-abrir', 24, true));
    const linha = (nome, vale, ...acoes) => h('tr', {}, h('td', {}, nome), h('td', { class: 'rs-v' }, vale), h('td', { class: 'rs-a' }, ...acoes));
    const google = RS.MISSOES.find((m) => m.tipo === 'google'); const amigo = RS.MISSOES.find((m) => m.tipo === 'amigo');
    const sel = h('select', { class: 'fig-post-sel', 'aria-label': 'qual jogo você postou' }, ...RS.JOGOS_POST.map(([id, nome]) => h('option', { value: id }, nome)));
    const nAmigos = quantos('amigo'); const nPosts = rsLista.filter((x) => x.status !== 'recusado' && x.tipo.startsWith('post:') && !/^post:(desafio|natal|rede-|amigo|indicou|depoimento)/.test(x.tipo)).length;
    const natalAberto = NL.janela(Date.now()) === 'aberto'; const lendPend = rsLista.some((x) => x.tipo === 'lendaria' && x.status === 'pendente');
    const tabela = h('table', { class: 'rs-tab' }, h('thead', {}, h('tr', {}, h('th', {}, 'missão'), h('th', {}, 'vale'), h('th', {}, ''))), h('tbody', {},
      natalAberto || statusRs(RS.TIPO_NATAL) ? linha(h('span', { class: 'rs-n' }, ico('missao-postagem'), 'compartilhei o evento'), h('span', {}, 'estrelas', h('small', {}, ' (print)')), ic(RS.TIPO_NATAL, 'compartilhei o evento de natal')) : null,
      linha(h('span', { class: 'rs-n' }, ico('missao-indicar'), 'comprei o combo'), h('span', {}, 'lendárias', h('small', {}, ' (print)')), lendPend ? h('span', { class: 'rs-st' }, '⏳') : h('button', { type: 'button', class: 'rs-ic', 'aria-label': 'mandar o print da compra do combo: resgatar lendárias', title: 'mandar print', onclick: () => enviarPrint('lendaria') }, ico('acao-print', 24, true))),
      statusRs(RS.TIPO_DESAFIO) ? linha(h('span', { class: 'rs-n' }, ico('missao-desafio-paul'), 'postar e marcar a escola'), '1 giro', ic(RS.TIPO_DESAFIO, 'postar e marcar a escola')) : null, // (o antigo Desafio do Paul: só aparece pra quem já mandou)
      linha(h('span', { class: 'rs-n' }, ico('missao-google'), 'avaliar no Google'), '1 giro', link(google.link, 'Google'), ic('google', 'avaliar a escola')),
      ...RS.REDES.map(([tipo, nome, url]) => linha(h('span', { class: 'rs-n' }, ico(`missao-${nome.toLowerCase()}`), `seguir no ${nome}`), '1 giro', link(url, nome), ic(tipo, nome))),
      linha(h('span', { class: 'rs-n' }, ico('missao-postagem'), 'postar e marcar a escola ', sel), h('span', {}, '1 giro por postagem', h('small', {}, ` (${nPosts})`)), h('button', { type: 'button', class: 'rs-ic', 'aria-label': 'mandar print da postagem', title: 'mandar print', onclick: () => { const t = RS.tipoLivre(RS.tipoPost(sel.value), ocupado); if (!t) { toast('esse jogo já tem muitos prints.'); return; } enviarPrint(t); } }, ico('acao-print', 24, true))),
      linha(h('span', { class: 'rs-n' }, ico('missao-indicar'), 'indicar um amigo'), h('span', {}, '1 giro cada', h('small', {}, ` (${quantos('post:indicou')})`)), h('button', { type: 'button', class: 'rs-ic', 'aria-label': 'mandar o print: o amigo entrou e disse seu nome', title: 'o amigo entrou e disse seu nome: mande o print da conversa', onclick: () => { const t = RS.tipoLivre('post:indicou', ocupado); if (!t) { toast('muitas indicações! fale com a Bea.'); return; } enviarPrint(t); } }, ico('acao-print', 24, true))),
      linha(h('span', { class: 'rs-n' }, ico('missao-depoimento'), 'depoimento'), h('span', {}, '1 giro cada', h('small', {}, ` (${quantos('post:depoimento')})`)), h('button', { type: 'button', class: 'rs-ic', 'aria-label': 'mandar o print do depoimento (com autorização dos pais)', title: 'depoimento sobre a escola: com autorização dos pais', onclick: () => { const t = RS.tipoLivre('post:depoimento', ocupado); if (!t) { toast('muitos depoimentos! fale com a Bea.'); return; } enviarPrint(t); } }, ico('acao-print', 24, true))),
      linha(h('span', { class: 'rs-n' }, ico('missao-amigo'), 'amigo novo'), h('span', {}, '1 giro cada', h('small', {}, ` (${nAmigos})`)), h('button', { type: 'button', class: 'rs-ic', 'aria-label': 'copiar o link do app', title: 'copiar o link', onclick: async () => { try { await navigator.clipboard.writeText(amigo.link); toast('link copiado: cole e mande pro amigo!'); } catch { toast(amigo.link); } } }, ico('acao-copiar-link', 24, true)), h('button', { type: 'button', class: 'rs-ic', 'aria-label': 'mandar print da conversa', title: 'mandar print', onclick: () => { const t = RS.tipoLivre('amigo', ocupado); if (!t) { toast('muitos amigos! fale com a Bea.'); return; } enviarPrint(t); } }, ico('acao-print', 24, true)))));
    const sur = rm.sur.map((c) => SURPRESAS.find((x) => x.chave === c)).filter(Boolean);
    const meus = sur.length ? h('section', { class: 'rs-card' }, h('div', { class: 'rs-t' }, h('b', {}, ico('premio-surpresa', 22), ` meus prêmios surpresa (${sur.length})`)), h('div', { class: 'rs-surp' }, ...sur.map((x) => h('a', { class: 'pm-w', title: x.k, href: x.arquivo, download: '', target: '_blank', rel: 'noopener', 'aria-label': `baixar ${x.nome}` }, h('img', { src: x.mini, alt: x.nome, loading: 'lazy', draggable: 'false' }))))) : null;
    return h('div', { class: 'fig-pack-card fig-resgate rs' }, roleta, h('section', { class: 'rs-card' }, tabela), meus, h('small', { class: 'rs-nota' }, 'o 📷 manda o print; a professora Bea confere e o giro chega aqui. precisa do código de aluno.', natalAberto || statusRs(RS.TIPO_NATAL) ? ' evento de natal: 1 print vale 15, 30 ou 50 ★ (as estrelas não acumulam: vale o maior nível) e chegam no baú em até 12 horas.' : ''));
  }
  const LIMITE_USADOS = (rm, hoje) => (rm.dia === hoje ? Math.min(RM.LIMITE_DIA, rm.n | 0) : 0);
  /** Super Álbum: capa com o nome do aluno + página dos Cards de Eventos (Show); as lendárias do Paul têm coleção própria. */
  function superView() {
    const cod = !!CODE.saved(); const showOk = SHW.temShow(cod) && SHW.aberto();
    const sa = superAlbum({ nome: opts.nome, lendarias: LEND.LENDARIAS, temLendaria: (c) => LEND.temLendaria(state, c.codigo), show: SHW.SHOW_LENDARIAS, natal: NAT.NATAL_EVENTO, temNatal: (c) => NAT.temNatal(state, c), temEvento: (c) => !!(state.ev && state.ev.anonovo && (state.ev.anonovo.cards || []).includes(c.codigo)), showOk, codigo: cod,
      abrirBau, ver: (c, bloq, tipo) => (tipo === 'natal' ? (NAT.temNatal(state, c) ? verNatal(c) : toast('🎄 complete os desafios do evento de natal pra liberar esta figurinha!')) : tipo === 'paul' ? verLendaria(c) : verShow(c, !bloq)), enviarPrint: () => enviarPrint('lendaria') });
    return h('section', { class: 'fig-col' }, sa.el);
  }
  /** Álbum lendário em tela cheia: a carta que está no baú voa e é colada no espaço dela. */
  /** Entrou na aba Lendárias: o álbum já abre colando (uma vez por visita à aba; fechar não reabre). */
  function autoLend() { if (wrap.dataset.la) return; wrap.dataset.la = '1'; if (LEND.LENDARIAS.some((c) => LEND.temLendaria(state, c.codigo))) setTimeout(abreAlbumLendario, 120); }
  async function abreAlbumLendario() {
    try {
      const M = await import('./album-lendario.js');
      const abre = () => {
        const a = M.albumLendario({ lista: LEND.LENDARIAS, tem: (c) => LEND.temLendaria(state, c.codigo), colada: (c) => LEND.estaColadaLendaria(state, c.codigo),
          onColar: (cod) => { state = LEND.colarLendaria(state, cod); store.upsert('figurinhas', ID, state); guardarNaNuvem(); }, onVoltar: () => draw(), onLoja: () => { location.hash = '#/lojinha'; }, auto: true });
        document.body.append(a);
      };
      const pend = LEND.festaPendentes(state);
      if (!pend.length) { abre(); return; }
      /* a festa toca uma vez por carta: ao terminar, marca e abre o álbum */
      document.body.append(M.festaLendaria({ cartas: pend, onFim: () => { state = LEND.marcarFesta(state, pend.map((c) => c.codigo)); store.upsert('figurinhas', ID, state); guardarNaNuvem(); abre(); } }));
    } catch { toast('não consegui abrir o álbum lendário. tente de novo.'); }
  }
  function lendariasView() {
    const tem = (c) => LEND.temLendaria(state, c.codigo);
    const slot = (c) => h('button', { type: 'button', class: `ld-slot ld-card${tem(c) ? ' on' : ''}`, 'aria-label': `${c.nome}, lendária${tem(c) ? '' : ', trancada'}`, onclick: () => verLendaria(c) },
      h('img', { src: c.img, alt: '', loading: 'lazy', draggable: 'false' }), tem(c) ? null : h('span', { class: 'ld-cad', 'aria-hidden': 'true' }, '🔒'), h('i', { class: 'ld-brilho', 'aria-hidden': 'true' }));
    const n = LEND.LENDARIAS.filter(tem).length;
    return h('section', { class: 'fig-col ld' },
      h('h2', { class: 'tag' }, '⚡ SUPER PAUL · lendária'),
      h('p', { class: 'muted' }, `a coleção mais rara: figurinhas lendárias de quem compra um combo na Lojinha da Beaterista. não saem na roleta. você tem ${n} de ${LEND.LENDARIAS.length}.`),
      h('button', { type: 'button', class: 'btn primary wide ld-abrir', onclick: abreAlbumLendario }, LEND.pendentesLendarias(state).length ? `colar as ${LEND.pendentesLendarias(state).length} cartas novas` : 'ver meu álbum'),
      h('div', { class: 'ld-grid' }, ...LEND.LENDARIAS.map(slot)),
      h('p', { class: 'fig-note' }, `pra liberar as lendárias é preciso comprar pelo menos 1 combo da Lojinha: o combo libera todas as ${LEND.LENDARIAS.length}.`),
      rsLista.some((x) => x.tipo === 'lendaria' && x.status === 'pendente') ? h('p', { class: 'fig-note' }, 'seu resgate: esperando a Bea') : n >= LEND.LENDARIAS.length ? h('p', { class: 'fig-note' }, 'você já tem todas as lendárias! 🎉')
        : h('button', { type: 'button', class: 'btn primary wide', onclick: () => enviarPrint('lendaria') }, n ? 'comprei outro combo (mandar o print)' : 'comprei um combo: mandar o print'),
      h('a', { class: 'btn wide', href: '#/lojinha' }, 'ver a Lojinha'));
  }
  /** Exclusivas do Show Beaterista (filmes 2026): entram sozinhas às 19h30 de 7/dez pra todo aluno com código (src/figurinhas/show-lendarias.js). Antes disso a seção nem aparece. */
  function showSecao() {
    if (!SHW.liberado()) return null;
    const cod = !!CODE.saved(); const ok = SHW.temShow(cod) && SHW.aberto();
    const slot = (c) => h('button', { type: 'button', class: `ld-slot ld-card${ok ? ' on' : ''}`, 'aria-label': `${c.nome}, exclusiva do Show Beaterista${ok ? '' : ', trancada'}`, onclick: () => (cod && !ok ? abrirBau() : verShow(c, ok)) },
      h('img', { src: c.img, alt: '', loading: 'lazy', draggable: 'false' }), ok ? null : h('span', { class: 'ld-cad', 'aria-hidden': 'true' }, '🔒'), h('i', { class: 'ld-brilho', 'aria-hidden': 'true' }));
    return h('section', { class: 'fig-col ld ld-show' },
      h('h2', { class: 'tag' }, '🎬 exclusivas do Show Beaterista'),
      h('p', { class: 'muted' }, ok ? `presente do Show Beaterista · filmes 2026: você tem ${SHW.SHOW_LENDARIAS.length} de ${SHW.SHOW_LENDARIAS.length}!` : cod ? 'um baú do Show Beaterista está esperando você: abra pra liberar as 4 figurinhas.' : 'entre com o seu código de aluno pra liberar as 4 figurinhas do Show Beaterista.'),
      h('div', { class: 'ld-grid' }, ...SHW.SHOW_LENDARIAS.map(slot)),
      cod && !ok ? h('button', { type: 'button', class: 'btn primary wide', onclick: abrirBau }, '🎁 abrir o baú do Show') : null);
  }
  const abrirBau = () => import('../figurinhas/show-aviso.js').then((M) => M.mostrar()).catch(() => toast('não consegui abrir agora. tente de novo.'));
  window.addEventListener('bt-show-lend', () => { if (alive) draw(); });
  function verShow(c, ok) {
    sheet(c.nome, (close) => h('div', { class: 'ld-ver' }, h('img', { class: ok ? '' : 'ld-bloq', src: c.img, alt: c.nome }),
      h('p', { class: 'muted' }, ok ? 'lendária exclusiva do Show Beaterista · sua!' : 'trancada: entre com o seu código de aluno.'), h('button', { type: 'button', class: 'btn wide', onclick: close }, 'fechar')));
  }
  function verNatal(c) {
    sheet(c.nome, (close) => h('div', { class: 'ld-ver' }, h('img', { src: c.img, alt: c.nome }),
      h('p', { class: 'muted' }, 'figurinha do Evento de Natal · sua!'), h('button', { type: 'button', class: 'btn wide', onclick: close }, 'fechar')));
  }
  function verLendaria(c) {
    sheet(c.nome, (close) => h('div', { class: 'ld-ver' }, h('img', { class: LEND.temLendaria(state, c.codigo) ? '' : 'ld-bloq', src: c.img, alt: c.nome }),
      h('p', { class: 'muted' }, LEND.temLendaria(state, c.codigo) ? 'lendária sua!' : 'trancada: cada produto da Lojinha libera 1 lendária e o combo libera todas.'), h('button', { type: 'button', class: 'btn wide', onclick: close }, 'fechar')));
  }

  /* ---------- minhas: as cartinhas criadas com foto e nome (o mesmo que a coleção do Perfil) ---------- */
  let mcView = null;
  function minhasView() {
    if (mcView) mcView.cleanup(); let nomeAluno = ''; try { nomeAluno = (localStorage.getItem('beaterista-aluno-nome') || '').trim(); } catch { /* sem nome */ } mcView = Minhas.album({ nome: nomeAluno }); // álbum de verdade só do aluno, só neste aparelho
    return h('section', { class: 'fig-col' }, mcView.el, h('a', { class: 'btn wide', href: '#/perfil' }, 'criar uma cartinha (Perfil)'));
  }

  /* ---------- STARS: quantas estrelas você tem e quantas faltam pra próxima roleta (fica no topo, antes de tudo) ---------- */
  function starsHeader() {
    const me = (() => { try { return P.active(); } catch { return null; } })();
    if (!me) return h('section', { class: 'fig-stars' }, h('p', { class: 'fig-stars-sem' }, 'jogue com o seu nome pra juntar estrelas ★ e girar a roleta'));
    const tot = EST.estrelasTotais(me.id), falta = EST.faltamParaRoleta(tot), feito = L.ESTRELAS_POR_ROLETA - falta;
    return h('section', { class: 'fig-stars', 'aria-label': `${tot} estrelas, faltam ${falta} pra próxima roleta` },
      h('div', { class: 'fig-stars-n' }, h('b', {}, String(tot)), h('span', {}, '★ estrelas')),
      h('div', { class: 'fig-stars-meio' }, h('div', { class: 'fig-stars-bar', role: 'progressbar', 'aria-valuenow': feito, 'aria-valuemin': 0, 'aria-valuemax': L.ESTRELAS_POR_ROLETA }, h('i', { style: { width: `${Math.round((feito / L.ESTRELAS_POR_ROLETA) * 100)}%` } })), h('p', {}, h('b', {}, `faltam ${falta} ★`), ' pra próxima roleta')));
  }

  /* ---------- pacotes ---------- */
  function packsView() {
    try { if (rkLimpa) rkLimpa(); } catch { /* ok */ } rkLimpa = null;
    const ordem = { epico: 0, jogo: 1, roleta: 2, pacote: 3 }; // prêmio de jogo e roleta primeiro, depois os pacotes
    const pend = [...L.pendingPacks(state)].sort((a, b) => ordem[L.packKind(a)] - ordem[L.packKind(b)]), hand = Object.keys(state.inv).map((c) => catalog.find((x) => x.codigo === c)).filter(Boolean);
    const pastable = hand.filter((e) => L.canPaste(state, e.codigo));
    const rep = L.repeated(state);
    const n = (k) => pend.filter((id) => L.packKind(id) === k).length, next = pend[0] ? (L.packKind(pend[0]) === 'epico' ? 'roleta' : L.packKind(pend[0])) : null;
    const partes = [n('epico') ? `⚡ ${n('epico')} giro${n('epico') > 1 ? 's' : ''} épico${n('epico') > 1 ? 's' : ''}` : '', n('roleta') ? `🎡 ${n('roleta')} roleta${n('roleta') > 1 ? 's' : ''}` : '', n('jogo') ? `🏆 ${n('jogo')} prêmio${n('jogo') > 1 ? 's' : ''} de jogo` : '', n('pacote') ? `📦 ${n('pacote')} pacote${n('pacote') > 1 ? 's' : ''}` : ''].filter(Boolean);
    const me = (() => { try { return P.active(); } catch { return null; } })();
    const prog = me ? `faltam ${EST.faltamParaRoleta(EST.estrelasTotais(me.id))} ★ pra próxima roleta (${EST.estrelasTotais(me.id)} ★ no total)` : 'junte 15 ★ nos jogos pra liberar uma roleta de figurinhas';
    // 3 áreas (pedido da Bea, 15/nov/2026): ROLETA (girar) · BAÚ (abrir pacotinho, com o porquê de cada um) · RESGATE (★ com print)
    const giros = pend.filter((id) => ['roleta', 'epico'].includes(L.packKind(id))); const bau = pend.filter((id) => !['roleta', 'epico'].includes(L.packKind(id)));
    const auto = next === 'roleta' ? 'roleta' : next ? 'bau' : 'roleta'; const qual = area || auto;
    const chip = (id, txt, qtd) => h('button', { type: 'button', role: 'tab', class: `fig-area${qual === id ? ' on' : ''}`, 'aria-selected': String(qual === id), onclick: () => { area = id; draw(); } }, txt, qtd ? h('i', {}, String(qtd)) : null);
    const resumo = h('p', {}, partes.length ? `${partes.join(' · ')} pra abrir` : 'nada pra abrir agora.');
    const porque = (lista) => (lista.length ? h('ul', { class: 'fig-porque' }, ...lista.slice(0, 6).map((id) => h('li', {}, h('b', {}, L.packKind(id) === 'epico' ? '⚡ giro épico' : L.packKind(id) === 'roleta' ? '🎡 giro' : L.packKind(id) === 'jogo' ? '🏆 prêmio' : '📦 pacotinho'), ` ${L.motivoDoPacote(id)}`)), lista.length > 6 ? h('li', {}, `e mais ${lista.length - 6}…`) : null) : null);
    const semana = h('div', { class: 'fig-semana', 'aria-label': `check-in: ${(state.sem && state.sem.seq) || 0} de 7 dias seguidos` }, h('b', {}, 'check-in da semana'), h('span', { class: 'fig-semana-dias' }, ...Array.from({ length: L.SEMANA_DIAS }, (_, k) => h('i', { class: k < ((state.sem && state.sem.seq) || 0) ? 'on' : k === L.SEMANA_DIAS - 1 ? 'premio' : '' }, k === L.SEMANA_DIAS - 1 ? '🎁' : String(k + 1)))), h('small', {}, `entre 7 dias seguidos e ganhe ${L.SEMANA_ESTRELAS} ★ + 1 giro épico + 1 wallpaper + 2 folhas de colorir`));
    let corpo;
    if (qual === 'roleta') {
      corpo = h('div', { class: 'fig-pack-card' },
        h('div', { class: 'fig-pack-art', 'aria-hidden': 'true' }, h('b', {}, '🎡'), h('span', {}, '1 a 3 figurinhas por giro')),
        resumo,
        h('p', { class: 'fig-note' }, `${prog}. você também ganha 1 giro grátis por dia (check-in).`),
        h('button', { type: 'button', class: 'btn primary wide', disabled: giros.length ? null : true, onclick: () => openIt(giros[0]) }, giros.length && L.packKind(giros[0]) === 'epico' ? (L.epicoPack(giros[0]).unico ? 'girar · até 5 figurinhas e 1 exclusiva' : L.epicoPack(giros[0]).n === 1 ? 'girar · 3 figurinhas garantidas' : 'girar · de 1 a 5 figurinhas') : 'girar a roleta'),
        giros.length ? h('div', { class: 'fig-mais fig-explica' }, h('b', {}, 'por que você ganhou'), porque(giros)) : h('div', { class: 'fig-mais fig-explica' }, h('b', {}, 'como ganhar giros'), h('small', {}, `junte ${L.ESTRELAS_POR_ROLETA} ★ jogando (3 ★ por fase) ou entre no app todo dia.`)),
        semana, premiosDasSemanas((state.sem && state.sem.ciclo) || 0));
    } else if (qual === 'bau') {
      const prox = bau[0]; const k = prox ? L.packKind(prox) : null;
      corpo = h('div', { class: 'fig-pack-card' },
        h('div', { class: 'fig-pack-art', 'aria-hidden': 'true' }, h('b', {}, k === 'jogo' ? '🏆' : '🎁'), h('span', {}, k === 'jogo' ? '1 pacote com uma rara' : `${prox ? L.packSize(prox) : L.PACK_SIZE} figurinhas`)),
        resumo,
        h('p', { class: 'fig-note' }, 'o baú guarda os pacotinhos que você conquistou. cada pacotinho é um prêmio por terminar um jogo, um mundo ou uma semana de check-in.'),
        h('button', { type: 'button', class: 'btn primary wide', disabled: prox ? null : true, onclick: () => openIt(prox) }, k === 'jogo' ? 'abrir o prêmio' : 'abrir pacotinho'),
        bau.length ? h('div', { class: 'fig-mais fig-explica' }, h('b', {}, 'por que você ganhou'), porque(bau)) : h('div', { class: 'fig-mais fig-explica' }, h('b', {}, 'como ganhar pacotinhos'), h('small', {}, 'termine todas as fases de um jogo, um mundo da pauLta ou 7 dias seguidos de check-in.'))),
      corpo = h('div', {}, corpo, h('div', { class: 'fig-hand' },
        h('h2', {}, `guardadas no baú (${L.inHand(state)})`),
        h('p', { class: 'fig-note' }, `${pastable.length} pra colar · ${rep} repetida${rep === 1 ? '' : 's'}`),
        pastable.length ? h('button', { type: 'button', class: 'btn primary', onclick: () => { save(L.pasteAll(state)); toast('tudo colado!'); } }, `colar tudo (${pastable.length})`) : null,
        h('div', { class: 'fig-hand-list' }, hand.map((e) => h('button', { type: 'button', class: 'fig-chip', onclick: () => (L.canPaste(state, e.codigo) ? doPaste(e) : detail(e)) }, h('b', {}, e.codigo), ` ${e.artista_banda}`, h('em', {}, state.pasted[e.codigo] ? ' · repetida' : ' · colar'))))));
    } else if (qual === 'ranking') {
      const box = h('div', { class: 'fig-ranking' }); corpo = box; import('./ranking-tela.js').then((m) => { if (box.isConnected || true) rkLimpa = m.mount(box, { semBanner: true }); }).catch(() => box.replaceChildren(h('p', { class: 'fig-note' }, 'não consegui abrir o ranking agora.')));
    } else {
      corpo = resgatarView();
    }
    const ico = { ranking: '<img src="assets/ranking/medalha-ouro.webp" alt="" draggable="false" decoding="async">', roleta: '<img src="assets/play/roleta.webp" alt="" draggable="false" decoding="async">', bau: '<img src="assets/play/bau.webp" alt="" draggable="false" decoding="async">', resgate: '<svg viewBox="0 0 64 64"><defs><radialGradient id="irg" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff4b0"/><stop offset=".6" stop-color="#f6c93b"/><stop offset="1" stop-color="#c88a0b"/></radialGradient></defs><path d="M19 36l-9 22 10-4 5 8 6-24z" fill="#c4182c" stroke="#14111a" stroke-width="2.6" stroke-linejoin="round"/><path d="M45 36l9 22-10-4-5 8-6-24z" fill="#17224a" stroke="#14111a" stroke-width="2.6" stroke-linejoin="round"/><circle cx="32" cy="26" r="21" fill="url(#irg)" stroke="#14111a" stroke-width="3.2"/><circle cx="32" cy="26" r="15.5" fill="none" stroke="#14111a" stroke-width="1.6" stroke-dasharray="2.4 3"/><polygon points="32.0,15.5 34.7,22.8 42.5,23.1 36.4,27.9 38.5,35.4 32.0,31.1 25.5,35.4 27.6,27.9 21.5,23.1 29.3,22.8" fill="#fff6e0" stroke="#14111a" stroke-width="2.4" stroke-linejoin="round"/><circle cx="52" cy="11" r="9.5" fill="#c4182c" stroke="#14111a" stroke-width="2.6"/><path d="M53.5 5l-6 7.5h4l-1.5 6 6.5-8h-4.2z" fill="#ffe27a" stroke="#14111a" stroke-width="1.3" stroke-linejoin="round"/></svg>' };
    const bloco = (id, titulo, sub, qtd) => { const b = h('button', { type: 'button', role: 'tab', class: `fig-bloco b-${id}${qual === id ? ' on' : ''}`, 'aria-selected': String(qual === id), onclick: () => { area = id; draw(); } }, h('span', { class: 'fig-bloco-ic', 'aria-hidden': 'true' }), h('b', {}, titulo), h('small', {}, sub), qtd ? h('i', {}, String(qtd)) : null); b.querySelector('.fig-bloco-ic').innerHTML = ico[id]; return b; };
    return h('section', { class: 'fig-packs' },
      h('div', { class: 'fig-blocos', role: 'tablist', 'aria-label': 'roleta, baú, ranking e resgate' }, bloco('roleta', 'roleta', 'gire e ganhe', giros.length), bloco('bau', 'baú', 'pacotinhos e guardadas', bau.length + (hand.length ? 0 : 0)), bloco('ranking', 'ranking', 'os melhores', 0), bloco('resgate', 'resgatar', 'print + desafio', 0)),
      corpo,
      h('label', { class: 'fig-opt' }, h('input', { type: 'checkbox', checked: state.reduzir ? true : null, onchange: (e) => save({ ...state, reduzir: e.target.checked }) }), ' animações reduzidas (sem giros ao abrir pacote)'));
  }

  /** Cartas reveladas (viradas uma a uma, ou já abertas) + botões de colar. */
  function revealUI(codes, close, aberto = false) {
    const less = wantsLess(state) || aberto;
    const cards = codes.map((c) => catalog.find((x) => x.codigo === c));
    const row = h('div', { class: `fig-reveal fig-n${cards.length}` });
    const live = h('p', { class: 'fig-note', 'aria-live': 'polite' }, less ? '' : 'toque em cada carta pra virar');
    cards.forEach((e, i) => {
      const dup = state.pasted[e.codigo] || cards.findIndex((x) => x.codigo === e.codigo) < i;
      const el = h('button', { type: 'button', class: `fig-flip${less ? ' open' : ''}`, style: `--d:${i * 180}ms`, 'aria-label': less ? `${e.artista_banda}, ${L.nomeRaridade(e)}` : `carta ${i + 1}, virar` });
      el.innerHTML = `<span class="back"><b>beaterista</b></span><span class="front">${svgOf(e, `o${i}${e.codigo}`)}</span>`;
      const flip = () => { if (el.classList.contains('open')) { detail(e); return; } el.classList.add('open'); el.setAttribute('aria-label', `${e.artista_banda}, ${L.nomeRaridade(e)}${dup ? ', repetida' : ', nova'}`); live.textContent = `${e.artista_banda} · ${L.nomeRaridade(e)}${dup ? ' · repetida' : ' · nova'}`; };
      el.addEventListener('click', flip); row.append(el);
    });
    const nomes = cards.map((e) => `${e.artista_banda} (${L.nomeRaridade(e)})`).join(', ');
    return h('div', { class: 'fig-open' }, aberto ? h('p', { class: 'fig-note', role: 'status' }, `você ganhou: ${nomes}`) : live, row,
      h('button', { type: 'button', class: 'btn primary wide', onclick: () => { save(L.pasteAll(state)); close(); toast('coladas no álbum'); } }, 'colar automaticamente'),
      h('button', { type: 'button', class: 'btn wide', onclick: () => { const q = cards.filter((e) => L.canPaste(state, e.codigo)).length; close(); toast(q ? `${q} figurinha${q > 1 ? 's' : ''} guardada${q > 1 ? 's' : ''} no baú` : 'tudo certo, nada novo pra guardar'); } }, 'guardar no baú'));
  }
  /** Paleta aleatória da roleta (nunca igual de uma vez pra outra): 8 fatias, 2 a 4 cores vivas combinadas com o creme e o azul-marinho da marca. */
  function coresRoleta() {
    const base = Math.floor(Math.random() * 360); const passo = [30, 60, 90, 120, 150][Math.floor(Math.random() * 5)]; const n = 2 + Math.floor(Math.random() * 3);
    const vivas = Array.from({ length: n }, (_, k) => `hsl(${(base + k * passo) % 360} ${70 + Math.floor(Math.random() * 20)}% ${48 + Math.floor(Math.random() * 12)}%)`);
    const neutras = ['#efe2c6', '#17224a', '#fff6e0', '#14111a'];
    const fatias = Array.from({ length: 8 }, (_, k) => (k % 2 === 0 ? vivas[(k / 2) % vivas.length] : neutras[Math.floor(Math.random() * neutras.length)]));
    return `conic-gradient(${fatias.map((c, k) => `${c} 0 ${(k + 1) * 12.5}%`).join(', ')})`;
  }
  /** Máquina caça-níquel do GIRO ÉPICO (pedido da Bea): 1 rolo POR FIGURINHA ganha (o 1º giro tem 3 rolos, o 2º de 1 a 5); os rolos param um depois do outro em 7. Devolve { el, girar(aoFim) }. */
  function maquinaEpica(n = 3) {
    const SIMB = ['⭐', '🥁', '🎸', '🎵', '🎹', '🎤', '💿'], N = 24, ALT = 84;
    const rolos = Array.from({ length: n }, () => { const tira = h('div', { class: 'sl-tira' }); for (let i = 0; i < N; i++) { const sete = i === N - 1; tira.append(h('div', { class: `sl-sim${sete ? ' sete' : ''}`, 'aria-hidden': 'true' }, sete ? '7' : SIMB[Math.floor(Math.random() * SIMB.length)])); } return { tira, janela: h('div', { class: 'sl-janela' }, tira) }; });
    const luzes = h('div', { class: 'sl-luzes', 'aria-hidden': 'true' }, ...Array.from({ length: 14 }, (_, k) => h('i', { style: `--k:${k}` })));
    const placa = h('div', { class: 'sl-placa', role: 'status', 'aria-live': 'polite' }, 'girando…');
    const el = h('div', { class: `sl-maq sl-n${n}`, style: `--n:${n}`, 'aria-label': 'máquina do giro épico' }, h('div', { class: 'sl-topo' }, '⚡ GIRO ÉPICO ⚡'), luzes, h('div', { class: 'sl-rolos' }, ...rolos.map((x) => x.janela)), placa);
    return { el, girar(aoFim) {
      const dur = rolos.map((_, i) => 1.5 + i * 0.55), fim = dur[dur.length - 1];
      requestAnimationFrame(() => requestAnimationFrame(() => rolos.forEach((x, i) => { x.tira.style.transition = `transform ${dur[i]}s cubic-bezier(.12,.72,.18,1)`; x.tira.style.transform = `translateY(-${(N - 1) * ALT}px)`; })));
      setTimeout(() => { el.classList.add('jackpot'); placa.textContent = `${Array(n).fill('7').join(' · ')}  JACKPOT!`; }, fim * 1000 + 100);
      setTimeout(aoFim, fim * 1000 + 1500);
    } };
  }
  /** Pacote comum abre direto; roleta e prêmio de jogo têm a sua cena (girar / abrir o prêmio) e só gastam quando a pessoa gira. */
  function openIt(packId) {
    const kind = L.packKind(packId);
    if (kind === 'pacote') {
      const r = L.openPack(state, catalog, packId); if (!r.fresh) return; save(r.state);
      import('../play-sfx.js').then((m) => m.sfx.pacote()).catch(() => {}); // som de papel abrindo (respeita o botão de som)
      sheet('seu pacote', (close) => revealUI(r.codes, close, true)); return; // as figurinhas já aparecem viradas: ninguém precisa tocar pra descobrir
    }
    const roleta = kind === 'roleta' || kind === 'epico'; const ep = L.epicoPack(packId);
    sheet(kind === 'epico' ? '⚡ giro épico' : roleta ? '🎡 roleta de figurinhas' : '🏆 prêmio do jogo completo', (close) => {
      const box = h('div', { class: 'fig-open fig-wheelbox' });
      if (kind === 'epico') { // caça-níquel: um rolo por figurinha (1º giro: 3 = clássica + exclusiva + rara · 2º giro: de 1 a 5, mais comuns e raras)
        const r = L.openPack(state, catalog, packId); if (!r.fresh) { setTimeout(close, 0); return box; }
        save(r.state); const mostra = () => box.replaceChildren(revealUI(r.codes, close, true));
        box.append(h('p', { class: 'fig-note' }, ep.unico ? `giro épico: ${r.codes.length} figurinha${r.codes.length > 1 ? 's' : ''}, e uma delas é exclusiva!` : ep.n === 1 ? 'giro épico 1 de 2: sempre 3 figurinhas, uma clássica, uma exclusiva e uma rara!' : `giro épico 2 de 2: ${r.codes.length} figurinha${r.codes.length > 1 ? 's' : ''}!${r.codes.length === 1 ? ' (uma só, então é exclusiva)' : ''}`));
        if (wantsLess(state)) { setTimeout(mostra, 0); return box; }
        const maq = maquinaEpica(r.codes.length); box.append(maq.el); rufo(3.4); setTimeout(() => { if (box.isConnected) maq.girar(mostra); }, 450); // um toque só: abre e já gira
        return box;
      }
      const disc = h('div', { class: 'fig-wheel-disc' + (roleta ? '' : ' prize'), 'aria-hidden': 'true' }, h('span', { class: 'fig-wheel-hub' }, roleta ? h('img', { class: 'fig-hub-paul', src: 'assets/paul/colorido/paul-ouvindo.webp', alt: '', draggable: 'false' }) : '🏆'));
      // 3 desenhos de roleta, sorteados a cada vez (e cores sempre diferentes): disco de vinil, roleta néon e pele de tambor
      const skin = roleta ? ['vinil', 'neon', 'tambor'][Math.floor(Math.random() * 3)] : 'premio'; box.classList.add(`sk-${skin}`); const extras = [];
      if (roleta) {
        const hue = Math.floor(Math.random() * 360);
        if (skin === 'vinil') { disc.style.background = ''; disc.querySelector('.fig-wheel-hub').style.background = coresRoleta(); extras.push(h('i', { class: 'fig-arm', 'aria-hidden': 'true' })); }
        else if (skin === 'neon') {
          const neon = ['#ff2d95', '#ffd23f', '#2dd4ff', '#7cff6b', '#b388ff', '#ff7a2d'].sort(() => Math.random() - 0.5).slice(0, 4);
          disc.style.background = `conic-gradient(${Array.from({ length: 8 }, (_, k) => `${k % 2 ? '#14111a' : neon[(k / 2) % 4]} 0 ${(k + 1) * 12.5}%`).join(', ')})`;
          for (let k = 0; k < 12; k++) disc.append(h('i', { class: 'fig-luz', style: `--a:${k * 30}deg`, 'aria-hidden': 'true' }));
        } else {
          const c1 = ['#d3122f', '#EBA332', '#17365B', '#2a9d8f'].sort(() => Math.random() - 0.5);
          disc.style.background = `conic-gradient(${Array.from({ length: 8 }, (_, k) => `${k % 2 ? '#fff8e6' : c1[(k / 2) % 4]} 0 ${(k + 1) * 12.5}%`).join(', ')})`;
          for (let k = 0; k < 8; k++) disc.append(h('i', { class: 'fig-parafuso', style: `--a:${k * 45}deg`, 'aria-hidden': 'true' }));
          extras.push(h('i', { class: 'fig-stick l', 'aria-hidden': 'true' }), h('i', { class: 'fig-stick r', 'aria-hidden': 'true' }));
        }
        void hue; // no meio da roleta fica o rosto do Paul (pedido da Bea), em qualquer desenho
      }
      const go = h('button', { type: 'button', class: 'btn primary wide', onclick: () => {
        go.disabled = true; const r = L.openPack(state, catalog, packId); if (!r.fresh) { close(); return; }
        save(r.state); const mostra = () => box.replaceChildren(revealUI(r.codes, close, true));
        if (wantsLess(state)) { mostra(); return; }
        disc.style.transform = `rotate(${1440 + Math.floor(Math.random() * 360)}deg)`; disc.classList.add('spin'); rufo(3.2); setTimeout(mostra, 3300);
      } }, roleta ? 'girando…' : 'abrir o prêmio');
      if (roleta) setTimeout(() => { if (go.isConnected && !go.disabled) go.click(); }, 450); // um toque só: abre e já gira
      box.append(h('p', { class: 'fig-note' }, kind === 'epico' ? (ep.unico ? 'giro épico: de 1 a 5 figurinhas e uma exclusiva garantida!' : ep.n === 1 ? 'giro épico 1 de 2: 3 figurinhas garantidas!' : 'giro épico 2 de 2: de 1 a 5 figurinhas. se vier só uma, é exclusiva!') : roleta ? 'de 1 a 3 figurinhas. com sorte, vem uma rara, uma dos Beatles… ou uma exclusiva!' : 'você terminou um jogo inteiro! é um pacote de 3 com uma rara garantida.'), h('div', { class: 'fig-wheel' }, disc, ...extras, h('i', { class: 'fig-wheel-pin', 'aria-hidden': 'true' })), go);
      return box;
    });
  }
  /* ---------- detalhe com zoom ---------- */
  function detail(e) {
    sheet(`${e.codigo} · ${e.artista_banda}`, () => {
      let big = false;
      const view = h('div', { class: 'fig-zoom' }); view.innerHTML = svgOf(e, `d${e.codigo}`);
      const btn = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', onclick: () => { big = !big; view.classList.toggle('big', big); btn.setAttribute('aria-pressed', String(big)); btn.textContent = big ? 'diminuir' : 'ampliar'; } }, 'ampliar');
      const share = shareUI(e);
      const box = h('div', { class: 'fig-detail' }, view, h('p', { class: 'fig-note' }, `${L.nomeRaridade(e)} · seção ${e.secao} · nº ${L.slotNumber(catalog, e)}`), btn, share);
      box.cleanup = () => share.cleanup();
      return box;
    });
  }

  return () => { alive = false; clearTimeout(tSave); try { if (rkLimpa) rkLimpa(); } catch { /* ok */ } if (mcView) mcView.cleanup(); if (nuvem) opts.salvar(state); };
}
