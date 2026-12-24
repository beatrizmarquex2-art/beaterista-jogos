// Jogos musicais: catálogo (3 por fileira) e cada jogo dentro da mesma moldura (voltar, som, nova partida).
import { cabeNaTela } from '../jogos/cabe.js';
import { h } from '../util.js';
import { banner, toast, confirmSheet } from '../ui.js';
import { paulDica } from '../paul-dicas.js';
import { think, NOVIDADES_JOGOS } from '../paul-talk.js';
import * as store from '../store.js';
import { dragSort } from '../dragsort.js';
import { attachFesta } from '../jogos/festa.js';
import { soundOn, setSound } from '../jogos/base.js';
import { silence } from '../audio.js';
import { salaAtual, esquecerSala, PAUSA_TIPOS, PAUSA_RESP, REACOES } from '../jogos/online.js';
import { abrirPerfil } from '../jogos/perfil-sala.js';
import { montarFalas } from '../jogos/falas-sala.js';
import * as CODE from '../codigo.js';
import { listaCurta } from '../lista-curta.js';
import * as cartas from '../jogos/cartas.js';
import * as un from '../jogos/un.js';
import * as velha from '../jogos/velha.js';
import * as bingo from '../jogos/bingo.js';
import * as cara from '../jogos/cara.js';
import * as quebra from '../jogos/quebra.js';
import * as genius from '../jogos/genius.js';
import * as paulrush from '../jogos/paulrush.js';
import * as treino from '../jogos/treino-livre.js';
import * as stop from '../jogos/stop.js';
import * as toca from '../jogos/toca.js';
import * as detetive from '../jogos/detetive-note.js';
import * as figurix from '../jogos/figurix.js';
import * as rudimentos from '../jogos/rudimentos.js';
import * as copia from '../jogos/copia.js';
import * as paultavivo from '../jogos/paulta-vivo.js';
import * as groove from '../jogos/groove.js';
import * as terca from '../jogos/terca.js';
import * as acordeOuvido from '../jogos/acorde-ouvido.js';
import * as maiorMenor from '../jogos/maior-menor.js';
import * as escala from '../jogos/escala.js';
import * as aulaOuvido from '../jogos/ouvido-aula.js';
import * as mundoOuvido from '../jogos/mundo-ouvido.js';
import * as fantasma from '../jogos/fantasma.js';
import * as paulbox from '../jogos/paulbox.js';
import * as memart from '../jogos/memoria-artistas.js';
import * as quizuno from '../jogos/quizuno.js';
import { relatorio } from './jogos-relatorio.js';
import { hasAdventure, loadAdventure } from '../campanha/registry.js';
import { modeChooser, mountAdventure } from '../campanha/run.js';
import * as AC from '../acesso.js';
import { cartaoSalaNatal, salaNatalAberta } from '../natal/sala.js';
import { LETRAS } from '../letras-nomes.js';
import { acharJogoDaSala, definirSalaAuto, salaLembrada, JOGOS_SALA } from '../jogos/online.js';
import { setGame, getGame } from '../jogos/base.js';
import { musicaPausa, musicaVolta, sync as sincronizarMusica, fixarMusica } from '../jogos/musica.js';
import { musicButton } from '../sound-btn.js';
import { cartaoPasse } from '../promo-passe.js';
import { lembrar as lembrarUltimo, ultimoJogo } from '../ultimo-jogo.js';

const IMG = 'assets/jogos/icones/';
const CARTAO = 'assets/jogos/cartoes/'; // artes novas dos cartões (21 cartões, 28/nov/2026): trazem o nome escrito; o img começa com "@"
const srcDe = (img) => (img.startsWith('@') ? CARTAO + img.slice(1) : IMG + img);
const ALUNO = () => document.documentElement.classList.contains('aluno-on');
const GAMES = [
  ['toca', 'Toca Aqui', '@toca_aqui.webp', toca, 'toque as figuras no tempo · microfone vale mais ★'],
  ['detetive', 'Detetive Note', '@detetive_note.webp', detetive, 'escute e monte o ritmo · comida, parque, corpo, animal'],
  ['figurix', 'Figurix', '@figurix.webp', figurix, 'figuras rítmicas em 12 fases'],
  ['rudimentos', 'Rudimentix', '@rudimentix.webp', rudimentos, 'toque os padrões das mãos: E e D · 11 fases'],
  ['paulrush', 'Paul Rush', '@paul_rush.webp', paulrush, 'corra em 3 pistas, desvie e escolha a resposta musical certa · 12 fases'],
  ['genius', 'Eco', '@eco_do_paul.webp', genius, 'o Paul toca, você repete · cada rodada ganha 1 nota · piano e bateria'],
  ['treino', 'Treino livre', '@treino_livre.webp', treino, 'jogue à vontade os jogos da Fuga · cada rodada completa vale 1 ★'],
  ['copia', 'Copia Aí', 'copia.svg', copia, 'o Paul toca, você copia · a melodia cresce'],
  ['paultavivo', 'pauLta ao Vivo', 'pauta-vivo.svg', paultavivo, 'leia a nota e toque de verdade'],
  ['groove', 'Eco de Groove', 'groove.svg', groove, 'repita a levada do Paul · bumbo, caixa e chimbal'],
  ['fantasma', 'Clique Fantasma', 'fantasma.svg', fantasma, 'o clique some: você segura o tempo?'],
  ['mundo-ouvido', 'Mundo do Ouvido', '@mundo_do_ouvido.webp', mundoOuvido, 'os jogos de ouvido num lugar só: aulinha, 3ª ou 5ª, acordes e maior ou menor'],
  ['aula-ouvido', 'Aulinha: ouvido e escalas', 'copia.svg', aulaOuvido, 'graus, 3ª e 5ª, acordes, maior x menor e escalas · comece por aqui'],
  ['terca', '3ª ou 5ª?', 'copia.svg', terca, '12 fases fácil + 12 difícil · ouça e diga o grau'],
  ['acorde-ouvido', 'Que acorde é?', 'copia.svg', acordeOuvido, '12 fases fácil + 12 difícil · descubra o acorde'],
  ['maior-menor', 'Maior ou menor?', 'copia.svg', maiorMenor, '12 fases fácil + 12 difícil · ouça e diga maior ou menor'],
  ['escala', 'Escalas', '@escalas.webp', escala, '12 fases fácil + 12 difícil · escalas coloridas'],
  ['paulbox', 'PaulBox', '@paulbox.webp', paulbox, 'monte a banda do Paul · 10 instrumentos, 4 ritmos cada'],
  ['cartas', 'Uno Musical', '@uno_musical.webp', cartas, 'figuras rítmicas · contra o computador ou 2 celulares'],
  ['un', 'UN🚫', 'cartas.webp', un, 'regras diferentes · robô, mesmo celular ou 2 celulares'],
  ['quizuno', 'Quiz Uno Musical', 'cartas.webp', quizuno, '5 perguntas · acerte todas e ganhe 1 giro da roleta'],
  ['bingo', 'Bingo', 'bingo.webp', bingo],
  ['velha', 'Jogo da velha', '@jogo_da_velha.webp', velha],
  ['quebra', 'Quebra-cabeça', '@quebra_cabeca.webp', quebra],
  ['cara', 'Cara a cara', '@cara_a_cara.webp', cara],
  ['stop', 'Stop', '@stop.webp', stop],
  ['memart', 'Jogo da memória', '@memoria.webp', memart, 'The Beatles, bandas, solo e profissões'],
];
const BY = Object.fromEntries(GAMES.map((g) => [g[0], g]));
// jogos abertos: abrem direto no jogo, sem escolher modo e sem Modo Aventura (pra ninguém, nem na Bea)
const SEM_AVENTURA = new Set(['paulrush', 'genius', 'mundo-ouvido', 'aula-ouvido', 'terca', 'acorde-ouvido', 'maior-menor', 'escala', 'treino', 'paulbox', 'copia', 'paultavivo', 'groove', 'fantasma', 'toca', 'detetive', 'figurix', 'rudimentos', 'memart', 'quizuno', 'cartas', 'un', 'bingo', 'velha', 'quebra', 'cara', 'stop']);
const inner = (id) => [id, BY[id][1], BY[id][2], BY[id][3], BY[id][4]];
// Tudo que é jogo mora aqui. Quem tem módulo próprio abre dentro desta tela (#/jogos/<id>); o resto leva à sua tela e volta pra cá.
const link = (href, title, img, sub, only) => [href, title, img, null, sub, href, only];
const SECTIONS = [
  ['Ritmo e bateria', [
    link('#/ritmo/drum', 'Hero Drum', '@hero_drum.webp', 'bateria: toque no tempo e ganhe estrelas'),
    link('#/ritmo/piano', 'Piano Hero', '@piano_hero.webp', 'toque a melodia no ritmo da música'),
    link('#/ritmo/setas', 'Beat Hero', '@beat_hero.webp', 'siga as setas e dance com o Paul'),
    inner('toca'),
    inner('detetive'),
    inner('figurix'),
    inner('rudimentos'),
    inner('paulrush'),
    inner('genius'),
    inner('treino'),
    inner('paulbox'), // brinquedo livre (sem código, sem estrela): monta a banda tocando nos Pauls
  ]],
  ['Tocar de verdade', [
    // os 4 jogos de tocar de verdade ainda estão em obras: aparecem SÓ no app da Bea ('bea'). Pra liberar pros alunos, tirar o `, undefined, 'bea'`.
    [...inner('copia'), undefined, 'bea'],
    [...inner('paultavivo'), undefined, 'bea'],
    [...inner('groove'), undefined, 'bea'],
    [...inner('fantasma'), undefined, 'bea'],
  ]],
  ['Ouvido e escalas', [
    inner('mundo-ouvido'), // a aulinha, 3ª ou 5ª?, Que acorde é? e Maior ou menor? moram DENTRO dele; as rotas de cada um continuam
    inner('escala'),
  ]],
  ['Leitura musical', [
    link('#/paulta', 'PauLta', '@paulta.webp', 'leitura musical: bateria, clave de sol e de fá'),
  ]],
  ['Cartas e tabuleiro', [
    inner('memart'),
    ...['cartas', 'velha', 'quebra', 'cara', 'stop'].map(inner), // UN🚫 ESCONDIDO (pedido da Bea em 13/nov/2026: precisa de conserto); o código e o endereço #/jogos/un continuam, é só pôr 'un' de volta nesta lista // o quiz do Uno (#/jogos/quizuno) não aparece aqui: ele é aberto no fim do Uno Musical; o bingo está INATIVO (ninguém joga): fora da lista, o código e o endereço #/jogos/bingo continuam no app pra voltar quando quiserem
  ]],
  ['Aventura de palavras', [
    link('#/dicas/fuga', 'A Fuga do Estúdio', '@fuga_estudio.webp', 'escape room: abra as portas com jogos de tocar, caça e cruzadinha'),
  ]],
];

// ordem, jogos escondidos e favoritos: da Bea (e de cada aparelho). Só a Bea edita a ordem; os alunos só favoritam.
const PK = 'setting-jogos';
const prefs = () => ({ order: [], hidden: [], fav: [], ...(store.get(PK) ? store.get(PK).data : {}) });
const savePrefs = (p) => store.upsert('setting', PK, p);
/** salva e mostra "desfazer" por uns segundos */
const change = (next, msg) => { const prev = prefs(); savePrefs(next); toast(msg, { action: 'desfazer', onAction: () => savePrefs(prev), ms: 5000 }); };
const keyOf = (x) => x[5] || `#/jogos/${x[0]}`;
// fundo escuro: alguns jogos (de palco/noite) e, na Bea, todos
const DARK = new Set(['cara', 'quebra', 'genius', 'treino', 'paulrush']);
const darkOn = (id) => document.documentElement.dataset.space === 'bea' || (id && DARK.has(id));

/** Atalho no topo da tela de Jogos: digite o código da sala (5 letras = jogo de 2 celulares; 6 = bingo) e o app abre o jogo certo já entrando na sala. */
const NOME_SALA = { velha: 'jogo da velha', cartas: 'Uno Musical', stop: 'stop', 'cara-musical': 'cara a cara', memoria: 'jogo da memória', beathero: 'Beat Hero (duelo)', letras: 'Letras (duelo)', quebra: 'quebra-cabeça (duelo)' };
function prepararEAbrir(id, rota, code, voltar) {
  if (id === 'cara-musical') { try { const g = getGame('cara'); setGame('cara', { tema: 'musical', musical: { ...(g.musical || {}), jogo: 'online' } }); } catch { /* segue */ } }
  definirSalaAuto(id, code, voltar); location.hash = rota;
}
/** Campo do código de aluno direto na aba Jogos (só na área dos alunos, enquanto ainda não tem código). */
/** Sem código de aluno, durante o evento de Natal, o cartão de cima vira "Código Sala de Natal" (com um link pra voltar ao campo do código de aluno). */
function atalhoCodigoOuNatal() {
  const base = atalhoCodigoAluno(); if (!base || !salaNatalAberta()) return base;
  const caixa = h('div', { class: 'ns-caixa' }); caixa.append(cartaoSalaNatal(() => caixa.replaceChildren(base))); return caixa;
}
function atalhoCodigoAluno() {
  if (!ALUNO() || AC.liberado()) return null;
  const msg = h('p', { class: 'jg-msg', role: 'status', 'aria-live': 'polite' });
  const inp = h('input', { type: 'text', class: 'jg-code-in jg-code-big', maxlength: 14, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'código de aluno', 'aria-label': 'código de aluno',
    onkeydown: (e) => { if (e.key === 'Enter') ir(); } });
  async function ir() {
    msg.textContent = 'conferindo…';
    try { if (await CODE.entrar(inp.value)) { AC.definir(true); msg.textContent = 'liberado! 🎉'; } else msg.textContent = CODE.msgFalha(); } catch { msg.textContent = 'sem internet agora. tente de novo.'; }
  }
  const box = h('section', { class: 'card pad jg-cod-aluno', 'aria-label': 'já tenho código' }, h('b', {}, 'já tem código de aluno? coloque aqui'), h('div', { class: 'jg-actions row jg-entrar' }, inp, h('button', { class: 'btn primary', type: 'button', onclick: ir }, 'liberar')), msg);
  document.addEventListener('aluno-acesso', () => box.remove(), { once: true });
  return box;
}

/** Só na área dos alunos e sem código: cartão que leva à vitrine dos jogos que ensinam (ver por dentro, sem jogar). */
function atalhoVitrine() {
  if (!ALUNO() || AC.liberado()) return null;
  const c = h('a', { class: 'card pad pm-atalho', href: '#/premium' }, h('span', { class: 'pm-ic', 'aria-hidden': 'true' }, h('img', { src: 'assets/estudos-novo/jogos-ensinam.webp', alt: '', width: 40, height: 46, draggable: 'false' })), h('span', { class: 'pm-tx' }, h('b', {}, 'jogos que ensinam de verdade'), h('small', {}, 'Toca Aqui, Detetive, Figurix, Rudimentix, pauLta e Treino livre: veja por dentro')), h('span', { 'aria-hidden': 'true' }, '▶'));
  document.addEventListener('aluno-acesso', () => c.remove(), { once: true });
  return c;
}
/** Sem código de aluno não tem sala nem jogo com amigos: aparece só um aviso (some e vira o atalho de sala quando o código é liberado). */
function atalhoSalaOuTrava() {
  if (!ALUNO() || AC.liberado()) return atalhoSala();
  const caixa = h('div', { class: 'jg-sala-trava' }); const aviso = () => h('section', { class: 'card pad am-lock jg-sala-aviso', role: 'note' }, h('span', { class: 'am-i', 'aria-hidden': 'true' }, '🔒'), h('p', {}, 'jogar com amigos, em sala ou em 2 celulares abre com o código de aluno. sem código você joga contra o robô (Paul).'), h('a', { class: 'btn small', href: '#/lojinha' }, 'gerar meu código'));
  caixa.append(aviso()); document.addEventListener('aluno-acesso', () => { caixa.replaceChildren(atalhoSala()); }, { once: true });
  return caixa;
}
function atalhoSala() {
  const msg = h('p', { class: 'jg-msg', role: 'status', 'aria-live': 'polite' });
  const inp = h('input', { type: 'text', class: 'jg-code-in jg-code-big', maxlength: 6, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'código da sala', 'aria-label': 'código da sala',
    oninput: (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); }, onkeydown: (e) => { if (e.key === 'Enter') ir(); } });
  async function ir() {
    const c = inp.value.trim().toUpperCase();
    if (c.length === 6) { location.hash = `#/jogos/bingo?sala=${c}`; return; }
    if (c.length !== 5) { msg.textContent = 'o código tem 5 letras ou números (o do bingo tem 6)'; return; }
    msg.textContent = 'procurando a sala…';
    const r = await acharJogoDaSala(c);
    if (!r) { msg.textContent = 'não achei essa sala. confira o código ou a internet'; return; }
    prepararEAbrir(r[0], r[1], c, false);
  }
  const voltas = JOGOS_SALA.map(([id, rota]) => [id, rota, salaLembrada(id)]).filter((x) => x[2]);
  // "bora jogar junto?" bem pequeno: Paul miudinho, título e pílulas (tenho código · criar sala · voltar pra sala · continuar jogo)
  const entrar = h('div', { class: 'jg-actions row jg-entrar', hidden: true }, inp, h('button', { class: 'btn primary', type: 'button', onclick: ir }, 'entrar'));
  const JS = [['cartas', '#/jogos/cartas', 'Uno', 'cartas.webp'], ['velha', '#/jogos/velha', 'Velha', 'velha.webp'], ['stop', '#/jogos/stop', 'Stop', 'stop.webp'], ['cara-musical', '#/jogos/cara', 'Cara a cara', 'cara-a-cara.webp'], ['memoria', '#/jogos/memart', 'Memória', 'memoria.svg'], ['quebra', '#/jogos/quebra', 'Quebra-cabeça', 'quebra-cabeca.webp'], ['bingo', '#/jogos/bingo', 'Bingo', 'bingo.webp']];
  const criar = h('div', { class: 'jg-sala-jogos', hidden: true }, h('small', {}, 'escolha o jogo e toque em "2 celulares" pra criar a sala:'),
    h('div', { class: 'jg-sala-chips' }, ...JS.map(([, rota, nome, ic]) => h('button', { type: 'button', onclick: () => { location.hash = rota; } }, h('img', { src: `assets/jogos/icones/${ic}`, alt: '', loading: 'lazy' }), nome))));
  const salas = h('div', { class: 'jg-sala-jogos', hidden: true }, h('div', { class: 'jg-sala-chips' }, ...voltas.map(([id, rota, u]) => h('button', { type: 'button', onclick: () => prepararEAbrir(id, rota, u.code, true) }, `${NOME_SALA[id] || id} · ${u.code}`))));
  const painel = [entrar, criar, salas];
  const pil = (txt, painelAlvo) => { const b = h('button', { type: 'button', class: 'jg-pil', 'aria-expanded': 'false', onclick: () => { const abrir = painelAlvo.hidden; painel.forEach((x) => { x.hidden = true; }); pil.todas.forEach((x) => x.setAttribute('aria-expanded', 'false')); painelAlvo.hidden = !abrir; b.setAttribute('aria-expanded', String(abrir)); if (abrir && painelAlvo === entrar) inp.focus(); } }, txt); pil.todas.push(b); return b; };
  pil.todas = [];
  const u = jogoUltimo(); const ult = u && BY[u.id] ? u : null;
  const nada = (txt, t) => h('button', { type: 'button', class: 'jg-pil off', disabled: true, title: t }, txt);
  const voltaSala = voltas.length === 1 ? h('button', { type: 'button', class: 'jg-pil', onclick: () => prepararEAbrir(voltas[0][0], voltas[0][1], voltas[0][2].code, true) }, `↩ sala ${voltas[0][2].code}`) : voltas.length ? pil('↩ salas', salas) : nada('↩', 'nenhuma sala aberta');
  const continuar = ult ? h('a', { class: 'jg-pil go', href: `#/jogos/${ult.id}` }, `▶ ${ult.nome}`) : nada('▶', 'nenhum jogo em andamento');
  const PAULS = ['bateria', 'guitarra', 'teclado', 'microfone', 'pandeiro', 'lendo-partitura', 'ouvindo', 'estudando', 'baquetas-pra-cima', 'metronomo', 'cajon', 'oculos', 'agua', 'professor', 'meditando', 'selfie', 'maestro', 'produtor', 'gravando', 'dj', 'colorindo', 'pad', 'escrevendo', 'pad-metronomo', 'mostrando-partitura', 'estante']; // o Paul colorido (adesivos da Bea, sem moldura) muda a cada vez
  const paul = PAULS[Math.floor(Math.random() * PAULS.length)];
  return h('section', { class: 'card pad jg-sala-atalho', 'aria-label': 'jogar com amigos' },
    h('img', { class: 'jg-sala-paul', src: `assets/paul/colorido/paul-${paul}.webp`, alt: '', 'aria-hidden': 'true', draggable: 'false' }),
    h('div', { class: 'jg-sala-corpo' }, h('b', { class: 'jg-sala-t' }, 'jogar junto'),
      h('div', { class: 'jg-pils' }, pil('🔑 código', entrar), pil('＋ sala', criar), voltaSala, continuar)),
    h('div', { class: 'jg-sala-extra' }, entrar, criar, salas, msg));
}

/* ---- último jogo: todo jogo aberto fica lembrado e a tela de Jogos (e o Álbum) oferecem "voltar pro jogo" ---- */
const JOGO_ULT = 'beaterista-jogo-antigo'; const VALE = 12 * 3600 * 1000;
/** Qual jogo do catálogo é este endereço? (o mais específico ganha: #/dicas/caca antes de #/dicas) */
export function jogoDoEndereco(hash) { const hsh = String(hash || ''); let melhor = null; for (const x of SECTIONS.flatMap(([, l]) => l)) { const k = keyOf(x); if ((hsh === k || hsh.startsWith(`${k}/`) || hsh.startsWith(`${k}?`)) && (!melhor || k.length > keyOf(melhor).length)) melhor = x; } return melhor; }
function anotarUltimo() { const x = jogoDoEndereco(location.hash); if (x) lembrarUltimo(location.hash, x[1], x[0]); }
if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('hashchange', anotarUltimo); anotarUltimo(); }
function lembrarJogo(id, nome) { try { localStorage.setItem(JOGO_ULT, JSON.stringify({ id, nome, at: Date.now() })); } catch { /* sem armazenamento */ } }
function esquecerJogo(id) { try { const u = JSON.parse(localStorage.getItem(JOGO_ULT) || 'null'); if (u && u.id === id) localStorage.removeItem(JOGO_ULT); } catch { /* ok */ } }
const jogoUltimo = () => { try { const u = JSON.parse(localStorage.getItem(JOGO_ULT) || 'null'); return u && u.id && Date.now() - (u.at || 0) < VALE ? u : null; } catch { return null; } };
function atalhoContinuar() {
  const u = ultimoJogo(); if (!u) return null;
  return h('a', { class: 'btn primary wide jg-continuar', href: u.href }, `voltar pro último jogo: ${u.nome}`);
}

function catalog(host) {
  const aluno = ALUNO();
  let editing = false; let favMode = false; let filtro = 'todos'; // todos | fav
  let pensou = 0;
  const card = (x, edit) => {
    const [id, title, img, , , href] = x; const lk = aluno && AC.trancado(href || `#/jogos/${id}`);
    const nova = img.startsWith('@'); // arte nova: o nome já está na imagem, então não repete o título (continua no aria-label)
    return h('a', { class: `jg-card${nova ? ' com-nome' : ''}${lk ? ' locked' : ''}`, href: href || `#/jogos/${id}`, 'aria-label': lk ? `${title} (só com código)` : nova ? title : null, onclick: edit ? (e) => e.preventDefault() : null }, h('span', { class: 'jg-ico' }, h('img', { src: srcDe(img), alt: '', decoding: 'async', draggable: 'false' }), lk ? h('i', { class: 'jg-lock', 'aria-hidden': 'true' }, '🔒') : null), nova ? null : h('b', {}, title));
  };
  let catWrap;
  const grid = h('div', { class: 'jg-grid jg-flat' }); const bar = h('div', { class: 'jgx-bar' });
  const draw = () => {
    const p = prefs();
    const all = SECTIONS.flatMap(([, list]) => list).filter((x) => !(aluno && x[6] === 'bea'));
    const rank = (k) => { const i = p.order.indexOf(k); return i < 0 ? 1e6 : i; };
    const list = all.map((x, i) => [x, i]).sort((a, c) => rank(keyOf(a[0])) - rank(keyOf(c[0])) || a[1] - c[1]).map((x) => x[0]);
    const passa = (x) => (filtro === 'fav' ? p.fav.includes(keyOf(x)) : true);
    const shown = list.filter((x) => (editing || !p.hidden.includes(keyOf(x))) && passa(x));
    const keys = list.map(keyOf);
    bar.replaceChildren(
      ...[['todos', 'Todos'], ['fav', `★ Favoritos (${p.fav.filter((k) => keys.includes(k)).length})`]].map(([k, t]) => h('button', { type: 'button', class: `jgx-chip${filtro === k ? ' on' : ''}`, 'aria-pressed': String(filtro === k), onclick: () => { filtro = k; draw(); } }, t)),
      h('button', { type: 'button', class: `jgx-chip jgx-favmode${favMode ? ' on' : ''}`, 'aria-pressed': String(favMode), 'aria-label': favMode ? 'terminar de escolher favoritos' : 'escolher favoritos', onclick: () => { favMode = !favMode; draw(); } }, favMode ? 'pronto' : '☆ marcar'),
      aluno ? null : h('button', { type: 'button', class: `jgx-chip jgx-edit${editing ? ' on' : ''}`, onclick: () => { editing = !editing; draw(); } }, editing ? 'pronto' : 'editar'));
    grid.classList.toggle('jgx-editing', editing); grid.classList.toggle('jgx-favmode', favMode);
    grid.replaceChildren(...(shown.length ? shown.map((x) => {
      const k = keyOf(x); const fav = p.fav.includes(k); const off = p.hidden.includes(k);
      return h('div', { class: `jgx-cell${off ? ' off' : ''}`, 'data-key': k }, card(x, editing),
        h('button', { type: 'button', class: `jgx-star${fav ? ' on' : ''}`, 'aria-pressed': String(fav), 'aria-label': `${fav ? 'Tirar dos' : 'Pôr nos'} favoritos: ${x[1]}`, onclick: () => { const next = { ...p, fav: fav ? p.fav.filter((y) => y !== k) : [...p.fav, k] }; if (fav) change(next, 'tirado dos favoritos'); else savePrefs(next); } }, fav ? '★' : '☆'),
        editing ? h('div', { class: 'jgx-ctl' },
          h('button', { type: 'button', 'aria-label': `${off ? 'Mostrar' : 'Esconder'} ${x[1]}`, onclick: () => (off ? savePrefs({ ...p, hidden: p.hidden.filter((y) => y !== k) }) : change({ ...p, hidden: [...p.hidden, k] }, `${x[1]} escondido`)) }, off ? '↺' : '✕')) : null);
    }) : [h('p', { class: 'jg-p', style: { gridColumn: '1 / -1' } }, 'Nenhum favorito ainda. Toque em “☆ marcar” e depois na ☆ de um jogo.')]));
  };
  host.replaceChildren(banner('Jogos', 'todos os jogos num lugar só'), paulDica({ compacto: true }), h('div', { class: 'pad-x', style: 'display:grid;gap:10px' }, atalhoCodigoOuNatal(), atalhoVitrine(), atalhoContinuar(), atalhoSalaOuTrava(), cartaoPasse({ onde: 'jogos', compacto: true })), catWrap = h('div', { class: `jg jg-wrap jg-cat${darkOn('') ? ' jg-dark' : ''}` }, bar, grid));
  draw();
  // (o Paul já fala pelo cartão azul do topo, que muda a cada volta; o balão solto não aparece mais em cima dele)
  // arrastar o próprio jogo (no modo editar; no dedo, segurando um instante): a nova ordem dos que estão na tela entra no lugar deles na ordem completa
  const offDrag = dragSort(grid, { itemSel: '.jgx-cell', onDone: (newKeys) => {
    const p = prefs(); const all = SECTIONS.flatMap(([, l]) => l).filter((x) => !(aluno && x[6] === 'bea')).map(keyOf);
    const rank = (k) => { const i = p.order.indexOf(k); return i < 0 ? 1e6 : i; };
    const full = all.map((k, i) => [k, i]).sort((a, c) => rank(a[0]) - rank(c[0]) || a[1] - c[1]).map((x) => x[0]);
    const set = new Set(newKeys); let n = 0;
    change({ ...p, order: full.map((k) => (set.has(k) ? newKeys[n++] : k)) }, 'ordem mudou');
  } });
  const offStore = store.subscribe((i) => { if (!i.kind || i.id === PK) draw(); });
  const onAc = () => draw(); document.addEventListener('aluno-acesso', onAc);
  const offFesta = attachFesta(catWrap, { paul: false }); // a faixa de título já tem o Paul
  return () => { clearTimeout(pensou); offStore(); offDrag(); offFesta(); document.removeEventListener('aluno-acesso', onAc); };
}

function game(host, entry) {
  const [, title, , mod] = entry;
  const body = h('div', { class: 'jg-body' });
  const snd = h('button', { class: 'icon-btn jg-snd', type: 'button', 'aria-pressed': String(soundOn()), 'aria-label': soundOn() ? 'desligar os efeitos' : 'ligar os efeitos', onclick: () => {
    fixarMusica(); setSound(!soundOn()); snd.setAttribute('aria-pressed', String(soundOn())); snd.setAttribute('aria-label', soundOn() ? 'desligar os efeitos' : 'ligar os efeitos'); snd.textContent = soundOn() ? '🔊' : '🔇'; sincronizarMusica();
  } }, soundOn() ? '🔊' : '🔇');
  const ctl = mod.mount(body);
  // pausa (vale pra todos os jogos): cobre o jogo, para o som e chama ctl.pause()/resume() quando o jogo tem relógio ou sorteio automático. Em sala de 2 celulares a pausa é só deste celular.
  let pausa = null; let geral = false; let deVez = false; // geral: a tela aberta é a da pausa de todos os celulares da sala; deVez: a pessoa escolheu sair (não oferece "continuar")
  const caixa = (...filhos) => h('div', { class: `jg-pausa${geral ? ' jg-pausa-geral' : ''}`, role: 'dialog', 'aria-label': 'jogo pausado' }, h('div', { class: 'jg-pausa-box' }, h('img', { class: 'jg-pausa-paul', src: 'assets/paul/colorido/paul-agua.webp', alt: '', draggable: 'false' }), ...filhos.filter(Boolean)));
  const mostra = (el) => { if (pausa) pausa.remove(); else { try { ctl.pause && ctl.pause(); } catch { /* jogo sem pausa própria */ } try { silence(); } catch { /* sem áudio */ } musicaPausa(); } pausa = el; body.inert = true; wrap.append(el); try { el.scrollIntoView({ block: 'start' }); } catch { /* sem rolagem */ } const b = el.querySelector('button'); if (b) b.focus(); };
  const despausar = () => { if (!pausa) return; pausa.remove(); pausa = null; geral = false; body.inert = false; musicaVolta(); try { ctl.resume && ctl.resume(); } catch { /* jogo sem retomar */ } };
  const irJogos = () => { deVez = true; location.hash = '#/jogos'; };
  const deixar = async (s) => { if (!s || !(await confirmSheet('deixar a sala?', 'quem está na sala é avisado e a partida acaba aqui.', 'deixar a sala'))) return; await Promise.race([s.conn.deixarSala(), new Promise((r) => setTimeout(r, 2500))]); esquecerSala(s.jogo); irJogos(); };
  const chipDeixar = (s) => h('button', { class: 'jg-deixar', type: 'button', onclick: () => deixar(s) }, 'deixar a sala');
  const saidas = (...chips) => h('div', { class: 'jg-seg jg-pausa-chips jg-pausa-saidas', role: 'group', 'aria-label': 'sair' }, ...chips.filter(Boolean)); // saídas em chips pequenos, lado a lado (pedido da Bea: sem botão grande quadrado)
  const pausar = () => {
    if (pausa) return; const s = salaAtual(); geral = false;
    mostra(caixa(h('h2', {}, h('i', { 'aria-hidden': 'true' }, '⏸'), 'pausa'), h('p', { class: 'jg-p' }, ctl.pausaNota ? `o jogo está parado. ${ctl.pausaNota}` : s ? 'o jogo está parado só neste celular.' : 'o jogo está parado neste celular. em sala de 2 celulares, o outro continua.'),
      h('button', { class: 'btn primary wide jg-pausa-go', type: 'button', onclick: despausar }, '▶ continuar'),
      ...((ctl.pausaExtras && ctl.pausaExtras()) || []).map(([rot, fn]) => h('button', { class: 'btn wide', type: 'button', onclick: () => { if (pausa) { pausa.remove(); pausa = null; body.inert = false; } musicaVolta(); try { fn(); } catch { /* jogo mudou */ } } }, rot)),
      s ? h('div', { class: 'jg-pausa-sala' }, h('b', {}, 'pausar pra todos da sala'), h('div', { class: 'jg-seg jg-pausa-chips', role: 'group', 'aria-label': 'pausar pra todos da sala' }, ...PAUSA_TIPOS.map(([id, rot]) => h('button', { type: 'button', onclick: () => { s.conn.pausarTodos(id); } }, rot)))) : null,
      saidas(s ? chipDeixar(s) : null, h('button', { class: 'jg-sair', type: 'button', onclick: async () => { if (!(ctl.inProgress && ctl.inProgress()) || await confirmSheet('sair do jogo?', 'dá pra voltar depois pelo botão “continuar” na tela de jogos.', 'sair')) irJogos(); } }, 'voltar pros jogos'))));
  };
  // pausa geral: alguém da sala pausou pra todos (ou deixou a sala). Cobre o jogo em todos os celulares; quem recebe responde, quem pausou continua pra todos.
  const rotulo = (lista, id) => (lista.find((x) => x[0] === id) || ['', ''])[1];
  const telaGeral = (s, p) => {
    const c = s.conn; const meu = p.by === c.me; const quem = c.nomeDe(p.by); const outros = c.nomes().map((_, i) => i).filter((i) => i !== c.me); const frase = `“${rotulo(PAUSA_TIPOS, p.tipo)}”`;
    if (p.tipo === 'saiu') return caixa(h('h2', {}, 'fim da sala'), h('p', { class: 'jg-p' }, meu ? 'você deixou a sala.' : `${quem} deixou a sala. a partida acaba aqui.`), h('button', { class: 'btn primary wide jg-pausa-go', type: 'button', onclick: () => { esquecerSala(s.jogo); irJogos(); } }, 'voltar pros jogos'));
    if (meu) return caixa(h('h2', {}, h('i', { 'aria-hidden': 'true' }, '⏸'), 'pausa geral'), h('p', { class: 'jg-p' }, `você pausou pra todos: ${frase}`),
      h('div', { class: 'jg-pausa-resp', 'aria-live': 'polite' }, ...outros.filter((i) => p.resp[i]).map((i) => h('span', {}, `${c.nomeDe(i, outros.length > 1 ? `jogador ${i + 1}` : 'o outro')} respondeu: “${rotulo(PAUSA_RESP, p.resp[i])}”`)), outros.some((i) => !p.resp[i]) ? h('span', { class: 'esp' }, outros.some((i) => p.resp[i]) ? 'esperando os outros…' : 'esperando a resposta…') : null),
      h('button', { class: 'btn primary wide jg-pausa-go', type: 'button', onclick: () => { c.retomarTodos(); } }, '▶ voltei, continuar pra todos'), saidas(chipDeixar(s)));
    const minha = p.resp[c.me];
    return caixa(h('h2', {}, h('i', { 'aria-hidden': 'true' }, '⏸'), 'pausa geral'), h('p', { class: 'jg-p' }, `${quem} pausou pra todos: ${frase}`),
      minha ? h('p', { class: 'jg-pausa-resp', 'aria-live': 'polite' }, `você respondeu: “${rotulo(PAUSA_RESP, minha)}”. o jogo volta quando ${quem} continuar.`)
        : h('div', { class: 'jg-seg jg-pausa-chips', role: 'group', 'aria-label': 'responder' }, ...PAUSA_RESP.map(([id, rot]) => h('button', { type: 'button', onclick: () => { const ida = c.responderPausa(id); if (id === 'tchau') Promise.race([ida, new Promise((r) => setTimeout(r, 2500))]).then(irJogos); } }, rot))), // "blz tchau" responde e já sai (a sala fica guardada em "voltar pra sala")
      saidas(chipDeixar(s)));
  };
  const aoPausaSala = () => { const s = salaAtual(); const p = s && s.conn.pausa(); if (!p) { if (geral) despausar(); return; } geral = true; mostra(telaGeral(s, p)); };
  const aoPedir = (e) => { if (e.detail === 'deixar') deixar(salaAtual()); else pausar(); }; // os botões redondos da velha (pausa e porta) abrem este mesmo menu
  document.addEventListener('bt-pausa-sala', aoPausaSala); document.addEventListener('bt-pausa-abrir', aoPedir);
  // faixa "na sala": um chip com o nome de cada outra pessoa; tocar abre o perfil dela (foto e 3 favoritos, se ela ligou "mostrar meu perfil na sala")
  const faixa = h('div', { class: 'jg-seg ps-faixa', role: 'group', 'aria-label': 'quem está na sala', hidden: true });
  const desenhaFaixa = () => { const s = salaAtual(); const c = s && s.conn; if (!c) { faixa.hidden = true; return; } const ns = c.nomes(); const outros = ns.map((_, i) => i).filter((i) => i !== c.me); if (!outros.length) { faixa.hidden = true; return; }
    faixa.replaceChildren(...outros.map((i) => { const n = c.nomeDe(i, ns.length > 2 ? `jogador ${i + 1}` : 'o outro'); return h('button', { type: 'button', class: `ps-chip${c.perfilDe(i) ? ' tem' : ''}`, 'aria-label': `ver o perfil de ${n}`, onclick: () => abrirPerfil(n, c.perfilDe(i), { reacoes: REACOES, enviar: (id) => c.falar(`r:${id}`) }) }, n, h('i', { 'aria-hidden': 'true' }, '›')); })); faixa.hidden = false; };
  document.addEventListener('bt-perfis-sala', desenhaFaixa); document.addEventListener('bt-pausa-sala', desenhaFaixa);
  const falas = montarFalas(); // botão redondo do Paul + coluna de reações e avisos que chegam (só aparece dentro de sala por código)
  const btnPausa = h('button', { class: 'btn small ghost jg-pausa-btn', type: 'button', 'aria-label': 'pausar o jogo', onclick: pausar }, h('span', { 'aria-hidden': 'true' }, '⏸'), h('span', { class: 'jg-lbl' }, ' pausa'));
  const wrap = h('div', { class: `jg jg-wrap jg-game${darkOn(entry[0]) ? ' jg-dark' : ''}` },
    h('div', { class: 'jg-top' }, h('a', { class: 'jg-link', href: '#/jogos', onclick: async (e) => { if (ctl.inProgress && ctl.inProgress()) { e.preventDefault(); if (await confirmSheet('sair da partida?', 'a partida atual será perdida.', 'sair')) { deVez = true; location.hash = '#/jogos'; } } } }, '‹ jogos'), h('b', { class: 'hand jg-title' }, title),
      btnPausa, h('button', { class: 'btn small ghost jg-nova-btn', type: 'button', 'aria-label': 'nova partida', onclick: () => ctl.restart() }, h('span', { 'aria-hidden': 'true' }, '↻'), h('span', { class: 'jg-lbl' }, ' nova partida')), snd, musicButton('icon-btn jg-mus')),
    faixa, body);
  host.replaceChildren(wrap); document.body.append(falas.el); desenhaFaixa(); // o botão e a coluna vão no body: dentro da moldura o 'fixed' acompanha a página e some do pé da tela
  const offCabe = cabeNaTela(wrap, body); // o jogo cabe inteiro na tela (sem rolagem da página): reduz na proporção certa se precisar
  const offFesta = attachFesta(wrap);
  return () => { falas.off(); falas.el.remove(); offCabe(); document.removeEventListener('bt-perfis-sala', desenhaFaixa); document.removeEventListener('bt-pausa-sala', desenhaFaixa); document.removeEventListener('bt-pausa-sala', aoPausaSala); document.removeEventListener('bt-pausa-abrir', aoPedir); musicaVolta(); const andava = !!(ctl.inProgress && ctl.inProgress()); if (andava && !deVez) lembrarJogo(entry[0], entry[1]); else esquecerJogo(entry[0]); offFesta(); ctl.destroy(); };
}

/** Jogo com Modo Aventura: #/jogos/<id> escolhe o modo, /livre = como sempre, /aventura = mapa, /aventura/<n> = missão. Sem módulo de aventura (ou se falhar), cai direto no Modo Livre. */
function withModes(host, entry, [id, mode, mission]) {
  if (mode === 'livre') return game(host, entry);
  let off = () => {}; let gone = false; const wrap = h('div', { class: 'av-root' }); host.replaceChildren(wrap);
  wrap.append(h('p', { class: 'jg-p' }, 'carregando…'));
  loadAdventure(id).then((adv) => {
    if (gone) return; const base = `#/jogos/${id}/aventura`; const spec = adv.spec;
    if (mode === 'aventura') {
      const n = mission !== undefined && /^\d+$/.test(mission) ? Number(mission) : null;
      off = mountAdventure(wrap, { gameId: id, spec, adv, base, mission: n, playClass: `jg jg-wrap jg-game${darkOn(id) ? ' jg-dark' : ''}`, backHref: `#/jogos/${id}`, nav: (hash) => { location.hash = hash; } }); return;
    }
    off = modeChooser(wrap, { gameId: id, spec, title: entry[1], hrefLivre: `#/jogos/${id}/livre`, hrefAventura: base });
    wrap.prepend(h('a', { class: 'av-back', href: '#/jogos', style: 'margin-bottom:8px' }, '‹ jogos'));
  }).catch((e) => { console.warn('aventura indisponível, abrindo o modo livre', e); if (!gone) off = game(host, entry); });
  return () => { gone = true; off(); };
}

export function mount(host, parts = []) {
  if (parts[0] === 'relatorio') return relatorio(host);
  const first = String(parts[0] || '').split('?')[0];
  const entry = GAMES.find((g) => g[0] === first && g[3]);
  if (!entry) return catalog(host);
  if (/[?&]sala=/.test(String(parts[0] || ''))) return game(host, entry); // link de convite do bingo online: abre direto o jogo livre
  return hasAdventure(entry[0]) && !SEM_AVENTURA.has(entry[0]) ? withModes(host, entry, parts) : game(host, entry);
}
