// Evento de Natal 2026 do Beaterista Play (25/12 às 9h até 31/12, Brasília): 5 minijogos de musicalização, 4 figurinhas oficiais, álbum e story.
// Tudo com elementos reais (botões, grade, cartas, sinos): toque, teclado e leitor de tela. O progresso vai pro álbum de figurinhas do aluno (state.nat) e nunca duplica recompensa.
import { h, reducedMotion } from '../util.js';
import { toast } from '../ui.js';
import * as store from '../store.js';
import * as L from '../figurinhas/album-logic.js';
import * as D from '../figurinhas/dono.js';
import { audio, destino, isMuted } from '../audio.js';
import { sfx } from '../play-sfx.js';
import * as MOLD from '../molduras.js';
import * as N from './logic.js';
import * as T from './dados.js';
import { clima } from './clima.js';
import { URL_CARTAO, SITE, jaTemPasse, pixAtivo } from '../oferta.js';
import { precoPixAgora, precoCartaoAgora, brl, emOferta } from '../oferta-precos.js';
import { ligarCompra } from '../escolha-pagamento.js';
import { cartaoAmizade } from './amizade.js';

const A = 'assets/natal-evento/';
const img = (src, alt = '', cls = '') => h('img', { src, alt, class: cls, draggable: 'false', decoding: 'async' });
/** Relógio do evento. Só em localhost dá pra simular outro horário (testes); na internet vale sempre o relógio real. */
const agora = () => { try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.__natalAgora) return Number(window.__natalAgora); } catch { /* relógio real */ } return Date.now(); };
const estadoAtual = () => ({ ...L.emptyState(), ...D.albumDados() });
const gravar = async (s) => { try { await store.upsert('figurinhas', D.albumId(), s); } catch { /* sem armazenamento: segue jogando */ } };
const doisDig = (n) => String(n).padStart(2, '0');
const quando = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(s / 86400), hh = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d}d ${doisDig(hh)}h ${doisDig(m)}min` : `${doisDig(hh)}h ${doisDig(m)}min ${doisDig(s % 60)}s`; };

/* ---------- som dos sinos: os WAVs do pacote, pelo áudio central do app (respeita o botão de som) ---------- */
const bufs = new Map();
const baixar = (url) => { if (!bufs.has(url)) bufs.set(url, fetch(url).then((r) => r.arrayBuffer()).catch(() => null)); return bufs.get(url); };
const decodificados = new Map();
async function tocarSino(sino) {
  if (isMuted()) return;
  try {
    const c = audio(); const d = destino();
    let buf = decodificados.get(sino.id);
    if (!buf) { const ab = await baixar(sino.som); if (!ab) throw new Error('sem arquivo'); buf = await c.decodeAudioData(ab.slice(0)); decodificados.set(sino.id, buf); }
    const s = c.createBufferSource(); s.buffer = buf; const g = c.createGain(); g.gain.value = 0.9; s.connect(g); g.connect(d || c.destination); s.start();
  } catch { // sem o arquivo: a mesma nota sintetizada
    try { const c = audio(); const d = destino(); const o = c.createOscillator(); const g = c.createGain(); const t = c.currentTime; o.type = 'sine'; o.frequency.value = sino.hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4); o.connect(g).connect(d || c.destination); o.start(t); o.stop(t + 1.5); } catch { /* sem som */ }
  }
}

/** O estilo do evento só baixa quando a pessoa abre o evento. */
function estilo() { if (document.querySelector('link[data-natal]')) return; const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/natal.css'; l.dataset.natal = '1'; document.head.append(l); }

export function mount(root, parts = []) {
  estilo();
  const limpar = []; let vivo = true;
  const tempo = (fn, ms) => { const id = setTimeout(() => { if (vivo) fn(); }, ms); limpar.push(() => clearTimeout(id)); return id; };
  const ouvir = (alvo, ev, fn, o) => { alvo.addEventListener(ev, fn, o); limpar.push(() => alvo.removeEventListener(ev, fn, o)); };
  const live = h('p', { class: 'nev-live', role: 'status', 'aria-live': 'polite' });
  const frame = h('section', { class: 'nev bmr', 'aria-label': 'Evento de Natal do Beaterista Play' });
  root.replaceChildren(frame);
  const ceu = clima(); limpar.push(ceu.fim);
  let ticker = null; const paraTicker = () => { if (ticker) { clearInterval(ticker); ticker = null; } };
  limpar.push(paraTicker);
  const aviso = (t) => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); };

  const botao = (txt, cls, fn, extra = {}) => h('button', { type: 'button', class: `nev-btn ${cls}`, onclick: fn, ...extra }, txt);
  const stepper = (s, atual) => h('ol', { class: 'nev-passos', 'aria-label': `desafios: ${N.fasesFeitas(s)} de ${T.FASES.length} feitos` }, ...T.FASES.map((f, i) => {
    const feita = N.faseFeita(s, f.id); const cur = f.id === atual;
    return h('li', { class: `nev-passo${feita ? ' ok' : ''}${cur ? ' cur' : ''}`, 'aria-label': `${f.titulo}${feita ? ', feito' : cur ? ', agora' : ''}`, 'aria-current': cur ? 'step' : null });
  }));
  const logo = () => img(`${A}logo-triplo.webp`, 'Escola de Música Beaterista, Beaterista Play e beaterista.com.br', 'nev-logo');
  const barra = (s, atual) => h('header', { class: 'nev-barra' }, logo(), h('div', { class: 'nev-barra-d' }, h('b', {}, 'EVENTO DE NATAL'), stepper(s, atual)));
  const pagina = (cls, ...filhos) => { frame.className = `nev bmr ${cls}`; frame.replaceChildren(ceu.bt, ...filhos.filter(Boolean), live); ceu.calar(false); window.scrollTo(0, 0); };
  const flutuantes = () => h('div', { class: 'nev-flocos', 'aria-hidden': 'true' }, ...Array.from({ length: 14 }, (_, i) => h('i', { style: `left:${(i * 37) % 100}%;animation-delay:${(i * 0.7) % 6}s;animation-duration:${7 + (i % 5)}s` })));
  const cenario = (...itens) => h('div', { class: 'nev-cena' }, h('div', { class: 'nev-neve', 'aria-hidden': 'true' }), ...itens);

  /* ---------- telas de fora do período ---------- */
  function telaAntes() {
    const s = estadoAtual();
    const rel = h('b', { class: 'nev-rel' }, quando(N.faltaParaInicio(agora())));
    pagina('nev-noite', h('header', { class: 'nev-topo' }, logo()), h('div', { class: 'nev-cabeca' }, h('em', {}, 'ho ho ho!'), h('h1', {}, 'EVENTO DE NATAL'), h('p', {}, '5 desafios • 4 figurinhas exclusivas')),
      cenario(img(`${A}cena/paul-fala.webp`, 'Paul vestido de Papai Noel acenando e girando uma baqueta', 'nev-paul-fala')),
      h('div', { class: 'nev-aviso' }, h('p', {}, 'O evento começa em ', h('b', {}, '25/12 às 9h'), ' e vai até ', h('b', {}, '31/12'), ' (horário de Brasília).'), h('p', { class: 'nev-conta' }, 'faltam ', rel)),
      albumGrade(s, true), h('div', { class: 'nev-acoes' }, botao('VOLTAR', 'amarelo', () => { location.hash = '#/inicio'; })));
    paraTicker(); ticker = setInterval(() => { if (!vivo) return; if (N.janela(agora()) !== 'antes') { paraTicker(); abrir(); return; } rel.textContent = quando(N.faltaParaInicio(agora())); }, 1000);
  }
  function telaEncerrado() {
    const s = estadoAtual();
    pagina('nev-noite', h('header', { class: 'nev-topo' }, logo()), h('div', { class: 'nev-cabeca' }, h('em', {}, 'o evento terminou'), h('h1', {}, 'EVENTO DE NATAL')),
      cenario(img(`${A}cena/paul-noel.webp`, 'Paul vestido de Papai Noel fazendo o sinal de rock', 'nev-paul-solo')),
      h('div', { class: 'nev-aviso' }, h('p', {}, N.cartasGanhas(s).length ? 'Obrigado por brincar! As figurinhas que você ganhou continuam no seu álbum.' : 'O evento foi de 25/12 às 9h até 31/12. Obrigado por brincar com a gente!')),
      albumGrade(s, false), h('div', { class: 'nev-acoes' }, N.cartasGanhas(s).length ? botao('COMPARTILHAR', 'vermelho', () => compartilhar(s)) : null, botao('VOLTAR', 'amarelo', () => { location.hash = '#/inicio'; })));
  }

  /* ---------- álbum de 4 posições ---------- */
  function albumGrade(s, futuro) {
    return h('div', { class: 'nev-album', role: 'list', 'aria-label': `álbum de Natal, ${N.contagemAlbum(s)} figurinhas` }, ...N.posicoesAlbum(s).map((c) => h('div', { class: `nev-slot${c.tem ? ' tem' : ''}`, role: 'listitem', 'aria-label': c.tem ? c.nome : `${c.nome}, bloqueada` },
      c.tem ? img(c.img, c.nome, 'nev-carta') : h('div', { class: 'nev-trancada' }, h('span', { 'aria-hidden': 'true' }, '?'), h('small', {}, futuro ? 'EM BREVE' : 'BLOQUEADA')))));
  }
  function telaAlbum(voltar) {
    const s = estadoAtual(); const n = N.cartasGanhas(s).length;
    pagina('nev-noite', h('header', { class: 'nev-topo' }, logo()), h('div', { class: 'nev-cabeca' }, h('em', {}, 'minha coleção'), h('h1', {}, 'NATAL MUSICAL!'), h('p', {}, 'Conquiste as figurinhas do Paul')),
      albumGrade(s, false), h('p', { class: 'nev-contagem', 'aria-live': 'polite' }, `${n}/4 FIGURINHAS CONQUISTADAS`),
      h('div', { class: 'nev-acoes' }, botao('COMPARTILHAR', 'vermelho', () => compartilhar(s), { disabled: n === 0 ? true : null }), botao('VOLTAR', 'amarelo', voltar || abrir)),
      n === 0 ? h('p', { class: 'nev-dica' }, 'Jogue os desafios para desbloquear as figurinhas.') : null);
  }

  /* ---------- story 1080×1920 (modelo com 4 espaços: só as cartas conquistadas) ---------- */
  const CAIXAS = [[95, 480, 435, 450], [548, 480, 437, 450], [95, 950, 435, 450], [548, 950, 437, 450]]; // x, y, largura, altura de cada espaço do modelo
  const carregarImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  async function gerarStory(s) {
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; const cx = cv.getContext('2d');
    cx.drawImage(await carregarImg(`${A}story-modelo.webp`), 0, 0, 1080, 1920);
    const pos = N.posicoesAlbum(s);
    for (let i = 0; i < pos.length; i++) {
      if (!pos[i].tem) continue; const [x, y, w, hh] = CAIXAS[i]; const im = await carregarImg(pos[i].img);
      cx.fillStyle = '#0d1a2e'; cx.beginPath(); cx.roundRect(x + 14, y + 14, w - 28, hh - 28, 26); cx.fill();
      const alt = hh - 36, larg = alt * (im.width / im.height); cx.drawImage(im, x + (w - larg) / 2, y + 18, larg, alt);
    }
    return new Promise((ok) => cv.toBlob((b) => ok(b), 'image/png'));
  }
  async function compartilhar(s) {
    try {
      const blob = await gerarStory(s); if (!blob) throw new Error('sem imagem');
      const arq = new File([blob], 'natal-beaterista-play.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [arq] })) { try { await navigator.share({ files: [arq], title: 'Meu álbum de Natal do Beaterista Play' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      const url = URL.createObjectURL(blob); const a = h('a', { href: url, download: 'natal-beaterista-play.png' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('imagem baixada! poste nos stories e marque a gente.');
    } catch { toast('não consegui montar a imagem agora. tente de novo.'); }
  }

  /* ---------- revelação da figurinha ---------- */
  function revelar(carta, depois) {
    sfx.pacote(); tempo(() => sfx.conquista(), 500);
    pagina('nev-noite nev-rev', flutuantes(), h('div', { class: 'nev-cabeca' }, h('em', {}, 'figurinha nova!'), h('h1', {}, carta.nome.toUpperCase())),
      h('div', { class: 'nev-carta-grande' }, img(carta.img, `Figurinha oficial: ${carta.nome}`, 'nev-carta g')),
      h('p', { class: 'nev-aviso curto' }, 'Guardada no seu álbum!'), h('div', { class: 'nev-acoes' }, botao('CONTINUAR', 'vermelho', depois, { autofocus: true })));
    aviso(`Você ganhou a figurinha ${carta.nome}`);
    const b = frame.querySelector('.nev-btn'); if (b) b.focus({ preventScroll: true });
  }
  /** Fecha a fase: grava (uma vez só) e mostra a figurinha, se for nova. */
  async function fechar(id, proximo) {
    const atual = estadoAtual(); const r = N.concluirFase(atual, id);
    if (r.state !== atual) await gravar(r.state);
    if (r.carta) revelar(r.carta, proximo); else proximo();
  }
  const seguinte = (id) => () => { const i = T.FASES.findIndex((f) => f.id === id); if (i === T.FASES.length - 1) conclusao(); else jogar(T.FASES[i + 1].id); };

  /* ---------- moldura comum das fases (papel creme) ---------- */
  const TOTAL = { caca: 2, figuras: 2, boneco: 3, memoria: 3, sinos: 4 };
  const SUB2 = { caca: 'Rodada 2: encontre 5 palavras de Natal.', figuras: 'Rodada 2: quanto tempo vale cada figura?', boneco: 'Complete a escala. Agora tem mais lacunas e as notas vêm misturadas.', memoria: (r) => `Rodada ${r}: ache os ${T.MEMORIA_RODADAS[r - 1].length} pares.`, sinos: 'Toque só as notas que faltam na melodia.' };
  /** Fim de uma rodada: abre a próxima; na última, fecha a fase (e só então vem a figurinha). */
  const rodada = (id, r, fn) => () => { if (r < TOTAL[id]) { sfx.conquista(); fn(r + 1); aviso(`Rodada ${r + 1} de ${TOTAL[id]}`); const sc = frame.querySelector('.nev-script'); if (sc) { sc.classList.add('nova-rodada'); } } else fechar(id, seguinte(id)); };
  function moldura(fase, corpo, rodape, r = 1) {
    const s = estadoAtual(); const i = T.FASES.findIndex((f) => f.id === fase.id);
    pagina('nev-papel', barra(s, fase.id), h('div', { class: 'nev-corpo' }, h('em', { class: 'nev-script' }, `desafio ${i + 1} de ${T.FASES.length} · rodada ${r} de ${TOTAL[fase.id]}`), h('h2', { class: 'nev-fita' }, h('span', {}, fase.titulo.toUpperCase())), h('p', { class: 'nev-sub' }, r > 1 || fase.id === 'memoria' ? (typeof SUB2[fase.id] === 'function' ? SUB2[fase.id](r) : SUB2[fase.id]) : fase.sub), corpo,
      h('div', { class: 'nev-rodape' }, rodape || h('span', {}), botao('SAIR', 'ghost', abrir))));
  }

  /* ---------- 1. caça-palavras ---------- */
  function cacaPalavras(rd = 1) {
    const fase = T.FASES[0]; const G = rd === 2 ? T.GRADE2 : T.GRADE; const P = rd === 2 ? T.PALAVRAS2 : T.PALAVRAS; const achadas = []; let ini = null, fim = null, arrastando = false, toqueIni = null; let foco = [0, 0];
    const cels = []; const status = h('p', { class: 'nev-status' }, 'Toque na primeira letra e na última, ou arraste por cima da palavra.');
    const lista = h('ul', { class: 'nev-palavras' }, ...P.map((p, i) => h('li', { 'data-i': i, style: `--cor:${p.cor}` }, h('span', { class: 'nev-ck', 'aria-hidden': 'true' }), p.texto)));
    const grade = h('div', { class: 'nev-grade', role: 'grid', 'aria-label': 'Caça-palavras 11 por 11. Setas movem, Enter marca o início e o fim.' });
    G.forEach((lin, l) => { const tr = h('div', { class: 'nev-lin', role: 'row' }); lin.forEach((letra, c) => {
      const b = h('button', { type: 'button', class: 'nev-cel', role: 'gridcell', tabindex: l === 0 && c === 0 ? '0' : '-1', 'data-l': l, 'data-c': c, 'aria-label': `linha ${l + 1}, coluna ${c + 1}, letra ${letra}` }, letra); cels[l * 11 + c] = b; tr.append(b); }); grade.append(tr); });
    const el = (l, c) => cels[l * 11 + c];
    const pinta = () => {
      cels.forEach((b) => { b.classList.remove('sel', 'ini'); });
      const cur = ini && fim ? (N.celulasEntre(ini[0], ini[1], fim[0], fim[1]) || [ini]) : ini ? [ini] : [];
      cur.forEach(([l, c]) => el(l, c).classList.add('sel')); if (ini) el(ini[0], ini[1]).classList.add('ini');
    };
    const marcarAchada = (i) => { const p = P[i]; p.cells.forEach(([l, c]) => { const b = el(l, c); b.classList.add('achada'); b.style.setProperty('--cor', p.cor); b.dataset.p = i; }); lista.querySelector(`[data-i="${i}"]`).classList.add('ok'); };
    const tentar = (a, b) => {
      const cs = N.celulasEntre(a[0], a[1], b[0], b[1]); const i = cs ? N.palavraDaSelecao(cs, achadas, P) : -1;
      ini = fim = toqueIni = null;
      if (i >= 0) { achadas.push(i); marcarAchada(i); sfx.acerto(); status.textContent = `Achou ${P[i].texto}!`; aviso(`Achou ${P[i].texto}. ${achadas.length} de ${P.length}.`);
        if (achadas.length === P.length) { status.textContent = rd === 2 ? 'Você achou as 5 palavras!' : 'Você achou as 3 músicas!'; sfx.vitoria(); tempo(rodada('caca', rd, cacaPalavras), 1100); } }
      else { if (cs && cs.length > 1) { status.textContent = 'Quase! Tente outra linha, sem pressa.'; aviso('Essa não é uma das músicas. Tente de novo.'); cs.forEach(([l, c]) => { const b = el(l, c); b.classList.add('erro'); setTimeout(() => b.classList.remove('erro'), 450); }); sfx.erro(); } }
      pinta();
    };
    const celDe = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); const b = t && t.closest && t.closest('.nev-cel'); return b && grade.contains(b) ? [+b.dataset.l, +b.dataset.c] : null; };
    grade.addEventListener('pointerdown', (e) => { const p = celDe(e); if (!p || achadas.length === P.length) return; e.preventDefault(); arrastando = true; moveu = false; if (toqueIni) { tentar(toqueIni, p); arrastando = false; return; } ini = fim = p; pinta(); try { grade.setPointerCapture(e.pointerId); } catch { /* ok */ } });
    let moveu = false;
    grade.addEventListener('pointermove', (e) => { if (!arrastando) return; const p = celDe(e); if (p && (!fim || p[0] !== fim[0] || p[1] !== fim[1])) { fim = p; if (ini && (p[0] !== ini[0] || p[1] !== ini[1])) moveu = true; pinta(); } });
    const solta = (e) => { if (!arrastando) return; arrastando = false; const p = celDe(e) || fim; if (moveu && ini && p) tentar(ini, p); else if (ini) { toqueIni = ini; fim = null; status.textContent = 'Agora toque na última letra da palavra.'; pinta(); } };
    grade.addEventListener('pointerup', solta); grade.addEventListener('pointercancel', () => { arrastando = false; ini = fim = null; pinta(); });
    grade.addEventListener('keydown', (e) => {
      const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (d) { e.preventDefault(); foco = [Math.max(0, Math.min(10, foco[0] + d[0])), Math.max(0, Math.min(10, foco[1] + d[1]))]; cels.forEach((b) => { b.tabIndex = -1; }); const b = el(foco[0], foco[1]); b.tabIndex = 0; b.focus(); if (toqueIni) { ini = toqueIni; fim = foco; pinta(); } }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (achadas.length === P.length) return; if (!toqueIni) { toqueIni = [...foco]; ini = toqueIni; fim = null; status.textContent = 'Início marcado. Use as setas até a última letra e aperte Enter.'; aviso('Início marcado.'); pinta(); } else tentar(toqueIni, [...foco]); }
      else if (e.key === 'Escape') { ini = fim = toqueIni = null; status.textContent = 'Seleção cancelada.'; pinta(); }
    });
    grade.addEventListener('focusin', (e) => { const b = e.target.closest && e.target.closest('.nev-cel'); if (b) foco = [+b.dataset.l, +b.dataset.c]; });
    moldura(fase, [grade, lista, status], null, rd);
  }

  /* ---------- 2. qual é essa nota? ---------- */
  function figuras(rd = 1) {
    const fase = T.FASES[1]; const qs = rd === 2 ? N.criarFigurasTempo() : N.criarFiguras(); let i = 0; let travado = false;
    const caixa = h('div', { class: 'nev-quiz' }); const fig = (id) => T.FIGURAS.find((x) => x.id === id);
    const proxima = () => { i++; if (i < qs.length) mostra(); else { sfx.vitoria(); rodada('figuras', rd, figuras)(); } };
    const mostra = () => {
      const q = qs[i]; travado = false;
      if (rd === 2) {
        const msg = h('p', { class: 'nev-status' }, 'Toque na figura certa.');
        caixa.replaceChildren(h('p', { class: 'nev-prog' }, `pergunta ${i + 1} de ${qs.length}`), h('p', { class: 'nev-pergunta' }, q.pergunta),
          h('div', { class: 'nev-opcoes fig', role: 'group', 'aria-label': 'as três figuras musicais' }, ...q.opcoes.map((id) => h('button', { type: 'button', class: 'nev-op fig', 'aria-label': `figura ${fig(id).resposta}`, onclick: (e) => {
            if (travado) return; const b = e.currentTarget;
            if (N.respostaFigura(q, id)) { travado = true; b.classList.add('certa'); sfx.acerto(); msg.textContent = `Isso! A ${fig(id).resposta} ${q.id === 'minima' ? 'vale 2 tempos' : q.id === 'seminima' ? 'vale 1 tempo' : 'vale 1/4 de tempo'}.`; aviso(msg.textContent); tempo(proxima, 1500); }
            else { b.classList.add('errada'); b.disabled = true; sfx.erro(); msg.textContent = 'Quase! Olhe de novo e tente outra.'; aviso('Quase! Tente outra figura.'); } } }, img(fig(id).img, fig(id).alt)))), msg);
        return;
      }
      const msg = h('p', { class: 'nev-status' }, 'Escolha a figura que combina com a imagem.');
      caixa.replaceChildren(h('p', { class: 'nev-prog' }, `figura ${i + 1} de ${qs.length}`), h('div', { class: 'nev-figura' }, img(q.img, q.alt)), h('div', { class: 'nev-opcoes' }, ...q.opcoes.map((o) => h('button', { type: 'button', class: 'nev-op', onclick: (e) => {
        if (travado) return; const b = e.currentTarget;
        if (N.respostaFigura(q, o)) { travado = true; b.classList.add('certa'); sfx.acerto(); msg.textContent = `Isso! É ${o}.`; aviso(`Certo, é ${o}.`); tempo(proxima, 900); }
        else { b.classList.add('errada'); b.disabled = true; sfx.erro(); msg.textContent = 'Quase! Olhe de novo e tente outra.'; aviso('Quase! Tente outra opção.'); } } }, o))), msg);
    };
    mostra(); moldura(fase, caixa, null, rd);
  }

  /* ---------- 3. boneco de neve ---------- */
  function boneco(rd = 1) {
    const fase = T.FASES[2]; let b = N.criarBoneco(Math.random, rd - 1); let sel = null; const msg = h('p', { class: 'nev-status' }, 'Arraste a bola até a lacuna, ou toque na bola e depois na lacuna.');
    const fila = h('div', { class: 'nev-notas', role: 'list' }); const opcoes = h('div', { class: 'nev-bolas', role: 'list', 'aria-label': 'bolas de neve com notas' });
    const dim = img(`${A}cena/boneco-de-neve.webp`, '', 'nev-neve-base'); const cor = img(`${A}cena/boneco-de-neve.webp`, 'Boneco de neve com gorro e cachecol', 'nev-neve-cor');
    const palco = h('div', { class: 'nev-boneco-palco' }, dim, cor);
    const atualizaPalco = () => { palco.dataset.est = String(N.estagioBoneco(b)); };
    const bolaImg = (n) => img(`${A}bolas/${T.BOLA_IMG[n]}.webp`, '');
    const desenha = () => {
      fila.replaceChildren(...b.slots.map((n, idx) => { const aberta = n == null; const s = h('button', { type: 'button', role: 'listitem', class: `nev-slot-nota${aberta ? ' vazio' : ''}`, 'data-idx': idx, 'aria-label': aberta ? `lacuna ${idx + 1} de 8, vazia` : `posição ${idx + 1} de 8, nota ${n}`, disabled: aberta ? null : true, onclick: () => colocar(idx) }, aberta ? img(`${A}bolas/vazia.webp`, '') : bolaImg(n)); return s; }));
      opcoes.replaceChildren(...b.opcoes.map((n) => { const usada = Object.entries(b.faltam).some(([i, v]) => v === n && b.slots[i] != null); const o = h('button', { type: 'button', role: 'listitem', class: `nev-bola${sel === n ? ' sel' : ''}${usada ? ' usada' : ''}`, 'data-nota': n, 'aria-pressed': String(sel === n), 'aria-label': `bola de neve ${n}`, disabled: usada ? true : null }, bolaImg(n)); o.addEventListener('click', () => { if (arrasto.moveu) return; sel = sel === n ? null : n; sfx.selecao(); desenha(); }); return o; }));
      atualizaPalco();
    };
    const colocar = (idx, nota = sel) => {
      if (!nota) { msg.textContent = 'Primeiro escolha uma bola de neve.'; return; }
      const r = N.colocarNota(b, idx, nota);
      if (!r.ok) { sfx.erro(); msg.textContent = `Hum, ${nota} não encaixa aí. Ouça a melodia: o que combina?`; aviso('Essa nota não encaixa. Tente outra.'); sel = null; desenha(); return; }
      b = r.b; sel = null; sfx.acerto(); desenha();
      if (N.bonecoCompleto(b)) { msg.textContent = 'Muito bem! O boneco ficou completo!'; aviso('Boneco completo!'); palco.classList.add('completo'); sfx.vitoria(); tempo(rodada('boneco', rd, boneco), 1500); }
      else { const resta = N.lacunasAbertas(b).length; msg.textContent = `Boa! ${resta === 1 ? 'Falta mais uma nota.' : `Faltam ${resta} notas.`}`; aviso(`Lacuna preenchida. ${resta === 1 ? 'Falta uma.' : `Faltam ${resta}.`}`); }
    };
    /* arrastar a bola até a lacuna */
    const arrasto = { moveu: false }; let fantasma = null, nota = null, x0 = 0, y0 = 0;
    opcoes.addEventListener('pointerdown', (e) => { const o = e.target.closest('.nev-bola'); if (!o || o.disabled) return; nota = o.dataset.nota; x0 = e.clientX; y0 = e.clientY; arrasto.moveu = false; });
    ouvir(window, 'pointermove', (e) => { if (!nota) return; if (!fantasma && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) { arrasto.moveu = true; fantasma = h('div', { class: 'nev-fantasma', 'aria-hidden': 'true' }, bolaImg(nota)); document.body.append(fantasma); } if (fantasma) { fantasma.style.transform = `translate(${e.clientX - 36}px, ${e.clientY - 36}px)`; } });
    ouvir(window, 'pointerup', (e) => { if (!nota) return; const n = nota; nota = null; if (fantasma) { fantasma.remove(); fantasma = null; const t = document.elementFromPoint(e.clientX, e.clientY); const s = t && t.closest && t.closest('.nev-slot-nota'); if (s && !s.disabled) colocar(+s.dataset.idx, n); setTimeout(() => { arrasto.moveu = false; }, 0); } });
    limpar.push(() => { if (fantasma) fantasma.remove(); });
    desenha(); moldura(fase, [palco, h('p', { class: 'nev-prog' }, `melodia: ${b.seq.map((n, i) => (i in b.faltam ? '?' : n)).join(' — ')}`), fila, opcoes, msg], null, rd);
  }

  /* ---------- 4. jogo da memória ---------- */
  function memoria(rd = 1) {
    const fase = T.FASES[3]; let m = N.criarMemoria(Math.random, T.MEMORIA_RODADAS[rd - 1]); const np = m.total; const nomeDe = (id) => (m.pares.find((p) => p.id === id) || {}).nome;
    const msg = h('p', { class: 'nev-status' }, 'Vire duas cartas por vez e encontre os pares.'); const mesa = h('div', { class: 'nev-mesa', role: 'group', 'aria-label': `${np * 2} cartas viradas para baixo` });
    const desenha = () => mesa.replaceChildren(...m.cartas.map((c, i) => { const aberta = m.viradas.includes(i) || m.achados.includes(c.par); const par = m.achados.includes(c.par);
      return h('button', { type: 'button', class: `nev-mc${aberta ? ' virada' : ''}${par ? ' par' : ''}`, 'aria-label': aberta ? `carta ${i + 1}: ${nomeDe(c.par)}${par ? ', par encontrado' : ''}` : `carta ${i + 1}, virada para baixo`, 'aria-disabled': par ? 'true' : null, onclick: () => vira(i) },
        h('span', { class: 'nev-mc-int' }, h('span', { class: 'nev-mc-v' }, img(T.MEMORIA_VERSO, '')), h('span', { class: 'nev-mc-f' }, img(m.pares.find((p) => p.id === c.par).img, '')))); }));
    const vira = (i) => {
      const r = N.virarCarta(m, i); if (r.r === 'ignorado') return; m = r.m; sfx.clique(); desenha();
      if (r.r === 'erro') { msg.textContent = 'Quase! Essas não combinam.'; aviso('Não combinam.'); tempo(() => { m = N.esconderErradas(m); desenha(); msg.textContent = 'Tente de novo.'; }, reducedMotion() ? 700 : 1000); }
      else if (r.r === 'par') { sfx.acerto(); msg.textContent = `Par encontrado: ${nomeDe(r.par)}!`; aviso(`Par encontrado: ${nomeDe(r.par)}. ${m.achados.length} de ${np}.`); }
      else if (r.r === 'fim') { sfx.vitoria(); msg.textContent = rd === 3 ? `Você achou os ${np} pares! O desafio final está liberado.` : `Você achou os ${np} pares!`; aviso('Todos os pares encontrados.'); tempo(rodada('memoria', rd, memoria), 1300); }
    };
    desenha(); moldura(fase, [mesa, msg], null, rd);
  }

  /* ---------- 5. acenda a árvore ---------- */
  function sinos(rd = 1) {
    const fase = T.FASES[4]; let prog = 0; let lac = rd > 1 ? N.criarLacunas(rd - 2) : null;
    const msg = h('p', { class: 'nev-status' }, lac ? 'Toque só as notas que estão com "?".' : 'Toque os sinos na ordem da melodia para acender as luzes.');
    T.SINOS.forEach((s) => baixar(s.som));
    const arvore = h('div', { class: 'nev-arvore', style: `aspect-ratio:${T.ARVORE.w}/${T.ARVORE.h}` }, img(T.ARVORE.apagada, 'Árvore de Natal', 'nev-arv-base'), ...T.SINOS.map((s, i) => img(s.luz, '', `nev-luz l${i}`)), img(T.ARVORE.acesa, '', 'nev-arv-acesa'));
    const paul = img(`${A}cena/paul-noel.webp`, 'Paul de gorro de Natal, ao lado da árvore', 'nev-paul-cena'); const presente = img(`${A}cena/presente-fechado.webp`, 'Presente fechado no chão', 'nev-presente');
    const palco = cenario(paul, arvore, presente);
    const cont = h('b', { class: 'nev-luzes' }, '0/5 luzes');
    const botoes = h('div', { class: 'nev-sinos', role: 'group', 'aria-label': 'cinco sinos: dó, ré, mi, fá e sol' }, ...T.SINOS.map((s, i) => h('button', { type: 'button', class: 'nev-sino', 'aria-label': `sino ${s.nota}, ${s.nome}`, style: `--c:${s.cor}`, onclick: () => bate(i) }, img(s.img, ''), h('span', { class: 'nev-sino-n' }, s.nota))));
    const ordem = h('ol', { class: 'nev-ordem', 'aria-label': `melodia de ${T.SINOS_SEQ.length} notas` }, ...T.SINOS_SEQ.map((n) => h('li', {}, n)));
    const marcaOrdem = () => [...ordem.children].forEach((li, k) => {
      if (lac) { const g = lac.falta.indexOf(k); if (g < 0) { li.className = 'ok'; li.textContent = T.SINOS_SEQ[k]; } else if (g < lac.pos) { li.className = 'ok'; li.textContent = T.SINOS_SEQ[k]; } else { li.className = g === lac.pos ? 'cur falta' : 'falta'; li.textContent = '?'; } }
      else li.className = k < prog ? 'ok' : k === prog ? 'cur' : '';
    });
    marcaOrdem();
    const acende = (n) => { cont.textContent = `${n}/5 luzes`; for (let k = 0; k < n; k++) arvore.querySelector(`.l${k}`).classList.add('on'); };
    const ganhou = () => { arvore.classList.add('acesa'); botoes.querySelectorAll('button').forEach((x) => { x.disabled = true; }); paul.src = `${A}cena/paul-com-presente.webp`; paul.alt = 'Paul segurando o presente'; presente.classList.add('some'); tempo(() => sfx.vitoria(), 500); tempo(rodada('sinos', rd, sinos), 2200); };
    const dica = (nota) => { msg.textContent = `Quase! A nota certa agora é ${nota}.`; aviso(`Fora de ordem. A próxima é ${nota}.`); const d = botoes.children[T.SINOS.findIndex((x) => x.nota === nota)]; d.classList.remove('dica'); void d.offsetWidth; d.classList.add('dica'); };
    const bate = (i) => {
      const s = T.SINOS[i]; tocarSino(s); const bt = botoes.children[i]; bt.classList.remove('bate'); void bt.offsetWidth; bt.classList.add('bate');
      if (lac) {
        const r = N.tocarLacuna(lac, i);
        if (r.ok) { lac = r.g; acende(N.nLuzesLacunas(lac)); marcaOrdem(); sfx.acerto(); msg.textContent = r.fim ? `${s.nota}! A árvore acendeu!` : `${s.nota}! Agora a próxima que falta.`; aviso(`${s.nota} certo.`); if (r.fim) ganhou(); }
        else if (r.dica) dica(r.dica);
        return;
      }
      const r = N.tocarSino(prog, i);
      if (r.ok) { prog = r.prog; acende(N.nLuzes(prog)); marcaOrdem(); msg.textContent = `${s.nota}! ${prog < T.SINOS_SEQ.length ? `Agora ${T.SINOS_SEQ[prog]}.` : 'A árvore acendeu!'}`; aviso(`${s.nota} certo. ${prog} de ${T.SINOS_SEQ.length} notas.`); if (r.fim) ganhou(); }
      else if (r.dica) dica(r.dica);
    };
    const ouvir = () => { T.SINOS_SEQ.forEach((n, k) => tempo(() => { const j = T.SINOS.findIndex((x) => x.nota === n); tocarSino(T.SINOS[j]); const bt = botoes.children[j]; bt.classList.remove('bate'); void bt.offsetWidth; bt.classList.add('bate'); }, k * 420)); };
    moldura(fase, [palco, h('div', { class: 'nev-linha' }, h('span', { class: 'nev-chip' }, cont), ordem), botoes, msg], h('div', { class: 'nev-rodape-bt' }, botao('OUVIR A MELODIA', 'ghost', ouvir), botao('VER ÁLBUM', 'vermelho', () => telaAlbum(() => jogar('sinos')))), rd);
    ceu.calar(true);
  }

  const JOGOS = { caca: cacaPalavras, figuras, boneco, memoria, sinos };
  function jogar(id) {
    const s = estadoAtual();
    if (!N.podeJogar(agora())) return abrir();
    if (!N.liberada(s, id)) { toast('termine o desafio anterior primeiro.'); return abrir(); }
    JOGOS[id]();
  }

  /* ---------- entrada e conclusão ---------- */
  /* ---------- brinde: jornalzinho do Paul + pacote de estrelas (uma vez só) ---------- */
  const TIRA = `${A}brinde/jornalzinho-natal.jpg`;
  const NIVEIS = [['1 amigo', 15], ['3 amigos', 30], ['5 amigos ou status/story', 50]];
  let tiraArq = null; // baixado antes do toque: o iPhone só abre o compartilhar logo depois do toque
  const prepararTira = () => { if (!tiraArq) fetch(TIRA).then((r) => r.blob()).then((b) => { tiraArq = new File([b], 'jornal-do-paul-natal.jpg', { type: 'image/jpeg' }); }).catch(() => {}); };
  const janelinha = (...filhos) => { const f = h('div', { class: 'nev-janela', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'nev-janela-in' }, ...filhos)); frame.append(f); const b = f.querySelector('button'); if (b) b.focus({ preventScroll: true }); return f; };
  const LEGENDA = 'Jornal Robôterista - Beaterista Play - @beaterista.play';
  const TEXTO = `${LEGENDA}\nO Natal tem ritmo! Joga comigo de graça: https://play.beaterista.com.br · @beaterista.play`;
  /** Abre a folha de compartilhar do celular com a imagem (de lá a pessoa escolhe Status ou um amigo). */
  async function enviarTira() {
    prepararTira();
    try {
      if (!tiraArq) { const r = await fetch(TIRA); tiraArq = new File([await r.blob()], 'jornal-do-paul-natal.jpg', { type: 'image/jpeg' }); }
      if (navigator.canShare && navigator.canShare({ files: [tiraArq] })) { await navigator.share({ files: [tiraArq], title: LEGENDA, text: TEXTO }); return true; }
    } catch (e) { if (e && e.name === 'AbortError') return true; }
    return false;
  }
  function mostrarTira() {
    prepararTira();
    const dica = h('p', { class: 'nev-tira-dica' }, 'No celular abre a lista de apps: escolha o WhatsApp e depois Status ou o seu amigo.');
    const semShare = () => { dica.textContent = 'Seu aparelho não abriu o compartilhar. Toque em SALVAR IMAGEM (ou segure o dedo na imagem) e envie pelo WhatsApp.'; };
    const j = janelinha(h('p', { class: 'nev-tira-leg' }, LEGENDA), img(TIRA, 'Jornal do Robôterista Paul, episódio Natal: O Natal tem ritmo', 'nev-tira-g'), dica,
      h('div', { class: 'nev-tira-bt' },
        botao('POSTAR NO STATUS', 'vermelho', async () => { if (!(await enviarTira())) semShare(); }),
        botao('ENVIAR PRA UM AMIGO', 'vermelho', async () => { if (!(await enviarTira())) semShare(); }),
        botao('SALVAR IMAGEM', 'amarelo', () => { const a = h('a', { href: TIRA, download: 'jornal-do-paul-natal.jpg' }); document.body.append(a); a.click(); a.remove(); }),
        botao('FECHAR', 'ghost', () => j.remove())));
  }
  async function compartilharTira() { if (!(await enviarTira())) mostrarTira(); }
  const cartaoBrinde = () => h('div', { class: 'nev-brinde' }, h('em', {}, 'compartilhe e ganhe estrelas'), h('button', { type: 'button', class: 'nev-tira', onclick: mostrarTira, 'aria-label': 'ver o jornalzinho inteiro' }, img(TIRA, 'Jornal do Robôterista Paul, episódio Natal')),
    h('p', { class: 'nev-amigo' }, 'Compartilhe com um amigo: ele também poderá jogar o evento de graça com você!'),
    h('ul', { class: 'nev-niveis' }, ...NIVEIS.map(([nome, v]) => h('li', {}, h('span', {}, nome), h('b', {}, `${v} ★`)))),
    botao('COMPARTILHAR', 'vermelho', compartilharTira),
    h('ol', { class: 'nev-passos-resg' }, h('li', {}, 'Envie o jornal para os seus amigos.'), h('li', {}, 'Vá em Stars › Resgatar › "compartilhei o evento" e envie apenas 1 print para mostrar que divulgou.'), h('li', {}, 'Se for aprovado, em até 12 horas você ganha o presente.'), h('li', {}, 'Toque no botão de atualizar (lá em cima) e confira o baú! ★')),
    h('p', { class: 'nev-nota' }, 'As estrelas não são acumulativas: vale só o maior nível que você alcançar.'));

  /* ---------- fim: chamada do Passe Anual (oferta de Natal) + convite ---------- */
  async function convidarAmigo() {
    const texto = `Joga comigo o Evento de Natal do Beaterista Play: é de graça! https://play.beaterista.com.br`;
    try { if (navigator.share) { await navigator.share({ title: 'Evento de Natal · Beaterista Play', text: texto }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(texto); toast('link copiado! cole na conversa com o seu amigo.'); } catch { toast(`copie e envie: ${SITE}`); }
  }
  function chamadaPasse() {
    const tem = jaTemPasse(); const oferta = emOferta(agora()); const pix = pixAtivo();
    const preco = brl(pix ? precoPixAgora(agora()) : precoCartaoAgora(agora()));
    const comprar = tem ? null : ligarCompra(h('a', { class: 'nev-btn vermelho nev-comprar', href: URL_CARTAO, target: '_blank', rel: 'noopener noreferrer', 'data-compra': pix ? 'escolha' : 'cartao' }, 'ADQUIRIR PASSE'), 'natal');
    return h('section', { class: 'nev-passe', 'aria-label': 'Passe Anual do Beaterista Play' },
      tem ? null : h('b', { class: 'nev-passe-t' }, oferta ? 'Já aproveitou o valor com desconto do Beaterista Play até dia 31?' : 'Conheça o Passe Anual do Beaterista Play'),
      tem ? null : h('p', { class: 'nev-passe-p' }, h('strong', {}, preco), pix ? ', pagamento único, acesso por ' : ' no cartão, acesso por ', h('strong', {}, 'UM ANO INTEIRO'), '!'),
      comprar, botao('Já sou do Beaterista Team e quero convidar um amigo', 'amarelo', convidarAmigo));
  }

  /* ---------- fim: Presente de Natal (cupom das apostilas) ---------- */
  const CUPOM = 'BEATERISTAPLAY';
  const URL_APOSTILAS = 'https://pay.hotmart.com/K108463375K?off=9rbfj1af&checkoutMode=10&coupon=BEATERISTAPLAY'; // checkout da Hotmart já com o cupom aplicado
  async function copiarCupom(b) {
    try { await navigator.clipboard.writeText(CUPOM); b.textContent = 'CUPOM COPIADO!'; aviso('Cupom copiado.'); tempo(() => { b.textContent = 'COPIAR CUPOM'; }, 2200); }
    catch { toast(`anote o cupom: ${CUPOM}`); }
  }
  function cartaoCupom() {
    const bt = botao('COPIAR CUPOM', 'vermelho', () => copiarCupom(bt));
    return h('section', { class: 'nev-cupom', 'aria-label': 'Presente de Natal: cupom de desconto nas apostilas' },
      img(`${A}avisos/presente-cupom.webp`, `Presente de Natal, presente do Beaterista Team. Cupom de desconto: ${CUPOM}. Insira seu cupom e adquira já, com brinde grátis e acesso imediato.`),
      h('p', {}, 'Cupom Beaterista Play: ', h('strong', {}, '20% de desconto'), ' nas 5 apostilas Robôterista Ensina!'),
      h('p', { class: 'nev-cupom-cod' }, 'Cupom: ', h('b', {}, CUPOM)), bt,
      h('a', { class: 'nev-btn amarelo', href: URL_APOSTILAS, target: '_blank', rel: 'noopener noreferrer' }, 'COMPRAR COM 20% DE DESCONTO'));
  }

  function cartaoMoldura() {
    MOLD.dar('natal');
    const usar = botao('USAR MOLDURA', 'vermelho', () => { MOLD.escolher('natal'); usar.textContent = 'MOLDURA ATIVADA'; });
    return h('section', { class: 'nev-moldura', 'aria-label': 'moldura de Natal' },
      h('b', {}, 'presente: moldura de Natal'), img('assets/aluno/molduras/natal.webp', 'moldura de Natal do Robôterista'),
      usar, h('a', { class: 'nev-btn amarelo', href: '#/perfil' }, 'VER MINHAS MOLDURAS'));
  }

  function conclusao() {
    const s = estadoAtual(); prepararTira();
    const lampadas = [[50, 8], [44, 37], [53, 35], [61, 34], [38, 50], [47, 54], [59, 56], [68, 55], [26, 71], [36, 72], [48, 70], [59, 67]];
    pagina('nev-noite nev-fim', flutuantes(), h('header', { class: 'nev-topo' }, logo()), h('div', { class: 'nev-cabeca' }, h('em', {}, 'evento de natal completo'), h('h1', {}, 'FELIZ NATAL!')),
      h('div', { class: 'nev-gigante' }, h('div', { class: 'nev-halo', 'aria-hidden': 'true' }), img(T.ARVORE.acesa, 'Árvore de Natal gigante acesa', 'nev-gig-arv'),
        ...lampadas.map(([x, y], i) => h('i', { class: 'nev-pisca', style: `left:${x}%;top:${y}%;animation-delay:${(i * 0.37) % 2}s`, 'aria-hidden': 'true' })),
        img(`${A}cena/paul-com-presente.webp`, 'Paul segurando um presente', 'nev-gig-paul')),
      h('p', { class: 'nev-aviso mensagem' }, T.MSG_FINAL), cartaoMoldura(), cartaoBrinde(), chamadaPasse(), cartaoAmizade(), cartaoCupom(), h('div', { class: 'nev-acoes' }, botao('VER ÁLBUM', 'amarelo', () => telaAlbum(conclusao)), botao('POSTAR MEU ÁLBUM', 'vermelho', () => compartilhar(estadoAtual()))), h('p', { class: 'nev-contagem' }, `${N.contagemAlbum(s)} FIGURINHAS CONQUISTADAS`));
    if (!reducedMotion()) sfx.conquista();
  }
  function entrada() {
    const s = estadoAtual(); const prox = N.proximaFase(s); const feito = N.concluido(s);
    pagina('nev-noite', h('header', { class: 'nev-topo' }, logo()), h('div', { class: 'nev-cabeca' }, h('em', {}, 'ho ho ho!'), h('h1', {}, 'EVENTO DE NATAL'), h('p', {}, '5 desafios • 4 figurinhas exclusivas')),
      cenario(img(`${A}cena/paul-fala.webp`, 'Paul vestido de Papai Noel acenando e girando uma baqueta: Ho ho ho! Hoje eu sou o Paul Paul Noel!', 'nev-paul-fala')),
      h('p', { class: 'nev-aviso mensagem' }, 'Aprenda música brincando e complete a coleção especial do Paul Noel!'),
      h('div', { class: 'nev-acoes' }, feito ? botao('VER CONCLUSÃO', 'vermelho', conclusao) : botao(N.fasesFeitas(s) ? 'CONTINUAR' : 'COMEÇAR', 'vermelho', () => jogar(prox)), botao('VER ÁLBUM', 'amarelo', () => telaAlbum(abrir))),
      N.fasesFeitas(s) ? h('ol', { class: 'nev-lista-fases' }, ...T.FASES.map((f) => h('li', { class: N.faseFeita(s, f.id) ? 'ok' : N.liberada(s, f.id) ? 'cur' : '' }, h('span', { 'aria-hidden': 'true' }, N.faseFeita(s, f.id) ? '✓' : N.liberada(s, f.id) ? '▶' : '·'), f.titulo, N.liberada(s, f.id) ? h('button', { type: 'button', class: 'nev-refaz', onclick: () => jogar(f.id), 'aria-label': `${N.faseFeita(s, f.id) ? 'jogar de novo' : 'jogar'}: ${f.titulo}` }, N.faseFeita(s, f.id) ? 'de novo' : 'jogar') : null))) : null,
      h('p', { class: 'nev-contagem' }, '4 FIGURINHAS PARA COLECIONAR'));
  }
  function abrir() {
    paraTicker(); const j = N.janela(agora());
    if (j === 'antes') return telaAntes();
    if (j === 'encerrado') return telaEncerrado();
    entrada();
  }

  if (parts[0] === 'album') { const j = N.janela(agora()); if (j === 'antes') telaAntes(); else telaAlbum(abrir); } else abrir();
  // se o horário de encerrar chegar com a tela aberta, volta pra tela de fim (as figurinhas já ganhas ficam)
  const fimId = setInterval(() => { if (vivo && N.janela(agora()) === 'encerrado' && !frame.classList.contains('nev-fechado')) { frame.classList.add('nev-fechado'); if (!frame.querySelector('.nev-album')) telaEncerrado(); } }, 30000);
  limpar.push(() => clearInterval(fimId));
  return () => { vivo = false; limpar.forEach((f) => { try { f(); } catch { /* ok */ } }); };
}
