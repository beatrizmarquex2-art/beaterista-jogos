// Jogo da memória, só com imagens: escolhe o tema e quantos pares (4, 8 ou 12) e joga. Sem fases: o que vale é achar tudo com poucas tentativas.
import { pixAtivo } from '../oferta.js';
import { ligarCompra } from '../escolha-pagamento.js';
import { h } from '../util.js';
import { placar, poseDisponivel } from '../jogos/placar.js';
import * as store from '../store.js';
import { shuffle } from '../kids-logic.js';
import { robo } from './robo.js';
import { THEMES, SIZES, themeById, TEMA_PERCUSSAO } from './memory-themes.js';
import * as FB from '../feedback.js';
import { seeded } from '../campanha/jogos/memoria-logic.js';
import * as AC from '../acesso.js';
import { bq } from '../jogos/bonequinhos.js';
import { loadPhotoThemes } from './memory-photos.js';
import { submarino } from '../figurinhas/ornaments.js';
import { PRODUTOS } from '../loja-config.js';
const LINK_MEMORIA = (PRODUTOS.find((p) => p.id === 'memoria') || {}).link || '#/lojinha'; // a página de compra do Jogo da Memória (abre em outra aba, fora do jogo)
import { lobby, salaAutoPara } from '../jogos/online.js';
import { confirmSheet } from '../ui.js';
import { ganhou } from '../jogos/estrelas-jogo.js';
import { mostrarSala, mesaNova, JOGO as JOGO_SALA } from './memoria-sala.js';
import { camposNomes, nomeDe, deNome } from '../jogos/nomes.js';
import { TEMA_NATAL_SALA } from '../natal/sala-tema.js';

const KEY = 'setting-memoria';
const conf = () => ({ theme: 'beatles', pairs: 8, players: 1, again: true, best: {}, ...(store.get(KEY) ? store.get(KEY).data : {}) });
const save = (p) => store.upsert('setting', KEY, p);
const cols = (n) => (n <= 8 ? 4 : n <= 12 ? 4 : 4);

/** O verso da carta é o botão do tema; "tudo misturado" não tem verso próprio, então mostra um leque de três. */
const MIX = ['rock', 'percussao', 'figuras'].map((k) => `assets/memoria/${k}/verso.webp`);
const polaroid = (t) => { const enf = h('span', { class: 'mc-enf', 'aria-hidden': 'true' }); enf.innerHTML = t.id === 'beatles' ? `<svg viewBox="-170 -120 300 180">${submarino(0, 0, 1, 4)}</svg>` : '<svg viewBox="0 0 24 24"><path fill="#e9b824" stroke="#14111a" stroke-width="2" stroke-linejoin="round" d="M12 1l3.3 7.7L23 12l-7.7 3.3L12 23l-3.3-7.7L1 12l7.7-3.3z"/></svg>';
  return h('span', { class: `mem-vt cat pol cat-${t.id}` }, h('span', { class: 'mc-faixa' }, h('span', { class: 'mc-t' }, t.title)),
    ...t.cover.slice(0, 2).map((src, i) => h('span', { class: `mc-p p${i}` }, h('img', { src, alt: '', draggable: 'false', decoding: 'async' }))), enf, h('span', { class: 'mc-ache' }, 'ache os pares!'), h('small', { class: 'mc-b' }, 'beaterista')); };
const verso = (t) => (t.verso
  ? h('span', { class: 'mem-vt' }, h('img', { src: t.verso, alt: '', draggable: 'false', decoding: 'async' })) // verso desenhado (com o Paul)
  : t.cover
    ? polaroid(t) // The Beatles: polaroids presas com fita no papel do álbum
    : h('span', { class: 'mem-vt' }, h('img', { src: MIX[0], alt: '', draggable: 'false', decoding: 'async' }))); // "tudo misturado": só uma carta de verso (antes era um leque de 3)
/** A carta: desenho da Bea (a imagem já traz nome e borda) ou foto de artista (recortada no rosto, com o nome embaixo quando tem). */
const face = (it) => (it.photo
  ? h('span', { class: `mem-pf${it.fit === 'contain' ? ' fit' : ''}` },
    h('span', { class: 'mem-ph' }, it.fit === 'contain' ? h('img', { class: 'mem-bg', src: it.img, alt: '', draggable: 'false', decoding: 'async' }) : null,
      h('img', { class: 'mem-card-img', src: it.img, alt: it.name, style: `object-position:${it.pos || '50% 0%'}${it.fit === 'contain' ? ';object-fit:contain' : ''}`, draggable: 'false', decoding: 'async' })),
    it.cap ? h('span', { class: `mem-cap${it.cap.length > 17 ? ' xl' : it.cap.length > 11 ? ' lg' : ''}` }, it.cap) : null)
  : h('img', { class: 'mem-card-img', src: it.img, alt: it.name, draggable: 'false', decoding: 'async' }));
const PICK = [6, 8, 12]; // quantos pares o jogador escolhe (a aventura usa SIZES)
const alunoSemCodigo = () => document.documentElement.classList.contains('aluno-on') && !AC.liberado();

/** `opts.mission` (Modo Aventura): monta a partida com `opts.mission.params`, sem menus, sem retomar nem gravar nada do modo livre (preferências e recordes
 *  ficam intactos) e avisa `opts.onResult({ won, pairs, theme, tries, ms })` UMA vez, quando acha o último par. Sem `opts.mission` é o jogo de sempre. */
export function mountMemoria(host, opts) {
  const MS = opts && opts.mission ? opts.mission : null; const MP = MS ? MS.params || {} : null;
  let gone = false; let paused = false; let started = false; let reported = false; const timers = [];
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  const bot = robo({ mood: 'happy', size: 84, say: 'escolhe o tema e quantos pares!' });
  const stage = h('div', { class: 'mem-stage' });
  const botrow = h('div', { class: 'kx-botrow' }, bot.el); host.replaceChildren(botrow, stage); // o Paul só aparece durante a partida (na escolha do tema não gasta espaço de tela)
  const preload = (th) => th.items.forEach((x) => { const i = new Image(); i.src = x.img; }); // as cartas do tema já ficam prontas
  // temas da tela de escolha: as 3 categorias de artistas (fotos do catálogo) + os temas desenhados. Sem o catálogo, cai nos desenhados (só profissões aberta).
  let photo = null; let lockNote = false; let live = false; let autoSala = !MS && !!salaAutoPara(JOGO_SALA); let sala = null; let lob = null; // sala: a mesa de 2 celulares em andamento; lob: a tela de criar/entrar
  const themes = () => {
    // abertos pra todo mundo (pedido da Bea): só Percussão e Profissões da música. The Beatles, Rock e o resto só com código.
    const drawn = [...THEMES.map((t) => (t.id === 'bandas' ? { ...t, id: 'rock', title: 'Rock', open: false } : { ...t, open: false })), { ...TEMA_PERCUSSAO, open: true }];
    const by = (id) => drawn.find((t) => t.id === id); const abertos = [by('percussao'), by('profissoes')];
    const ph = photo ? photo.map((t) => ({ ...t, open: false })) : null;
    const resto = ph ? [ph[0], by('rock'), ...ph.slice(1), ...drawn.filter((t) => !['rock', 'profissoes', 'percussao'].includes(t.id))] : drawn.filter((t) => !['profissoes', 'percussao'].includes(t.id));
    return [...abertos, ...resto];
  };
  const locked = (t) => !MS && alunoSemCodigo() && !t.open;

  // os 3 temas de artistas ficam em destaque (3 capas grandes); os outros temas vêm logo abaixo, menores
  const tile = (t, th) => { const lk = locked(t); return h('button', { type: 'button', role: 'radio', class: `mem-theme${t.id === th.id ? ' on' : ''}${lk ? ' locked' : ''}`, 'aria-checked': String(t.id === th.id), 'aria-label': `${t.title}${lk ? ', só pra alunos com código' : `: ${t.blurb}`}`, onclick: () => { if (lk) { lockNote = true; setup(); return; } lockNote = false; save({ theme: t.id }).then(setup); } },
    verso(t), lk ? h('i', { class: 'mem-lk', 'aria-hidden': 'true' }, '🔒') : null, h('b', {}, t.title)); };
  /** Sobra de casas na última linha da grade (4 por linha): o Paul ocupa o espaço em branco, com o chamado pra Lojinha (pedido da Bea). */
  const vago = (n) => { const falta = (4 - (n % 4)) % 4; return falta ? h('a', { class: 'mem-vago', href: LINK_MEMORIA, target: '_blank', rel: 'noopener', style: `grid-column: span ${falta}`, 'aria-label': 'adquira na lojinha' }, h('img', { src: 'assets/memoria/adquira-lojinha.webp', alt: 'Paul mostrando o Jogo da Memória: na lojinha', draggable: 'false', decoding: 'async' })) : null; }; // arte da Bea: o Paul com a caixa do jogo e a faixa "na lojinha"
  const grupos = (list, th) => [h('div', { class: 'mem-themes hero', role: 'radiogroup', 'aria-label': 'Temas' }, ...list.map((t) => tile(t, th)), vago(list.length))]; // todos os temas do mesmo tamanho, numa grade só (os abertos primeiro)

  const setup = () => {
    if (sala) { sala.destroy(); sala = null; } if (lob) { lob.close(); lob = null; }
    live = false; paused = false; const c = conf(); const list = themes();
    let th = list.find((t) => t.id === c.theme) || list[0]; if (locked(th)) th = list.find((t) => !locked(t)) || list[0];
    const maxPairs = th.items.length; preload(th);
    const saved = PICK.includes(c.pairs) ? c.pairs : 8; const pairs = Math.min(saved, [...PICK].reverse().find((n) => n <= maxPairs) || PICK[0]); let players = [2, 3, 4].includes(c.players) ? c.players : c.players === 'bot' ? 'bot' : c.players === 'sala' ? 'sala' : 1;
    if (autoSala) { autoSala = false; players = 'sala'; } // veio do atalho "tem um código de sala": abre direto na sala (o lobby entra sozinho)
    stage.replaceChildren(
      ...grupos(list, th),
      lockNote && alunoSemCodigo() ? h('p', { class: 'mem-lockmsg', role: 'status' }, 'esse tema é pra alunos da Beaterista. pegue o seu código na ', ligarCompra(h('a', { href: '#/lojinha' }, pixAtivo() ? 'passe anual' : 'lojinha'), 'bloqueado'), '.') : null,
      // opções discretas numa linha só: ícones pra quantos jogam, setinhas pros pares (e um ↻ quando são 2 jogadores)
      h('div', { class: 'mem-opts', role: 'group', 'aria-label': 'Opções do jogo' },
        ...[[1, 'um', '1 jogador'], [2, 'mais', 'pessoas no mesmo celular, uma de cada vez (2 a 4)'], ['bot', 'paul', 'jogar contra o Paul'], ['sala', 'celular', 'sala, 2 a 4 celulares (código)']].map(([n, ic, l]) => { const on = n === 2 ? typeof players === 'number' && players >= 2 : players === n; return h('button', { type: 'button', class: `mem-ic${on ? ' on' : ''}`, 'aria-pressed': String(on), 'aria-label': l, title: l, onclick: () => save({ players: n === 2 && typeof players === 'number' && players >= 2 ? players : n }).then(setup) }, bq(ic)); }),
        typeof players === 'number' && players >= 2 ? h('span', { class: 'mem-step' }, h('button', { type: 'button', 'aria-label': 'menos jogadores', disabled: players <= 2 || null, onclick: () => save({ players: players - 1 }).then(setup) }, '‹'), h('span', { 'aria-live': 'polite' }, `${players} jogadores`), h('button', { type: 'button', 'aria-label': 'mais jogadores', disabled: players >= 4 || null, onclick: () => save({ players: players + 1 }).then(setup) }, '›')) : null,
        h('span', { class: 'mem-step' },
          h('button', { type: 'button', 'aria-label': 'menos pares', disabled: pairs <= PICK[0] || null, onclick: () => save({ pairs: PICK[PICK.indexOf(pairs) - 1] }).then(setup) }, '‹'),
          h('span', { 'aria-live': 'polite' }, `${pairs} pares`),
          h('button', { type: 'button', 'aria-label': 'mais pares', disabled: PICK.indexOf(pairs) >= PICK.length - 1 || PICK[PICK.indexOf(pairs) + 1] > maxPairs || null, onclick: () => save({ pairs: PICK[PICK.indexOf(pairs) + 1] }).then(setup) }, '›')),
        players !== 1 ? h('button', { type: 'button', class: `mem-ic${c.again !== false ? ' on' : ''}`, 'aria-pressed': String(c.again !== false), 'aria-label': 'quem acerta joga de novo', title: 'quem acerta joga de novo', onclick: () => save({ again: c.again === false }).then(setup) }, '↻') : null),
      ...(() => { const b = players === 1 && c.best[`${th.id}:${pairs}`]; return b ? [h('p', { class: 'muted mem-best' }, `seu recorde: ${b} tentativas`)] : []; })(),
      typeof players === 'number' && players >= 2 ? camposNomes(players) : null,
      players === 'sala' ? h('div', { class: 'jg ms-lobby' }, (lob = lobby({ jogo: JOGO_SALA, makeState: () => mesaNova(th, Math.min(pairs, maxPairs), c.again !== false), n: { makeState: (num, nomes) => mesaNova(th, Math.min(pairs, maxPairs), c.again !== false, num, nomes) }, onStart: startSala })).el)
        : h('button', { class: 'kd-btn kx-go', type: 'button', onclick: () => play(th, Math.min(pairs, maxPairs), players, c.again !== false) }, 'jogar'));
    botrow.hidden = true; bot.set('happy', 'escolhe o tema e quantos pares!');
  };

  /** Os dois celulares entram na mesma mesa: tudo vem do estado da sala (tema, pares, regra, semente, vez, cartas viradas, pares achados). */
  const startSala = (conn, estado) => {
    if (gone) { conn.close(); return; }
    if (sala) sala.destroy(); lob = null; live = true;
    sala = mostrarSala({ stage, themes: () => [...themes(), TEMA_NATAL_SALA], locked, face, bot, back: () => { sala = null; setup(); } }, conn, estado);
  };

  const play = (th, pairs, players = 1, again = true, rnd = Math.random) => {
    botrow.hidden = false;
    const picks = shuffle(th.items, rnd).slice(0, pairs);
    const deck = shuffle(picks.flatMap((it) => [{ it, side: 'a' }, { it, side: 'b' }]), rnd).map((c, i) => ({ ...c, key: i }));
    const verso = th.verso ? `url(../${th.verso})` : th.back ? `url(../${th.back})` : null;
    const nP = typeof players === 'number' ? players : players === 'bot' ? 2 : 1; const two = players !== 1; const vsPaul = players === 'bot'; const known = new Map(); // known: cartas que o Paul viu e lembrou (key -> id do par)
    let open = []; let lock = false; let matched = 0; let tries = 0; let streak = 0; let turn = 0; const score = Array(Math.max(2, nP)).fill(0); let t0 = 0;
    const status = h('p', { class: 'kx-memstat', 'aria-live': 'polite' });
    const paint = () => {
      if (MS) { status.textContent = `${matched}/${pairs} pares · ${tries} tentativa${tries === 1 ? '' : 's'}${MP.goalTries ? ` · meta ${MP.goalTries}` : ''}${MP.secs ? ` · ⏱ ${t0 ? Math.min(Math.floor((Date.now() - t0) / 1000), 9999) : 0}/${MP.secs} s (opcional)` : ''}`; return; }
      status.textContent = two ? `${vsPaul ? (turn === 0 ? 'sua vez' : 'vez do Paul') : `vez ${deNome(turn)}`} · ${score.map((x, i) => `${vsPaul ? (i === 0 ? 'você' : 'Paul') : nomeDe(i)} ${x}`).join(' · ')}` : `${matched}/${pairs} pares · ${tries} tentativa${tries === 1 ? '' : 's'}`;
      status.classList.toggle('mem-p2', two && turn % 2 === 1);
    };
    const board = h('div', { class: `kx-board mem-board n${pairs}`, style: `--cols:${cols(deck.length)}` }, ...deck.map((c, i) => {
      const bi = verso || `url(../assets/cards/b${String((i * 7 + (i >> 1)) % 10 + 1).padStart(2, '0')}.webp)`;
      const b = h('button', { type: 'button', class: 'kx-mem mem-photo', 'aria-label': 'carta virada para baixo', onclick: () => flip(b) },
        h('span', { class: 'kx-mem-in' }, h('span', { class: 'kx-mem-back', 'aria-hidden': 'true', style: `--bi:${bi}` }),
          h('span', { class: 'kx-mem-front', 'aria-hidden': 'true' }, face(c.it))));
      b._c = c; return b;
    }));
    const flip = (btn, byPaul = false) => {
      if (lock || gone || (paused && !byPaul) || btn.classList.contains('up') || btn.classList.contains('ok')) return;
      if (vsPaul && turn === 1 && !byPaul) return; // a vez é do Paul
      if (vsPaul && Math.random() < 0.7) known.set(btn._c.key, btn._c.it.id); // o Paul vê toda carta virada, mas nem sempre lembra
      if (MS && !t0) { t0 = Date.now(); started = true; if (MP.secs) tick(); }
      if (!MS) live = true;
      btn.classList.add('up'); btn.setAttribute('aria-label', btn._c.it.name); open.push(btn); if (open.length < 2) return;
      lock = true; tries++; const [a, b] = open; const same = a._c.it.id === b._c.it.id;
      later(() => {
        if (gone) return;
        if (same) {
          a.classList.add('ok'); b.classList.add('ok'); matched++; streak++; score[turn]++; open = []; lock = false; if (!again && matched < pairs) turn = (turn + 1) % nP; paint();
          const done = matched === pairs; if (!done) paulNext();
          bot.set('cheer', FB.line('win'));
          if (done) { finish(); } else FB.win(b, { paul: false });
        } else {
          streak = 0; if (two) turn = (turn + 1) % nP; a.classList.add('no'); b.classList.add('no'); bot.set('oops', FB.line('lose')); FB.lose(a, { paul: false });
          later(() => { a.classList.remove('up', 'no'); b.classList.remove('up', 'no'); open = []; lock = false; paint(); paulNext(); }, 700);
        }
      }, 650);
    };
    const paulPlay = () => {
      if (gone || lock || turn !== 1) return;
      const free = [...board.children].filter((b) => !b.classList.contains('ok') && !b.classList.contains('up')); if (free.length < 2) return;
      const ids = new Map(); for (const b of free) if (known.has(b._c.key)) { const id = known.get(b._c.key); ids.set(id, [...(ids.get(id) || []), b]); }
      const pair = [...ids.values()].find((l) => l.length >= 2);
      const pickRnd = (l) => l[Math.floor(Math.random() * l.length)];
      const first = pair ? pair[0] : pickRnd(free.filter((b) => !known.has(b._c.key))) || pickRnd(free);
      flip(first, true);
      later(() => {
        const rest = free.filter((b) => b !== first && !b.classList.contains('up'));
        const second = pair ? pair[1] : rest.find((b) => known.get(b._c.key) === first._c.it.id) || pickRnd(rest.filter((b) => !known.has(b._c.key))) || pickRnd(rest);
        if (second) flip(second, true);
      }, 800);
    };
    const paulNext = () => { if (vsPaul && !gone && turn === 1 && matched < pairs) later(paulPlay, 700); };
    const tick = () => { later(() => { if (reported) return; paint(); tick(); }, 1000); }; // relógio do desafio opcional de tempo (só na aventura)
    const finish = () => {
      if (MS) { // Modo Aventura: nada do modo livre é gravado e a tela de resultado é a da aventura
        if (reported) return; reported = true; const ms = Date.now() - t0; paint(); FB.great(board, { msg: FB.line('great') }); bot.set('cheer', 'achou todos!');
        if (opts.onResult) opts.onResult({ won: true, pairs, theme: th.id, tries, ms }); return;
      }
      live = false; const c = conf(); const k = `${th.id}:${pairs}`; const prev = c.best[k]; const record = players === 1 && (!prev || tries < prev);
      if (record) save({ best: { ...c.best, [k]: tries } });
      ganhou(`memoria:${th.id}`, 1); // 1 ★ por partida completada; limite de 10 ★ por dia POR TEMA (pedido da Bea)
      // achou todos (ou ganhou do Paul): 3 ★
      const maxS = Math.max(...score); const topo = score.map((x, i) => (x === maxS ? i : -1)).filter((i) => i >= 0); const win = topo.length > 1 ? 'empate!' : vsPaul ? (topo[0] === 0 ? 'você venceu!' : 'o Paul venceu!') : `${nomeDe(topo[0])} venceu!`;
      FB.great(board, { msg: two ? win : record ? 'novo recorde! 🏆' : FB.line('great') }); bot.set('cheer', two ? win : record ? 'novo recorde!' : 'achou todos!');
      later(() => {
        if (gone) return;
        const empate = topo.length > 1; const euGanhei = !two || (!empate && (vsPaul ? topo[0] === 0 : true));
        stage.replaceChildren(placar({ jogo: 'Jogo da memória', classe: 'kx-result', estado: two && empate ? 'tie' : euGanhei ? 'win' : 'lose', pose: two && empate ? poseDisponivel('agua', 'ouvindo') : euGanhei ? poseDisponivel('professor', 'estudando') : poseDisponivel('meditando', 'ouvindo'),
          titulo: two ? win : 'Achou todos!', sub: `${pairs} pares de ${th.title.toLowerCase()}${!two && record ? ' · recorde novo!' : !two && prev ? ` · seu recorde: ${prev}` : ''}`,
          quadros: two ? score.map((x, i) => ({ n: x, l: vsPaul ? (i === 0 ? 'você' : 'paul') : nomeDe(i), win: !empate && i === topo[0] })) : [{ n: pairs, l: 'pares', win: true }, { n: tries, l: 'tentativas' }],
          estrelas: '+1 ★ pra roleta',
          acoes: [h('button', { class: 'kd-btn', type: 'button', onclick: () => play(th, pairs, players, again) }, 'jogar de novo'), h('button', { class: 'kd-chip', type: 'button', onclick: setup }, 'trocar tema ou tamanho')] }));
      }, 1800);
    };
    paint(); bot.set('think', 'onde será?');
    stage.replaceChildren(h('div', { class: 'row kd-modes mem-top' }, h('b', {}, th.title), MS ? null : h('button', { class: 'kd-chip', type: 'button', onclick: setup }, 'trocar')), status, board);
  };

  if (MS) {
    const th = themeById[MP.theme] || THEMES[0]; preload(th); const seed = Number(MP.seed);
    play(th, Math.min(SIZES.includes(MP.pairs) ? MP.pairs : 8, th.items.length), 1, true, Number.isFinite(seed) && MP.seed != null ? seeded(seed) : Math.random);
  } else {
    stage.replaceChildren(h('p', { class: 'muted', style: 'text-align:center' }, 'carregando os temas…'));
    loadPhotoThemes().then((l) => { photo = l; }).finally(() => { if (!gone) setup(); });
  }
  const onAc = () => { if (!MS && !gone && !live && !sala) setup(); }; // o código do aluno foi conferido (ou tirado): refaz a escolha de temas
  document.addEventListener('aluno-acesso', onAc);
  const stop = () => { gone = true; timers.forEach(clearTimeout); if (sala) { sala.destroy(); sala = null; } if (lob) { lob.close(); lob = null; } document.removeEventListener('aluno-acesso', onAc); };
  stop.inProgress = () => (MS ? started && !reported : (sala ? sala.inProgress() : live));
  stop.pause = () => { paused = true; if (sala) sala.pause(); }; // só local; a mesa não tem relógio (só o desafio de tempo da aventura, que não é pausado)
  stop.resume = () => { paused = false; if (sala) sala.resume();  };
  stop.restart = async () => { if (MS || gone) return; if (sala && sala.inProgress() && !(await confirmSheet('sair da sala?', 'a partida atual será perdida.', 'sair'))) return; lockNote = false; setup(); };
  return stop;
}
