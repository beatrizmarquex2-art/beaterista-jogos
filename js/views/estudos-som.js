// Estudos com som: dicionário de acordes (violão/guitarra e teclado) e ritmos de bateria. Tudo sintetizado, nada é baixado.
import { h } from '../util.js';
import { audio, out, kick, snare, hihat, tom , silence } from '../audio.js';
import { pluck } from '../instruments.js';
import { epiano, rim, bass } from '../synth.js';
import { banner } from '../ui.js';
import { abrirProva, botaoProva, sorteia } from './estudos-prova.js';
import { alunoSemCodigo, avisoCodigo } from '../amostra.js';
import { toast } from '../ui.js';

const NOMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
const CIFRA = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const NS = 'http://www.w3.org/2000/svg';
const svg = (w, hh, inner, cls) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', `0 0 ${w} ${hh}`); s.setAttribute('class', cls || ''); s.setAttribute('role', 'img'); s.innerHTML = inner; return s; };
const voltar = (href, t) => h('a', { class: 'jg-link', href }, t);

/* ---------------- acordes de violão / guitarra ---------------- */
// frets da corda mais grave (mi) pra mais aguda (mi); -1 = não toca a corda; 0 = solta
export const VIOLAO = [
  ['C', 'Dó maior', [-1, 3, 2, 0, 1, 0]], ['D', 'Ré maior', [-1, -1, 0, 2, 3, 2]], ['E', 'Mi maior', [0, 2, 2, 1, 0, 0]], ['F', 'Fá maior (pestana)', [1, 3, 3, 2, 1, 1]],
  ['G', 'Sol maior', [3, 2, 0, 0, 0, 3]], ['A', 'Lá maior', [-1, 0, 2, 2, 2, 0]], ['B', 'Si maior (pestana)', [-1, 2, 4, 4, 4, 2]],
  ['Cm', 'Dó menor (pestana)', [-1, 3, 5, 5, 4, 3]], ['Dm', 'Ré menor', [-1, -1, 0, 2, 3, 1]], ['Em', 'Mi menor', [0, 2, 2, 0, 0, 0]], ['Fm', 'Fá menor (pestana)', [1, 3, 3, 1, 1, 1]],
  ['Gm', 'Sol menor (pestana)', [3, 5, 5, 3, 3, 3]], ['Am', 'Lá menor', [-1, 0, 2, 2, 1, 0]], ['Bm', 'Si menor (pestana)', [-1, 2, 4, 4, 3, 2]],
];
const ABERTAS = [40, 45, 50, 55, 59, 64];
export function diagrama(frets) {
  const x = (i) => 26 + i * 17; const y = (f) => 30 + f * 21; let s = '';
  for (let i = 0; i < 6; i++) s += `<line x1="${x(i)}" y1="${y(0)}" x2="${x(i)}" y2="${y(5)}" stroke="#14111a" stroke-width="${2.4 - i * 0.28}"/>`;
  for (let f = 0; f <= 5; f++) s += `<line x1="${x(0)}" y1="${y(f)}" x2="${x(5)}" y2="${y(f)}" stroke="#14111a" stroke-width="${f === 0 ? 5 : 1.5}"/>`;
  frets.forEach((f, i) => { if (f < 0) s += `<text x="${x(i)}" y="22" text-anchor="middle" font-size="15" font-weight="800" fill="#BD1733">×</text>`; else if (f === 0) s += `<circle cx="${x(i)}" cy="17" r="5" fill="none" stroke="#17365B" stroke-width="2.2"/>`; else s += `<circle cx="${x(i)}" cy="${y(f) - 10.5}" r="8" fill="#17365B"/>`; });
  return svg(120, 140, s, 'ac-diag');
}
/** Som do acorde: 'acoustic' violão, 'clean' guitarra, 'baixo' (a nota mais grave do acorde, uma oitava abaixo, depois a quinta). */
function tocaViolao(frets, kind = 'acoustic') {
  const c = audio(); const t = c.currentTime + 0.05; const notas = frets.map((f, i) => (f >= 0 ? ABERTAS[i] + f : null)).filter((n) => n != null);
  if (kind === 'baixo') { const r = Math.min(...notas) - 12; bass(t, r, 0.9, 1.3); bass(t + 0.5, r + 7, 0.7, 1.1); bass(t + 0.95, r, 0.9, 1.2); return; }
  frets.forEach((f, i) => { if (f >= 0) pluck(ABERTAS[i] + f, 0.85, t + i * 0.05, kind); });
}
/** Piano simples: harmônicos que caem rápido (martelo), sem baixar nada. */
function piano(t, notas, len = 1.6) {
  const c = audio();
  notas.forEach((m, k) => {
    const f = 440 * 2 ** ((m - 69) / 12); const g = c.createGain(); const t0 = t + k * 0.012;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.3 / Math.sqrt(notas.length), t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(5200, t0); lp.frequency.exponentialRampToValueAtTime(900, t0 + 0.9); g.connect(lp).connect(out());
    [[1, 1], [2, 0.5], [3, 0.28], [4, 0.14], [5, 0.07]].forEach(([mul, a]) => { const o = c.createOscillator(); const og = c.createGain(); o.type = 'sine'; o.frequency.value = f * mul * (1 + mul * 0.0004); og.gain.value = a; o.connect(og).connect(g); o.start(t0); o.stop(t0 + len + 0.05); });
  });
}

/* ---------------- acordes de teclado ---------------- */
const TIPOS = [['maior', [0, 4, 7], ''], ['menor', [0, 3, 7], 'm']];
const BRANCAS = [0, 2, 4, 5, 7, 9, 11];
function tecladoSVG(notas) {
  // 2 oitavas: de Dó4 (60) a Si5 (83)
  const W = 26; const set = new Set(notas); let brancas = ''; let pretas = ''; let i = 0;
  for (let m = 60; m <= 83; m++) { const pc = m % 12; if (BRANCAS.includes(pc)) { const on = set.has(m); brancas += `<rect x="${i * W + 1}" y="2" width="${W - 2}" height="100" rx="4" fill="${on ? '#EBA332' : '#fffdf7'}" stroke="#14111a" stroke-width="2"/>${on ? `<text x="${i * W + W / 2}" y="94" text-anchor="middle" font-size="9" font-weight="800" fill="#14111a">${CIFRA[pc]}</text>` : ''}`; i++; } }
  i = 0;
  for (let m = 60; m <= 83; m++) { const pc = m % 12; if (BRANCAS.includes(pc)) { i++; continue; } const on = set.has(m); pretas += `<rect x="${i * W - 8}" y="2" width="16" height="62" rx="3" fill="${on ? '#d3122f' : '#14111a'}"/>`; }
  return svg(14 * W + 2, 106, brancas + pretas, 'ac-teclado');
}
const acorde = (raiz, tipo) => TIPOS[tipo][1].map((n) => 60 + raiz + n);

export function acordesView(host, parts = []) {
  const sem = alunoSemCodigo(); // plano grátis: só a 1ª aba (violão e guitarra); o teclado abre com o código
  const aba = parts[0] === 'teclado' && !sem ? 'teclado' : 'violao';
  host.append(banner('Dicionário de acordes', 'veja, ouça e toque'), h('div', { class: 'pad-x', style: 'display:grid;gap:12px' }, voltar('#/estudos/melodia', '‹ estudos'),
    h('div', { class: 'es-areas', style: 'grid-template-columns:1fr 1fr' },
      h('a', { class: `es-area${aba === 'violao' ? ' on' : ''}`, href: '#/estudos/acordes/violao', style: '--c:#17365B;--f:#fff' }, h('img', { class: 'es-ai', src: 'assets/jogos/instrumentos/violao.webp', alt: '', width: 34, height: 34, decoding: 'async', draggable: 'false' }), h('b', {}, 'violão e guitarra')),
      h('a', { class: `es-area${aba === 'teclado' ? ' on' : ''}${sem ? ' trav' : ''}`, href: sem ? '#/estudos/acordes/violao' : '#/estudos/acordes/teclado', style: '--c:#17365B;--f:#fff', onclick: sem ? () => toast('🔒 os acordes de teclado abrem com o código de aluno') : null }, h('img', { class: 'es-ai', src: 'assets/jogos/instrumentos/teclado.webp', alt: '', width: 34, height: 34, decoding: 'async', draggable: 'false' }), h('b', {}, sem ? 'teclado 🔒' : 'teclado'))),
    sem ? avisoCodigo('plano grátis: a 1ª aba, violão e guitarra. com o código de aluno abre também o teclado.') : null,
    aba === 'violao' ? violaoLista() : tecladoLista()));
}
const ouvirBtn = (t, fn, aria) => h('button', { type: 'button', class: 'ac-ouvir', 'aria-label': aria, onclick: () => { silence(); fn(); } }, t);
const pegaOutros = (arr, atual, n) => sorteia(arr.filter((x) => x !== atual)).slice(0, n);
function provaViolao(item) {
  const [cifra, nome, frets] = item; const menor = /m$/.test(cifra);
  abrirProva({ chave: `acorde|violao|${cifra}`, titulo: `acorde ${cifra}`, rodadas: [
    { enun: h('span', {}, 'qual é o nome deste acorde?', diagrama(frets)), opcoes: [item, ...pegaOutros(VIOLAO, item, 3)].map((x) => ({ rot: `${x[0]} · ${x[1].replace(/ \(.*/, '')}`, ok: x === item })) },
    { enun: `qual é o desenho do acorde ${cifra} (${nome.replace(/ \(.*/, '')})?`, opcoes: [item, ...pegaOutros(VIOLAO, item, 2)].map((x) => ({ rot: () => diagrama(x[2]), ok: x === item })) },
    { enun: 'ouça: este acorde é maior ou menor?', ouvir: () => tocaViolao(frets, 'acoustic'), opcoes: [{ rot: 'maior (alegre)', ok: !menor }, { rot: 'menor (triste)', ok: menor }] }] });
}
function violaoLista() {
  const lista = h('div', { class: 'ac-grid' });
  lista.replaceChildren(...VIOLAO.map(([cifra, nome, frets]) => h('div', { class: 'ac-card' },
    h('b', { class: 'ac-cifra' }, cifra), diagrama(frets), h('small', {}, nome),
    h('div', { class: 'ac-sons' }, ouvirBtn('🎸 violão', () => tocaViolao(frets, 'acoustic'), `ouvir ${nome} no violão`), ouvirBtn('⚡ guitarra', () => tocaViolao(frets, 'clean'), `ouvir ${nome} na guitarra`), ouvirBtn('🎵 baixo', () => tocaViolao(frets, 'baixo'), `ouvir ${nome} no baixo`)), botaoProva(() => provaViolao([cifra, nome, frets])))));
  return h('div', { style: 'display:grid;gap:10px' }, h('p', { class: 'muted' }, '× = não toca a corda · ○ = corda solta · bolinha azul = onde pôr o dedo. escolha em qual instrumento ouvir.'), lista);
}
function provaTeclado(r, tipo) {
  const cod = (a, b) => `${a}|${b}`; const todos = NOMES.flatMap((_, k) => TIPOS.map((_t, t) => [k, t])); const eu = todos.find(([k, t]) => k === r && t === tipo);
  const nm = ([k, t]) => `${CIFRA[k]}${TIPOS[t][2]} · ${NOMES[k]} ${TIPOS[t][0]}`; const outros = (n) => sorteia(todos.filter((x) => x !== eu)).slice(0, n);
  abrirProva({ chave: `acorde|teclado|${cod(r, tipo)}`, titulo: `acorde ${CIFRA[r]}${TIPOS[tipo][2]}`, rodadas: [
    { enun: h('span', {}, 'qual é o nome deste acorde?', tecladoSVG(acorde(r, tipo))), opcoes: [eu, ...outros(3)].map((x) => ({ rot: nm(x), ok: x === eu })) },
    { enun: `qual teclado mostra o acorde ${nm(eu)}?`, opcoes: [eu, ...outros(2)].map((x) => ({ rot: () => tecladoSVG(acorde(x[0], x[1])), ok: x === eu })) },
    { enun: 'ouça: este acorde é maior ou menor?', ouvir: () => piano(audio().currentTime + 0.05, acorde(r, tipo)), opcoes: TIPOS.map(([n], t) => ({ rot: n, ok: t === tipo })) }] });
}
function tecladoLista() {
  const grade = h('div', { class: 'ac-grid' });
  const card = (r, tipo) => { const notas = acorde(r, tipo); const nome = `${NOMES[r]} ${TIPOS[tipo][0]}`;
    return h('div', { class: 'ac-card wide' }, h('b', { class: 'ac-cifra' }, `${CIFRA[r]}${TIPOS[tipo][2]}`), tecladoSVG(notas), h('small', {}, nome),
      h('div', { class: 'ac-sons' }, ouvirBtn('🎹 piano', () => piano(audio().currentTime + 0.05, notas), `ouvir ${nome} no piano`), ouvirBtn('⚡ elétrico', () => epiano(audio().currentTime + 0.05, notas, 1.4, 1), `ouvir ${nome} no piano elétrico`)), botaoProva(() => provaTeclado(r, tipo))); };
  let tipo = 0; const draw = () => grade.replaceChildren(...NOMES.map((_, r) => card(r, tipo))); draw();
  return h('div', { style: 'display:grid;gap:10px' }, h('p', { class: 'muted' }, 'as teclas douradas e vermelhas formam o acorde. escolha piano ou elétrico pra ouvir.'),
    h('div', { class: 'jg jg-seg', role: 'radiogroup', 'aria-label': 'tipo de acorde' }, ...TIPOS.map(([nome], i) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(tipo === i), onclick: (e) => { tipo = i; e.currentTarget.parentElement.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-checked', String(k === i))); draw(); } }, nome))), grade);
}

/* ---------------- ritmos de bateria ---------------- */
// 16 passos (semicolcheias): 1 e & a 2 e & a 3 e & a 4 e & a
export const RITMOS = [
  { id: 'rock1', nome: 'Rock 1', bpm: 100, hh: [0, 2, 4, 6, 8, 10, 12, 14], sn: [4, 12], bd: [0, 8] },
  { id: 'rock2', nome: 'Rock 2', bpm: 100, hh: [0, 2, 4, 6, 8, 10, 12, 14], sn: [4, 12], bd: [0, 6, 8] }, // bumbo no 1, no "e" do 2 e no 3 (antes o 2º bumbo caía junto da caixa e soava igual ao Rock 1)
  { id: 'rock3', nome: 'Rock 3', bpm: 100, hh: [0, 2, 4, 6, 8, 10, 12, 14], sn: [4, 12], bd: [0, 8, 10] },
  { id: 'pop', nome: 'Pop', bpm: 100, hh: [0, 2, 4, 6, 8, 10, 12, 14], sn: [4, 12], bd: [0, 4, 8, 12] },
  { id: 'reggaeton', nome: 'Reggaeton', bpm: 94, hh: [0, 2, 4, 6, 8, 10, 12, 14], sn: [3, 6, 11, 14], bd: [0, 4, 8, 12] },
  { id: 'samba', nome: 'Samba simplificado', bpm: 100, hh: [0, 2, 4, 6, 8, 10, 12, 14], su: [4, 12], rm: [2, 6, 10, 14], bd: [0, 8] },
  { id: 'baiao', nome: 'Baião', bpm: 100, hh: [0, 2, 4, 6, 8, 10, 12, 14], rm: [4, 12], bd: [0, 6, 8, 14] },
];
const LINHAS = [['hh', 'chimbal', '#5b8dd6'], ['ho', 'chimbal aberto', '#7fb0f0'], ['rm', 'aro', '#a77bff'], ['sn', 'caixa', '#e2554f'], ['fan', 'caixa suave', '#f19a96'], ['su', 'surdo', '#e0b043'], ['bd', 'bumbo', '#3fae5a']];
const CONTA = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];
function tocaPasso(r, i, t) {
  const has = (a) => a && a.includes(i);
  if (has(r.bd)) kick(t, 0.95); if (has(r.sn)) snare(t, 0.95); if (has(r.fan)) snare(t, 0.25); if (has(r.su)) tom(t, 92, 1); if (has(r.rm)) rim(t, 0.55);
  if (has(r.ho)) hihat(t, 0.6, true); else if (has(r.hh)) hihat(t, i % 4 === 0 ? 0.8 : 0.5);
}
const PAUTA = { hh: [38, 'x'], ho: [38, 'o'], rm: [59, 'x'], sn: [59, 'n'], su: [69, 'n'], bd: [79, 'n'] };
/** Partitura de bateria (uma pauta, 4/4, 16 passos): cabeças coloridas, hastes e ligaduras por tempo. */
function partitura(r) {
  const X = (i) => 46 + i * 18.4; const COR = Object.fromEntries(LINHAS.map(([k, , c]) => [k, c])); let s = '';
  for (let i = 0; i < 16; i++) s += `<rect class="pc" data-i="${i}" x="${X(i) - 9}" y="8" width="18" height="118" rx="5"/>`;
  [44, 54, 64, 74, 84].forEach((y) => { s += `<line x1="30" x2="346" y1="${y}" y2="${y}" stroke="#14111a" stroke-width="1.4"/>`; });
  s += '<rect x="9" y="54" width="4.5" height="20" fill="#14111a"/><rect x="18" y="54" width="4.5" height="20" fill="#14111a"/><line x1="346" x2="346" y1="44" y2="84" stroke="#14111a" stroke-width="3"/>';
  for (const k of Object.keys(PAUTA)) for (const i of r[k] || []) {
    const [y, f] = PAUTA[k]; const x = X(i); const c = COR[k];
    if (f === 'n') s += `<ellipse cx="${x}" cy="${y}" rx="5.6" ry="4.2" transform="rotate(-20 ${x} ${y})" fill="${c}" stroke="#14111a" stroke-width="1.2"/>`;
    else { s += `<path d="M${x - 4.5} ${y - 4.5}L${x + 4.5} ${y + 4.5}M${x + 4.5} ${y - 4.5}L${x - 4.5} ${y + 4.5}" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`; if (f === 'o') s += `<circle cx="${x}" cy="${y - 10}" r="3.4" fill="none" stroke="${c}" stroke-width="2"/>`; }
  }
  const grupo = (keys, up) => {
    const by = up ? 12 : 108; const steps = [...new Set(keys.flatMap((k) => r[k] || []))].sort((a, b) => a - b); if (!steps.length) return;
    const ys = (i) => keys.filter((k) => (r[k] || []).includes(i)).map((k) => PAUTA[k][0]); const sx = (i) => X(i) + (up ? 5.4 : -5.4);
    for (const i of steps) { const y0 = up ? Math.max(...ys(i)) : Math.min(...ys(i)); s += `<line x1="${sx(i)}" x2="${sx(i)}" y1="${y0}" y2="${by}" stroke="#14111a" stroke-width="1.7"/>`; }
    for (let b = 0; b < 4; b++) {
      const n = steps.filter((i) => i >= b * 4 && i < b * 4 + 4); if (!n.length) continue; const sg = up ? 1 : -1;
      if (n.length > 1) {
        s += `<line x1="${sx(n[0])}" x2="${sx(n[n.length - 1])}" y1="${by}" y2="${by}" stroke="#14111a" stroke-width="4"/>`;
        for (let j = 0; j < n.length - 1; j++) if (n[j + 1] - n[j] === 1) s += `<line x1="${sx(n[j])}" x2="${sx(n[j + 1])}" y1="${by + 6 * sg}" y2="${by + 6 * sg}" stroke="#14111a" stroke-width="3"/>`;
      } else if (n[0] % 4 !== 0) { const fl = n[0] % 2 ? 2 : 1; for (let q = 0; q < fl; q++) s += `<path d="M${sx(n[0])} ${by + q * 6 * sg}q10 ${7 * sg} 6 ${15 * sg}" stroke="#14111a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`; }
    }
  };
  grupo(['hh', 'ho', 'rm', 'sn', 'su'], true); grupo(['bd'], false);
  for (let b = 0; b < 4; b++) s += `<text x="${X(b * 4)}" y="124" text-anchor="middle" font-size="12" font-weight="800" fill="#BD1733">${b + 1}</text>`;
  return svg(352, 130, s, 'rt-part');
}

const ROT = (xs) => xs.map((i) => CONTA[i]).join(' · ') || '—';
function provaRitmo(r) {
  const base = r.sn || r.su || r.rm || r.bd; const nomeBase = r.sn ? 'caixa' : r.su ? 'surdo' : r.rm ? 'aro' : 'bumbo'; const outros = RITMOS.filter((x) => x !== r);
  const distr = (campo, cert) => { const v = new Set([ROT(cert)]); for (const x of sorteia(outros)) { const t = ROT(x[campo] || x.bd); if (!v.has(t)) v.add(t); if (v.size >= 3) break; } return [...v]; };
  const nb = r.bd.length; const nums = [...new Set([nb, nb + 1, Math.max(1, nb - 1), nb + 2])].slice(0, 4);
  abrirProva({ chave: `ritmo|${r.id}`, titulo: r.nome, rodadas: [
    { enun: 'ouça: que ritmo é este?', ouvir: () => { const c = audio(); const t0 = c.currentTime + 0.05; const sp = 60 / r.bpm / 4; for (let i = 0; i < 16; i++) tocaPasso(r, i, t0 + i * sp); }, opcoes: [r, ...sorteia(outros).slice(0, 3)].map((x) => ({ rot: x.nome, ok: x === r })) },
    { enun: `em quais momentos do compasso cai a ${nomeBase}?`, opcoes: distr(r.sn ? 'sn' : r.su ? 'su' : r.rm ? 'rm' : 'bd', base).map((t) => ({ rot: t, ok: t === ROT(base) })) },
    { enun: `quantas batidas de bumbo tem neste compasso do ${r.nome}?`, opcoes: nums.map((n) => ({ rot: String(n), ok: n === nb })) }] });
}
export function ritmosView(host) {
  let idx = 0; let atual = RITMOS[0]; let bpm = atual.bpm; let tocando = false; let timer = 0; let step = 0; let next = 0; let celulas = [];
  const grade = h('div', { class: 'rt-grade', role: 'table', 'aria-label': 'ritmo em 16 passos' }); const titulo = h('h2', { class: 'rt-t', 'aria-live': 'polite' });
  const pauta = h('div', { class: 'rt-pauta' }); const pontos = h('div', { class: 'rt-dots', 'aria-hidden': 'true' });
  const botao = h('button', { type: 'button', class: 'btn primary rt-play' }); const bpmOut = h('output', { class: 'rt-bpm' });
  const marca = (i) => celulas.forEach((c) => c.classList.toggle('agora', +c.dataset.i === i));
  const parar = () => { tocando = false; clearInterval(timer); timer = 0; marca(-1); botao.textContent = '▶ ouvir'; };
  const tick = () => { const c = audio(); const sp = 60 / bpm / 4; while (next < c.currentTime + 0.12) { tocaPasso(atual, step, next); const s = step; setTimeout(() => { if (tocando) marca(s); }, Math.max(0, (next - c.currentTime) * 1000)); next += sp; step = (step + 1) % 16; } };
  const toggle = () => { if (tocando) { parar(); return; } const c = audio(); silence(); tocando = true; step = 0; next = audio().currentTime + 0.08; botao.textContent = '■ parar'; tick(); timer = setInterval(tick, 25); };
  botao.addEventListener('click', toggle);
  const desenha = () => {
    titulo.textContent = atual.nome; bpmOut.textContent = `${bpm} BPM`; celulas = [];
    pontos.replaceChildren(...RITMOS.map((_, k) => h('i', { class: k === idx ? 'on' : '' })));
    const linhas = LINHAS.filter(([k]) => (atual[k] || []).length);
    grade.replaceChildren(h('div', { class: 'rt-linha rt-conta' }, h('span', { class: 'rt-n' }, ''), ...CONTA.map((c, i) => h('i', { class: i % 4 === 0 ? 'forte' : '' }, c))),
      ...linhas.map(([k, nome, cor]) => h('div', { class: 'rt-linha', style: `--c:${cor}` }, h('span', { class: 'rt-n' }, nome), ...CONTA.map((_, i) => { const c = h('i', { class: (atual[k] || []).includes(i) ? 'on' : '', 'data-i': String(i) }); celulas.push(c); return c; }))));
    const pt = partitura(atual); pt.querySelectorAll('rect.pc').forEach((r) => celulas.push(r)); pauta.replaceChildren(pt);
  };
  const vai = (d) => { const novo = (idx + d + RITMOS.length) % RITMOS.length; if (alunoSemCodigo() && novo !== 0) { toast('🔒 os outros ritmos abrem com o código de aluno. o 1º é grátis!'); return; } parar(); idx = novo; atual = RITMOS[idx]; bpm = atual.bpm; desenha(); }; // plano grátis: só o 1º ritmo
  const seta = (d, t, rot) => h('button', { type: 'button', class: 'rt-seta', 'aria-label': rot, onclick: () => vai(d) }, t);
  host.append(banner('Ritmos de bateria', 'veja o desenho e ouça'), h('div', { class: 'pad-x', style: 'display:grid;gap:12px' }, voltar('#/estudos/ritmo', '‹ estudos'),
    alunoSemCodigo() ? avisoCodigo('plano grátis: o 1º ritmo. com o código de aluno você ouve todos os ritmos de bateria.') : null,
    h('section', { class: 'card pad rt-box' },
      h('div', { class: 'rt-nav' }, seta(-1, '‹', 'ritmo anterior'), h('div', { class: 'rt-cur' }, titulo, pontos), seta(1, '›', 'próximo ritmo')),
      grade, pauta,
      h('div', { class: 'rt-ctl' }, botao, botaoProva(() => provaRitmo(atual)), h('span', { class: 'mem-step' }, h('button', { type: 'button', 'aria-label': 'mais devagar', onclick: () => { bpm = Math.max(50, bpm - 5); bpmOut.textContent = `${bpm} BPM`; } }, '−'), bpmOut, h('button', { type: 'button', 'aria-label': 'mais rápido', onclick: () => { bpm = Math.min(160, bpm + 5); bpmOut.textContent = `${bpm} BPM`; } }, '+'))))));
  botao.textContent = '▶ ouvir'; desenha();
  return () => { parar(); };
}
