// Área do aluno (aluno.html): sem login. O aluno escolhe um nome, joga os Jogos de ritmo e o Kids e aparece no ranking que todos veem.
// Tudo que ele faz fica só no aparelho dele (armazenamento separado do app da Bea); só o nome e as pontuações vão pro ranking.
import './polyfills.js'; // iPhones antigos (sem crypto.randomUUID, .at etc.): tem que ser o PRIMEIRO import
import { h, icon, uid } from './util.js';
import { misturaOption, MISTURA_AJUDA, soundButton, musicButton } from './sound-btn.js';
import { iconeTopo } from './top-icons.js';
import { atualizarButton, atualizarAgora } from './atualizar-btn.js';
import { statusVersao } from './versao.js';
import * as TUT from './tutorial.js';
import { ligar as semViuva } from './sem-viuva.js';
import * as store from './store.js';
import * as P from './kids/progress.js';
import * as RK from './ranking.js';
const rankTela = lazyView(() => import('./views/ranking-tela.js'));
const premium = lazyView(() => import('./views/premium.js'));
import * as RKV from './ranking-envio.js';
import * as ESTRELAS from './figurinhas/estrelas.js';
import * as CODE from './codigo.js';
import * as AC from './acesso.js';
const dicas = lazyView(() => import('./views/dicas.js'));
import * as DA from './dicas-aluno.js';
const dicionario = lazyView(() => import('./views/dicionario.js'));
import { GRATIS } from './amostra.js';
import { TERMS } from './glossary.js';
import * as META from './estudos-meta.js';
const teoriaBasica = lazyView(() => import('./kids/teoria.js'));
import { cartoesDosTemas, sessaoPorId, estrelasTema } from './kids/teoria.js';
import { acordesView, ritmosView } from './views/estudos-som.js';
import { ganhou as ganhouEstrela } from './jogos/estrelas-jogo.js';
/** Meta do dia dos Estudos: cada meta nova vale 1 ★ e fechar as 3 do dia vale +3 ★ (limite de 30 ★ por dia no jogo "estudos"; só com código). */
/** Rodapé do Início (antes ficava no Perfil): mostra a versão do app e tem o botão "atualizar agora" (apaga a cópia guardada e baixa de novo; o código do aluno e o progresso ficam). */
function versaoApp() {
  const v = h('b', {}, '…'); const msg = h('p', { class: 'muted', role: 'status' }); const aviso = h('p', { class: 'al-versao-nova', hidden: true });
  statusVersao().then((st) => { v.textContent = st.guardada ? `v${st.guardada}` : 'sem cópia'; if (st.velha) { aviso.hidden = false; aviso.textContent = `tem versão nova (v${st.site}): toque em atualizar agora`; } else if (st.guardada && st.site) { aviso.hidden = false; aviso.textContent = '✔ você está na versão mais nova'; aviso.classList.add('ok'); } else if (st.guardada) { aviso.hidden = false; aviso.textContent = 'sem internet: não deu pra conferir se tem versão nova'; } }).catch(() => { v.textContent = '?'; });
  const atualizar = async () => {
    msg.textContent = 'atualizando…';
    try { const regs = (await navigator.serviceWorker.getRegistrations()) || []; await Promise.all(regs.map((r) => r.unregister())); } catch { /* sem service worker */ }
    try { const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); } catch { /* sem cache */ }
    location.reload();
  };
  return h('section', { class: 'card pad al-versao' }, h('p', {}, 'versão do app: ', v), aviso, h('button', { class: 'btn small', type: 'button', onclick: atualizar }, '🔄 atualizar agora'), msg);
}
/** PC: etiqueta da versão no canto da barra de cima; vira botão amarelo "nova versão" quando o site tem número maior. */
function versaoPc() {
  if (document.getElementById('pc-versao')) return;
  const b = h('button', { type: 'button', id: 'pc-versao', class: 'pc-versao', title: 'versão do app neste aparelho', 'aria-label': 'versão do app' }, '');
  document.body.append(b);
  const conferir = () => statusVersao().then((st) => { if (!st.guardada) { b.hidden = true; return; } b.hidden = false; b.classList.toggle('velha', st.velha); b.textContent = st.velha ? `↻ nova versão v${st.site}` : `v${st.guardada}`; b.title = st.velha ? `você está na v${st.guardada}; a mais nova é a v${st.site}. toque pra atualizar` : (st.site ? 'você está na versão mais nova' : 'versão do app neste aparelho'); b.onclick = st.velha ? () => { b.disabled = true; atualizarAgora(); } : null; }).catch(() => {});
  conferir(); setInterval(conferir, 5 * 60 * 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) conferir(); });
}
function marcarEstudo(id) {
  const antes = META.ler().feitas.length; const s = META.marcar(id);
  if (s.feitas.length > antes) ganhouEstrela('estudos', 1 + (META.cumprida(s) ? 3 : 0));
  return s;
}
import * as SALVAR from './salvar-codigo.js';
import { DICAS_MUSICAIS, dicaDeHoje } from './estudos-dicas.js';
import { CURIOSIDADES, curiosidadeDeHoje } from './curiosidades.js';
import { AULAS } from './kids/aulas-paul.js';
const TERMS_QTD = TERMS.length;
import { previa, previaDaRota, tituloDaPrevia } from './previas.js';
import { tipList } from './tipbox.js';
const kids = lazyView(() => import('./views/kids.js'));
const paulta = lazyView(() => import('./paulta/view.js'));
import { initMusica } from './jogos/musica.js';
initMusica(); // música de fundo dos jogos (escolhida pela Bea)
const ritmo = lazyView(() => import('./views/jogos-ritmo.js'));
const toque = lazyView(() => import('./views/toque.js'));
const piano = lazyView(() => import('./views/piano.js'));
const violao = lazyView(() => import('./views/violao.js'));
const xilofone = lazyView(() => import('./views/xilofone.js'));
const roleta = lazyView(() => import('./views/roleta.js'));
const parceria = lazyView(() => import('./views/parceria.js'));
import * as metronome from './views/metronome.js';
const ouvido = lazyView(() => import('./views/ouvido.js'));
const focus = lazyView(() => import('./views/focus.js'));
import { deckView } from './views/tocar-deck.js';
import './ipad-fit.js';
let jogosMod = null; const jogos = lazyView(() => import('./views/jogos.js').then((m) => (jogosMod = m)));
const album = lazyView(() => import('./views/album-aluno.js'));
import { pending as FRpend } from './figurinhas/rewards.js'; // quantos giros/pacotes esperando (bolinha vermelha na aba roleta)
const perfil = lazyView(() => import('./views/perfil.js'));
import * as inicio from './views/inicio.js';
import { LOJA_ABERTA } from './loja-config.js';
import { banner, closeSheets, confirmSheet, sheet, toast } from './ui.js';
import * as CONTAS from './contas.js';
import { listaCurta } from './lista-curta.js';
import * as ALBUMACESSO from './figurinhas/acesso.js';
import { silence, setMistura } from './audio.js';
// iPhone no modo "misturar com o Spotify" (padrão): o botão lateral de silencioso cala o jogo. Uma dica só, com a saída em 1 toque (tocar mesmo no silencioso).
window.addEventListener('bt-dica-silencio', () => { try { if (localStorage.getItem('bt-dica-silencio')) return; localStorage.setItem('bt-dica-silencio', '1'); } catch { /* sem armazenamento: avisa */ } toast('sem som no jogo? o botão lateral do iPhone (silencioso) cala o modo "junto com o Spotify".', { action: 'tocar mesmo no silencioso', onAction: () => { setMistura(false); toast('pronto: agora o jogo toca mesmo no silencioso (o Spotify pausa enquanto joga)', { ms: 5000 }); }, ms: 14000, id: 'dica-silencio' }); });
import { startScroller } from './scroller.js';
import { startPaul } from './paul-talk.js';
import { TERMO_DE_USO, DIREITOS } from './termo-de-uso.js';
import { entradaNova } from './entrada.js';
import * as PROG from './progresso-nuvem.js';
import { corSrc, stkSrc, LOGO_PAUL } from './paul-cor.js';
import { arteDoPaul } from './paul-dicas.js';
import { validarTexto } from './palavras-bloqueadas.js';
import { iconePaul } from './icone-paul.js';
import { SITE, CHAMADAS, MARCA, pixAtivo } from './oferta.js';
import { ligarCompra, abrirEscolha } from './escolha-pagamento.js';
import { iniciar as iconesDosEmojis } from './icones-emoji.js';
import { iniciar as natalTema } from './natal-tema.js'; // luzes, neve e musiquinha de Natal (só até 31/dez)
import './play-fx.js'; // animações dos ícones do pacote visual (assets/play)

/** Carrega a tela só quando a pessoa abre (a 1ª visita não baixa todos os jogos de uma vez). Devolve algo com `mount` igual ao módulo; o `mount` devolve a função de sair. */
function lazyView(load) {
  return { mount(host, ...args) {
    let dead = false; let inner = null;
    load().then((m) => { if (!dead) inner = m.mount(host, ...args); }).catch(() => { if (!dead) host.append(h('p', { class: 'muted pad-x' }, 'não consegui abrir agora. confira a internet e toque em voltar e abrir de novo.')); });
    return () => { dead = true; if (typeof inner === 'function') inner(); };
  } };
}


const app = document.getElementById('app');
const NAME_KEY = 'beaterista-aluno-nome';
// aba INÍCIO: liga pra todos (publicada em nov/2026). `?inicio=0` desliga neste aparelho (pra teste); `?inicio=1` volta a ligar.
const INICIO_ON = (() => { try { if (/[?&]inicio=0\b/.test(location.search)) localStorage.setItem('bt-inicio', '0'); if (/[?&]inicio=1\b/.test(location.search)) localStorage.removeItem('bt-inicio'); return localStorage.getItem('bt-inicio') !== '0'; } catch { return true; } })();
// aba em que o app abre (e pra onde volta numa rota desconhecida): o Início (pedido da Bea); com ?inicio=0 fica Jogos
const HOME = INICIO_ON ? 'inicio' : 'jogos';
const NAV = [...(INICIO_ON ? [['#/inicio', 'home', 'Início']] : []), ['#/jogos', 'bulb', 'Jogos'], ['#/estudos', 'study', 'Estudos'], ['#/tocar', 'nota', 'Palco'], ['#/album', 'gallery', 'Álbum'], ['#/lojinha', 'bag', 'Lojinha']]; // lâmpada, livro, nota musical, galeria e sacola (o Perfil mora junto do Álbum)
const TAB_OF = { natal: 'inicio', premium: 'jogos', nagano: 'tocar', perfil: 'album', toque: 'tocar', piano: 'tocar', violao: 'tocar', xilofone: 'tocar', roleta: 'tocar', metronomo: 'tocar', ouvido: 'tocar', foco: 'tocar', kids: 'jogos', ritmo: 'jogos', dicionario: 'estudos', paulta: 'jogos', dicas: 'estudos', erros: 'estudos' };
/** Aba que acende pra tela atual: a aulinha do Paul e o relatório "Jogos Ensinam" moram em Estudos. */
const tabOf = (r) => ((r.name === 'kids' && r.parts[0] === 'figuras' && r.parts[1] === 'aula') || (r.name === 'jogos' && r.parts[0] === 'relatorio') ? 'estudos' : (TAB_OF[r.name] || r.name)); // telas que acendem outra aba (todos os jogos moram na aba Jogos)
const NAV_IC = { '#/inicio': 'inicio', '#/jogos': 'jogos', '#/estudos': 'estudos', '#/tocar': 'palco', '#/album': 'album', '#/lojinha': 'lojinha' }; // artes da Bea nas abas (assets/tabs)
const TUT_ABAS = TUT.abasComAjuda(INICIO_ON);
const AJUDA_KEY = 'bt-tutq-guardado';
/** Guarda o botão de ajuda na beirada (ou traz de volta) e lembra a escolha no aparelho. */
function guardaAjuda(b, sim) {
  b.classList.toggle('guardado', sim); b.setAttribute('aria-label', sim ? 'mostrar a ajuda do Paul' : 'tutorial desta área, com o Paul (arraste pro lado pra esconder)');
  try { localStorage.setItem(AJUDA_KEY, sim ? '1' : '0'); } catch { /* sem armazenamento */ }
}
/** Arrastar pro lado esconde; arrastar de volta (ou tocar na lingueta) mostra. */
function arrastaAjuda(b) {
  let x0 = null, dx = 0;
  b.addEventListener('pointerdown', (e) => { x0 = e.clientX; dx = 0; delete b.dataset.arrastou; b.setPointerCapture(e.pointerId); });
  b.addEventListener('pointermove', (e) => { if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) > 8) { b.dataset.arrastou = '1'; b.style.translate = `${b.classList.contains('guardado') ? Math.min(0, dx) : Math.max(-24, dx)}px 0`; } });
  const solta = () => { if (x0 === null) return; x0 = null; b.style.translate = ''; const fora = b.classList.contains('guardado'); if (!fora && Math.abs(dx) > 36) guardaAjuda(b, true); else if (fora && dx < -24) guardaAjuda(b, false); setTimeout(() => delete b.dataset.arrastou, 0); };
  b.addEventListener('pointerup', solta); b.addEventListener('pointercancel', solta);
  try { if (localStorage.getItem(AJUDA_KEY) === '1') guardaAjuda(b, true); } catch { /* ok */ }
}
/** "?" com o rostinho do Paul (fixo, perto do canto): abre só o tutorial da aba onde a pessoa está. aba = null esconde. */
function botaoAjuda(aba) {
  let b = document.getElementById('tut-q');
  if (!aba) { if (b) b.hidden = true; return; }
  if (!b) { b = h('button', { type: 'button', id: 'tut-q', class: 'tut-q', 'aria-label': 'tutorial desta área, com o Paul', title: 'tutorial desta área' }, h('img', { src: 'assets/tutorial/paul-rosto.webp', alt: '', draggable: 'false' }), h('b', {}, '?')); document.body.append(b); arrastaAjuda(b); }
  b.hidden = false; b.onclick = () => { if (b.dataset.arrastou) return; if (b.classList.contains('guardado')) return guardaAjuda(b, false); TUT.abrir({ aba, temInicio: INICIO_ON }); };
}
let cleanup = null;
document.documentElement.classList.add('aluno-on');
semViuva();
try { iconesDosEmojis(); } catch { /* sem ícones: ficam os emojis */ }

const ID_KEY = 'beaterista-aluno-id';
const visitorId = () => { try { let v = localStorage.getItem(ID_KEY); if (!v) { v = uid(); localStorage.setItem(ID_KEY, v); } return v; } catch { return uid(); } };
/** Conta 1 visita por sessão; atualiza o nome quando ele muda. */
function logVisit(name) {
  let novo = true; try { novo = !sessionStorage.getItem('bt-aluno-visita'); sessionStorage.setItem('bt-aluno-visita', '1'); } catch { /* ok */ }
  RK.visit(visitorId(), name, novo, getOrigem());
}
const ORIGEM_KEY = 'beaterista-aluno-origem';
const ORIGENS = [['aluno beaterista', 'aluno Beaterista'], ['aluno on-line', 'aluno on-line'], ['tik tok live', 'TikTok live'], ['youtube/instagram', 'YouTube/Instagram'], ['outro', 'outro'], ['codigo', 'CÓDIGO DE ACESSO']];
const getOrigem = () => { try { return localStorage.getItem(ORIGEM_KEY) || ''; } catch { return window.__alunoOrigem || ''; } };
const LINKS = [['Instagram', 'https://www.instagram.com/beaterista_/'], ['TikTok', 'https://www.tiktok.com/@beaterista'], ['YouTube', 'https://www.youtube.com/@beateristadrummer']];
const SVG = {
  Instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/>',
  TikTok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2 4.3 5 4.5"/>',
  YouTube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l5-2.8z" fill="currentColor" stroke="none"/>',
};
/** Redes da Bea (ícones clicáveis) e marcas parceiras, pro rodapé. */
const brandEl = (cls = '') => h('div', { class: `al-brand ${cls}`.trim() },
  h('img', { class: 'login-logo', src: 'assets/logo-512.png', alt: 'Escola de Música Beaterista', width: 76, height: 76 }),
  h('h1', { class: 'login-title login-wordmark' }, h('img', { src: 'assets/logo-nome.png', alt: 'Beaterista, escola de música', width: 176, height: 59 })));
function socialRow(cls = '') {
  const svg = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', '28'); s.setAttribute('height', '28'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.8'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = SVG[n]; return s; };
  return h('div', { class: `al-social ${cls}`.trim() }, ...LINKS.map(([n, href]) => h('a', { class: 'al-soc', href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': n }, svg(n))));
}
function footerBlock() {
  return h('div', { class: 'al-foot' },
    h('aside', { class: 'partners', 'aria-label': 'Parceiros da Bea' },
      h('img', { class: 'partners-img', src: 'assets/parceiros-preto.png', alt: 'Pad Gorilla, Spark Cajons e Nagano Drums', width: 988, height: 237, decoding: 'async' }),
      h('span', { class: 'partners-label' }, 'parceiros da Bea')));
}
/** Poses do Paul: a cada vez que o app abre, sorteia uma (sem repetir a anterior). */
const POSES = [['paz', 'fazendo sinal de paz'], ['apontando', 'apontando'], ['bateria', 'tocando bateria'], ['skate', 'andando de skate'], ['violao', 'indo tocar violão'], ['selfie', 'tirando selfie']];
function pickPose() {
  let last = -1; try { last = Number(sessionStorage.getItem('bt-aluno-pose') ?? localStorage.getItem('beaterista-aluno-pose') ?? -1); } catch { /* ok */ }
  let i = Math.floor(Math.random() * POSES.length); if (POSES.length > 1 && i === last) i = (i + 1 + Math.floor(Math.random() * (POSES.length - 1))) % POSES.length;
  try { localStorage.setItem('beaterista-aluno-pose', String(i)); } catch { /* ok */ }
  return POSES[i];
}
const getName = () => { try { return localStorage.getItem(NAME_KEY) || window.__alunoNome || ''; } catch { return window.__alunoNome || ''; } };
const cleanName = (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 20);
const route = () => { const [, a, ...rest] = (location.hash || `#/${HOME}`).split('/'); return { name: a || HOME, parts: rest.filter(Boolean).map(decodeURIComponent) }; };

/** O Kids guarda o progresso por "jogador": cria/seleciona um com o nome do aluno. */
async function ensureKidsPlayer(name) {
  const mine = P.profiles().find((p) => p.name.toLowerCase() === name.toLowerCase());
  if (mine) { if (P.active() && P.active().id !== mine.id) await P.setActive(mine.id); return; }
  await P.addProfile(name, 'b');
}

/** Manda as estrelas dos jogos e o XP dos jogos pro ranking (só sobe se for maior que o anterior). */
let sendT = 0;
function sendScores() {
  clearTimeout(sendT);
  sendT = setTimeout(() => {
    const name = getName(); if (!name) return;
    const me = P.profiles().find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (me) RK.add('kids|estrelas', name, ESTRELAS.estrelasTotais(me.id)); // Kids + ritmo + aventura (tudo que vale roleta)
    const xp = store.get('setting-xp'); if (xp && xp.data.total) RK.add('xp', name, xp.data.total);
    RKV.agendar(0); // quadros novos do ranking (mundos, fases, figurinhas, estudos, Eco)
    RKV.buscarPremios(); // giro especial de sexta 18h pro 1º de cada quadro
  }, 3000);
}

function rankingView(view) {
  const off = rankTela.mount(view); // quadros com setinhas, pódio 1º 2º 3º (views/ranking-tela.js)
  view.append(h('div', { class: 'pad-x', style: 'display:grid;gap:12px;margin-top:12px' }, socialRow(), footerBlock(), h('p', { class: 'lib-note' }, 'o ranking de cada música aparece no fim do jogo de ritmo. só vale a sua melhor pontuação. no ranking aparece só o seu primeiro nome e a inicial do sobrenome.')));
  return off;
}

/** Tela de uma parte que só vale com código: gerar o código, contar pra professora e liberar sozinho. */
function lockView(view, what, pv) {
  let timer = 0; let gone = false;
  const msg = h('p', { class: 'al-lock-msg', role: 'status', 'aria-live': 'polite' });
  const inp = h('input', { class: 'field al-cod', type: 'text', maxlength: 14, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'CÓDIGO DE ACESSO', 'aria-label': 'Código de acesso' });
  const done = () => { AC.definir(true); go(); };
  const check = async (quiet) => {
    if (!CODE.pendente()) return;
    if (!quiet) msg.textContent = 'conferindo…';
    try { if (await CODE.conferirPedido()) return done(); if (!quiet) msg.textContent = 'ainda não liberou. fala o código pra professora Bea.'; } catch { if (!quiet) msg.textContent = 'sem internet agora. tente de novo.'; }
  };
  const renova = ligarCompra(h('a', { class: 'btn small', href: '#/lojinha', hidden: true }, 'renovar meu passe anual'), 'renovacao'); // aparece só quando o código digitado venceu
  const enter = async () => {
    msg.textContent = 'conferindo…'; renova.hidden = true;
    try { if (await CODE.entrar(inp.value)) return done(); msg.textContent = CODE.msgFalha(); renova.hidden = CODE.motivoFalha() !== 'vencido'; } catch { msg.textContent = 'sem internet agora. tente de novo.'; }
  };
  const box = h('section', { class: 'card pad al-lock' });
  const draw = () => {
    const pend = CODE.pendente();
    box.replaceChildren(h('div', { class: 'al-lock-i', 'aria-hidden': 'true' }, '🔒'), h('h2', { class: 'hand' }, `${what} é pra alunos da Beaterista`),
      h('p', { class: 'muted' }, 'sem código você joga o modo livre dos jogos e usa a aba Tocar.'),
      ...(pend ? [h('p', { class: 'al-lock-l' }, 'seu código'), h('div', { class: 'al-lock-code', role: 'status', 'aria-label': `seu código ${pend.split('').join(' ')}` }, pend), h('p', { class: 'al-lock-t' }, 'informe a professora Bea'), h('p', { class: 'muted' }, 'quando ela cadastrar o seu código, isto libera sozinho.'), h('button', { class: 'btn', type: 'button', onclick: () => check(false) }, 'já liberou? conferir')]
        : [ligarCompra(h('a', { class: 'btn primary wide', href: '#/lojinha' }, pixAtivo() ? 'adquirir o passe anual' : 'gerar meu código'), 'bloqueado')]),
      msg, renova, h('details', { class: 'al-lock-have' }, h('summary', {}, 'já tenho um código'), h('div', { class: 'al-lock-row' }, inp, ...(SALVAR.instalado() ? [SALVAR.botaoColar(inp)] : []), h('button', { class: 'btn primary', type: 'button', onclick: enter }, 'liberar'))));
  };
  const start = () => { clearInterval(timer); if (CODE.pendente()) timer = setInterval(() => { if (!gone && !document.hidden) check(true); }, 8000); };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') enter(); });
  draw(); start();
  view.append(banner(pv ? tituloDaPrevia(pv) : 'Só pra alunos', pv ? 'dá uma olhada antes de jogar' : 'libere com o seu código de acesso'), pv ? previa(pv) : null, h('div', { class: 'pad-x' }, box, pv ? h('a', { class: 'btn small ghost pm-ver', href: '#/premium' }, 'ver todos os jogos que ensinam') : null));
  return () => { gone = true; clearInterval(timer); };
}
const NOMES_TELA = { ritmo: 'o Beat Hero', ranking: 'o Ranking', album: 'o Álbum', kids: 'o modo aventura (fases e estrelas)', paulta: 'a pauLta' };

/** Conteúdo de cada item da aba Estudos: o que tem dentro (a prévia que aparece antes de abrir) e o que desenvolve. */
const ESTUDOS = {
  aulas: { href: '#/estudos/aulas', titulo: 'Robôterista ensina', sub: 'bateria, teclado, violão e as figuras rítmicas', dentro: ['4 aulas curtinhas: bateria (peças, levada de rock e postura), teclado (notas, escala e acordes), violão (cordas, acorde e batida) e as figuras rítmicas', 'em cada passo o Paul fala e você ouve o som', 'no fim, a aula leva pro instrumento na aba Tocar'], dev: 'ler, ouvir e tocar com base', tempo: '10 min por aula', amostra: () => `${GRATIS.aulinha} passos de cada` },
  curiosidades: { href: '#/estudos/curiosidades', titulo: 'Curiosidades de músicos', sub: 'histórias de quem tocou antes de você', dentro: ['bateristas, pianistas, guitarristas e compositores', 'uma curiosidade por vez, com “outra” pra seguir', 'conta pra meta do dia'], dev: 'repertório e inspiração', tempo: '1 min', aberto: true },
  dicionario: { href: '#/dicionario', titulo: 'Dicionário musical', sub: 'busca, explicação e exemplo tocando', dentro: [`${TERMS_QTD} termos de bateria, teclado, violão, teoria e vida de banda, em 12 temas: tempo, duração, levadas, técnica, som, forma, notas, teclado, violão, banda e palco, estúdio e o jeito de falar dos músicos`, 'cada termo tem explicação simples, e os de bateria têm exemplo tocando', 'busca rápida pelo nome'], dev: 'falar a língua dos músicos', tempo: '5 min', amostra: () => `${GRATIS.termos} termos` },
  dicas: { href: '#/estudos/dicas', titulo: 'Dicas do método', sub: 'as dicas da professora Bea pra estudar com calma', dentro: ['dicas curtas, uma por cartão, de como a Bea estuda e ensina', 'errar sem desistir, treinar o corpo todo, respeitar a música original', 'depois dá pra treinar tudo no jogo Letras'], dev: 'estudar melhor em menos tempo', tempo: '3 min por dica' },
  erros: { href: '#/erros', titulo: '5 erros', sub: 'material em PDF da professora Bea', dentro: ['PDF pra ler e baixar', 'os 5 erros mais comuns de quem está começando e como evitar cada um'], dev: 'evitar vícios desde o começo', tempo: '5 min', aberto: true },
  ensinam: { href: '#/jogos/relatorio', titulo: 'Jogos Ensinam', sub: 'o que cada jogo desenvolve, aberto pra pais e responsáveis', dentro: ['uma folha por jogo: o que a criança faz e o que desenvolve', 'serve pra mostrar pra família por que brincar também é estudar'], dev: 'entender o que cada jogo treina', tempo: '5 min', aberto: true },
};
const TRILHA = ['aulas', 'curiosidades', 'dicionario', 'dicas', 'erros', 'ensinam'];
const VISTOS = 'beaterista-estudos-vistos';
const vistos = () => { try { return JSON.parse(localStorage.getItem(VISTOS) || '[]'); } catch { return []; } };
const marcarVisto = (id) => { try { const v = vistos(); if (!v.includes(id)) localStorage.setItem(VISTOS, JSON.stringify([...v, id])); } catch { /* sem armazenamento: só não lembra */ } };

/** Aba Estudos = "Hoje": o Paul conta quantas coisinhas faltam, a meta do dia vira um anel e as 3 missões (dica, aula, curiosidade) ficam em cartões grandes; o resto dos estudos fica em "explorar". */
const EXPLORAR = [
  ['#/estudos/aulas', '📚', 'aulas do Paul', 'aulas'], ['#/estudos/ritmos', '🥁', 'ritmos', null], ['#/estudos/acordes/violao', '🎸', 'acordes', null], ['#/dicionario', '📖', 'dicionário musical', 'dicionario'],
  ['#/estudos/basica/figuras', '🎼', 'teoria', null], ['#/estudos/dicas', '🧠', 'dicas', 'dicas'], ['#/estudos/curiosidades', '💡', 'curiosidades', 'curiosidades'], ['#/jogos/relatorio', '👨‍👩‍👧', 'jogos ensinam', 'ensinam']];
const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
function estudosView(view) {
  // Pedido da Bea (15/nov/2026): sem "meta do dia". 4 cartões na ordem dela (dicionário · robôterista ensina · acordes e ritmos · jogos ensinam)
  // e o Paul já chega falando: toda vez que abre Estudos ele conta uma dica ou uma curiosidade de músico (uma de cada, alternando).
  const v = vistos(); const lock = (href) => AC.trancado(href);
  const ALT = 'beaterista-estudos-fala'; let vez = 0; try { vez = Number(localStorage.getItem(ALT) || 0) || 0; localStorage.setItem(ALT, String(vez + 1)); } catch { /* sem armazenamento */ }
  let tipo = vez % 2 === 0 ? 'dica' : 'curiosidade'; let di = dicaDeHoje() + Math.floor(vez / 2); let ci = curiosidadeDeHoje() + Math.floor(vez / 2);
  const tag = h('small', { class: 'hj-fala-tag' }); const txt = h('p', { class: 'hj-fala-txt' }); // sem botão "li!" (a Bea tirou: a criança só clicava sem ler); estrela de estudo vem de quiz (Teoria)
  const desenha = () => {
    if (tipo === 'dica') { const [tema, t] = DICAS_MUSICAIS[di % DICAS_MUSICAIS.length]; tag.textContent = `dica do Paul · ${tema}`; txt.textContent = t; }
    else { const [quem, toca, t] = CURIOSIDADES[ci % CURIOSIDADES.length]; tag.textContent = `curiosidade de músico · ${quem} (${toca})`; txt.textContent = t; }
  };
  const outra = h('button', { type: 'button', class: 'btn small ghost', onclick: () => { if (tipo === 'dica') { tipo = 'curiosidade'; ci++; } else { tipo = 'dica'; di++; } desenha(); } }, 'outra ›');
  desenha();
  const hero = h('div', { class: 'hj-hero hj-fala' }, h('img', { src: corSrc('professor'), alt: '', draggable: 'false' }),
    h('div', { class: 'hj-bub', role: 'status', 'aria-live': 'polite' }, tag, txt, h('div', { class: 'hj-dica-b' }, outra)));
  // Design novo (30/nov/2026, kit "Estudos e Abas" da Bea): cartões ilustrados em assets/estudos-novo/. O texto do cartão já vem desenhado na imagem;
  // o nome fica em HTML (leitor de tela, foco e testes) e o ✓/🔒 também, porque mudam por aluno.
  const IMG = (n) => `assets/estudos-novo/${n}.webp`;
  const tile = (href, img, nome, vid) => h('a', { class: `hj-tile es2-card${lock(href) ? ' locked' : ''}`, href, onclick: () => { if (vid) marcarVisto(vid); }, 'aria-label': lock(href) ? `${nome}, só pra alunos com código` : nome },
    h('img', { class: 'es2-img', src: IMG(img), alt: '', draggable: 'false', decoding: 'async' }), h('b', { class: 'es2-sr' }, nome, lock(href) ? ' 🔒' : '', vid && v.includes(vid) ? ' ✓' : ''),
    lock(href) ? h('i', { class: 'es2-lock', 'aria-hidden': 'true' }, '🔒') : null, vid && v.includes(vid) ? h('i', { class: 'es2-ok', 'aria-hidden': 'true' }, '✓') : null);
  const duplo = h('div', { class: 'hj-tile hj-duplo es2-card', role: 'group', 'aria-label': 'acordes e ritmos' }, h('img', { class: 'es2-img', src: IMG('acordes-ritmos'), alt: '', draggable: 'false', decoding: 'async' }), h('b', { class: 'es2-sr' }, 'acordes e ritmos'),
    h('a', { class: 'es2-hit es2-hit-a', href: '#/estudos/acordes/violao', 'aria-label': 'acordes' }), h('a', { class: 'es2-hit es2-hit-r', href: '#/estudos/ritmos', 'aria-label': 'ritmos' }));
  const sec = (href, img, nome) => h('a', { class: `es2-sec${lock(href) ? ' locked' : ''}`, href, 'aria-label': lock(href) ? `${nome}, só pra alunos com código` : nome }, h('img', { class: 'es2-img', src: IMG(img), alt: '', draggable: 'false', decoding: 'async' }), lock(href) ? h('i', { class: 'es2-lock', 'aria-hidden': 'true' }, '🔒') : null);
  const chips = h('div', { class: 'hj-exp' }, h('h2', { class: 'es2-h2' }, 'estude agora'),
    h('div', { class: 'hj-big' }, tile('#/dicionario', 'dicionario', 'dicionário musical', 'dicionario'), tile('#/estudos/aulas', 'roboterista', 'robôterista ensina', 'aulas'), duplo, tile('#/jogos/relatorio', 'jogos-ensinam', 'jogos ensinam', 'ensinam')),
    h('div', { class: 'es2-secs' }, sec('#/estudos/dicas', 'dicas', 'dicas do Paul'), sec('#/estudos/curiosidades', 'curiosidades', 'curiosidades musicais')));
  const sorte = h('a', { class: 'hj-roleta es2-roleta', href: '#/album/Pacotes', 'aria-label': 'roleta musical' }, h('img', { class: 'es2-img', src: IMG('barra-roleta'), alt: '', draggable: 'false', decoding: 'async' }), h('b', { class: 'hj-rt' }, 'a cada 15 ★ você ganha um giro'));
  view.append(h('div', { class: 'pad-x hj', style: 'display:grid;gap:11px' }, h('div', { class: 'hj-top es2-top' }, h('h1', {}, 'ESTUDOS'), h('span', {}, `${DIAS[new Date().getDay()]}, bora?`)), hero, chips, sorte));
  import('./figurinhas/estrelas.js').then(async (E) => { try { const P = await import('./kids/progress.js'); const me = P.active(); if (!me) return; const f = E.faltamParaRoleta(E.estrelasTotais(me.id)); const el = sorte.querySelector('.hj-rt'); if (el && f) el.textContent = `faltam ${f} ★ pra roleta`; } catch { /* sem o álbum */ } }).catch(() => {});
}

/** Aulas do Paul: lista das 4 aulas (as 3 novas e a das figuras rítmicas). */
/** Botão fixo "‹ jogos" (embaixo, à esquerda) dentro de qualquer jogo: volta sempre pra lista. Some nas telas de jogo cheias (rz-lock) pelo CSS. */
function voltarJogos(on, area = 'jogos') { // area: 'jogos' ou 'estudos' (dentro de uma aula, dica ou quiz da aba Estudos o botão leva de volta pra lista de Estudos)
  let b = document.getElementById('voltar-jogos');
  if (!on) { if (b) b.hidden = true; return; }
  if (!b) { b = h('a', { id: 'voltar-jogos', class: 'voltar-jogos' }, ''); document.body.append(b); }
  b.href = `#/${area}`; b.textContent = `‹ ${area}`; b.setAttribute('aria-label', `voltar pra lista de ${area}`); b.hidden = false;
}
/** Segundo botão fixo (amarelo, acima do "‹ jogos"/"‹ estudos"): "‹ Palco" etc. Aparece dentro de um jogo ou aula quando a pessoa chegou ali vindo de OUTRA aba, e volta pra onde ela estava. */
function voltarOrigem(vA, aoUsar) {
  let b = document.getElementById('voltar-origem');
  if (!vA) { if (b) b.hidden = true; return; }
  if (!b) { b = h('a', { id: 'voltar-origem', class: 'voltar-origem' }, ''); document.body.append(b); }
  b.href = vA.hash; b.textContent = `‹ ${vA.nome}`; b.setAttribute('aria-label', `voltar para ${vA.nome}`); b.onclick = aoUsar; b.hidden = false;
}
/** Dicas curtas do dia (PC): uma por dia, rodando. */
const DICAS_PC = ['que tal praticar com o metrônomo hoje?', 'comece devagar: velocidade vem depois da clareza.', 'toque 5 minutos de rudimentos antes de tocar música.', 'ouça o pulso antes de tocar: conte 1, 2, 3, 4 em voz alta.', 'grave um trecho seu e ouça: você vai notar coisas novas.', 'relaxe os ombros e as mãos: tensão atrapalha o groove.', 'descanse a cada 20 minutos: o cérebro guarda melhor com pausas.', 'escolha um ponto difícil e repita 4 vezes bem devagar.', 'cante o ritmo antes de tocar: se sai na voz, sai na mão.', 'termine a prática tocando algo que você ama.'];
/** PC (tela larga com mouse): painéis com as artes da Bea nas laterais da coluna do meio. Esquerda: Paul + dica do dia; direita: curiosidade do dia, afinador e metrônomo. Textos mudam todo dia (molduras sem texto). Só aparecem por CSS (≥1280px e mouse); no celular e no iPad ficam escondidos. */
function ladosPc() {
  if (document.getElementById('pc-esq')) return;
  const art = (n, alt) => h('img', { src: `assets/pc/${n}.webp`, alt, draggable: 'false', loading: 'lazy' });
  const link = (href, n, alt, cls = '', ...dentro) => { const lk = AC.trancado(href); return h('a', { href, class: `pc-art ${cls}${lk ? ' locked' : ''}`, 'aria-label': lk ? `${alt} (com código)` : alt }, art(n, ''), ...dentro); };
  const dia = Math.floor(Date.now() / 86400000);
  const cu = CURIOSIDADES[curiosidadeDeHoje()]; const curto = cu[2].length > 120 ? cu[2].slice(0, 117).replace(/\s\S*$/, '') + '…' : cu[2];
  const dica = DICAS_PC[dia % DICAS_PC.length];
  const esq = h('aside', { id: 'pc-esq', class: 'pc-lado pc-esq', 'aria-label': 'Paul e dica do dia' }, art('paul-oi', 'Paul: oi, eu sou o Robôterista Paul'),
    link('#/estudos/dicas', 'dica-dia', 'dica do dia', 'pc-cq', h('div', { class: 'pc-tx pc-tx-dica' }, h('b', {}, 'Dica do dia'), h('span', {}, dica))));
  const dir = h('aside', { id: 'pc-dir', class: 'pc-lado pc-dir', 'aria-label': 'curiosidade e atalhos' },
    link('#/estudos/curiosidades', 'curiosidade', 'curiosidade musical: ver mais', 'pc-cq', h('div', { class: 'pc-tx pc-tx-titulo' }, 'Curiosidade Musical'), h('div', { class: 'pc-tx pc-tx-voce' }, 'Você sabia?'), h('div', { class: 'pc-tx pc-tx-curio' }, h('span', {}, curto))),
    link('#/ouvido', 'afinador', 'afinador', 'pc-afin'),
    h('a', { href: '#/metronomo', class: 'pc-btn' }, icon('nota', 24), h('span', {}, 'Metrônomo ›')));
  document.body.append(esq, dir);
}
function aulasView(view) {
  const lk = (href, t, sub, tempo, cor, pose, adv) => h('a', { class: `al-aula al-aula-${cor}`, href }, h('img', { class: 'al-aula-paul', src: corSrc(pose), alt: '', draggable: 'false' }), adv ? h('img', { class: 'al-aula-adv', src: stkSrc(adv), alt: '', draggable: 'false' }) : null,
    h('span', { class: 'al-aula-txt' }, h('b', {}, t), h('small', {}, `${sub} · ${tempo}`), !AC.liberado() ? h('em', {}, 'grátis: a 1ª fase') : null), h('i', { class: 'al-aula-go', 'aria-hidden': 'true' }, '▶'));
  // Pedido da Bea (15/nov/2026): "teoria" (5 temas × 30 aulinhas) e uma aula de 30 aulinhas pra cada instrumento (bateria, teclado, violão), tudo AQUI.
  const inst = ['bateria', 'teclado', 'violao'].map((id) => { const a = AULAS[id]; const [tem, max] = estrelasTema(sessaoPorId(id)); return lk(`#/estudos/aulas/${id}`, a.titulo, '30 aulinhas · 6 fases', `★ ${tem}/${max}`, a.cor, a.pose, a.adesivos[0]); });
  view.append(banner('Robôterista ensina', 'ouça, entenda e toque'), h('img', { class: 'est-logo-paul', src: LOGO_PAUL, alt: 'Robôterista Paul', draggable: 'false', decoding: 'async' }), h('div', { class: 'pad-x', style: 'display:grid;gap:14px' }, h('a', { class: 'jg-link', href: '#/estudos' }, '‹ estudos'),
    h('h2', { class: 'al-sec' }, 'teoria · 150 aulinhas'), ...cartoesDosTemas(),
    h('h2', { class: 'al-sec' }, 'instrumentos · 90 aulinhas'), ...inst));
}
/** Curiosidades de músicos: uma por vez, com "outra" e "anterior". Conta pra meta do dia. */
/** Pergunta rápida depois de ler a curiosidade: "que instrumento essa pessoa toca?" (1 ★, uma vez por curiosidade). */
async function perguntaCuriosidade(i) {
  const n = CURIOSIDADES.length; const k = ((i % n) + n) % n; const [quem, ins] = CURIOSIDADES[k]; const P = await import('./views/estudos-prova.js');
  const outros = P.sorteia([...new Set(CURIOSIDADES.map((x) => x[1]).filter((x) => x !== ins))]).slice(0, 3);
  P.abrirProva({ chave: `curio|${k}`, titulo: 'curiosidade', max: 1, rodadas: [{ enun: `${quem} toca o quê?`, opcoes: [ins, ...outros].map((x) => ({ rot: x, ok: x === ins })) }] });
}
function curiosidadesView(view) {
  let i = curiosidadeDeHoje();
  const nome = h('h2', { class: 'tag' }); const inst = h('p', { class: 'es-tag' }); const txt = h('p', { class: 'es-dica' }); const pos = h('small', { class: 'muted' });
  const draw = () => { const [n, ins, t] = CURIOSIDADES[((i % CURIOSIDADES.length) + CURIOSIDADES.length) % CURIOSIDADES.length]; nome.textContent = n; inst.textContent = ins; txt.textContent = t; pos.textContent = `${(((i % CURIOSIDADES.length) + CURIOSIDADES.length) % CURIOSIDADES.length) + 1} de ${CURIOSIDADES.length}`; marcarEstudo('curiosidade'); marcarVisto('curiosidades'); };
  view.append(banner('Curiosidades de músicos', 'quem tocou antes de você'), h('div', { class: 'pad-x', style: 'display:grid;gap:12px' }, h('a', { class: 'jg-link', href: '#/estudos' }, '‹ estudos'),
    h('article', { class: 'card pad es-cur' }, inst, nome, txt, pos),
    h('div', {}, h('button', { type: 'button', class: 'btn small', onclick: () => perguntaCuriosidade(i) }, '🎯 pergunta rápida · 1 ★')),
    h('div', { class: 'row', style: 'gap:8px' }, h('button', { type: 'button', class: 'btn', onclick: () => { i--; draw(); } }, '‹ anterior'), h('button', { type: 'button', class: 'btn primary', style: 'flex:1', onclick: () => { i++; draw(); } }, 'outra curiosidade ›'))));
  draw();
}

/** Dicas do método pra estudar (só com código): a lista inteira, uma por cartão. Os jogos com elas ficam na aba Jogos > Letras. */
/** Pergunta rápida da dica: completa a frase com a palavra que falta (1 ★, uma vez por dica). */
async function perguntaDica(num) {
  const [P, M, T] = await Promise.all([import('./views/estudos-prova.js'), import('./views/dicas.js'), import('./tips.js')]); const its = M._duelo.items(); const idx = its.findIndex((x) => x.n === num);
  if (idx < 0) { toast('essa dica não tem pergunta ainda'); return; }
  const q = T.question(its, 'blank', () => (idx + 0.5) / its.length);
  P.abrirProva({ chave: `dica|${num}`, titulo: `dica ${num}`, max: 1, rodadas: [{ enun: h('span', {}, 'que palavra completa a dica?', h('em', { style: 'font-weight:600;font-style:normal;display:block;margin-top:6px' }, q.prompt)), opcoes: q.options.map((o) => ({ rot: o.label, ok: o.id === q.ans })) }] });
}
const DC_PAULS = ['r3c2', 'r4c2', 'r2c3', 'r3c1', 'r4c4', 'r3c3', 'r4c5', 'r2c2', 'r4c3', 'r4c1', 'r2c1', 'r4c6'];   // Pauls novos (assets/paul-novo, recortados da cartela de poses)
function dicasEstudoView(view) {
  const box = h('div', { class: 'pad-x', style: 'display:grid;gap:10px' }, h('p', { class: 'muted' }, 'carregando as dicas…'));
  view.append(banner('Dicas do método', 'pra estudar com calma'), box); let dead = false;
  DA.carregar(CODE.saved()).finally(() => {
    if (dead) return; const list = tipList();
    box.replaceChildren(h('a', { class: 'jg-link', href: '#/estudos' }, '‹ estudos'),
      ...(list.length ? list.map((t, i) => h('article', { class: `card dc-tipbox dc-cor${i % 4}` }, h('img', { class: 'dc-paul', src: `assets/paul-novo/${DC_PAULS[i % DC_PAULS.length]}.webp`, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' }), h('p', { class: 'dc-n' }, `dica ${t.n} de ${list.length}`), h('p', { class: 'dc-text' }, t.text), h('button', { type: 'button', class: 'btn small dc-perg', onclick: () => perguntaDica(t.n) }, '🎯 pergunta rápida · 1 ★'))) : [h('p', { class: 'muted' }, 'as dicas ainda não chegaram. abra o app com internet e volte aqui.')]),
      h('a', { class: 'btn small', href: '#/dicas' }, 'jogar com as dicas (Letras)'));
  });
  return () => { dead = true; };
}

/** Lojinha (em construção): exercícios, atividades pra imprimir e o código de acesso. Por enquanto avisa que vem aí e deixa digitar um código que já tem. */
function lojinhaView(view, parts = []) {
  // (a aba "depoimentos" saiu a pedido da Bea, 28/nov/2026; o arquivo js/views/lojinha-prova.js ficou sem uso)
  const secaoLoja = ['cards', 'ensina', 'evoluir', 'passe', 'universo', 'banca', 'combos', 'musicos', 'gratis', 'participe'].includes(parts[0]) ? parts[0] : ''; // `#/lojinha/<seção>` abre os produtos daquela seção
  let gone = false; const msg = h('p', { class: 'al-lock-msg', role: 'status', 'aria-live': 'polite' });
  const inp = h('input', { class: 'field al-cod', type: 'text', maxlength: 14, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'CÓDIGO DE ACESSO', 'aria-label': 'Código de acesso' });
  const entrar = async () => { msg.textContent = 'conferindo…'; try { if (await CODE.entrar(inp.value)) { AC.definir(true); msg.textContent = 'liberado! 🎉'; setTimeout(() => { if (!gone) location.hash = `#/${HOME}`; }, 700); } else msg.textContent = CODE.msgFalha(); } catch { msg.textContent = 'sem internet agora. tente de novo.'; } };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') entrar(); });
  // enquanto a lojinha não abre: a aluna ainda pode pedir um código pra professora Bea cadastrar (aparece nas telas trancadas e no Perfil)
  const pedido = h('div', { class: 'al-pedido' });
  const drawPedido = () => { const c = CODE.pendente(); pedido.replaceChildren(c ? h('div', {}, h('p', { class: 'al-lock-l' }, 'seu código'), h('div', { class: 'al-lock-code' }, c), h('p', { class: 'al-lock-t' }, 'informe a professora Bea')) : h('button', { class: 'btn small ghost', type: 'button', onclick: () => { CODE.pedir(); drawPedido(); } }, 'pedir o código pra professora Bea')); };
  drawPedido();
  const vitrineBox = h('div');
  if (LOJA_ABERTA) view.classList.add('lj-escura'); // a vitrine é escura (css/lojinha.css); a classe sai quando a pessoa deixa a Lojinha
  if (LOJA_ABERTA) import('./views/lojinha-vitrine.js').then((m) => { if (!gone) vitrineBox.replaceChildren(m.vitrine(secaoLoja, { abrirCodigo, inicio: `#/${HOME}` })); });
  view.append(banner('Lojinha', 'o passe, as apostilas e os baralhos do Paul'), h('div', { class: 'pad-x', style: 'display:grid;gap:12px' },
    LOJA_ABERTA ? vitrineBox : h('section', { class: 'card pad al-lock' }, h('div', { class: 'al-lock-i', 'aria-hidden': 'true' }, '🛍️'), h('h2', { class: 'hand' }, 'a lojinha vem em breve!'),
      h('p', { class: 'muted' }, 'aqui vão ficar os materiais da Beaterista: exercícios, atividades pra imprimir e o código de acesso.')),
    LOJA_ABERTA ? null : arteDoPaul('arte-por-que-paul', 'por que Paul?', 'a homenagem do nome do robozinho', 'por que Paul? o nome é uma homenagem ao Paul McCartney, um dos músicos favoritos da Bea'),
    h('section', { class: 'card pad' }, h('b', {}, 'já tem um código?'), h('div', { class: 'al-lock-row' }, inp, ...(SALVAR.instalado() ? [SALVAR.botaoColar(inp)] : []), h('button', { class: 'btn primary', type: 'button', onclick: entrar }, 'liberar')), msg),
    h('section', { class: 'card pad' }, h('b', {}, 'ou peça pra professora Bea'), pedido)));
  return () => { gone = true; view.classList.remove('lj-escura'); };
}

/** "5 erros": PDF da professora (aberto, sem código). Enquanto o arquivo não existe, avisa que vem aí. */
const PDF_ERROS = 'assets/5-erros.pdf';
const PDF_ERROS_DRIVE = 'https://drive.google.com/file/d/1FJ7dLVD2EOg2eFIvt14kkFA8vFEnNokn/view'; // enquanto o PDF não está dentro do app (precisa estar como "qualquer pessoa com o link")
function errosView(view) {
  const box = h('section', { class: 'card pad' }, h('p', { class: 'muted' }, 'carregando…'));
  view.append(banner('5 erros', 'material da professora Bea'), h('div', { class: 'pad-x', style: 'display:grid;gap:12px' }, h('a', { class: 'jg-link', href: '#/estudos' }, '‹ estudos'), box));
  let gone = false;
  fetch(PDF_ERROS, { method: 'HEAD', cache: 'no-store' }).then((r) => {
    if (gone) return;
    box.replaceChildren(h('h2', { class: 'tag' }, '5 erros'), h('p', {}, 'toque pra abrir o material. dá pra ler e baixar.'), h('a', { class: 'btn primary wide', href: r.ok ? PDF_ERROS : PDF_ERROS_DRIVE, target: '_blank', rel: 'noopener' }, 'abrir o PDF'));
  }).catch(() => { if (!gone) box.replaceChildren(h('p', { class: 'muted' }, 'sem internet agora. tente de novo.')); });
  return () => { gone = true; };
}

function tocarView(view) {
  // Redesenho do Palco (30/nov/2026): abre direto no instrumento (o último que a pessoa usou; bateria na 1ª vez), sem a tela do toca-discos no meio do caminho.
  // `replace` pra o "voltar" do celular não cair de novo aqui e ficar preso.
  import('./views/tocar-nav.js').then((M) => { location.replace(location.href.split('#')[0] + M.palcoUltimo()); });
}

/** Trocar de aluno no mesmo aparelho: voltar a uma conta já conectada, conectar outro código ou entrar com outro nome. */
function trocarAluno() {
  CONTAS.guardarAtual(); const atual = CONTAS.atual();
  const sobe = () => { try { PROG.enviar(true); } catch { /* sem internet: o cofre guarda o que ainda não subiu */ } }; // manda o progresso de quem está saindo (a coleta acontece na hora)
  const ini = (n) => String(n || '?').trim().charAt(0).toUpperCase() || '?';
  sheet('trocar de conta ou sair', (close) => {
    const err = h('p', { class: 'tc-msg', role: 'status' });
    const nome = h('input', { class: 'field', type: 'text', maxlength: 20, placeholder: 'nome do aluno', autocomplete: 'off', 'aria-label': 'Nome do aluno' });
    const cod = h('input', { class: 'field', type: 'text', maxlength: 12, placeholder: 'código de acesso', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Código do aluno' });
    const ir = (c) => { sobe(); CONTAS.ativar(c); close(); location.reload(); };
    const contas = CONTAS.lista().filter((x) => x.code !== CODE.norm(atual.code || ''));
    async function conectar(ev) {
      const b = ev.currentTarget; const n = nome.value.replace(/\s+/g, ' ').trim(), c = CODE.norm(cod.value);
      if (!n) { err.textContent = 'escreva o nome do aluno.'; return; } if (c.length < 4) { err.textContent = 'escreva o código de acesso.'; return; }
      b.disabled = true; err.textContent = 'conferindo…';
      try {
        if (!(await CODE.verificar(c))) { err.textContent = CODE.msgFalha(); return; }
        sobe(); CONTAS.ativar({ nome: n, code: c }); try { await ALBUMACESSO.entrar(c); } catch { /* o álbum confere de novo na próxima vez */ }
        CONTAS.guardarConta({ nome: n, code: c }); toast(`${n} conectado`); close(); location.reload();
      } catch { err.textContent = 'sem internet agora. tente de novo.'; } finally { b.disabled = false; }
    }
    const novo = h('div', { class: 'tc-novo', hidden: true }, nome, cod, h('button', { type: 'button', class: 'btn primary wide', onclick: conectar }, 'entrar nessa conta'), err);
    return h('div', { class: 'sheet-body tc' },
      h('div', { class: 'tc-atual' }, h('span', { class: 'tc-av', 'aria-hidden': 'true' }, ini(atual.nome)),
        h('div', {}, h('small', {}, 'você está como'), h('b', {}, atual.nome || 'sem nome'), atual.code ? h('em', {}, `código ${CODE.mascarar(atual.code)}`) : h('em', {}, 'ainda sem código'))),
      contas.length ? h('div', { class: 'tc-sec' }, h('small', { class: 'tc-tit' }, 'trocar para'), listaCurta(contas.map((c) => h('div', { class: 'tc-linha' },
        h('button', { type: 'button', class: 'tc-conta', onclick: () => ir(c) }, h('span', { class: 'tc-av', 'aria-hidden': 'true' }, ini(c.nome)), h('b', {}, c.nome), h('span', { class: 'tc-go', 'aria-hidden': 'true' }, '›')),
        h('button', { type: 'button', class: 'tc-x', 'aria-label': `Tirar ${c.nome} da lista`, onclick: async (ev) => { if (await confirmSheet('tirar da lista?', `${c.nome} some daqui; o código dele continua valendo.`, 'tirar')) { CONTAS.esquecer(c.code); ev.target.closest('.tc-linha').remove(); } } }, '×'))))) : null,
      h('button', { type: 'button', class: 'btn wide tc-add', onclick: (e) => { novo.hidden = !novo.hidden; e.currentTarget.setAttribute('aria-expanded', String(!novo.hidden)); if (!novo.hidden) nome.focus(); } }, '＋ entrar com outro código'), novo,
      h('button', { type: 'button', class: 'tc-sair', onclick: async () => { if (!(await confirmSheet('sair deste aparelho?', 'este aparelho esquece o nome e o código, e a vaga do código fica livre. pra voltar é só escolher o seu nome na lista ou digitar o código de novo.', 'sair'))) return; sobe(); CONTAS.semConta(); close(); location.reload(); } }, '🚪 sair deste aparelho'),
      h('p', { class: 'tc-aviso' }, '🔒 cada conta começa do zero: nada da conta anterior (figurinhas, estrelas, estudos) vai junto. quando você voltar pra ela, está tudo lá.'));
  });
}

/** Compartilhar o jogo (o link da área dos alunos): folha de compartilhar do celular; sem ela, copia o link. Nada do aluno vai junto (nem nome, nem código). */
const LINK_JOGO = SITE; // endereço oficial: js/oferta.js
async function compartilharJogo() {
  const texto = `${CHAMADAS.principal} ${CHAMADAS.verbos} ${MARCA}, da Beaterista escola de música: bora jogar?`;
  try { if (navigator.share) { await navigator.share({ title: `${MARCA} · aprenda música jogando`, text: texto, url: LINK_JOGO }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${texto} ${LINK_JOGO}`); toast('link copiado! cole e mande pra quem você quiser.'); } catch { toast(LINK_JOGO, { ms: 6000 }); }
}
/** Sair: este aparelho esquece o nome e o código (a vaga do código é liberada). Dá pra voltar depois pela lista do "trocar aluno". */
/** Sair (alunos): este aparelho esquece o nome e o código e libera a vaga. O progresso de quem sai sobe antes, e a próxima pessoa começa do zero. */
async function sairDoApp() {
  if (!(await confirmSheet('sair?', 'este aparelho esquece o seu nome e o código, e a vaga fica livre. pra voltar é só digitar o código de novo: o seu progresso fica guardado.', 'sair'))) return;
  try { PROG.enviar(true); } catch { /* sem internet: fica guardado no cofre */ }
  CONTAS.semConta(); location.reload();
}
const EMAIL_SUPORTE = 'contato@beaterista.com.br';
/** Como instalar o app na tela inicial (o link é o endereço oficial; nada é gravado). */
function instalarApp() {
  sheet('instalar o app', (close) => h('div', { class: 'sheet-body al-instalar' },
    h('p', {}, `${MARCA} funciona como aplicativo, sem loja: é só colocar na tela inicial.`),
    h('p', {}, h('b', {}, 'iPhone e iPad: '), 'abra ', h('b', {}, SITE.replace('https://', '')), ' no Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”.'),
    h('p', {}, h('b', {}, 'Android: '), 'abra o endereço no Chrome, toque no menu ⋮ e depois em “Instalar app” ou “Adicionar à tela inicial”.'),
    h('p', {}, h('b', {}, 'Computador: '), 'abra o endereço no Chrome ou no Edge e clique no ícone de instalar, na barra de endereço.'),
    h('a', { class: 'btn wide primary', href: SITE, onclick: () => close() }, `abrir ${SITE.replace('https://', '')}`),
    h('button', { type: 'button', class: 'btn wide', onclick: async () => { try { await navigator.clipboard.writeText(SITE); toast('link copiado!'); } catch { toast(SITE, { ms: 6000 }); } } }, '📋 copiar o link')));
}
/** Opções do topo: trocar aluno · compartilhar jogo · sair, com o nome e o código de quem está jogando. */
function opcoes(name) {
  sheet('opções', (close) => {
    const code = CODE.saved();
    const bt = (rot, fn, cls = 'btn wide') => h('button', { type: 'button', class: cls, onclick: () => { close(); fn(); } }, rot);
    return h('div', { class: 'sheet-body al-opcoes' },
      h('p', { class: 'al-quem' }, h('b', {}, name), code ? h('span', {}, `código ${CODE.mascarar(code)}`) : h('span', {}, 'ainda sem código')),
      ...(CODE.ehEquipe()
        ? [bt('🔁 trocar de conta ou sair', trocarAluno), bt('↗ compartilhar jogo', compartilharJogo, 'btn wide primary')]
        : [bt('🚪 sair', sairDoApp, 'btn wide'), bt('↗ compartilhar', compartilharJogo, 'btn wide primary'), h('a', { class: 'btn wide', href: `mailto:${EMAIL_SUPORTE}`, onclick: () => close() }, `💬 suporte · ${EMAIL_SUPORTE}`)]),
      code ? null : bt('🔑 tenho código', abrirCodigo),
      h('details', { class: 'al-mais' }, h('summary', {}, 'mais opções'),
        bt('❓ Tutorial do Play', () => TUT.abrir({ temInicio: INICIO_ON }), 'btn wide'), bt('📲 instalar o app', instalarApp), misturaOption('btn wide'), h('small', { class: 'muted' }, MISTURA_AJUDA)),
      h('small', { class: 'muted al-termo' }, DIREITOS, h('br'), TERMO_DE_USO),
      code ? h('small', { class: 'muted' }, 'o seu nome e o código ficam salvos neste aparelho: da próxima vez você entra direto. por segurança o código nunca aparece inteiro na tela.') : null);
  });
}

/** "tenho código": folha rápida (aberta do topo de qualquer tela) pra digitar o código de acesso sem procurar a Lojinha. */
function abrirCodigo() {
  sheet('já tenho meu código', (close) => {
    const msg = h('p', { class: 'al-lock-msg', role: 'status', 'aria-live': 'polite' });
    const inp = h('input', { class: 'field al-cod', type: 'text', maxlength: 14, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'CÓDIGO DE ACESSO', 'aria-label': 'Código de acesso' });
    const renova = ligarCompra(h('a', { class: 'btn small', href: '#/lojinha', hidden: true, onclick: close }, 'renovar meu passe anual'), 'renovacao');
    const entrar = async () => { msg.textContent = 'conferindo…'; renova.hidden = true; try { if (await CODE.entrar(inp.value)) { AC.definir(true); msg.textContent = 'liberado! 🎉'; setTimeout(close, 700); } else { msg.textContent = CODE.msgFalha(); renova.hidden = CODE.motivoFalha() !== 'vencido'; } } catch { msg.textContent = 'sem internet agora. tente de novo.'; } };
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') entrar(); });
    return h('div', { class: 'sheet-body' }, h('div', { class: 'ic-passe-topo' }, iconePaul('passe-beaterista', 56)), h('p', { class: 'muted' }, 'digite o código que a professora Bea te passou.'), h('div', { class: 'al-lock-row' }, inp, ...(SALVAR.instalado() ? [SALVAR.botaoColar(inp)] : []), h('button', { class: 'btn primary', type: 'button', onclick: entrar }, 'liberar')), msg, renova,
      h('p', { class: 'muted' }, 'ainda não tem? ', ligarCompra(h('a', { href: '#/lojinha', onclick: close }, pixAtivo() ? 'adquira o passe anual' : 'veja a Lojinha'), 'codigo')));
  });
}

function shell(name) {
  const view = h('main', { id: 'view', tabindex: '-1' });
  const nav = h('nav', { class: 'bottom-nav', 'data-n': NAV.length, style: `grid-template-columns: repeat(${NAV.length}, 1fr)`, 'aria-label': 'Navegação' });
  const tenhoCodigo = h('button', { type: 'button', class: 'btn small al-tenho', onclick: abrirCodigo, hidden: AC.liberado(), 'aria-label': 'tenho código de acesso', title: 'tenho código' }, iconeTopo('chave'));
  document.addEventListener('aluno-acesso', (ev) => { tenhoCodigo.hidden = !!(ev.detail); });
  if (!window.__salvarLigado) { window.__salvarLigado = true; SALVAR.ligar({ nome: () => { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return window.__alunoNome || ''; } } }); }
  // código no topo: só a 1ª e a última letra; o olhinho mostra o código inteiro por uns segundos e volta a esconder (pedido da Bea, 19/nov/2026)
  const codigoTopo = h('small', { class: 'al-cod-top' }); let verCodigo = false; let tmCodigo = 0;
  const olhoCodigo = h('button', { type: 'button', class: 'cod-olho', onclick: () => { verCodigo = !verCodigo; clearTimeout(tmCodigo); if (verCodigo) tmCodigo = setTimeout(() => { verCodigo = false; pintaCodigo(); }, 8000); pintaCodigo(); } });
  function pintaCodigo() {
    const c = CODE.saved();
    if (!c) { codigoTopo.replaceChildren('sem código'); return; }
    olhoCodigo.replaceChildren(iconeTopo(verCodigo ? 'olhoOff' : 'olho')); olhoCodigo.setAttribute('aria-pressed', String(verCodigo)); olhoCodigo.setAttribute('aria-label', verCodigo ? 'esconder o código' : 'mostrar o código inteiro'); olhoCodigo.title = verCodigo ? 'esconder o código' : 'ver o código';
    codigoTopo.replaceChildren(h('span', { class: 'cod-txt' }, `código ${verCodigo ? c : CODE.mascarar(c)}`), olhoCodigo);
  }
  pintaCodigo(); document.addEventListener('aluno-acesso', () => { verCodigo = false; pintaCodigo(); });
  // a foto que a pessoa pôs no Perfil (só neste aparelho); sem foto, o Paul. Tocar nela abre a aba Perfil.
  const fotoTopo = h('img', { src: corSrc('ouvindo'), alt: '', width: 46, height: 46, draggable: 'false' });
  const avatarTopo = h('a', { class: 'top-av', href: '#/perfil', 'aria-label': 'meu perfil: ver e trocar a minha foto', title: 'meu perfil' }, fotoTopo);
  const moldTopo = h('img', { class: 'top-mold', alt: '', hidden: true, draggable: 'false', 'aria-hidden': 'true' }); import('./molduras.js').then((M) => M.ligarImg(moldTopo)).catch(() => {});
  const avatarWrap = h('span', { class: 'top-av-wrap' }, avatarTopo, moldTopo); // a moldura (se ganhou) fica por fora da fotinha
  let urlFotoTopo = '';
  const pintaFotoTopo = async () => {
    try {
      const D = await import('./figurinhas/dono.js'); const b = await D.metaLer('perfil-foto');
      if (urlFotoTopo) { URL.revokeObjectURL(urlFotoTopo); urlFotoTopo = ''; }
      if (b) { urlFotoTopo = URL.createObjectURL(b); fotoTopo.src = urlFotoTopo; avatarTopo.classList.add('com-foto'); } else { fotoTopo.src = (window.BtSazonal && (() => { try { const e = window.BtSazonal.estacaoDe(new Date()); return e && e.id === 'natal' ? `assets/sazonal/rosto-${e.id}.webp` : ''; } catch { return ''; } })()) || corSrc('ouvindo'); avatarTopo.classList.remove('com-foto'); }
    } catch { /* sem foto: fica o Paul */ }
  };
  pintaFotoTopo(); window.addEventListener('bt-foto-perfil', pintaFotoTopo);
  try { natalTema(); } catch { /* sem tema: segue normal */ }
  const head = h('header', { class: 'top top-a' }, // topo da Bea (opção A, 19/nov/2026): Paul, etiqueta amarela com o nome e botões redondos de ícone de linha
    avatarWrap,
    h('div', { class: 'ws', style: 'flex:1' }, h('span', { class: 'on al-quem-top', style: 'padding:5px 12px' }, h('span', {}, name), codigoTopo)),
    tenhoCodigo,
    soundButton({ linha: true }), musicButton('icon-btn top-snd top-mus', { linha: true }), atualizarButton({ linha: true }),
    h('button', { type: 'button', class: 'btn small ghost al-opt', 'aria-label': 'opções: trocar aluno, compartilhar jogo, sair', title: 'opções', onclick: () => opcoes(name) }, iconeTopo('engrenagem')));
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch { /* sem pedido de armazenamento fixo */ } // pede pro navegador não apagar o nome e o código salvos
  app.replaceChildren(h('div', { class: 'topwrap' }, head), view, nav);
  ladosPc(); versaoPc(); TUT.primeiraVez({ temInicio: INICIO_ON });
  import('./natal/aviso.js').then((m) => m.avisoNatalQuandoPuder()).catch(() => { /* sem aviso: segue */ }); // aviso do evento de natal (uma vez por fase, some quando termina)

  // "voltar para ___": quem sai de uma área sem querer (toca na barra de baixo, num atalho...) vê no topo o caminho de volta pro lugar onde estava
  let atual = null; let voltarA = null; let voltouNaFaixa = false;
  function go() {
    cleanup && cleanup(); cleanup = null; closeSheets(); silence(); view.replaceChildren();
    const r = route(); view.dataset.page = r.name; inicio.marcaDia();
    { const tab = tabOf(r); const jg = (() => { try { return jogosMod ? jogosMod.jogoDoEndereco(location.hash) : null; } catch { return null; } })(); const nome = jg ? jg[1] : (NAV.find(([hr]) => hr === `#/${tab}`) || [])[2] || 'o app';
      if (voltouNaFaixa) { voltouNaFaixa = false; voltarA = null; } // tocou em "voltar para": chegou lá, a faixa some (não fica indo e voltando)
      else if (atual && atual.hash !== location.hash) { if (atual.tab !== tab) voltarA = { hash: atual.hash, nome: atual.nome, tab: atual.tab }; else if (voltarA && voltarA.hash === location.hash) voltarA = null; }
      if (voltarA && voltarA.tab === tab) voltarA = null; atual = { hash: location.hash, tab, nome }; inicio.lembrarLugar(location.hash, jg ? jg[1] : ''); }
    { let t = ''; try { t = localStorage.getItem('beaterista-album-tema') || 'holo'; } catch { t = 'holo'; } if (r.name === 'album') document.documentElement.dataset.alb = ['neon', 'prata', 'holo', 'ouro', 'gelo'].includes(t) ? t : 'holo'; else delete document.documentElement.dataset.alb; document.documentElement.classList.toggle('perfil-pass', r.name === 'perfil'); } // aba Álbum com visual próprio (css/album-tema.css); o PERFIL tem o visual "carteirinha de backstage" (css/perfil-passe.css), escolhido pela Bea em 15/nov/2026
    // Dentro de um jogo a barra de baixo some (um toque perto da borda caía na Lojinha ou em outra aba sem querer). A lista de jogos e as outras telas continuam com a barra.
    { const emEstudo = tabOf(r) === 'estudos' && (r.name !== 'estudos' || r.parts.length > 0); // dentro de uma aula/dica/quiz da aba Estudos: mesmo botão fixo, mas volta pra Estudos
      const emJogo = !emEstudo && /^#\/(jogos\/[^/?]+|ritmo|paulta|kids\/[^/?]+|dicas\/[^/?]+)/.test(location.hash) && !/^#\/jogos\/?(\?|$)/.test(location.hash); document.documentElement.classList.toggle('em-jogo', emJogo || emEstudo); document.documentElement.dataset.aba = tabOf(r); voltarJogos(emJogo || emEstudo, emEstudo ? 'estudos' : 'jogos'); voltarOrigem((emJogo || emEstudo) && voltarA ? voltarA : null, () => { voltouNaFaixa = true; }); }
    nav.replaceChildren(...NAV.map(([href, ic, label]) => { const lk = AC.trancado(href); return h('a', { href, class: `nav-item${('#/' + tabOf(r)) === href ? ' on' : ''}${lk ? ' locked' : ''}`, 'aria-current': ('#/' + tabOf(r)) === href ? 'page' : null, 'aria-label': lk ? `${label} (com código)` : null }, (NAV_IC[href] ? h('img', { class: 'nav-ic', src: `assets/tabs/${NAV_IC[href]}.webp`, alt: '', draggable: 'false' }) : icon(ic, 24)), h('span', { class: NAV_IC[href] ? 'nav-tx' : '' }, label), lk ? h('i', { class: 'nav-lock', 'aria-hidden': 'true' }, '🔒') : null); }));
    let c;
    if (AC.trancado(location.hash)) c = lockView(view, NOMES_TELA[r.name] || (/^#\/estudos\/dicas/.test(location.hash) ? 'as dicas do método' : /^#\/jogos\/toca/.test(location.hash) ? 'o Toca Aqui' : /^#\/jogos\/detetive/.test(location.hash) ? 'o Detetive Note' : /^#\/jogos\/figurix/.test(location.hash) ? 'o Figurix' : /^#\/jogos\/rudimentos/.test(location.hash) ? 'o Rudimentix' : /^#\/jogos\/treino/.test(location.hash) ? 'o Treino livre' : 'esta parte'), previaDaRota(r));
    else if (r.name === 'dicionario') c = dicionario.mount(view, r.parts);
    else if (r.name === 'dicas') { // Letras: baixa as 30 dicas (só com código) e abre
      const box = h('div'); view.append(box); let inner = null; let dead = false;
      if (AC.liberado()) DA.carregar(CODE.saved()).finally(() => { if (!dead) inner = dicas.mount(box, r.parts); }); // com código: baixa as dicas
      else inner = dicas.mount(box, r.parts); // sem código: amostra (caça-palavras com palavras do dicionário), nada é baixado
      c = () => { dead = true; if (typeof inner === 'function') inner(); };
    }
    else if (r.name === 'kids') c = kids.mount(view, r.parts);
    else if (r.name === 'paulta') c = paulta.mount(view, r.parts);
    else if (r.name === 'ranking') c = rankingView(view);
    else if (r.name === 'premium') c = premium.mount(view, r.parts);
    else if (r.name === 'jogos') c = jogos.mount(view, r.parts);
    else if (r.name === 'album') c = album.mount(view, r.parts);
    else if (r.name === 'perfil') c = perfil.mount(view);
    else if (r.name === 'toque') c = toque.mount(view);
    else if (r.name === 'piano') c = piano.mount(view);
    else if (r.name === 'violao') c = violao.mount(view);
    else if (r.name === 'xilofone') c = xilofone.mount(view);
    else if (r.name === 'roleta') c = roleta.mount(view);
    else if (r.name === 'nagano') c = parceria.mount(view);
    else if (r.name === 'metronomo') c = metronome.mount(view);
    else if (r.name === 'ouvido') c = ouvido.mount(view);
    else if (r.name === 'foco') c = focus.mount(view);
    else if (r.name === 'tocar') tocarView(view);
    else if (r.name === 'estudos' && r.parts[0] === 'basica') c = teoriaBasica.mount(view, r.parts.slice(1), { aoFim: () => marcarEstudo('aula') });
    else if (r.name === 'estudos' && r.parts[0] === 'acordes') acordesView(view, r.parts.slice(1));
    else if (r.name === 'estudos' && r.parts[0] === 'ritmos') c = ritmosView(view);
    else if (r.name === 'estudos' && r.parts[0] === 'dicas') c = dicasEstudoView(view);
    else if (r.name === 'estudos' && r.parts[0] === 'aulas') c = r.parts[1] ? (AULAS[r.parts[1]] ? teoriaBasica.mount(view, [r.parts[1]], { aoFim: () => marcarVisto('aulas') }) : (location.hash = '#/estudos/aulas', null)) : aulasView(view);
    else if (r.name === 'estudos' && r.parts[0] === 'curiosidades') curiosidadesView(view);
    else if (r.name === 'estudos') { estudosView.reabrir = () => { view.replaceChildren(); estudosView(view); }; estudosView(view); }
    else if (r.name === 'erros') c = errosView(view);
    else if (r.name === 'inicio' && INICIO_ON) { c = inicio.mount(view, { nome: getName() }); view.append(h('button', { type: 'button', class: 'tut-rever tut-arte', 'aria-label': 'Tutorial do Play: rever o tutorial', onclick: () => TUT.abrir({ temInicio: INICIO_ON }) }, h('img', { src: 'assets/area/tutorial.webp', alt: 'tutorial do site', draggable: 'false' })), versaoApp()); } // a versão do app e o botão "atualizar agora" moraram no Perfil; agora ficam no fim do Início
    else if (r.name === 'lojinha') c = lojinhaView(view, r.parts);
    else if (r.name === 'natal') { const el = h('div', {}); view.append(el); let limpa = null; let gone3 = false; import((r.parts && r.parts[0] === 'sala') ? './natal/sala.js' : './natal/evento.js').then((m) => { if (!gone3) limpa = m.mount(el, r.parts); }); c = () => { gone3 = true; try { limpa && limpa(); } catch { /* ok */ } }; } // Evento de Natal 2026 (24/12 13h a 25/12 23h)
    else if (r.name === 'participa') { const el = h('div', {}); view.append(el); let limpa = null; let gone2 = false; import('./participacao/central.js').then((m) => { if (!gone2) limpa = m.mount(el, r.parts); }); c = () => { gone2 = true; try { limpa && limpa(); } catch { /* ok */ } }; }
    else if (r.name === 'ritmo') c = ritmo.mount(view, { student: true, name: getName, parts: r.parts });
    else { location.hash = `#/${HOME}`; return; }
    if (r.name === 'album' && !(r.parts && r.parts[0] === 'Pacotes')) { // cartão do Paul recolhido: só uma setinha; tocou, abre o card
      const card = (() => arteDoPaul('arte-album', 'jogue. colecione. complete seu álbum.', 'conheça as figurinhas da Beaterista', 'o Paul com uma figurinha na mão e o álbum aberto: jogue, colecione, complete seu álbum'))();
      const seta = h('button', { type: 'button', class: 'pd-seta', 'aria-expanded': 'false', 'aria-label': 'abrir o recado do Robôterista Paul' }, h('span', { 'aria-hidden': 'true' }, '▾'));
      const caixa = h('div', { class: 'pd-recolhe' }, seta);
      seta.onclick = () => { caixa.replaceChildren(card); };
      view.prepend(caixa); }
    if (r.name === 'album' || r.name === 'perfil') { // 3 abas: ÁLBUM · ROLETA · PERFIL (a roleta é a aba "Pacotes" do álbum; o perfil mora junto)
      const roleta = r.name === 'album' && r.parts && r.parts[0] === 'Pacotes';
      let pend = 0; try { pend = FRpend() || 0; } catch { pend = 0; }
      const aba = (href, nome, on, ic, badge) => h('a', { href, role: 'tab', 'aria-selected': String(on), class: `chip-btn${on ? ' on' : ''}`, 'aria-label': badge ? `${nome}, ${badge} pra abrir` : nome }, h('span', { class: 'al-ic', 'aria-hidden': 'true' }, ic), nome, badge ? h('span', { class: 'al-badge', 'aria-hidden': 'true' }, String(badge)) : null);
      view.prepend(h('div', { class: 'al-subnav', role: 'tablist', 'aria-label': 'Álbum, stars e perfil' }, aba('#/album', 'álbum', r.name === 'album' && !roleta, iconePaul('album-figurinhas', 26)), aba('#/album/Pacotes', 'stars', roleta, iconePaul('estrela-recompensa', 26), pend), aba('#/perfil', 'perfil', r.name === 'perfil', iconePaul('perfil-camera', 26))));
    }
    if (voltarA && !/^#\/(jogos\/[^/?]+|ritmo|paulta|kids\/[^/?]+|dicas\/[^/?]+)/.test(location.hash)) { const vA = voltarA; view.prepend(h('a', { class: 'al-voltar', href: vA.hash, onclick: () => { voltouNaFaixa = true; } }, `‹ voltar para ${vA.nome}`)); } // dentro de um jogo já existe o botão flutuante "‹ jogos"
    { const ab = tabOf(r); const raiz = !/^#\/(jogos\/[^/?]+|ritmo|paulta|kids\/[^/?]+|dicas\/[^/?]+)/.test(location.hash) && !(r.name === 'estudos' && r.parts.length > 0);
      botaoAjuda(raiz && TUT_ABAS.has(ab) ? ab : null); } // "?" do Paul: só o tutorial desta aba
    cleanup = typeof c === 'function' ? c : null;
    window.scrollTo(0, 0);
  }
  addEventListener('hashchange', go);
  // Voltar arrastando: no app instalado na tela inicial do iPhone NÃO existe o gesto de voltar do navegador. Arrastar do cantinho esquerdo pra direita = voltar uma tela
  // (só se começar bem na borda e for um arrasto reto, pra não atrapalhar quem arrasta peças, notas ou palavras).
  { let g0 = null; const emBorda = (t) => t.clientX <= 22;
    document.addEventListener('touchstart', (e) => { const t = e.touches && e.touches[0]; g0 = e.touches.length === 1 && t && emBorda(t) ? { x: t.clientX, y: t.clientY, ok: true } : null; }, { passive: true });
    document.addEventListener('touchend', (e) => { if (!g0) return; const t = e.changedTouches && e.changedTouches[0]; const dx = t ? t.clientX - g0.x : 0, dy = t ? Math.abs(t.clientY - g0.y) : 99; g0 = null; if (dx > 70 && dy < 50 && history.length > 1 && !document.querySelector('dialog[open], .sheet-back')) history.back(); }, { passive: true }); }
  // tocar na aba em que a pessoa JÁ está (mesmo endereço) não dispara hashchange: recarrega a tela, senão o botão parece quebrado (ex.: voltar da roleta pro álbum)
  document.addEventListener('click', (ev) => { const a = ev.target && ev.target.closest ? ev.target.closest('a[href^="#/"]') : null; if (a && a.getAttribute('href') === location.hash && (nav.contains(a) || a.closest('.al-subnav'))) go(); });
  document.addEventListener('aluno-acesso', () => go());
  go();
}

function askName() {
  document.documentElement.classList.add('en-on'); // fundo escuro da entrada nova (js/entrada.js)
  const pedido = h('div', { class: 'en-pedido', role: 'status' });
  const drawPedido = () => { const c = CODE.pendente(); pedido.replaceChildren(...(c ? [h('p', {}, 'seu código: ', h('b', {}, c)), h('p', { class: 'muted' }, 'informe à professora. você já pode entrar agora.')] : [])); };
  drawPedido();
  let indo = false;
  // comCodigo = true: "já sou aluno" (confere o código); false: "experimentar grátis" (só o nome, modo livre)
  const entrar = async (nomeV, codV, comCodigo, err) => { if (indo) return; indo = true; try {
    const n = cleanName(nomeV);
    if (n.length < 2) { err.textContent = 'escreva pelo menos 2 letras.'; return; }
    { const v = validarTexto(n); if (!v.ok) { err.textContent = v.msg; return; } } // nome com palavra que não pode: não entra
    const modo = (comCodigo && CODE.norm(codV).length >= 4) || CODE.pendente() ? 'codigo' : 'sem código';
    if (comCodigo && modo !== 'codigo') { err.textContent = 'digite o seu código de aluno (4 a 12 letras e números).'; return; }
    if (modo === 'codigo') {
      if (!CODE.pendente()) {
        err.textContent = 'conferindo o código…';
        try { if (!(await CODE.entrar(codV))) { err.textContent = CODE.msgFalha(); return; } } catch { err.textContent = 'sem internet agora. tente de novo.'; return; }
      }
      err.textContent = '';
    }
    const o = modo === 'codigo' ? (CODE.pendente() ? 'pediu código de acesso' : 'aluno beaterista (código de acesso)') : 'não informou';
    try { localStorage.setItem(ORIGEM_KEY, o); } catch { window.__alunoOrigem = o; }
    logVisit(n); if (modo === 'codigo' && !CODE.pendente()) { SALVAR.agendar(); CONTAS.guardarConta({ nome: n, code: CODE.saved() }); }
    try { localStorage.setItem(NAME_KEY, n); } catch { window.__alunoNome = n; }
    if (modo !== 'codigo') window.__primeiraVez = true; // "experimentar grátis": mostra as boas-vindas uma vez (js/boas-vindas.js)
    start();
  } catch (ex) { err.textContent = `deu erro: ${String((ex && ex.message) || ex).slice(0, 140)}`; console.error(ex); } finally { indo = false; } };
  // Lojinha clicável já na entrada: entra como visitante (nada é guardado) e abre a aba Lojinha
  const lojinha = () => { window.__alunoNome = 'visitante'; location.hash = '#/lojinha'; start(); };
  const E = entradaNova({ links: LINKS, pedido, onExperimentar: (nome, err) => entrar(nome, '', false, err), onEntrar: (nome, cod, err) => entrar(nome, cod, true, err), onLojinha: lojinha });
  app.replaceChildren(h('main', { class: 'login al-entry en-main' }, E.el));
  window.scrollTo(0, 0);
}

/** Ao abrir: o código guardado (ou o pedido que a professora já cadastrou) ainda vale? */
async function refreshAccess() {
  try { let ok = await CODE.revalidar(); if (!ok && CODE.pendente()) ok = await CODE.conferirPedido().catch(() => false); AC.definir(ok); } catch { AC.definir(false); }
}

async function start() {
  document.documentElement.classList.remove('en-on');
  const name = getName() || window.__alunoNome || '';
  if (!name) { askName(); return; }
  await ensureKidsPlayer(name);
  logVisit(name);
  await refreshAccess();
  if (CODE.saved()) { await PROG.puxar(); PROG.iniciar(); } // progresso na nuvem: traz o de outro aparelho ANTES de desenhar as telas (js/progresso-nuvem.js)
  try { if (AC.liberado()) CONTAS.guardarAtual(); } catch { /* ok */ } // quem entrou direto já fica salvo na lista de alunos do aparelho
  shell(name);
  import('./checkin-entrada.js').then((M) => M.checkinAoEntrar()).catch(() => { /* o Álbum faz depois */ }); // o dia conta só de entrar no app
  Promise.all([import('./colecao-nt.js'), import('./figurinhas/acesso.js')]).then(([M, A]) => M.aoEntrar(A.lembrado())).catch(() => { /* coleção especial: só aparece para 5 códigos; qualquer falha aqui não atrapalha o app */ });
  if (window.__primeiraVez) { window.__primeiraVez = false; import('./boas-vindas.js').then((M) => M.mostrar({ nome: name, aoCodigo: abrirCodigo })).catch(() => { /* sem boas-vindas */ }); }
  import('./recado-felipe.js').then((M) => M.iniciar()).catch(() => { /* sem recado */ }); // recado do Paul: só 2 códigos (hash)
  import('./figurinhas/festa-entrada.js').then((M) => M.iniciar()).catch(() => { /* sem a festa */ }); // lendária nova: a revelação abre sozinha ao entrar
  import('./figurinhas/show-aviso.js').then((M) => M.iniciar()).catch(() => { /* sem o aviso */ }); // 4 lendárias do Show Beaterista (19h30 de 7/dez/2026)
  sendScores();
  store.subscribe((i) => { if (!i.kind || i.kind === 'setting') sendScores(); });
  window.addEventListener('bt-rank-sujo', () => RKV.agendar(1500)); // bateu recorde no Eco
}

(async () => {
  if ('serviceWorker' in navigator) {
    // Versão nova do app: quando o service worker novo assume, recarrega sozinho (fora de um jogo; dentro de um jogo espera sair), e procura versão nova sempre que o app volta pra tela.
    const tinha = !!navigator.serviceWorker.controller; let recarregar = false;
    const atualizar = () => { try { sessionStorage.setItem('bt-atualizou', '1'); } catch { /* ok */ } location.reload(); };
    const tenta = () => { if (!recarregar) return; if (document.documentElement.classList.contains('em-jogo')) return; atualizar(); };
    // pedido da Bea: quando tem coisa nova o app AVISA o aluno e mostra o botão "atualizar" (ao trocar de tela fora de um jogo ele também atualiza sozinho)
    const avisaNovidade = () => { if (document.querySelector('.atualiza-bar')) return; document.body.append(h('div', { class: 'atualiza-bar', role: 'status', 'aria-live': 'polite' }, h('span', {}, 'tem coisa nova no app!'), h('button', { class: 'btn small primary', type: 'button', onclick: atualizar }, 'atualizar'), h('button', { class: 'atualiza-x', type: 'button', 'aria-label': 'dispensar o aviso', onclick: (e) => e.currentTarget.parentElement.remove() }, '✕'))); };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha) { recarregar = true; avisaNovidade(); } });
    try { if (sessionStorage.getItem('bt-atualizou') === '1') { sessionStorage.removeItem('bt-atualizou'); setTimeout(() => toast('app atualizado ✅', { ms: 4000 }), 1200); } } catch { /* ok */ }
    addEventListener('hashchange', () => setTimeout(tenta, 300));
    navigator.serviceWorker.register('sw.js').then((reg) => { document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); }); }).catch(() => {});
  }
  try { await store.init(); } catch {
    app.replaceChildren(h('main', { class: 'login' }, h('div', { class: 'login-card' }, h('h1', {}, 'Armazenamento indisponível'), h('p', {}, 'Este navegador bloqueou o armazenamento local (modo privado?). Abra no Safari normal.')))); return;
  }
  // Link "reinicia a entrada" (jogos.beaterista.com.br/?entrar): quem só tinha EXPERIMENTAR (nome, sem código) sai do modo experimento e vê a tela de entrada limpa;
  // quem já é aluno (tem código guardado ou pedido) NUNCA é desconectado e cai direto na aba principal (Jogos). Em qualquer caso, depois de entrar o destino é a aba principal.
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('entrar')) {
      if (!CODE.saved() && !CODE.pendente()) { try { localStorage.removeItem(NAME_KEY); localStorage.removeItem(ORIGEM_KEY); } catch { /* ok */ } window.__alunoNome = ''; }
      q.delete('entrar'); const resto = q.toString();
      history.replaceState(null, '', `${location.pathname}${resto ? `?${resto}` : ''}#/${HOME}`);
    }
  } catch { /* link comum: segue normal */ }
  startScroller();
  // a nuvem só aparece nas abas e na escolha de jogo; dentro de jogo, aula ou instrumento não (cobria botões como o STOP)
  startPaul({ first: 7000, allowed: () => !document.querySelector('.al-entry, .login') && /^(#\/?(estudos|tocar|album|lojinha|perfil)\/?)$/.test(location.hash) });
  start();
})();
