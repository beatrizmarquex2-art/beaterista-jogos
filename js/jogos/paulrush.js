// Paul Rush: o Robôterista Paul corre em 3 pistas (2D com perspectiva), desvia de obstáculos, pega estrelas e escolhe a pista da resposta musical certa.
// Regras, perguntas, percurso e economia de estrelas/giros: paulrush-logic.js. Aqui: tela (canvas), toques/teclas, som e entrega das recompensas.
import { h } from '../util.js';
import { audio } from '../audio.js';
import { epiano } from '../synth.js';
import { getGame, setGame, sfx } from './base.js';
import * as L from './paulrush-logic.js';
import { figureMarkup, restMarkup, symbolMarkup } from '../kids/art.js';
import * as AC from '../acesso.js';
import { hoje } from '../figurinhas/mesa-logic.js';
import { trocarFaixa, musicaPausa, musicaVolta } from './musica.js';
import * as FX from './fx.js';

const ID = 'paulrush';
const IMG = 'assets/paul/colorido/';
const COR_PISTA = ['#3aa0ff', '#ff5d8f', '#ffc83a']; // azul, rosa, amarelo: cada pista tem a sua cor (a pergunta mostra qual é a certa pelo desenho, não pela cor)
const ALUNO = () => document.documentElement.classList.contains('aluno-on');
const semCodigo = () => ALUNO() && !AC.liberado();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const NOTAS_ESTRELA = [72, 74, 76, 77, 79, 81, 83, 84]; // dó ré mi fá sol lá si dó: cada estrela seguida sobe um degrau

/* ---------- imagens (Paul e figuras em SVG), carregadas uma vez ---------- */
const cache = new Map();
function imagem(chave, src) { if (cache.has(chave)) return cache.get(chave); const im = new Image(); im.decoding = 'async'; im.src = src; cache.set(chave, im); return im; }
const svgImg = (chave, markup, w, hh) => imagem(chave, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" `))}`);
const figImg = (id) => svgImg(`f:${id}`, figureMarkup(id), 220, 260);
const pausaImg = (id) => svgImg(`p:${id}`, restMarkup(id), 220, 260);
const simboloImg = (id) => svgImg(`s:${id}`, symbolMarkup(id), 220, 260);
const OBST_ARTES = ['barreira', 'caixas', 'caixasom', 'cones', 'portico', 'rampa', 'buraco', 'arco', 'grade', 'case', 'muro', 'pneus'];
const spr = (n) => imagem(`rush:${n}`, `assets/jogos/rush/${n}.webp`);
const paulImg = (pose) => imagem(`paul:${pose}`, `${IMG}paul-${pose}.webp`);
const pronta = (im) => im && im.complete && im.naturalWidth > 0;

export function mount(host, opcoes = {}) {
  const salvo = getGame(ID);
  let modo = salvo.modo === 'uma' ? 'uma' : 'vidas'; let velIni = L.pisoValido(salvo.velIni); let concluidas = Array.isArray(salvo.concluidas) ? salvo.concluidas.filter((n) => Number.isInteger(n)) : []; let recordes = salvo.recordes && typeof salvo.recordes === 'object' ? salvo.recordes : {};
  let gone = false; let raf = 0; let ultimoTs = 0; let tela = 'menu'; // menu | jogo | fim
  let S = null; let pausado = false; let bot = false; let acel = 1;
  const bea = () => !ALUNO();
  const liberadas = () => (bea() ? L.NFASES : L.abertas(concluidas));

  /* ---------- DOM ---------- */
  const root = h('div', { class: 'jg jg-rush jg-fluido-root' }); host.replaceChildren(root);
  const canvas = h('canvas', { class: 'rs-canvas', 'aria-label': 'corrida do Paul: arraste para os lados, para cima e para baixo', role: 'img' });
  const ctx = canvas.getContext('2d');
  const st = {}; const pill = (k, rot) => { const b = h('b', {}, '0'); st[k] = b; return h('div', { class: 'rs-pill', 'aria-label': rot }, h('small', {}, rot), b); };
  const ALCANCE_IMA = 7;
  const bTurbo = h('button', { type: 'button', class: 'rs-turbo rs-vel', 'aria-label': 'velocidade x1: toque para acelerar', onclick: () => ciclaVel() }, h('span', { 'aria-hidden': 'true' }, '⏩'), h('small', {}, 'x1')); // mostra a velocidade e, tocando, sobe o piso de meio em meio (x1 → … → x3 → volta ao automático); a escada normal continua subindo sozinha por cima
  const barra = h('i', { class: 'rs-barra-i' }); const bPausa = h('button', { type: 'button', class: 'rs-pausa', 'aria-label': 'pausar', onclick: () => alternaPausa() }, '❚❚');
  const hud = h('div', { class: 'rs-hud' }, bPausa, bTurbo, h('div', { class: 'rs-hud-mid' }, h('div', { class: 'rs-barra', role: 'progressbar', 'aria-label': 'progresso da fase' }, barra), h('div', { class: 'rs-pills' }, pill('pts', 'pontos'), pill('est', 'estrelas'), pill('combo', 'combo'), pill('vidas', 'vidas'))));
  const banner = h('div', { class: 'rs-banner', role: 'status', 'aria-live': 'polite' }); const poderes = h('div', { class: 'rs-poderes' }); const aviso = h('div', { class: 'rs-aviso', role: 'status', 'aria-live': 'polite' });
  const palco = h('div', { class: 'rs-palco' }, canvas, banner, poderes, aviso); const overlay = h('div', { class: 'rs-overlay' });
  root.append(hud, palco, overlay);

  /* ---------- tamanho ---------- */
  let W = 300; let H = 400; let dpr = 1;
  const ajusta = () => { const r = palco.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.max(200, Math.round(r.width)); H = Math.max(220, Math.round(r.height)); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (!S || pausado || tela !== 'jogo') desenha(); };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => ajusta()) : null; if (ro) ro.observe(palco); window.addEventListener('resize', ajusta);

  /* ---------- som ---------- */
  const toca = (midi, len = 0.28, v = 0.7) => { try { epiano(audio().currentTime + 0.01, [midi], len, v); } catch { /* sem áudio */ } };
  const somEstrela = () => FX.tocar('coletar') || toca(NOTAS_ESTRELA[Math.min(S.estSeguidas, NOTAS_ESTRELA.length - 1)], 0.22, 0.55);
  const somCerta = () => { if (FX.tocar('acerto')) return; toca(72, 0.2, 0.6); setTimeout(() => !gone && toca(76, 0.2, 0.6), 90); setTimeout(() => !gone && toca(79, 0.34, 0.6), 180); };
  const somErro = () => { if (FX.tocar('erro')) return; toca(46, 0.3, 0.7); setTimeout(() => !gone && toca(45, 0.4, 0.7), 110); };
  const somPoder = () => { if (FX.tocar('abrir')) return; toca(79, 0.15, 0.6); setTimeout(() => !gone && toca(84, 0.3, 0.6), 80); };
  const NOTA_PISTA = [72, 76, 79]; // dó, mi, sol: esquerda, meio, direita
  const somPista = (l) => FX.tocar('pista') || toca(NOTA_PISTA[l] || 76, 0.13, 0.5);
  const somPulo = () => { if (FX.tocar('pular')) return; toca(81, 0.1, 0.45); setTimeout(() => !gone && toca(88, 0.12, 0.4), 70); };
  const somSlide = () => { if (FX.tocar('agachar')) return; toca(64, 0.1, 0.5); setTimeout(() => !gone && toca(57, 0.14, 0.5), 70); };
  const somBateu = () => { if (FX.tocar('erro')) return; toca(46, 0.25, 0.6); };

  /* ---------- a partida ---------- */
  const limpaFx = () => { if (S && S.cont) { try { S.cont.cancelar(); } catch { /* ok */ } S.cont = null; } if (S && S.trans) { clearTimeout(S.trans); S.trans = 0; } palco.querySelectorAll('.bfx-fig').forEach((e) => e.remove()); };
  const liberar = () => { if (!S || gone || tela !== 'jogo') return; S.pronto = true; S.cont = null; trocarFaixa(`rush-${S.f.mundo.id}`); musicaVolta(); ultimoTs = 0; };
  function comecar(n, rapido, infinito) {
    mostraX(L.xComPiso(1, velIni)); limpaFx(); audio(); FX.carregar(); FX.preImagens(); const inf = !!infinito; let f; let eventos; let segs = null;
    if (inf) { const t0 = L.percursoTrecho(0, 0); const t1 = L.percursoTrecho(1, t0.fim); f = t0.f; eventos = [...t0.eventos, ...t1.eventos]; segs = [t0, t1]; } else { ({ fase: f, eventos } = L.percurso(n)); }
    S = { inf, segs, seg: 0, x: L.xComPiso(inf ? L.xDaMaratona(0) : L.xDaFase(f.n, 0), velIni), batidas: 0, f, ev: eventos, idx: 0, z: 0, lane: 1, laneX: 1, jumpT: 0, slideT: 0, y: 0, vidas: L.VIDAS[modo], score: 0, estCol: 0, estSeguidas: 0, combo: 0, comboMax: 0, certas: 0, erradas: 0, desvios: 0, escudo: 0, ima: 0, lenta: 0, dobro: 0, stun: 0, tempo: 0, flash: 0, flashCor: '#fff', tremer: 0, dica: null, fimMotivo: null, popups: [], entrada: 0, parts: [], poeira: 0, rastro: [], pronto: false, cont: null, trans: 0 };
    tela = 'jogo'; pausado = false; overlay.replaceChildren(); overlay.classList.remove('on'); hud.classList.add('on'); palco.classList.add('jogando'); atualizaHud(); atualizaBanner(); ajusta(); ultimoTs = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(quadro);
    S.cont = FX.contagem(palco, { aoLiberar: liberar, fator: rapido || (typeof window !== 'undefined' && window.__rushRapido) ? 0 : 1 }); // fator 0 só nos testes
  }
  const prog = () => { if (!S) return 0; if (S.inf) { const t = S.segs[S.seg]; return clamp((S.z - t.ini) / (t.fim - t.ini), 0, 1); } return clamp(S.z / S.f.dist, 0, 1); };
  /** Maratona: passou do fim do trecho -> entra no próximo (vira a fase seguinte; se mudou de mundo, troca a música e avisa) e deixa sempre 3 trechos montados à frente. */
  function avancaTrecho() {
    while (S.z >= S.segs[S.seg].fim) {
      const mundoAntes = S.f.mundo.id; S.seg++; const t = S.segs[S.seg]; S.f = t.f;
      while (S.segs.length < S.seg + 3) { const u = L.percursoTrecho(S.segs.length, S.segs[S.segs.length - 1].fim); S.segs.push(u); S.ev.push(...u.eventos); }
      if (t.f.mundo.id !== mundoAntes) { trocarFaixa(`rush-${t.f.mundo.id}`); FX.tocar('abrir'); FX.figura(palco, 'proxima-fase', { ms: 450, cls: 'bfx-grande' }); popup(t.f.mundo.nome, '#ffd23f'); }
    }
  }
  function popup(txt, cor) { S.popups.push({ t: 0, txt, cor: cor || '#fff' }); if (S.popups.length > 4) S.popups.shift(); }
  const mult = () => L.multCombo(S.combo);
  const avisaCombo = (antes) => { if (L.multCombo(S.combo) > L.multCombo(antes)) { FX.tocar('combo'); FX.figura(palco, 'combo', { ms: 800, texto: `x${mult()}` }); } };
  /** Texto da resposta certa pra dica "era: ..." depois de um erro (sem isso o jogo travava ao errar uma resposta). */
  const NOME_SIMBOLO = { formula: 'a fórmula de compasso', final: 'a barra final', acento: 'o acento' };
  const nomeFig = (id) => { const f = L.FIGS.find((x) => x.id === id); return f ? f.name : String(id); };
  const textoOpcao = (o) => (!o ? '' : o.k === 'fig' ? nomeFig(o.id) : o.k === 'pausa' ? `pausa de ${nomeFig(o.id)}` : o.k === 'simbolo' ? (NOME_SIMBOLO[o.id] || o.id) : o.k === 'txt' ? o.t : o.k === 'seq' ? o.ids.map(nomeFig).join(' + ') : '');
  const CONFETE = ['#ff5d8f', '#3aa0ff', '#ffd23f', '#5dff9a', '#c8a2ff', '#ff9a3b'];
  function burst(n, cor, o = {}) {
    const g = geo(); const x0 = px(S.laneX, 1, g); const y0 = g.base - Math.min(H * 0.3, g.ls * 1.05) * (o.alto == null ? 0.5 : o.alto);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283; const v = (o.vel || 160) * (0.4 + Math.random() * 0.9); S.parts.push({ x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.sobe || 60), life: 0.7 + Math.random() * 0.5, max: 1.2, cor: o.misto ? CONFETE[i % CONFETE.length] : cor, r: (o.r || 3) * (0.6 + Math.random() * 0.9), forma: o.misto ? 'q' : 'c' }); }
    if (S.parts.length > 260) S.parts.splice(0, S.parts.length - 260);
  }
  function pontua(base) { const g = L.ganha(base, S.combo, S.dobro > 0); S.score += g; return g; }
  function bateu() {
    if (S.escudo > 0) { S.escudo = 0; S.flash = 0.5; S.flashCor = '#6ee7ff'; popup('escudo!', '#6ee7ff'); burst(18, '#6ee7ff'); somPoder(); return; }
    S.vidas--; S.batidas++; S.combo = 0; S.estSeguidas = 0; S.stun = 0.9; S.tremer = 0.4; S.flash = 0.4; S.flashCor = '#ff3b3b'; somBateu(); popup('ai!', '#ff6b6b'); burst(16, '#ff6b6b', { vel: 220 });
    if (S.vidas <= 0) acabar('bateu');
  }
  function pegaEstrela(e) { e.pega = true; S.estCol = Math.min(L.ESTRELAS_PERCURSO, S.estCol + 1); S.estSeguidas++; pontua(L.PONTOS.estrela); somEstrela(); popup('+★', '#ffd23f'); burst(10, '#ffd23f', { vel: 130, r: 2.6 }); }
  function pegaPoder(e) { e.pega = true; S[e.poder] = L.DURACAO_PODER[e.poder]; somPoder(); popup(L.NOME_PODER[e.poder], '#c8a2ff'); burst(16, COR_PODER[e.poder]); }
  /** ÍMÃ de verdade: com o ímã ligado, as estrelas e os poderes que estão a até 7 m à frente (em QUALQUER pista) voam pro Paul e são pegos na hora. */
  function puxaComIma() {
    if (!(S.ima > 0)) return; for (let i = S.idx; i < S.ev.length; i++) { const e = S.ev[i]; const d = e.d - S.z; if (d > ALCANCE_IMA) break; if (!e.pega && (e.k === 'star' || e.k === 'pu')) { if (e.k === 'star') pegaEstrela(e); else pegaPoder(e); } }
  }
  function resolve(e) {
    const l = Math.round(S.laneX);
    if (e.k === 'obst') {
      const t = e.lanes[l]; if (!t) return;
      if (t === 'baixo' && S.y > 0.3) { S.desvios++; return; }
      if (t === 'alto' && S.slideT > 0) { S.desvios++; return; }
      bateu();
    } else if (e.k === 'star') {
      if (e.pega) return; if (S.ima > 0 || l === e.pista) pegaEstrela(e); else S.estSeguidas = 0;
    } else if (e.k === 'pu') {
      if (e.pega) return; if (l === e.pista || S.ima > 0) pegaPoder(e);
    } else if (e.k === 'esp') {
      if (l !== e.pista) return; e.pega = true; const info = L.ESPECIAIS[e.tipo];
      if (e.tipo === 'rampa') { S.jumpT = 1.05; S.jumpDur = 1.05; S.altoEsc = 1.55; S.slideT = 0; pontua(info.pontos); somPulo(); popup(`rampa! +${info.pontos}`, '#ffd23f'); burst(14, '#ffd23f', { vel: 200 }); }
      else if (e.tipo === 'arco') { pontua(info.pontos); const b = ['estrela', 'combo', 'turbo'][Math.floor(Math.random() * 3)]; if (b === 'estrela') { S.estCol = Math.min(L.ESTRELAS_PERCURSO, S.estCol + 1); popup('arco: +★', '#6ee7ff'); } else if (b === 'combo') { const ca = S.combo; S.combo += 2; S.comboMax = Math.max(S.comboMax, S.combo); popup('arco: combo +2', '#6ee7ff'); avisaCombo(ca); } else { S.dobro = 6; popup('arco: turbo de pontos', '#6ee7ff'); } popup(`+${info.pontos}`, '#6ee7ff'); somPoder(); burst(22, '#6ee7ff', { vel: 220 }); }
      else { pontua(info.pontos); const pw = L.PODERES[Math.floor(Math.random() * 4)]; S[pw] = L.DURACAO_PODER[pw]; popup(`case bônus +${info.pontos}`, '#ffd23f'); popup(L.NOME_PODER[pw], '#c8a2ff'); somPoder(); burst(22, '#ffd23f', { vel: 220, misto: true }); }
    } else if (e.k === 'gate') {
      if (l === e.q.certa) { const comboAntes = S.combo; S.certas++; S.combo++; S.comboMax = Math.max(S.comboMax, S.combo); const g = pontua(L.PONTOS.certa); S.flash = 0.45; S.flashCor = '#5dff9a'; somCerta(); FX.reacao(palco, true); avisaCombo(comboAntes); burst(34, '#fff', { misto: true, vel: 260, r: 3.4, sobe: 140 }); popup(`+${g}`, '#5dff9a'); }
      else { S.erradas++; S.combo = 0; S.score = Math.max(0, S.score + L.PONTOS.erro); S.flash = 0.35; S.flashCor = '#ff3b3b'; somErro(); S.perguntaErrada = e.q.texto; S.certaTxt = textoOpcao(e.q.opts[e.q.certa]); S.gateFeito = e; atualizaBanner(); acabar('errou'); return; } // 1 erro de pergunta e a corrida termina (pedido da Bea, dez/2026)
      S.gateFeito = e; atualizaBanner();
    }
  }
  function atualiza(dt) {
    const f = S.f; S.tempo += dt; if (!S.pronto) { atualizaHud(); return; } S.entrada = Math.min(1, S.entrada + dt / 1.4);
    ['ima', 'lenta', 'dobro', 'escudo', 'stun', 'flash', 'tremer'].forEach((k) => { if (S[k] > 0) S[k] = Math.max(0, S[k] - dt); });
    if (S.dica) { S.dica.t -= dt; if (S.dica.t <= 0) S.dica = null; }
    S.popups.forEach((p) => { p.t += dt; }); S.popups = S.popups.filter((p) => p.t < 1.2);
    S.parts.forEach((q) => { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; q.life -= dt; }); S.parts = S.parts.filter((q) => q.life > 0);
    S.poeira += dt; if (S.poeira > 0.045 && S.jumpT <= 0 && S.entrada > 0.2) { S.poeira = 0; const g0 = geo(); S.parts.push({ x: px(S.laneX, 1, g0) + (Math.random() - 0.5) * 16, y: g0.base + 2, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 40, life: 0.35, max: 0.35, cor: 'rgba(255,255,255,.5)', r: 2.5 + Math.random() * 2, forma: 'c' }); }
    S.rastro.unshift({ x: S.laneX, y: S.y }); if (S.rastro.length > 5) S.rastro.pop();
    if (bot) robo();
    const xNovo = L.xComPiso(S.inf ? L.xDaMaratona(S.seg + prog()) : L.xDaFase(f.n, prog()), velIni);
    if (xNovo !== S.x) { const subiu = xNovo > S.x; S.x = xNovo; mostraX(xNovo); if (subiu) { popup(`${L.rotuloX(xNovo)}: mais rápido!`, '#ff9a3b'); FX.tocar('abrir'); S.flash = 0.25; S.flashCor = '#ff9a3b'; } }
    const vel = L.velocidade(S.x) * (S.lenta > 0 ? 0.6 : 1) * (S.stun > 0 ? 0.55 : 1) * (0.55 + 0.45 * S.entrada);
    S.z += vel * dt; S.score += vel * dt * 0.4 * L.PONTOS.porMetro * 0.25;
    S.laneX += (S.lane - S.laneX) * Math.min(1, dt * 14);
    if (S.jumpT > 0) { S.jumpT = Math.max(0, S.jumpT - dt); S.y = Math.sin(Math.PI * (1 - S.jumpT / (S.jumpDur || 0.75))); } else { S.y = 0; S.jumpDur = 0.75; S.altoEsc = 1; }
    if (S.slideT > 0) S.slideT = Math.max(0, S.slideT - dt);
    puxaComIma();
    while (S.idx < S.ev.length && S.ev[S.idx].d <= S.z) { resolve(S.ev[S.idx]); S.idx++; if (tela !== 'jogo') return; }
    if (S.inf) avancaTrecho(); else if (S.z >= f.dist) acabar('completo');
    atualizaHud();
  }
  /* piloto automático (só pros testes: `host.__rush.bot(true)`): escolhe a pista certa, pula e desliza */
  function robo() {
    const prox = S.ev.slice(S.idx, S.idx + 6).filter((e) => e.d - S.z < 16 && e.d - S.z > 0.2); if (!prox.length) return;
    const e = prox[0];
    if (e.k === 'gate') { S.lane = e.q.certa; return; }
    if (e.k === 'obst') {
      const ok = [0, 1, 2].filter((p) => !e.lanes[p] || e.lanes[p] !== 'bloco'); const cur = e.lanes[S.lane];
      if (cur === 'bloco') S.lane = ok[0]; else if (cur === 'baixo' && e.d - S.z < 5 && S.jumpT <= 0) pula(); else if (cur === 'alto' && e.d - S.z < 5 && S.slideT <= 0) abaixa();
    } else if (e.k === 'star' || e.k === 'pu' || e.k === 'esp') S.lane = e.pista;
  }
  const pula = () => { if (!S || !S.pronto || tela !== 'jogo' || pausado) return; if (S.jumpT <= 0 && S.slideT <= 0.35) { S.jumpT = 0.75; S.slideT = 0; somPulo(); } };
  const abaixa = () => { if (!S || !S.pronto || tela !== 'jogo' || pausado) return; if (S.slideT <= 0.2) somSlide(); S.slideT = 0.65; if (S.jumpT > 0) S.jumpT = Math.min(S.jumpT, 0.15); };
  const move = (d) => { if (!S || !S.pronto || tela !== 'jogo' || pausado) return; const antes = S.lane; S.lane = clamp(S.lane + d, 0, 2); if (S.lane !== antes) somPista(S.lane); };

  /* ---------- fim ---------- */
  async function acabar(motivo) {
    if (tela !== 'jogo') return; tela = 'fim'; S.fimMotivo = motivo; musicaPausa(); cancelAnimationFrame(raf); raf = 0; palco.classList.remove('jogando');
    const completo = motivo === 'completo'; const p = S.inf ? (S.z >= L.MARATONA.metrosGiro ? 1 : 0) : completo ? 1 : prog(); // maratona: o giro vale a partir de 600 m
    const e = S.inf ? { coletadas: S.estCol, progresso: 0, total: L.estrelasMaratona(S.score) } : L.estrelasDaPartida(S.estCol, p, completo); S.est = e;
    if (completo && !concluidas.includes(S.f.n)) concluidas = [...concluidas, S.f.n];
    const rec = Math.round(S.score); const chaveRec = S.inf ? 'inf' : S.f.n; const anterior = recordes[chaveRec] || 0; if (rec > anterior) { recordes = { ...recordes, [chaveRec]: rec }; S.novoRecorde = anterior > 0; } // recorde só se já existia uma pontuação anterior (não inventa recorde na 1ª vez)
    limpaFx(); if (!FX.tocar(completo ? 'vitoria' : 'fim_tempo')) { if (completo) somCerta(); else somErro(); } // sem o `sfx` genérico: ele faz o Paul da tela reagir em cima dos botões
    setGame(ID, { modo, concluidas, recordes, ultima: S.f.n });
    try { window.dispatchEvent(new Event('bt-rank-sujo')); } catch { /* sem ranking */ }
    mostraFim(p, true); // já mostra o placar; estrelas e giro chegam logo depois
    S.pago = await entregaEstrelas(e.total); S.giro = await entregaGiro(p); if (!gone && tela === 'fim') mostraFim(p, false);
  }
  async function entregaEstrelas(total) {
    if (!total) return { ganhou: 0, motivo: 'zero' }; if (semCodigo()) return { ganhou: 0, motivo: 'codigo' };
    try { const M = await import('../figurinhas/mesa.js'); const g = await M.vitoria(ID, total); return { ganhou: g, motivo: g >= total ? 'ok' : g > 0 ? 'parcial' : 'limite' }; } catch { return { ganhou: 0, motivo: 'erro' }; }
  }
  async function entregaGiro(p) {
    const r = S && !S.inf && S.fimMotivo === 'completo' ? L.giroFinal(concluidas) : { ganha: false, motivo: 'semana' }; // giro épico só ao terminar TODOS os mundos
    if (!r.ganha) return { ganha: false, motivo: r.motivo };
    if (semCodigo()) return { ganha: false, motivo: 'codigo' };
    try { const R = await import('../figurinhas/rewards.js'); const n = await R.grantPacks([r.id]); if (!n) return { ganha: false, motivo: 'ja' }; festaFinal(); return { ganha: true }; } catch { return { ganha: false, motivo: 'erro' }; }
  }
  /** A festona: só quando acaba o último mundo e o giro épico (exclusiva) chega no baú. */
  function festaFinal() { setTimeout(() => import('../conquista.js').then((C) => C.festaCaminho({ jogo: 'Paul Rush', caminho: 'todos os mundos', chave: 'paulrush', pose: 'baquetas-pra-cima', premio: { titulo: '🎁 giro épico!', texto: 'um giro com figurinha exclusiva chegou no seu baú, em Stars.' } })).catch(() => {}), 900); }
  const linhaGiro = (g) => (!g ? 'conferindo o giro…' : g.ganha ? 'você terminou todos os mundos: 1 giro épico com figurinha exclusiva no baú!' : { limite: '', progresso: '', semana: 'giro épico: termine todos os mundos · ou 7 dias seguidos de check-in', codigo: 'o giro vale com código de aluno', ja: 'giro já entregue', erro: 'não deu pra entregar o giro agora' }[g.motivo] || '');
  const linhaEstrelas = (e, pago) => { const base = S && S.inf ? `pela pontuação · máx. ${L.MARATONA.estrelasMax} ★ por maratona` : `${e.coletadas} na pista + ${e.progresso} de progresso${e.bonus ? ` + ${e.bonus} por passar a fase` : ''}`; if (!pago) return `${e.total} ★ (${base}) · conferindo…`; if (pago.motivo === 'codigo') return `${e.total} ★ (${base}) · valem com código de aluno`; if (pago.motivo === 'limite') return `${e.total} ★ (${base}) · o limite de ${L.LIMITE_ESTRELAS_DIA} ★ de hoje já foi: segue jogando, sem ★ novas até amanhã`; if (pago.motivo === 'parcial') return `${pago.ganhou} de ${e.total} ★ valeram (limite diário perto)`; return `${e.total} ★ (${base})`; };
  /** Próxima fase: transição curta (450 ms) com a figura; a pontuação não muda. */
  const transicao = (n2) => { if (!S) { comecar(n2); return; } FX.tocar('abrir'); FX.figura(palco, 'proxima-fase', { ms: 450, cls: 'bfx-grande' }); if (S.trans) clearTimeout(S.trans); S.trans = setTimeout(() => { if (!gone) comecar(n2); }, 450); };
  function mostraFimInf(parcial) {
    const fig = (nome, cls, alt) => h('img', { class: `rs-sticker ${cls}`, src: FX.srcImg(nome), alt: alt || '', draggable: 'false' });
    const longe = S.score >= 5000; const dist = Math.round(S.z); const mundo = S.f.mundo.nome;
    const cabeca = h('div', { class: 'rs-duo' }, longe ? fig('vitoria', 'rs-vitoria', 'que corrida!') : fig('paul-incentivo', '', 'Paul incentivando'), S.novoRecorde ? fig('recorde', 'rs-recorde', 'novo recorde') : (longe ? null : fig('billie-joinha', '', 'Billie com joinha')));
    overlay.replaceChildren(h('div', { class: `rs-card ${longe ? 'rs-venceu' : 'rs-perdeu'}` }, cabeca,
      h('h2', {}, longe ? 'Que maratona!' : 'Fim da maratona!'), h('p', { class: 'rs-sub' }, `∞ você foi até ${dist} m · ${mundo}${S.novoRecorde ? ' · novo recorde!' : ''}`), motivoFim(),
      h('div', { class: 'rs-res' }, res('pontuação', Math.round(S.score)), res('distância (m)', dist), res('combo máximo', S.comboMax), res('fases percorridas', S.seg + 1)),
      h('p', { class: 'rs-lin', 'data-k': 'estrelas' }, linhaEstrelas(S.est, parcial ? null : S.pago)), h('p', { class: 'rs-lin rs-giro', 'data-k': 'giro' }, linhaGiro(parcial ? null : S.giro)),
      h('div', { class: 'rs-acoes' }, h('button', { type: 'button', class: 'rs-b rs-main', onclick: () => comecar(1, false, true) }, 'Tentar novamente'), h('button', { type: 'button', class: 'rs-b', onclick: () => menu() }, 'fases'), h('button', { type: 'button', class: 'rs-b rs-sair', onclick: () => sair() }, 'Voltar aos jogos'))));
    overlay.classList.add('on'); hud.classList.remove('on');
  }
  function mostraFim(p, parcial) {
    if (S.inf) { mostraFimInf(parcial); return; }
    const completo = S.fimMotivo === 'completo'; const n = S.f.n; const proxima = completo && n < L.NFASES && (bea() || L.abertas(concluidas) > n);
    const fig = (nome, cls, alt) => h('img', { class: `rs-sticker ${cls}`, src: FX.srcImg(nome), alt: alt || '', draggable: 'false' });
    const cabeca = completo ? h('div', { class: 'rs-duo' }, fig('vitoria', 'rs-vitoria', 'vitória'), S.novoRecorde ? fig('recorde', 'rs-recorde', 'novo recorde') : null) : h('div', { class: 'rs-duo' }, fig('paul-incentivo', '', 'Paul incentivando'), fig('billie-joinha', '', 'Billie com joinha'));
    overlay.replaceChildren(h('div', { class: `rs-card ${completo ? 'rs-venceu' : 'rs-perdeu'}` }, cabeca,
      h('h2', {}, completo ? 'fase completa!' : 'Opa! Não foi dessa vez...'),
      h('p', { class: 'rs-sub' }, completo ? `${L.mundoDe(n).nome} · fase ${n}${S.novoRecorde ? ' · novo recorde!' : ''}` : 'Sem problema! Faz parte do aprendizado. Vamos tentar de novo?'), motivoFim(),
      h('div', { class: 'rs-res' }, res('pontuação', Math.round(S.score)), res('estrelas coletadas', S.estCol), res('combo máximo', S.comboMax), res('progresso', `${Math.round(p * 100)}%`)),
      h('p', { class: 'rs-lin', 'data-k': 'estrelas' }, linhaEstrelas(S.est, parcial ? null : S.pago)), h('p', { class: 'rs-lin rs-giro', 'data-k': 'giro' }, linhaGiro(parcial ? null : S.giro)),
      h('div', { class: 'rs-acoes' }, h('button', { type: 'button', class: 'rs-b rs-main', onclick: () => comecar(n) }, completo ? 'recomeçar' : 'Tentar novamente'), proxima ? h('button', { type: 'button', class: 'rs-b', onclick: () => transicao(n + 1) }, 'próxima fase') : null, h('button', { type: 'button', class: 'rs-b', onclick: () => menu() }, 'fases'), h('button', { type: 'button', class: 'rs-b rs-sair', onclick: () => sair() }, completo ? 'sair' : 'Voltar aos jogos'))));
    overlay.classList.add('on'); hud.classList.remove('on');
    if (completo && parcial) { const cf = h('div', { class: 'rs-confete', 'aria-hidden': 'true' }); for (let i = 0; i < 28; i++) cf.append(h('i', { style: `left:${Math.round(Math.random() * 100)}%;background:${CONFETE[i % CONFETE.length]};animation-delay:${(Math.random() * 0.8).toFixed(2)}s;animation-duration:${(1.6 + Math.random() * 1.4).toFixed(2)}s` })); overlay.append(cf); }
  }
  const res = (rot, v) => h('div', { class: 'rs-r' }, h('b', {}, String(v)), h('small', {}, rot));
  /** Por que acabou (didático: a criança vê o que aconteceu e o que fazer na próxima). */
  const motivoFim = () => {
    if (!S || S.fimMotivo === 'completo') return null;
    if (S.fimMotivo === 'errou') return h('div', { class: 'rs-motivo rs-m-errou', 'data-k': 'motivo' }, h('b', {}, '✖ errou a pergunta'), h('span', {}, S.perguntaErrada || ''), h('span', {}, `a pista certa tinha: ${S.certaTxt || ''}`));
    const n = S.batidas || 0; return h('div', { class: 'rs-motivo rs-m-bateu', 'data-k': 'motivo' }, h('b', {}, '💥 acabaram as vidas'), h('span', {}, modo === 'uma' ? 'bateu num obstáculo (no modo 1 vida, 1 batida acaba)' : `bateu ${n} ${n === 1 ? 'vez' : 'vezes'} nos obstáculos: pule, agache ou troque de pista antes de chegar`));
  };

  /* ---------- COMO JOGAR (explica antes de correr: o que pula, o que dá dano, o que é ímã…) ---------- */
  const OBST_GUIA = {
    pular: { rot: 'pule', dica: 'deslize pra cima · ↑', itens: [['barreira', 'barreira'], ['caixas', 'caixas'], ['grade', 'grade'], ['buraco', 'buraco'], ['pneus', 'pneus']] },
    desviar: { rot: 'desvie', dica: 'troque de pista · ← →', itens: [['caixasom', 'caixa de som'], ['cones', 'cones'], ['muro', 'muro']] },
    agachar: { rot: 'agache', dica: 'deslize pra baixo · ↓', itens: [['portico', 'pórtico']] },
  };
  const BONUS_GUIA = [['rampa', 'rampa', `salto longo · +${L.ESPECIAIS.rampa.pontos}`], ['arco', 'arco musical', `+${L.ESPECIAIS.arco.pontos} e uma surpresa`], ['case', 'case bônus', `+${L.ESPECIAIS.bonus.pontos} e um poder`]];
  const PODERES_GUIA = [['ima', 'ÍMÃ', `ímã · ${L.DURACAO_PODER.ima} s`, 'puxa as estrelas e os poderes de qualquer pista'], ['escudo', 'ESC', `escudo · ${L.DURACAO_PODER.escudo} s`, 'aguenta 1 batida sem perder vida'], ['lenta', 'LENTA', `câmera lenta · ${L.DURACAO_PODER.lenta} s`, 'o jogo desacelera pra você respirar'], ['dobro', 'x2', `pontos em dobro · ${L.DURACAO_PODER.dobro} s`, 'tudo que você ganha vale o dobro']];
  const arteGuia = (nome, rot, cls = '') => h('figure', { class: `rs-g-item ${cls}` }, h('span', { class: 'rs-g-img' }, h('img', { src: `assets/jogos/rush/obst-${nome}.webp`, alt: '', draggable: 'false', loading: 'eager' })), h('figcaption', {}, rot));
  function guia(aoComecar) {
    const vidas = L.VIDAS[modo]; const oculto = !!getGame(ID).guiaOculto;
    const grupo = (k, cls) => { const g = OBST_GUIA[k]; return h('section', { class: `rs-g-grupo ${cls}` }, h('header', {}, h('b', {}, g.rot), h('small', {}, g.dica)), h('div', { class: 'rs-g-itens' }, g.itens.map(([a, r]) => arteGuia(a, r))), k === 'desviar' ? h('p', { class: 'rs-g-aviso' }, 'não dá pra pular esses!') : null); };
    const fechar = h('button', { type: 'button', class: 'rs-b rs-main rs-g-bora', onclick: () => { overlay.replaceChildren(); overlay.classList.remove('on'); if (aoComecar) aoComecar(); else menu(); } }, aoComecar ? 'bora correr!' : 'entendi!');
    const naoMostrar = aoComecar ? h('button', { type: 'button', class: 'rs-g-chip', role: 'switch', 'aria-checked': String(oculto), onclick: (e) => { const on = e.currentTarget.getAttribute('aria-checked') !== 'true'; e.currentTarget.setAttribute('aria-checked', String(on)); setGame(ID, { guiaOculto: on }); } }, 'não mostrar mais') : null;
    overlay.replaceChildren(h('div', { class: 'rs-card rs-guia', role: 'dialog', 'aria-label': 'como jogar o Paul Rush' },
      h('h2', {}, 'como jogar'), h('p', { class: 'rs-sub' }, 'leia rapidinho: dá pra ganhar muito mais ponto sabendo isso'),
      h('div', { class: 'rs-g-regras' },
        h('div', { class: 'rs-g-regra rs-g-r1' }, h('i', { 'aria-hidden': 'true' }, '🎯'), h('b', {}, 'errou a pergunta = acabou'), h('span', {}, 'escolha a pista da resposta certa. só 1 erro e a corrida termina')),
        h('div', { class: 'rs-g-regra rs-g-r2' }, h('i', { 'aria-hidden': 'true' }, '💥'), h('b', {}, vidas === 1 ? 'bateu 1 vez = acabou' : `bateu ${vidas} vezes = acabou`), h('span', {}, vidas === 1 ? 'modo 1 vida: qualquer batida em obstáculo termina' : 'cada batida em obstáculo é dano e tira 1 vida'))),
      h('h3', { class: 'rs-g-t rs-g-t-dano' }, 'obstáculos = dano (perde 1 vida)'),
      grupo('pular', 'rs-g-azul'), grupo('desviar', 'rs-g-rosa'), grupo('agachar', 'rs-g-ambar'),
      h('h3', { class: 'rs-g-t rs-g-t-bom' }, 'bônus: pode pegar, não machuca'),
      h('div', { class: 'rs-g-lista' }, BONUS_GUIA.map(([a, r, t]) => h('div', { class: 'rs-g-linha' }, arteGuia(a, '', 'rs-g-mini'), h('p', {}, h('b', {}, r), h('span', {}, t))))),
      h('div', { class: 'rs-g-linha' }, h('span', { class: 'rs-g-estrela', 'aria-hidden': 'true' }, '★'), h('p', {}, h('b', {}, 'estrelas'), h('span', {}, 'valem ponto e viram ★ de prêmio no fim'))),
      h('h3', { class: 'rs-g-t rs-g-t-bom' }, 'poderes (bolinhas coloridas)'),
      h('div', { class: 'rs-g-lista' }, PODERES_GUIA.map(([k, sig, nome, txt]) => h('div', { class: 'rs-g-linha' }, h('span', { class: `rs-g-poder rs-gp-${k}`, 'aria-hidden': 'true' }, sig), h('p', {}, h('b', {}, nome), h('span', {}, txt))))),
      h('h3', { class: 'rs-g-t' }, 'velocidade'),
      h('p', { class: 'rs-g-vel' }, `vai acelerando sozinho, de meio em meio (ou comece mais rápido escolhendo a velocidade inicial no menu): x1 → x1,5 → x2 … nas fases chega a x${L.X_MAX_FASES} só no final · na maratona sobe até x${L.X_MAX_MARATONA}`),
      h('div', { class: 'rs-g-fim' }, naoMostrar, fechar)));
    overlay.classList.add('on'); overlay.scrollTop = 0; ajusta();
  }
  /** Entrada pelo menu: mostra o "como jogar" (a menos que a pessoa tenha pedido pra não mostrar) e depois corre. */
  function iniciar(n, infinito) { const go = () => comecar(n, false, !!infinito); if (getGame(ID).guiaOculto || window.__rushRapido) go(); else guia(go); }

  /* ---------- menu ---------- */
  function menu() {
    limpaFx(); trocarFaixa('rush-cidade'); musicaVolta(); tela = 'menu'; S = null; cancelAnimationFrame(raf); raf = 0; palco.classList.remove('jogando'); hud.classList.remove('on'); banner.textContent = ''; banner.classList.remove('on'); poderes.replaceChildren(); aviso.classList.remove('on');
    const lib = liberadas(); const rec = recordes; const alvo = Math.min(L.NFASES, Math.max(1, lib)); const nEst = concluidas.length;
    const mundos = L.MUNDOS.map((m, w) => h('section', { class: `rs-mundo rs-m-${m.id}`, style: `--a:${m.ceu[0]};--b:${m.ceu[1]}` }, h('div', { class: 'rs-mundo-topo' }, h('span', { class: 'rs-mundo-n' }, String(w + 1)), h('div', {}, h('h3', {}, m.nome), h('small', {}, m.tema))),
      h('div', { class: 'rs-fases' }, [1, 2, 3].map((k) => { const n = w * 3 + k; const aberta = n <= lib; return h('button', { type: 'button', class: `rs-fase${concluidas.includes(n) ? ' ok' : ''}${aberta ? '' : ' trav'}${n === alvo ? ' alvo' : ''}`, disabled: !aberta, 'aria-label': `fase ${n}${aberta ? '' : ' (trancada)'}`, 'data-fase': n, onclick: () => iniciar(n) }, h('b', {}, String(n)), h('small', {}, concluidas.includes(n) ? `✓ ${rec[n] || ''}` : aberta ? 'jogar' : '🔒')); }))));
    overlay.replaceChildren(h('div', { class: 'rs-card rs-menu' },
      h('div', { class: 'rs-heroi' }, h('img', { class: 'rs-paul', src: `${IMG}paul-celular.webp`, alt: '' }), h('div', { class: 'rs-heroi-t' }, h('h2', {}, 'Paul Rush'), h('p', { class: 'rs-sub' }, 'corra, desvie e escolha a pista da resposta musical certa'))),
      h('button', { type: 'button', class: 'rs-jogar', 'aria-label': `jogar fase ${alvo}`, onclick: () => iniciar(alvo) }, h('span', {}, nEst ? 'continuar' : 'jogar'), h('small', {}, `fase ${alvo} · ${L.mundoDe(alvo).nome}`)),
      h('button', { type: 'button', class: 'rs-inf', 'aria-label': 'maratona infinita', onclick: () => iniciar(1, true) }, h('span', {}, '∞ maratona'), h('small', {}, recordes.inf ? `sem parar · seu recorde: ${recordes.inf} pontos` : 'sem parar: as fases emendadas, cada vez mais rápido')),
      h('div', { class: 'jg-seg sm rs-modo', role: 'radiogroup', 'aria-label': 'modo' }, [['vidas', '3 vidas'], ['uma', '1 vida']].map(([k, t]) => h('button', { type: 'button', role: 'radio', class: k === modo ? 'on' : '', 'aria-checked': String(k === modo), onclick: () => { modo = k; setGame(ID, { modo }); menu(); } }, t))),
      h('p', { class: 'rs-vel-t' }, 'velocidade inicial'),
      h('div', { class: 'jg-seg sm rs-velini', role: 'radiogroup', 'aria-label': 'velocidade inicial' }, L.PISOS_X.map((v) => h('button', { type: 'button', role: 'radio', class: v === velIni ? 'on' : '', 'aria-checked': String(v === velIni), onclick: () => { velIni = v; setGame(ID, { velIni }); menu(); } }, L.rotuloX(v)))),
      h('p', { class: 'rs-dica rs-vel-d' }, velIni > 1 ? `começa em ${L.rotuloX(velIni)} e só acelera de novo quando o jogo chegaria além disso sozinho` : 'começa devagar e vai acelerando sozinho'),
      h('div', { class: 'jg-seg sm rs-ajuda' }, h('button', { type: 'button', class: 'rs-ajuda-b', 'aria-label': 'como jogar', onclick: () => guia(null) }, '? como jogar')),
      h('div', { class: 'rs-mundos' }, mundos),
      h('p', { class: 'rs-dica' }, 'celular: arraste pro lado (pistas), pra cima (pular) e pra baixo (abaixar) · computador: setas · errou 1 pergunta = acabou · 3 batidas = acabou'),
      h('p', { class: 'rs-dica' }, `fases: até ${L.ESTRELAS_MAX_PARTIDA} ★ por partida + ${L.ESTRELAS_BONUS_FASE} ★ ao passar a fase · maratona: até ${L.MARATONA.estrelasMax} ★ (pela pontuação) · ${L.LIMITE_ESTRELAS_DIA} ★ por dia · giro épico ao terminar todos os mundos`)));
    overlay.classList.add('on'); ajusta();
  }

  /** VELOCIDADE: sobe sozinha de meio em meio (x1 → x3 nas fases, x4 na maratona); o botão do HUD só mostra o valor. */
  function mostraX(x) { const txt = L.rotuloX(x); bTurbo.classList.toggle('on', x > 1); bTurbo.setAttribute('aria-label', `velocidade ${txt}: toque para acelerar`); bTurbo.lastChild.textContent = txt; }
  /** Toque no ⏩ durante a corrida: piso x1 → x1,5 → x2 → x2,5 → x3 → x1. Vale na hora e fica salvo pra próxima partida; a velocidade nunca fica abaixo da escada normal. */
  function ciclaVel() {
    const i = L.PISOS_X.indexOf(velIni); velIni = L.PISOS_X[(i + 1) % L.PISOS_X.length]; setGame(ID, { velIni });
    if (S && tela === 'jogo') { popup(velIni > 1 ? `velocidade mínima ${L.rotuloX(velIni)}` : 'velocidade automática', '#ff9a3b'); FX.tocar('abrir'); }
    else mostraX(L.xComPiso(S ? S.x : 1, velIni));
  }
  const sair = () => { try { location.hash = '#/jogos'; } catch { /* sem endereço */ } };
  /* ---------- pausa ---------- */
  function pausar() {
    if (tela !== 'jogo' || pausado || !S || !S.pronto) return; pausado = true; musicaPausa(); cancelAnimationFrame(raf); raf = 0; bPausa.textContent = '▶'; bPausa.setAttribute('aria-label', 'continuar');
    aviso.replaceChildren(h('div', { class: 'rs-pausa-card' }, h('h3', {}, 'pausa'), h('button', { type: 'button', class: 'rs-b rs-main', onclick: () => retomar() }, 'continuar'), h('button', { type: 'button', class: 'rs-b', onclick: () => comecar(S.inf ? 1 : S.f.n, false, !!S.inf) }, 'recomeçar'), h('button', { type: 'button', class: 'rs-b', onclick: () => menu() }, 'fases'), h('button', { type: 'button', class: 'rs-b rs-sair', onclick: () => sair() }, 'sair'))); aviso.classList.add('on');
  }
  function retomar() { if (tela !== 'jogo' || !pausado) return; pausado = false; musicaVolta(); bPausa.textContent = '❚❚'; bPausa.setAttribute('aria-label', 'pausar'); aviso.classList.remove('on'); aviso.replaceChildren(); ultimoTs = 0; raf = requestAnimationFrame(quadro); }
  const alternaPausa = () => (pausado ? retomar() : pausar());

  /* ---------- HUD ---------- */
  function atualizaHud() {
    if (!S) return; st.pts.textContent = String(Math.round(S.score)); st.est.textContent = S.inf ? `${L.estrelasMaratona(S.score)}★` : `${S.estCol}/${L.ESTRELAS_PERCURSO}`; st.combo.textContent = `x${mult()}`; st.vidas.textContent = modo === 'uma' ? '1' : String(Math.max(0, S.vidas));
    barra.style.width = `${Math.round(prog() * 100)}%`;
    const ps = []; if (S.inf) ps.push(['dist', `∞ ${Math.floor(S.z / 10) * 10} m`]); if (S.escudo > 0) ps.push(['escudo', `escudo ${Math.ceil(S.escudo)}`]); if (S.ima > 0) ps.push(['ima', `ímã ${Math.ceil(S.ima)}`]); if (S.lenta > 0) ps.push(['lenta', `lenta ${Math.ceil(S.lenta)}`]); if (S.dobro > 0) ps.push(['dobro', `x2 ${Math.ceil(S.dobro)}`]);
    const chave = ps.map((p) => p[1]).join('|'); if (poderes.dataset.k !== chave) { poderes.dataset.k = chave; poderes.replaceChildren(...ps.map(([k, t]) => h('span', { class: `rs-poder rs-p-${k}` }, t))); }
    atualizaBanner();
  }
  function atualizaBanner() {
    if (!S) return; const g = S.ev.slice(S.idx).find((e) => e.k === 'gate');
    const txt = S.dica ? S.dica.txt : g && g.d - S.z < 130 ? g.q.texto : ''; const dica = !S.dica && g && g.d - S.z < 130 ? g.q.dica || '' : '';
    const chave = `${txt}|${dica}`; if (banner.dataset.k !== chave) { banner.dataset.k = chave; banner.replaceChildren(h('span', { class: 'rs-bq' }, txt), dica ? h('small', { class: 'rs-bd' }, dica) : null); }
    banner.classList.toggle('on', !!txt); banner.classList.toggle('dica', !!S.dica);
  }

  /* ---------- controles ---------- */
  const tecla = (e) => {
    if (tela !== 'jogo') return; const k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); move(-1); } else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); move(1); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { e.preventDefault(); pula(); } else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); abaixa(); } else if (k === 'p' || k === 'P' || k === 'Escape') alternaPausa();
  };
  window.addEventListener('keydown', tecla);
  let ptr = null;
  canvas.addEventListener('pointerdown', (e) => { audio(); ptr = { x: e.clientX, y: e.clientY, id: e.pointerId, feito: false }; try { canvas.setPointerCapture(e.pointerId); } catch { /* sem captura */ } });
  canvas.addEventListener('pointermove', (e) => {
    if (!ptr || ptr.feito || e.pointerId !== ptr.id) return; const dx = e.clientX - ptr.x; const dy = e.clientY - ptr.y; const lim = 26;
    if (Math.abs(dx) < lim && Math.abs(dy) < lim) return; ptr.feito = true;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1); else if (dy < 0) pula(); else abaixa();
  });
  const solta = (e) => { if (ptr && e.pointerId === ptr.id) ptr = null; };
  canvas.addEventListener('pointerup', solta); canvas.addEventListener('pointercancel', solta);

  /* ---------- desenho ---------- */
  const K = 4; const Q1 = 1 / (1 + K); const HOR = 120; // metros visíveis
  const geo = () => ({ hz: H * 0.27, base: H * 0.84, cx: W / 2, ls: Math.min(W * 0.3, H * 0.38) });
  function proj(dist, g) { const t = clamp(dist / HOR, -0.1, 1); const q = 1 / (1 + K * t); const y = g.hz + (g.base - g.hz) * ((q - Q1) / (1 - Q1)); return { q, y }; }
  const px = (lane, q, g) => g.cx + (lane - 1) * g.ls * q;
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  function cenario(m, z, g) {
    const t = S ? S.tempo : 0; const ceu = ctx.createLinearGradient(0, 0, 0, g.hz + 10); ceu.addColorStop(0, m.ceu[0]); ceu.addColorStop(1, m.ceu[1]); ctx.fillStyle = ceu; ctx.fillRect(0, 0, W, g.hz + 12);
    // astro grande no horizonte
    const ax = W * (m.id === 'galaxia' ? 0.72 : m.id === 'castelo' ? 0.3 : 0.68); const ay = g.hz * (m.id === 'cidade' ? 0.78 : 0.52); const ar = Math.min(W, H) * (m.id === 'galaxia' ? 0.13 : 0.11);
    const halo = ctx.createRadialGradient(ax, ay, ar * 0.3, ax, ay, ar * 2.6); halo.addColorStop(0, m.id === 'floresta' ? 'rgba(255,250,200,.55)' : m.id === 'galaxia' ? 'rgba(160,120,255,.5)' : 'rgba(255,200,120,.55)'); halo.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = halo; ctx.fillRect(ax - ar * 3, ay - ar * 3, ar * 6, ar * 6);
    ctx.fillStyle = m.id === 'cidade' ? '#ff8fb1' : m.id === 'floresta' ? '#fff6c8' : m.id === 'galaxia' ? '#b79bff' : '#ffe7b0'; ctx.beginPath(); ctx.arc(ax, ay, ar, 0, 6.3); ctx.fill();
    if (m.id === 'cidade') { ctx.fillStyle = m.ceu[0]; for (let i = 1; i < 6; i++) ctx.fillRect(ax - ar, ay + ar * (i / 6) * 0.9, ar * 2, 1 + i * 0.9); }
    if (m.id === 'galaxia') { ctx.strokeStyle = 'rgba(220,200,255,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(ax, ay, ar * 1.8, ar * 0.4, -0.35, 0, 6.3); ctx.stroke(); }
    if (m.id === 'galaxia' || m.id === 'castelo') for (let i = 0; i < 46; i++) { const sx = hash(i) * W; const sy = hash(i + 99) * g.hz * 0.8; const br = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.6 + i)); ctx.fillStyle = `rgba(255,255,255,${(m.id === 'castelo' ? 0.5 : 0.9) * br})`; ctx.fillRect(sx, sy, 1.6 + hash(i + 5) * 1.6, 1.6); }
    const camada = (vel, alt, cor, alfa, esc) => {
      ctx.fillStyle = cor; ctx.globalAlpha = alfa; const off = (z * vel) % (esc * 2);
      for (let i = -1; i < Math.ceil(W / esc) + 3; i++) {
        const x = i * esc - off; const idx = i + Math.floor((z * vel) / (esc * 2)) * 2; const sd = hash(idx * 3.7 + vel * 10); const hh = alt * (0.45 + sd * 0.8);
        if (m.id === 'cidade') { ctx.fillRect(x, g.hz - hh, esc * 0.8, hh + 4); if (alfa > 0.8) { ctx.fillStyle = 'rgba(255,225,130,.7)'; for (let r = 0; r < hh / 16; r++) for (let c = 0; c < 2; c++) if (hash(idx + r * 3 + c * 7) > 0.35) ctx.fillRect(x + 7 + c * esc * 0.34, g.hz - hh + 8 + r * 16, 5, 7); ctx.fillStyle = cor; } if (sd > 0.7) ctx.fillRect(x + esc * 0.37, g.hz - hh - 14, 2, 14); }
        else if (m.id === 'floresta') { ctx.beginPath(); ctx.moveTo(x - esc * 0.1, g.hz + 3); ctx.lineTo(x + esc * 0.4, g.hz - hh); ctx.lineTo(x + esc * 0.9, g.hz + 3); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + esc * 0.05, g.hz - hh * 0.35); ctx.lineTo(x + esc * 0.4, g.hz - hh * 1.15); ctx.lineTo(x + esc * 0.75, g.hz - hh * 0.35); ctx.fill(); }
        else if (m.id === 'galaxia') { ctx.beginPath(); ctx.arc(x + esc * 0.4, g.hz - hh * 0.45, esc * (0.14 + sd * 0.26), 0, 6.3); ctx.fill(); }
        else { ctx.fillRect(x, g.hz - hh, esc * 0.7, hh + 4); for (let c = 0; c < 3; c++) ctx.fillRect(x + c * esc * 0.26, g.hz - hh - 9, esc * 0.17, 10); if (sd > 0.6) { ctx.beginPath(); ctx.moveTo(x + esc * 0.05, g.hz - hh - 9); ctx.lineTo(x + esc * 0.35, g.hz - hh - 40); ctx.lineTo(x + esc * 0.65, g.hz - hh - 9); ctx.fill(); } }
      }
      ctx.globalAlpha = 1;
    };
    camada(0.25, g.hz * 0.5, m.det, 0.55, 90); camada(0.6, g.hz * 0.36, m.det, 1, 62);
    // partículas do ambiente: vaga-lumes, brasas, faíscas de neon
    if (m.id !== 'galaxia') for (let i = 0; i < 14; i++) { const fx = (hash(i * 3) * W + Math.sin(t * 0.7 + i) * 20 - (z * 0.5 * (0.3 + hash(i))) % W + W * 2) % W; const fy = m.id === 'castelo' ? (g.hz * 1.1 - ((t * 30 * (0.4 + hash(i)) + hash(i + 8) * g.hz) % (g.hz * 1.1))) : g.hz * (0.35 + 0.6 * hash(i + 4)) + Math.sin(t * 1.3 + i) * 6; ctx.fillStyle = m.id === 'floresta' ? `rgba(230,255,140,${0.4 + 0.5 * Math.abs(Math.sin(t * 2 + i))})` : m.id === 'castelo' ? 'rgba(255,160,70,.8)' : `rgba(255,255,255,${0.2 + 0.3 * Math.abs(Math.sin(t * 2 + i))})`; ctx.beginPath(); ctx.arc(fx, fy, 1.4 + hash(i + 2) * 1.6, 0, 6.3); ctx.fill(); }
    ctx.fillStyle = m.chao; ctx.fillRect(0, g.hz, W, H - g.hz);
    const brilho = ctx.createLinearGradient(0, g.hz, 0, g.hz + 26); brilho.addColorStop(0, 'rgba(255,255,255,.18)'); brilho.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = brilho; ctx.fillRect(0, g.hz, W, 26);
  }
  function pista(m, z, g) {
    const topW = g.ls * Q1 * 3.1; const botW = g.ls * 3.1 * 1.12; const yb = H;
    const grd = ctx.createLinearGradient(0, g.hz, 0, yb); grd.addColorStop(0, 'rgba(0,0,0,.55)'); grd.addColorStop(1, 'rgba(0,0,0,.2)');
    ctx.beginPath(); ctx.moveTo(g.cx - topW / 2, g.hz); ctx.lineTo(g.cx + topW / 2, g.hz); ctx.lineTo(g.cx + botW / 2, yb); ctx.lineTo(g.cx - botW / 2, yb); ctx.closePath(); ctx.fillStyle = grd; ctx.fill();
    if (S) { const l = Math.round(S.laneX); ctx.beginPath(); ctx.moveTo(px(l - 0.5, Q1, g), g.hz); ctx.lineTo(px(l + 0.5, Q1, g), g.hz); ctx.lineTo(px(l + 0.5, 1.12, g), yb); ctx.lineTo(px(l - 0.5, 1.12, g), yb); ctx.closePath(); ctx.fillStyle = COR_PISTA[l]; ctx.globalAlpha = 0.1; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.save(); ctx.strokeStyle = m.faixa; ctx.shadowColor = m.faixa; ctx.shadowBlur = 10; ctx.lineWidth = 3;
    for (const b of [-0.5, 2.5]) { ctx.beginPath(); ctx.moveTo(px(b, Q1, g), g.hz); ctx.lineTo(px(b, 1.12, g), yb); ctx.stroke(); }
    ctx.shadowBlur = 0; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.5; for (const b of [0.5, 1.5]) { ctx.beginPath(); ctx.moveTo(px(b, Q1, g), g.hz); ctx.lineTo(px(b, 1.12, g), yb); ctx.stroke(); } ctx.restore();
    ctx.fillStyle = m.faixa; ctx.globalAlpha = 0.85;
    for (let d = -((z) % 8); d < HOR; d += 8) { for (const l of [0.5, 1.5]) { const a = proj(d, g); const b = proj(d + 3, g); if (a.y > H) continue; ctx.beginPath(); ctx.moveTo(px(l, a.q, g) - 2.2 * a.q, a.y); ctx.lineTo(px(l, a.q, g) + 2.2 * a.q, a.y); ctx.lineTo(px(l, b.q, g) + 2.2 * b.q, b.y); ctx.lineTo(px(l, b.q, g) - 2.2 * b.q, b.y); ctx.fill(); } }
    ctx.globalAlpha = 1;
  }
  function caixaRound(x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  // [arte, peso]: comuns aparecem mais; buraco e pneus (raros) menos. Alturas em "pistas" (1 = largura de uma pista).
  const SPR_OBST = { baixo: ['barreira', 'caixas', 'grade', 'barreira', 'caixas', 'grade', 'buraco', 'pneus'], alto: ['portico'], bloco: ['caixasom', 'cones', 'muro', 'caixasom', 'cones', 'muro'] };
  const ALT_OBST = { barreira: 0.62, caixas: 0.85, grade: 0.5, buraco: 0.36, pneus: 0.72, portico: 0.78, caixasom: 0.95, cones: 0.52, muro: 0.62, rampa: 0.55, arco: 0.9, case: 0.5 };
  function desenhaArte(nome, x, y, s, glow) {
    const im = spr(`obst-${nome}`); if (!pronta(im)) return false; let hh = s * ALT_OBST[nome]; let ww = hh * (im.naturalWidth / im.naturalHeight); if (ww > s * 1.08) { ww = s * 1.08; hh = ww * (im.naturalHeight / im.naturalWidth); }
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.32)'; ctx.beginPath(); ctx.ellipse(x, y, ww * 0.46, s * 0.07, 0, 0, 6.3); ctx.fill();
    if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = s * (0.22 + 0.1 * Math.sin((S ? S.tempo : 0) * 8)); }
    ctx.drawImage(im, x - ww / 2, y - hh + s * 0.03, ww, hh); ctx.restore(); return true;
  }
  function obstaculoArte(tipo, x, y, s, v) { const lista = SPR_OBST[tipo]; return desenhaArte(lista[Math.abs(v) % lista.length], x, y, s); }
  function obstaculo(kind, tipo, x, y, s, v = 0) { // y = chão; s = largura de uma pista nessa distância
    if (obstaculoArte(tipo, x, y, s, v)) return;
    ctx.save(); ctx.lineWidth = Math.max(1.5, s * 0.03); ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(x, y, s * 0.36, s * 0.07, 0, 0, 6.3); ctx.fill();
    if (tipo === 'baixo') {
      if (kind === 'cone') { ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(x - s * 0.2, y); ctx.lineTo(x + s * 0.2, y); ctx.lineTo(x, y - s * 0.46); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x - s * 0.12, y - s * 0.24, s * 0.24, s * 0.07); }
      else if (kind === 'tronco') { ctx.fillStyle = '#8b5a2b'; caixaRound(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.3, s * 0.1); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#5b3a18'; ctx.beginPath(); ctx.arc(x - s * 0.3, y - s * 0.15, s * 0.1, 0, 6.3); ctx.stroke(); }
      else if (kind === 'asteroide') { ctx.fillStyle = '#8d8aa8'; ctx.beginPath(); ctx.arc(x, y - s * 0.22, s * 0.24, 0, 6.3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#6b6886'; ctx.beginPath(); ctx.arc(x - s * 0.08, y - s * 0.26, s * 0.06, 0, 6.3); ctx.arc(x + s * 0.09, y - s * 0.16, s * 0.04, 0, 6.3); ctx.fill(); }
      else { ctx.fillStyle = '#9a8f9c'; caixaRound(x - s * 0.26, y - s * 0.34, s * 0.52, s * 0.34, s * 0.12); ctx.fill(); ctx.stroke(); }
    } else if (tipo === 'alto') {
      const topo = y - s * 0.95;
      ctx.fillStyle = '#444'; ctx.fillRect(x - s * 0.44, topo, s * 0.05, s * 0.95); ctx.fillRect(x + s * 0.39, topo, s * 0.05, s * 0.95);
      if (kind === 'faixa') { ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - s * 0.46, topo, s * 0.92, s * 0.26); ctx.fillStyle = '#222'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - s * 0.46 + i * s * 0.153, topo); ctx.lineTo(x - s * 0.46 + i * s * 0.153 + s * 0.07, topo); ctx.lineTo(x - s * 0.46 + i * s * 0.153 + s * 0.03, topo + s * 0.26); ctx.lineTo(x - s * 0.46 + i * s * 0.153 - s * 0.04, topo + s * 0.26); ctx.fill(); } ctx.strokeRect(x - s * 0.46, topo, s * 0.92, s * 0.26); }
      else if (kind === 'galho') { ctx.strokeStyle = '#6b4a22'; ctx.lineWidth = s * 0.1; ctx.beginPath(); ctx.moveTo(x - s * 0.46, topo + s * 0.1); ctx.quadraticCurveTo(x, topo + s * 0.3, x + s * 0.46, topo + s * 0.08); ctx.stroke(); ctx.fillStyle = '#3fae5a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - s * 0.3 + i * s * 0.2, topo + s * 0.24, s * 0.08, 0, 6.3); ctx.fill(); } }
      else if (kind === 'laser') { ctx.strokeStyle = '#ff3b6e'; ctx.lineWidth = s * 0.07; ctx.shadowColor = '#ff3b6e'; ctx.shadowBlur = s * 0.15; ctx.beginPath(); ctx.moveTo(x - s * 0.44, topo + s * 0.12); ctx.lineTo(x + s * 0.44, topo + s * 0.12); ctx.stroke(); }
      else { ctx.fillStyle = '#7a4f2a'; ctx.fillRect(x - s * 0.46, topo, s * 0.92, s * 0.2); ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(x - s * 0.1, topo + s * 0.2); ctx.lineTo(x + s * 0.1, topo + s * 0.2); ctx.lineTo(x, topo + s * 0.42); ctx.fill(); }
    } else { // bloco: tem que trocar de pista
      const bw = s * 0.82; const bh = s * 0.95;
      if (kind === 'caixa') { ctx.fillStyle = '#23264a'; caixaRound(x - bw / 2, y - bh, bw, bh, s * 0.06); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#10112a'; ctx.beginPath(); ctx.arc(x, y - bh * 0.35, bw * 0.24, 0, 6.3); ctx.arc(x, y - bh * 0.76, bw * 0.12, 0, 6.3); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y - bh * 0.35, bw * 0.24, 0, 6.3); ctx.stroke(); }
      else if (kind === 'pedra') { ctx.fillStyle = '#7a7a86'; ctx.beginPath(); ctx.moveTo(x - bw / 2, y); ctx.lineTo(x - bw * 0.38, y - bh * 0.7); ctx.lineTo(x - bw * 0.1, y - bh); ctx.lineTo(x + bw * 0.3, y - bh * 0.8); ctx.lineTo(x + bw / 2, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else if (kind === 'cometa') { ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(x, y - bh * 0.5, bw * 0.34, 0, 6.3); ctx.fill(); ctx.fillStyle = 'rgba(255,179,71,.5)'; ctx.beginPath(); ctx.moveTo(x - bw * 0.3, y - bh * 0.5); ctx.lineTo(x, y - bh); ctx.lineTo(x + bw * 0.3, y - bh * 0.5); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.arc(x, y - bh * 0.5, bw * 0.34, 0, 6.3); ctx.stroke(); }
      else if (kind === 'muralha') { ctx.fillStyle = '#6b5a6e'; ctx.fillRect(x - bw / 2, y - bh, bw, bh); ctx.strokeRect(x - bw / 2, y - bh, bw, bh); ctx.fillStyle = '#4e3f52'; for (let r = 1; r < 4; r++) ctx.fillRect(x - bw / 2, y - bh + r * bh / 4, bw, 2); for (let c = 0; c < 3; c++) ctx.fillRect(x - bw / 2 + c * bw / 3, y - bh - bh * 0.1, bw / 4, bh * 0.1); }
      else { ctx.fillStyle = '#3e6b3a'; caixaRound(x - bw / 2, y - bh * 0.85, bw, bh * 0.85, bw * 0.3); ctx.fill(); ctx.stroke(); }
    }
    ctx.restore();
  }
  function estrela(x, y, r) { ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#b8860b'; ctx.lineWidth = Math.max(1, r * 0.12); ctx.shadowColor = 'rgba(255,210,63,.8)'; ctx.shadowBlur = r * 0.8; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.45 : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  const COR_PODER = { ima: '#ff4d6d', escudo: '#6ee7ff', lenta: '#b28dff', dobro: '#ffd23f' }; const ROT_PODER = { ima: 'ÍMÃ', escudo: 'ESC', lenta: 'LENTA', dobro: 'x2' };
  function poder(p, x, y, r) { ctx.save(); ctx.fillStyle = COR_PODER[p]; ctx.shadowColor = COR_PODER[p]; ctx.shadowBlur = r * 0.8; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#111'; ctx.font = `${Math.max(9, r * 0.62)}px Anton, Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ROT_PODER[p], x, y + 1); ctx.restore(); }
  function conteudoOpcao(o, cx, cy, w, hh) {
    ctx.save(); const desenha = (im, x, y, ww, h2) => { if (pronta(im)) ctx.drawImage(im, x, y, ww, h2); };
    if (o.k === 'fig') desenha(figImg(o.id), cx - w * 0.4, cy - hh * 0.42, w * 0.8, hh * 0.84);
    else if (o.k === 'pausa') desenha(pausaImg(o.id), cx - w * 0.4, cy - hh * 0.42, w * 0.8, hh * 0.84);
    else if (o.k === 'simbolo') desenha(simboloImg(o.id), cx - w * 0.4, cy - hh * 0.42, w * 0.8, hh * 0.84);
    else if (o.k === 'txt') { ctx.fillStyle = '#1b1818'; ctx.font = `${hh * 0.6}px Anton, Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.t, cx, cy + hh * 0.04); }
    else if (o.k === 'seq') { const n = o.ids.length; const cw = Math.min(w * 0.9 / n, hh * 0.55); const x0 = cx - (cw * n) / 2; o.ids.forEach((id, i) => desenha(figImg(id), x0 + i * cw, cy - cw * 0.62, cw, cw * 1.18)); }
    ctx.restore();
  }
  function portal(e, dist, g, passou) {
    const { q, y } = proj(dist, g); const cw = g.ls * q * 0.9; const ch = cw * 1.12; const resolvido = S.gateFeito === e; const perto = dist < 30 && !resolvido; const pulso = perto ? 0.5 + 0.5 * Math.sin(S.tempo * 9) : 0;
    const xa = px(-0.62, q, g); const xb = px(2.62, q, g); const topoArco = y - ch * 1.22;
    ctx.save(); ctx.globalAlpha = passou ? 0.5 : 1; ctx.fillStyle = '#2a2d52'; ctx.fillRect(xa - cw * 0.05, topoArco, cw * 0.1, ch * 1.22); ctx.fillRect(xb - cw * 0.05, topoArco, cw * 0.1, ch * 1.22);
    const faixa = ctx.createLinearGradient(xa, 0, xb, 0); faixa.addColorStop(0, COR_PISTA[0]); faixa.addColorStop(0.5, COR_PISTA[1]); faixa.addColorStop(1, COR_PISTA[2]); ctx.fillStyle = faixa; caixaRound(xa - cw * 0.05, topoArco - ch * 0.1, xb - xa + cw * 0.1, ch * 0.13, cw * 0.05); ctx.fill(); ctx.restore();
    for (let l = 0; l < 3; l++) {
      const x = px(l, q, g); const topo = y - ch * 1.05; const o = e.q.opts[l]; const certa = resolvido && l === e.q.certa; const errada = resolvido && l !== e.q.certa;
      ctx.save(); ctx.globalAlpha = passou ? 0.5 : errada ? 0.45 : 1;
      if (perto) { ctx.shadowColor = COR_PISTA[l]; ctx.shadowBlur = 8 + pulso * 16; }
      caixaRound(x - cw / 2, topo, cw, ch, cw * 0.12); ctx.fillStyle = certa ? '#c8ffd9' : '#fffdf6'; ctx.fill(); ctx.shadowBlur = 0; ctx.lineWidth = Math.max(2.5, cw * 0.06); ctx.strokeStyle = certa ? '#2ecc71' : COR_PISTA[l]; ctx.stroke();
      ctx.fillStyle = COR_PISTA[l]; caixaRound(x - cw * 0.14, topo - cw * 0.07, cw * 0.28, cw * 0.14, cw * 0.07); ctx.fill(); ctx.restore();
      conteudoOpcao(o, x, topo + ch * 0.52, cw * 0.92, ch * 0.9);
      ctx.fillStyle = COR_PISTA[l]; ctx.globalAlpha = 0.4; ctx.fillRect(x - cw / 2, y - ch * 0.04, cw, ch * 0.05); ctx.globalAlpha = 1;
    }
  }
  function paul(g) {
    const qz = 1; const x = px(S.laneX, qz, g); const alturaPaul = Math.min(H * 0.3, g.ls * 1.05); const salto = S.y * alturaPaul * 0.62 * (S.altoEsc || 1);
    const costas = pronta(spr('paul-costas')) ? spr('paul-costas') : paulImg('celular'); const im = S.slideT > 0 && pronta(spr('paul-agachado')) ? spr('paul-agachado') : S.jumpT > 0 && pronta(spr('paul-pulando')) ? spr('paul-pulando') : costas;; const base = g.base - salto; const ratio = pronta(im) ? im.naturalWidth / im.naturalHeight : 0.8; // correndo: de costas (a Bea mandou a folha do Paul)
    const agach = im === spr('paul-agachado'); const escY = agach ? 0.7 : 1; const hh = alturaPaul * escY; const ww = hh * ratio;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, g.base + 4, ww * 0.38 * (1 - S.y * 0.35), alturaPaul * 0.06, 0, 0, 6.3); ctx.fill();
    const lp = Math.round(S.laneX); const brilho = ctx.createRadialGradient(x, g.base + 2, 2, x, g.base + 2, ww * 0.7); brilho.addColorStop(0, COR_PISTA[lp] + 'aa'); brilho.addColorStop(1, COR_PISTA[lp] + '00'); ctx.fillStyle = brilho; ctx.beginPath(); ctx.ellipse(x, g.base + 2, ww * 0.7, alturaPaul * 0.14, 0, 0, 6.3); ctx.fill();
    if (S.combo >= 3) { const f = ctx.createRadialGradient(x, base - hh * 0.5, 4, x, base - hh * 0.5, hh * 0.85); f.addColorStop(0, 'rgba(255,190,60,.55)'); f.addColorStop(1, 'rgba(255,90,30,0)'); ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, base - hh * 0.5, hh * 0.85, 0, 6.3); ctx.fill(); }
    const bob = S.jumpT > 0 || S.slideT > 0 ? 0 : Math.sin(S.tempo * 16) * alturaPaul * 0.025; ctx.translate(x, base + bob); ctx.rotate(clamp((S.lane - S.laneX) * 0.22, -0.3, 0.3));
    if (S.stun > 0 && Math.floor(S.tempo * 18) % 2) ctx.globalAlpha = 0.5;
    if (pronta(im)) ctx.drawImage(im, -ww / 2, -hh, ww, hh); else { ctx.fillStyle = '#d62839'; ctx.fillRect(-ww / 2, -hh, ww, hh); }
    if (S.escudo > 0 && (S.escudo > 1.2 || Math.floor(S.tempo * 8) % 2)) { ctx.globalAlpha = 0.6; ctx.strokeStyle = '#6ee7ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -hh / 2, hh * 0.62, 0, 6.3); ctx.stroke(); }
    ctx.restore();
  }
  function desenha() {
    if (!ctx) return; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); const g = geo();
    if (!S) { const m = L.MUNDOS[0]; cenario(m, 0, g); pista(m, 0, g); return; }
    const m = S.f.mundo; ctx.save(); if (S.tremer > 0) ctx.translate((Math.random() - 0.5) * 8 * S.tremer, (Math.random() - 0.5) * 8 * S.tremer);
    cenario(m, S.z, g); pista(m, S.z, g);
    const vis = []; for (let i = Math.max(0, S.idx - 2); i < S.ev.length; i++) { const e = S.ev[i]; const d = e.d - S.z; if (d > HOR) break; if (d < -3) continue; vis.push([e, d]); }
    for (let i = vis.length - 1; i >= 0; i--) {
      const [e, d] = vis[i]; const { q, y } = proj(d, g); const s = g.ls * q;
      if (e.k === 'obst') e.lanes.forEach((t, l) => { if (t) obstaculo(m[t], t, px(l, q, g), y, s, Math.floor(e.d / 3) + l); });
      else if (e.k === 'star' && !e.pega) { const t = S.ima > 0 ? Math.max(0, 1 - d / 22) : 0; estrela(px(e.pista, q, g) + (px(S.laneX, q, g) - px(e.pista, q, g)) * t * t, y - s * 0.4, s * 0.22); } // ímã: a estrela anda até a pista do Paul
      else if (e.k === 'esp' && !e.pega) desenhaArte(e.tipo === 'bonus' ? 'case' : e.tipo, px(e.pista, q, g), y, s, e.tipo === 'rampa' ? null : e.tipo === 'arco' ? '#6ee7ff' : '#ffd23f');
      else if (e.k === 'pu' && !e.pega && !(d < 0.3 && Math.round(S.laneX) === e.pista)) poder(e.poder, px(e.pista, q, g), y - s * 0.4, s * 0.24);
      else if (e.k === 'gate') portal(e, d, g, d < 0);
    }
    paul(g);
    for (const q of S.parts) { ctx.globalAlpha = Math.max(0, Math.min(1, q.life / q.max)); ctx.fillStyle = q.cor; if (q.forma === 'q') ctx.fillRect(q.x, q.y, q.r * 1.6, q.r); else { ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.3); ctx.fill(); } } ctx.globalAlpha = 1;
    if (L.velocidade(S.x) * (S.lenta > 0 ? 0.6 : 1) > 12) { ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const a = hash(i * 5.3) * 6.283; const r0 = H * (0.3 + 0.15 * hash(i)); const ph = ((S.tempo * 1.8 + hash(i + 1)) % 1); ctx.beginPath(); ctx.moveTo(g.cx + Math.cos(a) * r0 * (0.8 + ph), g.hz + 40 + Math.sin(a) * r0 * 0.55 * (0.8 + ph)); ctx.lineTo(g.cx + Math.cos(a) * r0 * (1.0 + ph), g.hz + 40 + Math.sin(a) * r0 * 0.55 * (1.0 + ph)); ctx.stroke(); } }
    if (S.flash > 0) { ctx.globalAlpha = Math.min(0.4, S.flash); ctx.fillStyle = S.flashCor; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    for (const p of S.popups) { ctx.save(); ctx.globalAlpha = 1 - p.t / 1.2; ctx.fillStyle = p.cor; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 4; ctx.font = `${Math.round(H * 0.045)}px Anton, Impact, sans-serif`; ctx.textAlign = 'center'; const yy = g.base - H * 0.3 - p.t * H * 0.12; ctx.strokeText(p.txt, W / 2, yy); ctx.fillText(p.txt, W / 2, yy); ctx.restore(); }
    ctx.restore();
  }
  function quadro(ts) {
    raf = 0; if (gone || tela !== 'jogo' || pausado || !S) return; const dt = (ultimoTs ? Math.min(0.05, (ts - ultimoTs) / 1000) : 0.016) * acel; ultimoTs = ts;
    atualiza(dt); if (tela === 'jogo') { desenha(); raf = requestAnimationFrame(quadro); }
  }

  ajusta(); menu();
  OBST_ARTES.forEach((n) => spr(`obst-${n}`)); ['paul-pulando', 'paul-agachado', 'paul-costas'].forEach(spr); ['celular', 'festa', 'duvida'].forEach(paulImg);
  const api = {
    inProgress: () => tela === 'jogo' && !!S && prog() > 0.05,
    restart: () => { if (S && tela !== 'menu') comecar(S.inf ? 1 : S.f.n, false, !!S.inf); else menu(); },
    pause: () => pausar(), resume: () => retomar(),
    destroy() { gone = true; limpaFx(); trocarFaixa(null); musicaVolta(); cancelAnimationFrame(raf); raf = 0; window.removeEventListener('keydown', tecla); window.removeEventListener('resize', ajusta); if (ro) ro.disconnect(); },
    /* ganchos de teste (só leitura/atalho; o jogo normal não usa) */
    _estado: () => (S ? { tela, inf: !!S.inf, seg: S.seg, mundo: S.f.mundo.id, fase: S.f.n, pronto: S.pronto, z: S.z, dist: S.f.dist, score: S.score, estCol: S.estCol, combo: S.combo, comboMax: S.comboMax, vidas: S.vidas, certas: S.certas, erradas: S.erradas, escudo: S.escudo > 0, x: S.x, batidas: S.batidas, vel: L.velocidade(S.x), idx: S.idx, motivo: S.fimMotivo, lane: S.lane, est: S.est, pago: S.pago, giro: S.giro } : { tela }),
    _bot: (v) => { bot = !!v; }, _colidir: () => { if (S && tela === 'jogo') bateu(); }, _estrela: (pista, dist) => { if (S) { S.ev.splice(S.idx, S.ev.length - S.idx, ...[...S.ev.slice(S.idx), { k: 'star', d: S.z + dist, pista }].sort((x, y) => x.d - y.d)); } }, _lane: (l) => { if (S) { S.lane = l; S.laneX = l; } }, _poder: (nome) => { if (S && L.DURACAO_PODER[nome]) S[nome] = L.DURACAO_PODER[nome]; }, _bater: () => { for (let i = 0; i < 6 && S && tela === 'jogo'; i++) { S.escudo = 0; bateu(); } }, _lane: (l) => { if (S) S.lane = clamp(l, 0, 2); }, _portal: () => { const g = S && S.ev.slice(S.idx).find((e) => e.k === 'gate'); return g ? { certa: g.q.certa, dist: g.d - S.z, dica: textoOpcao(g.q.opts[g.q.certa]) } : null; }, _acelera: (k) => { acel = Math.max(1, Math.min(8, k || 1)); }, _comecar: (n, rapido) => comecar(n, rapido), _guia: () => guia(() => comecar(1)), _errar: () => { const g = S && S.ev.slice(S.idx).find((e) => e.k === 'gate'); if (g) S.lane = (g.q.certa + 1) % 3; return !!g; }, _maratona: (rapido) => comecar(1, rapido, true),
  };
  root.__rush = api; return api;
}
