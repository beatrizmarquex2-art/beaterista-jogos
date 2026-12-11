// "Aulas" da bateria de toque (aba Palco > aulas): o Paul toca um compasso acendendo as peças da bateria de verdade (a da tela) e o aluno repete tocando nelas.
// 3 rodadas por aula (o Paul toca, você repete). Nota = acertos de peça e de tempo; 60 / 80 / 90% = 1 / 2 / 3 ★ (cada aula paga até 3 ★ na vida, sem repetir).
// A regra (ritmos, tempos, nota) está em js/jogos/aulas-bateria.js; aqui só a tela e o relógio.
// Redesenho de 30/nov/2026: lista compacta (1 toque na aula) e tela de execução cheia (cabeçalho, UMA partitura, etapa Ouça/Toque/Contagem, a bateria logo abaixo e a barra [Ouvir] [Jogar] fixa).
// O relógio (agendamento do áudio, rodadas, julgamento, nota e estrelas) é o mesmo de antes: só mudou onde as coisas aparecem.
import { h } from '../util.js';
import { audio, click, silence } from '../audio.js';
import { kitSom, velAt } from '../instruments.js';
import { getGame, setGame } from '../jogos/base.js';
import { ganhou } from '../jogos/estrelas-jogo.js';
import { sheet } from '../ui.js';
import { openMic } from '../kids/mic.js';
import { aprendeVazamento, ehVazamento } from '../kids/mic-vazamento.js';
import { atrasoTotal, viesDe, atrasoAprendido, guardaAprendido } from '../kids/atraso.js';
import * as N from '../notation.js';
import { AULAS, RODADAS, PECA_DO_KIT, AULA_DO_KIT, batidas, passoSeg, julga, nota, estrelas, paraBeat, xDoPasso, atribuiPecas } from '../jogos/aulas-bateria.js';

const est = () => getGame('aulabat').est || {};
const bpmDe = (a) => { const b = (getGame('aulabat').bpm || {})[a.id]; return Number.isFinite(b) && b >= 50 && b <= 180 ? b : a.bpm; };
const figura = (a) => (a.n === 8 ? 'colcheias' : 'semicolcheias');
const ic = (n, t = 24) => h('img', { class: 'pc-ic', src: `assets/palco/${n}.webp`, alt: '', width: t, height: t, draggable: 'false', decoding: 'async' });
/** 3 estrelas desenhadas (cheia/vazia) + texto pra leitor de tela. */
const estrelasImg = (n, t = 22) => h('span', { class: 'px-stars', role: 'img', 'aria-label': `${n} de 3 estrelas` }, ...[0, 1, 2].map((i) => ic(i < n ? 'star_full' : 'star_empty', t)));
const LS_PAUTA = 'beaterista-palco-pauta'; const LS_AJUDA = 'beaterista-palco-ajuda';
const lerLS = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const gravaLS = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
const TECLAS = 'no computador: U prato, I condução, J chimbal, H chimbal aberto, K tom 1, O tom 2, F caixa, L surdo, espaço bumbo.';

/** Como funciona uma aula, em 3 passos (janela do "?"; abre sozinha só na 1ª aula de cada aparelho). */
function ajuda() {
  sheet('como funciona', (close) => h('div', { class: 'sheet-body px-ajuda' },
    h('ol', { class: 'au-passos' },
      h('li', { class: 'paul' }, h('i', {}, '1'), h('span', {}, h('b', {}, 'ouça o Paul'), ': ele toca 1 compasso e acende as peças. só escute e olhe: não vale nota.')),
      h('li', { class: 'vez' }, h('i', {}, '2'), h('span', {}, h('b', {}, 'toque igual'), ': sua vez! repita o mesmo ritmo nas peças, no mesmo compasso. duas peças juntas = dois dedos.')),
      h('li', { class: 'cont' }, h('i', {}, '3'), h('span', {}, h('b', {}, 'contagem antes de cada vez'), ': 1 · 2 · 3 · 4 antes do Paul e de novo antes de você. dá pra tocar na tela ou na bateria de verdade (microfone).'))),
    h('p', { class: 'au-como-r' }, 'a ordem é sempre contagem, ouça o Paul, contagem, toque, ', h('b', {}, '3 vezes'), ' (começa com uma contagem). no fim aparece a nota: 60% = 1 ★, 80% = 2 ★, 90% = 3 ★.'),
    h('small', { class: 'muted' }, TECLAS),
    h('button', { type: 'button', class: 'btn primary wide', onclick: close }, 'entendi')));
}

/**
 * `kit` = { modelo(): id do modelo da bateria, luz(idPecaDoKit): acende a peça na tela (e o nome dela),
 *           aoBater(fn|null): registra quem recebe os toques do aluno (fn(idPecaDoKit, tempoNoRelogioDoSom)),
 *           kitEl: o elemento da bateria (ele muda de lugar: vai pra tela da aula e volta quando a aula fecha) }.
 * Devolve { el, destroy }. `el` é a lista de aulas; a tela da aula é uma camada própria (fixa) criada na hora.
 */
export function aulasPainel(kit, { voltar } = {}) {
  const el = h('section', { class: 'card pad tk-panel bmr au-painel px-lista-box' });
  let estado = 'lista'; let timers = []; let gone = false; const taps = [];
  let exec = null; let marcador = null;
  const limpa = () => { timers.forEach(clearTimeout); timers = []; kit.aoBater(null); };
  const em = (t, fn) => { timers.push(setTimeout(() => { if (!gone && estado === 'play') fn(); }, Math.max(0, (t - audio(false).currentTime) * 1000))); };

  /** A tela da aula é uma camada fixa por cima do app (esconde o cabeçalho e o rodapé globais); a bateria é a MESMA da tela (mesmos toques, mesmo som) e só muda de lugar. */
  function montaExec() {
    exec = h('div', { class: 'px-exec bmr tocar-raiz', 'data-skin': lerLS('beaterista-palco-skin', 'c'), role: 'region', 'aria-label': 'Aula de bateria' });
    const slot = h('div', { class: 'px-kit' }); exec.append(slot); document.body.append(exec); document.body.classList.add('px-on');
    if (kit.kitEl && !marcador) { marcador = document.createComment('bateria'); kit.kitEl.replaceWith(marcador); slot.append(kit.kitEl); }
    return exec;
  }
  function desmontaExec() {
    if (marcador && kit.kitEl) { marcador.replaceWith(kit.kitEl); }
    marcador = null; if (exec) { exec.remove(); exec = null; } document.body.classList.remove('px-on');
  }

  function lista() {
    limpa(); desmontaExec(); if (kit.jogando) kit.jogando(false); estado = 'lista'; const e = est();
    el.replaceChildren(
      h('div', { class: 'au-topo' }, h('b', {}, 'aulas da bateria'), h('button', { type: 'button', class: 'px-mini', 'aria-label': 'Como funciona uma aula', onclick: ajuda }, ic('help', 26), h('span', {}, 'como funciona'))),
      h('ul', { class: 'px-lista', 'aria-label': 'Aulas' },
        ...AULAS.map((a) => { const n = estrelas(e[a.id] || 0); return h('li', {}, h('button', { type: 'button', class: 'px-item', onclick: () => aula(a), 'aria-label': `${a.nome}, ${figura(a)}, ${bpmDe(a)} BPM, ${n} de 3 estrelas. ${n ? 'Continuar' : 'Iniciar'}` },
          h('span', { class: 'px-item-t' }, h('b', {}, a.nome), h('small', {}, `${figura(a)} · ${bpmDe(a)} BPM`), estrelasImg(n, 18)), h('span', { class: 'px-ir' }, ic('play', 22), n >= 3 ? 'repetir' : n ? 'continuar' : 'iniciar'))); })));
  }

  function aula(a) {
    limpa(); desmontaExec(); if (kit.jogando) kit.jogando(false); estado = 'aula'; let bpm = bpmDe(a); const meu = () => est()[a.id] || 0;
    const idx = AULAS.indexOf(a); const prox = AULAS[idx + 1];
    const raiz = montaExec();
    // a música na partitura de verdade (a do app): UMA partitura por vez, "normal" (preto) ou "colorida" (cada peça na sua cor), com um cursor que anda
    const W = 340; const beat = paraBeat(a); const cursores = [];
    const pauta = (cor) => { const f = h('figure', { class: `au-pauta${cor ? ' cor' : ''}`, 'aria-label': cor ? 'Partitura colorida' : 'Partitura' }); f.innerHTML = N.toSVG(N.layout(beat, { width: W, color: cor, full: true })); const c = h('i', { class: 'au-cursor', 'aria-hidden': 'true' }); f.append(c); cursores.push(c); return f; };
    const pNormal = pauta(false); const pCor = pauta(true);
    const leg = h('div', { class: 'au-leg', 'aria-label': 'Cores das peças' }, ...N.legend(beat).map(([nome, cor]) => h('span', {}, h('i', { style: { background: cor } }), nome)));
    const agora = (i) => cursores.forEach((c) => { c.hidden = i < 0; if (i >= 0) c.style.left = `${xDoPasso(a, i, W) * 100}%`; });
    agora(-1);
    // cabeçalho: voltar, nome, estrelas, ajuda
    const estTopo = h('span', { class: 'px-est' }, estrelasImg(estrelas(meu()), 24));
    const topo = h('header', { class: 'px-top' },
      h('button', { type: 'button', class: 'px-ib', 'aria-label': 'Voltar pras aulas', onclick: () => { parar(); lista(); } }, ic('back', 40)),
      h('h2', { class: `px-nome${a.nome.length > 16 ? ' long' : ''}` }, h('span', {}, a.nome)), estTopo,
      h('button', { type: 'button', class: 'px-ib', 'aria-label': 'Como funciona', onclick: ajuda }, ic('help', 40)));
    // linha curta: BPM − + · compasso · figura
    const bpmOut = h('output', { class: 'bl-bpm px-bpm', 'aria-label': 'Andamento em BPM' }, String(bpm));
    const troca = (d) => { bpm = Math.max(50, Math.min(180, bpm + d)); bpmOut.textContent = String(bpm); const m = { ...(getGame('aulabat').bpm || {}) }; m[a.id] = bpm; setGame('aulabat', { bpm: m }); };
    const bMenos = h('button', { class: 'px-ib px-bpm-b', type: 'button', 'aria-label': 'menos 5 BPM', onclick: () => troca(-5) }, ic('minus', 36));
    const bMais = h('button', { class: 'px-ib px-bpm-b', type: 'button', 'aria-label': 'mais 5 BPM', onclick: () => troca(5) }, ic('plus', 36));
    const info = h('div', { class: 'px-info' }, h('span', { class: 'px-tempo' }, ic('metronome', 26), bMenos, bpmOut, h('small', {}, 'BPM'), bMais), h('span', { class: 'px-sep', 'aria-hidden': 'true' }), h('span', {}, '4/4'), h('span', { class: 'px-sep', 'aria-hidden': 'true' }), h('span', { class: 'px-fig' }, figura(a)));
    // partitura (uma só) + normal/colorida + recolher
    let modo = lerLS(LS_PAUTA, 'cor') === 'normal' ? 'normal' : 'cor';
    const bCor = h('button', { type: 'button', class: 'px-tg', onclick: () => setModo('cor') }, 'colorida'); const bNor = h('button', { type: 'button', class: 'px-tg', onclick: () => setModo('normal') }, 'normal');
    const bRec = h('button', { type: 'button', class: 'px-tg px-rec', 'aria-expanded': 'true', onclick: () => recolhe(!raiz.classList.contains('px-sem-pauta')) }, ic('expand', 22), h('span', {}, 'recolher'));
    const setModo = (m) => { modo = m; gravaLS(LS_PAUTA, m); pNormal.hidden = m !== 'normal'; pCor.hidden = m !== 'cor'; leg.hidden = m !== 'cor'; bCor.classList.toggle('on', m === 'cor'); bNor.classList.toggle('on', m === 'normal'); bCor.setAttribute('aria-pressed', String(m === 'cor')); bNor.setAttribute('aria-pressed', String(m === 'normal')); };
    const recolhe = (v) => { raiz.classList.toggle('px-sem-pauta', v); bRec.setAttribute('aria-expanded', String(!v)); bRec.lastChild.textContent = v ? 'partitura' : 'recolher'; };
    const score = h('section', { class: 'px-score', 'aria-label': 'Partitura' }, h('div', { class: 'px-pautas' }, pNormal, pCor), leg);
    const tgs = h('div', { class: 'px-tgs', role: 'group', 'aria-label': 'Tipo de partitura' }, bCor, bNor, bRec);
    setModo(modo);
    let micAtivo = getGame('aulabat').modo === 'mic';
    const chipModo = (k, txt) => h('button', { type: 'button', class: `kd-chip au-modo${(k === 'mic') === micAtivo ? ' on' : ''}`, 'aria-pressed': String((k === 'mic') === micAtivo), onclick: () => { micAtivo = k === 'mic'; setGame('aulabat', { modo: k }); [...modos.querySelectorAll('.au-modo')].forEach((b, i) => { const on = (i === 1) === micAtivo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); micNota.hidden = !micAtivo; } }, txt);
    const micNota = h('p', { class: 'au-micnota', hidden: !micAtivo }, '🎙 o microfone escuta só na sua vez. toque na sua bateria de verdade (ou no pad) e deixe o som do aparelho mais baixo. no microfone vale o ritmo: o app não sabe em qual peça você bateu.');
    const modos = h('div', { class: 'row au-modos', role: 'group', 'aria-label': 'como tocar' }, h('span', { class: 'tp-lab' }, 'como tocar'), chipModo('tela', '📱 na tela'), chipModo('mic', '🎙 bateria de verdade (microfone)'));
    // etapa (Ouça / Toque / Contagem) + rodada 1/3 e a contagem 1 · 2 · 3 · 4
    const quem = h('b', { class: 'au-quem px-sr', role: 'status', 'aria-live': 'polite' }, 'pronto');
    const conta = h('span', { class: 'px-conta', 'aria-hidden': 'true' }, ...[1, 2, 3, 4].map((n) => h('i', {}, String(n))));
    const etapa = (f, n, rot) => h('span', { class: `px-p px-p-${f}`, 'data-f': f }, h('i', { class: 'px-n' }, String(n)), h('b', {}, rot), null);
    const rod = h('span', { class: 'px-rod', 'aria-hidden': 'true' }, '');
    const passos = h('div', { class: 'px-passos' }, etapa('ouvir', 1, 'ouça'), etapa('tocar', 2, 'toque'), etapa('conta', 3, 'contagem'), rod);
    const marca = (k, f) => { passos.querySelectorAll('.px-p').forEach((x) => x.classList.toggle('on', x.dataset.f === f)); rod.textContent = f ? (k >= 0 ? `${k + 1}/${RODADAS}` : 'início') : ''; };
    const bat = (i) => [...conta.children].forEach((x, k) => x.classList.toggle('on', k === i));
    marca(-1);
    const msg = h('p', { class: 'au-msg px-msg', 'aria-hidden': 'true' }, 'toque nas peças da bateria');
    const msgRow = h('div', { class: 'px-msgrow' }, conta, msg);
    const res = h('div', { class: 'px-fimbox' });
    // barra de ação fixa na base: [Ouvir] [Jogar] (durante a aula: [Parar])
    const go = h('button', { type: 'button', class: 'px-go', 'aria-label': 'Jogar' }, ic('play', 34), h('b', {}, 'jogar'));
    const ouvirBtn = h('button', { type: 'button', class: 'px-ouvir', 'aria-label': 'Ouvir o Paul, sem nota' }, ic('listen', 30), h('b', {}, 'ouvir'));
    const paraBtn = h('button', { type: 'button', class: 'px-parar', hidden: true, 'aria-label': 'Parar a aula' }, ic('stop', 34), h('b', {}, 'parar'));
    const barra = h('footer', { class: 'px-bar' }, ouvirBtn, go, paraBtn);
    raiz.prepend(topo, info, score, tgs, modos, micNota, passos, quem, msgRow, res);
    raiz.append(barra);
    if (window.innerHeight < 600) recolhe(true); // telas bem baixinhas: a partitura começa recolhida pra bateria não ficar pequena (dá pra abrir)

    const emJogo = (v) => { raiz.classList.toggle('px-jogando', v); go.hidden = v; ouvirBtn.hidden = v; paraBtn.hidden = !v; bMenos.disabled = bMais.disabled = v; modos.hidden = v; micNota.hidden = v || !micAtivo; };
    const som = (id, t) => { const s = kitSom(kit.modelo()); if (s[id]) s[id](t, velAt(0.3), 0.3); };
    const parar = () => { if (window.__aulaMic) { try { window.__aulaMic.stop(); } catch { /* já fechou */ } window.__aulaMic = null; } marca(-1); bat(-1); if (estado === 'play') { try { silence(); } catch { /* sem áudio */ } } timers.forEach(clearTimeout); timers = []; kit.aoBater(null); if (kit.jogando) kit.jogando(false); agora(-1); estado = 'aula'; emJogo(false); };
    paraBtn.addEventListener('click', () => { parar(); msg.textContent = 'parou. toque em jogar pra recomeçar.'; quem.textContent = 'parou'; });
    const fim = (porBar) => {
      if (window.__aulaMic) { window.__aulaMic = null; }
      estado = 'aula'; kit.aoBater(null); if (kit.jogando) kit.jogando(false); agora(-1); marca(-1); bat(-1); emJogo(false);
      const pct = nota(porBar); const n = estrelas(pct); const e = { ...est() }; if (pct > (e[a.id] || 0)) e[a.id] = pct; setGame('aulabat', { est: e });
      if (n > 0) ganhou('aulabat', n, `aulabat:${a.id}`);
      quem.textContent = `resultado: ${pct}%, ${n} de 3 estrelas`; estTopo.replaceChildren(estrelasImg(estrelas(e[a.id] || 0), 24));
      res.replaceChildren(h('div', { class: 'au-res px-res', role: 'status' }, h('b', { class: 'au-res-n' }, `${pct}%`), estrelasImg(n, 30),
        h('p', {}, pct >= 100 ? 'perfeito!' : pct >= 60 ? 'você devolveu o ritmo!' : 'precisa de 60% pra ganhar estrela. tenta de novo.'),
        h('small', {}, `certos por compasso: ${porBar.map((r) => `${r.hits}/${r.esperado}`).join(' · ')}${porBar.some((r) => r.extras) ? ` · toques sobrando: ${porBar.reduce((s, r) => s + r.extras, 0)}` : ''}`),
        h('small', {}, '60% = 1 ★ · 80% = 2 ★ · 90% = 3 ★'),
        h('div', { class: 'px-res-b' }, h('button', { type: 'button', class: 'btn', onclick: () => { parar(); lista(); } }, '‹ aulas'),
          prox ? h('button', { type: 'button', class: 'btn primary', onclick: () => { parar(); aula(prox); } }, 'próxima aula ›') : null)));
      raiz.classList.add('px-fim'); go.querySelector('b').textContent = 'jogar de novo'; go.setAttribute('aria-label', 'Jogar de novo'); msg.textContent = pct >= 80 ? 'muito bom!' : 'dica: conte 1, 2, 3, 4 em voz alta.';
    };
    const comeca = () => { res.replaceChildren(); raiz.classList.remove('px-fim'); };
    go.addEventListener('click', async () => {
      let micH = null; const micEvs = []; const contagem0 = []; const cliquesTodos = [];
      if (micAtivo) {
        go.disabled = true; msg.textContent = 'abrindo o microfone…';
        try { micH = await openMic((ev) => micEvs.push({ raw: ev.t, t: ev.t - atrasoTotal('mic'), level: ev.level })); } catch (e) { micAtivo = false; setGame('aulabat', { modo: 'tela' }); [...modos.querySelectorAll('.au-modo')].forEach((b, i) => { b.classList.toggle('on', i === 0); b.setAttribute('aria-pressed', String(i === 0)); }); micNota.hidden = true; msg.textContent = e && e.name === 'NotAllowedError' ? 'sem permissão pro microfone: vou usar a tela.' : 'não consegui abrir o microfone: vou usar a tela.'; }
        go.disabled = false; if (gone || estado === 'lista') { if (micH) micH.stop(); return; }
      }
      if (micH) window.__aulaMic = micH;
      comeca(); taps.length = 0; estado = 'play'; emJogo(true); if (kit.jogando) kit.jogando(true);
      const c = audio(); const q = 60 / bpm; const s = passoSeg(a, bpm); const t0 = c.currentTime + 0.4 + 4 * q; const bs = batidas(a, bpm); const vezes = [];
      for (let i = 0; i < 4; i++) { contagem0.push(t0 - (4 - i) * q); cliquesTodos.push(t0 - (4 - i) * q); click(t0 - (4 - i) * q, i === 0 ? 2 : 1, 0.5); em(t0 - (4 - i) * q, () => { quem.textContent = `contagem: ${i + 1}`; marca(-1, 'conta'); bat(i); msg.textContent = 'prepare-se: o Paul começa já'; }); }
      for (let k = 0; k < RODADAS; k++) { // cada rodada: [contagem] ouvir (o Paul) - contagem - tocar (você); a contagem da próxima rodada vem depois (menos na última)
        const paul = t0 + k * 16 * q; const cont1 = paul + 4 * q; const vez = paul + 8 * q; const cont = vez + 4 * q; vezes.push(vez);
        em(paul - 0.05, () => { quem.textContent = `ouça o Paul · ${k + 1} de ${RODADAS}`; marca(k, 'ouvir'); bat(-1); msg.textContent = 'ouça o Paul. ainda não toque!'; kit.aoBater(null); });
        for (let i = 0; i < 4; i++) { cliquesTodos.push(paul + i * q, vez + i * q); click(paul + i * q, i === 0 ? 2 : 1, 0.16); click(vez + i * q, i === 0 ? 2 : 1, 0.16); em(paul + i * q, () => bat(i)); em(vez + i * q, () => bat(i)); }
        for (let i = 0; i < a.n; i++) { em(paul + i * s, () => agora(i)); em(vez + i * s, () => agora(i)); }
        for (const b of bs) { for (const id of PECA_DO_KIT[b.p].slice(0, 1)) { som(id, paul + b.t); em(paul + b.t - 0.02, () => kit.luz(id)); } }
        for (let i = 0; i < 4; i++) { cliquesTodos.push(cont1 + i * q); click(cont1 + i * q, i === 0 ? 2 : 1, 0.5); em(cont1 + i * q - 0.02, () => { quem.textContent = `contagem: ${i + 1}`; marca(k, 'conta'); bat(i); msg.textContent = 'prepare-se: agora é a sua vez'; kit.aoBater(null); }); }
        em(vez - 0.05, () => { quem.textContent = `sua vez: toque! · ${k + 1} de ${RODADAS}`; marca(k, 'tocar'); msg.textContent = 'agora toque o mesmo ritmo!'; kit.aoBater((id, t) => taps.push({ t, p: AULA_DO_KIT[id] || '?' })); });
        em(vez + 4 * q + 0.05, () => { kit.aoBater(null); agora(-1); });
        if (k < RODADAS - 1) for (let i = 0; i < 4; i++) { cliquesTodos.push(cont + i * q); click(cont + i * q, i === 0 ? 2 : 1, 0.5); em(cont + i * q - 0.02, () => { quem.textContent = `contagem: ${i + 1}`; marca(k, 'conta'); bat(i); msg.textContent = 'prepare-se: o Paul toca de novo'; }); }
      }
      if (window.__aulaBat) { window.__aulaBat.vezes = vezes; window.__aulaBat.q = q; } // só pra teste
      const total = t0 + ((RODADAS - 1) * 16 + 12) * q + 0.3;
      timers.push(setTimeout(() => {
        if (gone || estado !== 'play') return;
        let porBar;
        if (micH) {
          micH.stop(); const v = aprendeVazamento(micEvs, contagem0);
          const naVez = (t) => vezes.some((vez) => t - vez > -0.5 * s && t - vez < 4 * q);
          let m = micEvs.filter((e) => !ehVazamento(e, cliquesTodos, v)).map((e) => e.t).filter(naVez);
          const esp = batidas(a, bpm); const vies = viesDe(m, vezes.flatMap((vez) => esp.map((b) => vez + b.t))); // atraso fixo do aparelho: desconta e lembra
          if (vies && Math.abs(vies.med) >= 0.025) { m = m.map((t) => t - vies.med); guardaAprendido('mic', atrasoAprendido('mic') + vies.med * 0.8); }
          porBar = vezes.map((vez) => julga(a, atribuiPecas(a, m.map((t) => ({ t: t - vez })).filter((x) => x.t > -0.5 * s && x.t < 4 * q), bpm), bpm));
        } else porBar = vezes.map((vez) => julga(a, taps.map((x) => ({ t: x.t - vez, p: x.p })).filter((x) => x.t > -0.5 * s && x.t < 4 * q), bpm));
        fim(porBar);
      }, Math.max(0, (total - c.currentTime) * 1000)));
    });
    ouvirBtn.addEventListener('click', () => { // ensaio: o Paul toca 1 compasso, sem nota e sem a sua vez
      comeca(); estado = 'play'; emJogo(true); if (kit.jogando) kit.jogando(true);
      const c = audio(); const q = 60 / bpm; const s = passoSeg(a, bpm); const t0 = c.currentTime + 0.4 + 4 * q; const bs = batidas(a, bpm);
      for (let i = 0; i < 4; i++) { click(t0 - (4 - i) * q, i === 0 ? 2 : 1, 0.5); em(t0 - (4 - i) * q, () => { quem.textContent = `contagem: ${i + 1}`; marca(-1, 'conta'); bat(i); }); }
      em(t0 - 0.05, () => { quem.textContent = 'o Paul toca'; marca(-1, 'ouvir'); bat(-1); msg.textContent = 'só escute e olhe as peças. (não vale nota)'; });
      for (let i = 0; i < 4; i++) { click(t0 + i * q, i === 0 ? 2 : 1, 0.16); em(t0 + i * q, () => bat(i)); }
      for (let i = 0; i < a.n; i++) em(t0 + i * s, () => agora(i));
      for (const b of bs) for (const id of PECA_DO_KIT[b.p].slice(0, 1)) { som(id, t0 + b.t); em(t0 + b.t - 0.02, () => kit.luz(id)); }
      timers.push(setTimeout(() => { if (gone || estado !== 'play') return; estado = 'aula'; if (kit.jogando) kit.jogando(false); agora(-1); bat(-1); marca(-1); emJogo(false); quem.textContent = 'pronto'; msg.textContent = 'agora é com você: toque em “jogar”.'; }, Math.max(0, (t0 + 4 * q + 0.2 - c.currentTime) * 1000)));
    });
    window.__aulaBat = { aula: a, get estado() { return estado; }, inject: (t, p) => taps.push({ t, p }) }; // só pra teste
    if (!lerLS(LS_AJUDA, '')) { gravaLS(LS_AJUDA, '1'); setTimeout(() => { if (!gone && exec) ajuda(); }, 350); } // a ajuda abre sozinha só uma vez por aparelho
  }
  lista();
  return { el, destroy() { gone = true; if (window.__aulaMic) { try { window.__aulaMic.stop(); } catch { /* já fechou */ } window.__aulaMic = null; } if (kit.jogando) kit.jogando(false); if (estado === 'play') { try { silence(); } catch { /* sem áudio */ } } limpa(); desmontaExec(); delete window.__aulaBat; } };
}
