// Escala "de uma vez" (alunos mais avançados): escolhe a escala, a divisão e o bpm; o app dá a contagem e o metrônomo, a pessoa toca a escala
// INTEIRA sem o app esperar (na tela ou no instrumento, pelo microfone). Ninguém é corrigido durante a tocada: no fim aparece nota por nota
// se entrou no tempo, cedo, tarde, errada ou faltou. 2 tocadas limpas seguidas no mesmo bpm liberam o próximo degrau (escada de velocidade).
// A conta mora em escala-pro-logic.js (pura e testada).
import { h } from '../util.js';
import { getGame, setGame } from './base.js';
import { audio, click, silence } from '../audio.js';
import { toast } from '../ui.js';
import { micToast } from '../mic-access.js';
import { musicaPausa, musicaVolta } from './musica.js';
import { faixa } from './vivo-logic.js';
import { tocaNota, chips, chipsA4, teclado, ouvirNotas } from './vivo-ui.js';
import { linhaRolar } from './ouvido-ui.js';
import { ESCALAS, achaEscala, escalaNotas, temPreta, nomeEm, corNota } from './ouvido-logic.js';
import * as L from './escala-pro-logic.js';

const CONTAGEM = 4; // tempos de contagem antes da 1ª nota
const TXT = { ok: 'no tempo', cedo: 'cedo', tarde: 'tarde', errada: 'errada', faltou: 'faltou' };

export function escalaPro(host) {
  const root = h('div', { class: 'vv vv-escala vv-colorido vv-pro' }); host.replaceChildren(root);
  let gone = false; let mic = null; let estado = 'menu'; let iv = null; let fimT = null; let oscs = []; let eventos = []; let ultimo = null;
  const cfg = () => {
    const s = getGame('escala').pro || {}; const entrada = s.entrada === 'mic' ? 'mic' : 'tela'; const div = [1, 2, 3, 4].includes(s.div) ? s.div : 2;
    return { tipo: ESCALAS.some((e) => e.id === s.tipo) ? s.tipo : 'maior', pc: Number.isInteger(s.pc) && s.pc >= 0 && s.pc < 12 ? s.pc : 0, descer: s.descer !== false, entrada, div, bpm: L.limitaBpm(s.bpm, div, entrada), metro: s.metro === 'contagem' ? 'contagem' : 'sempre' };
  };
  const muda = (patch) => { setGame('escala', { pro: { ...(getGame('escala').pro || {}), ...patch } }); tela(); };
  const para = () => { clearInterval(iv); clearTimeout(fimT); iv = null; fimT = null; oscs.forEach((o) => { try { o.stop(); } catch { /* já parou */ } }); oscs = []; if (mic) { try { mic.stop(); } catch { /* ok */ } mic = null; } };
  const prog = () => getGame('escala').proProg || {};

  function tela() {
    para(); estado = 'menu'; ultimo = null; const c = cfg(); const usaMic = c.entrada === 'mic';
    const alvo = escalaNotas(c.pc, c.tipo, c.descer); const nome = (m) => nomeEm(m, c.pc, c.tipo); const passo = L.passoSeg(c.bpm, c.div); const max = L.bpmMaximo(c.div, c.entrada);
    const chave = L.chaveProg(c.pc, c.tipo, c.div); const melhor = (prog()[chave] || {}).melhor || 0;
    const pretas = temPreta(alvo) && !usaMic;
    const set = (v) => muda({ bpm: L.limitaBpm(v, c.div, c.entrada) });
    const passoBt = (rot, d) => h('button', { type: 'button', class: 'vv-chip vv-bpm-b', 'aria-label': `${d > 0 ? 'mais' : 'menos'} ${Math.abs(d)} bpm`, disabled: (d < 0 && c.bpm <= L.BPM_MIN) || (d > 0 && c.bpm >= max), onclick: () => set(c.bpm + d) }, rot);
    const bpmEl = h('div', { class: 'vv-bpm', role: 'group', 'aria-label': 'andamento' }, h('span', { class: 'vv-lab' }, 'velocidade'), passoBt('−5', -5), passoBt('−1', -1), h('b', { class: 'vv-bpm-n', 'aria-live': 'polite' }, `♩ = ${c.bpm}`), passoBt('+1', 1), passoBt('+5', 5),
      h('small', { class: 'vv-bpm-i' }, melhor ? `seu melhor aqui: ${melhor} bpm` : 'ainda sem marca nessa escala', c.bpm >= max ? ` · máximo desse jeito: ${max} bpm` : ''));
    const ops = h('div', { class: 'vv-ops' },
      linhaRolar('escala', ESCALAS.map((e) => [e.id, e.nome]), c.tipo, (v) => muda({ tipo: v })),
      linhaRolar('começa em', L.TONICAS.map((t, pc) => [pc, t]), c.pc, (v) => muda({ pc: v })),
      linhaRolar('percurso', [[false, 'só subir'], [true, 'subir e descer']], c.descer, (v) => muda({ descer: v })),
      linhaRolar('divisão do tempo', L.DIVS, c.div, (v) => muda({ div: v })),
      bpmEl,
      chips('como tocar', [['tela', 'na tela'], ['mic', 'no instrumento']], c.entrada, (v) => muda({ entrada: v })),
      ...(usaMic ? [chipsA4()] : []),
      chips('metrônomo', [['sempre', 'o tempo todo'], ['contagem', 'só na contagem']], c.metro, (v) => muda({ metro: v })));
    const seq = h('p', { class: 'vv-seq', 'aria-live': 'off' }, ...alvo.map((m) => h('i', { class: 'vv-n', style: `--nc:${corNota(m)}` }, nome(m)))); const spans = [...seq.children];
    const msg = h('p', { class: 'vv-msg', role: 'status', 'aria-live': 'polite' }, usaMic ? `toque a escala toda no instrumento, uma nota por vez, sem pressa de parar. com metrônomo ligado, use fone ou volume baixo pra ele não entrar no microfone. mínimo de ${PASSO_MIN_TXT(usaMic)} entre as notas.` : `toque a escala toda no teclado da tela, no andamento. ninguém corrige durante a tocada: no fim você vê nota por nota.`);
    const res = h('div', { class: 'vv-fim' }); const go = h('button', { type: 'button', class: 'vv-go' }, `▶ tocar a escala de uma vez (♩ = ${c.bpm})`);
    const kb = teclado({ notas: faixa(Math.min(...alvo), Math.max(...alvo)), nomes: true, pretas, onNota: (m) => { tocaNota(m); nota(m); kb.acende(m, 'on', 160); } });
    kb.el.querySelectorAll('[data-midi]').forEach((b) => { const m = Number(b.dataset.midi); b.style.setProperty('--nc', corNota(m)); if (!alvo.includes(m)) b.classList.add('apagada'); });
    kb.el.querySelectorAll('.vv-tecla span').forEach((sp) => { sp.textContent = nome(Number(sp.parentNode.dataset.midi)); });
    kb.trava(true);
    const kbwrap = h('div', { class: 'vv-kbwrap' }, kb.el); kbwrap.hidden = usaMic;
    root.replaceChildren(ops, seq, msg, kbwrap, go, res);

    let tIni = 0; // instante (relógio do navegador, s) da 1ª nota
    function nota(m) { if (estado !== 'jogo') return; const t = performance.now() / 1000; if (t < tIni - 0.6 * passo) return; eventos.push({ t, midi: m }); }
    async function comeca() {
      go.hidden = true; ops.hidden = true; res.replaceChildren(); musicaPausa(); spans.forEach((s) => { s.className = 'vv-n'; s.title = ''; }); eventos = [];
      if (usaMic) {
        msg.textContent = 'abrindo o microfone…';
        try { mic = await ouvirNotas((m) => nota(m)); } catch (e) { if (gone) return; toast(`${micToast(e)} vou usar a tela`); musicaVolta(); muda({ entrada: 'tela' }); return; }
        if (gone) { para(); return; }
      }
      const ctx = audio(); const beat = 60 / c.bpm; const lead = 0.3; const tc0 = ctx.currentTime + lead; const tp0 = performance.now() / 1000 + lead; tIni = tp0 + CONTAGEM * beat;
      const total = alvo.length * passo; const beats = CONTAGEM + Math.ceil(total / beat);
      for (let i = 0; i < beats; i++) {
        if (i < CONTAGEM || c.metro === 'sempre') oscs.push(click(tc0 + i * beat, i === 0 ? 2 : 1, i < CONTAGEM ? 1 : 0.8));
        if (i >= CONTAGEM && c.metro === 'sempre') for (let j = 1; j < c.div; j++) oscs.push(click(tc0 + i * beat + (j * beat) / c.div, 0, 0.7));
      }
      estado = 'jogo'; kb.trava(usaMic);
      iv = setInterval(() => {
        const agora = performance.now() / 1000;
        if (agora < tIni) { const f = Math.min(CONTAGEM, Math.max(1, Math.ceil((tIni - agora) / beat))); msg.textContent = `contagem: ${CONTAGEM - f + 1}…`; return; }
        const k = Math.min(alvo.length - 1, Math.floor((agora - tIni + 0.5 * passo) / passo));
        if (k !== ultimo) { ultimo = k; spans.forEach((s, i) => s.classList.toggle('vez', i === k)); msg.textContent = 'toque!'; }
      }, 30);
      fimT = setTimeout(acabou, (tIni - tp0) * 1000 + total * 1000 + 800 + lead * 1000);
    }
    function acabou() {
      if (gone) return; clearInterval(iv); iv = null; kb.trava(true); const evs = eventos.slice(); para(); estado = 'fim'; musicaVolta(); ops.hidden = false;
      const r = L.avalia({ alvo, passo, t0: tIni, eventos: evs, entrada: c.entrada }); window.__escalaProRes = r;
      spans.forEach((s, k) => { const it = r.itens[k]; s.classList.remove('vez'); s.classList.add(`r-${it.estado}`); s.title = TXT[it.estado]; });
      const sai = L.registra(prog(), chave, c.bpm, r.limpa, max); setGame('escala', { proProg: sai.prog });
      const lista = r.itens.filter((x) => x.estado !== 'ok').map((x) => h('li', {}, h('b', {}, nome(x.midi)), x.estado === 'errada' ? ` · ouvi ${nome(x.ouvida)}` : x.estado === 'faltou' ? ' · não ouvi' : ` · ${TXT[x.estado]} (${Math.abs(x.ms)} ms)`));
      const dica = r.limpa ? (sai.sugestao ? `limpa duas vezes seguidas em ${c.bpm}! já pode subir pra ${sai.sugestao}.` : `limpa! mais uma limpa em ${c.bpm} e eu libero o próximo degrau.`) : r.faltou === alvo.length ? 'não ouvi nada. confere o microfone ou o volume e tenta de novo.' : 'sem pressa: repete nesse mesmo bpm até ficar limpa; depois sobe.';
      const detalhe = usaMic ? `seu atraso fixo (microfone + jeito de tocar) foi ~${r.atrasoMs} ms: isso eu desconto, o que vale é ser regular.` : Math.abs(r.atrasoMs) >= 40 ? `você tende a tocar ${Math.abs(r.atrasoMs)} ms ${r.atrasoMs > 0 ? 'depois' : 'antes'} do clique; o que vale é ser regular.` : '';
      res.replaceChildren(h('div', { class: 'vv-res vv-pro-res', role: 'status' },
        h('b', { class: 'vv-res-n' }, `${r.noTempo} de ${r.n} no tempo`), h('p', {}, `${r.certas} notas certas · regularidade ±${r.regularMs} ms${r.faltou ? ` · ${r.faltou} não ouvida${r.faltou > 1 ? 's' : ''}` : ''}${r.erradas ? ` · ${r.erradas} errada${r.erradas > 1 ? 's' : ''}` : ''}`),
        h('p', { class: 'vv-pro-dica' }, dica), ...(detalhe ? [h('small', {}, detalhe)] : []), ...(lista.length ? [h('ul', { class: 'vv-pro-lista' }, ...lista)] : []),
        h('div', { class: 'vv-pro-bts' }, ...(sai.sugestao ? [h('button', { type: 'button', class: 'vv-go', onclick: () => muda({ bpm: sai.sugestao }) }, `subir pra ♩ = ${sai.sugestao}`)] : []), h('button', { type: 'button', class: 'vv-go', onclick: () => tela() }, '↻ de novo'))));
      msg.textContent = ''; try { res.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch { /* sem rolagem */ }
    }
    go.addEventListener('click', comeca);
    window.__escalaPro = { nota, get alvo() { return alvo.slice(); }, get estado() { return estado; }, get bpm() { return c.bpm; }, get tIni() { return tIni; }, get passo() { return passo; } }; // só pra teste
  }
  tela();
  return { destroy() { gone = true; para(); musicaVolta(); try { silence(); } catch { /* sem áudio */ } delete window.__escalaPro; delete window.__escalaProRes; } };
}
const PASSO_MIN_TXT = (mic) => `${Math.round(L.PASSO_MIN[mic ? 'mic' : 'tela'] * 1000)} ms`;
