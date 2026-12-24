import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../js/natal/logic.js';
import { GRADE, PALAVRAS, GRADE2, PALAVRAS2, FIGURAS_TEMPO, BONECO_NIVEIS, SINOS_LACUNAS, MEMORIA_RODADAS, CARTAS, FASES, SINOS, SINOS_SEQ, MEMORIA_PARES } from '../js/natal/dados.js';
import * as L from '../js/figurinhas/album-logic.js';
import { temNatal } from '../js/figurinhas/natal-evento.js';

const t = (dia, h, m = 0) => Date.parse(`2026-12-${dia}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00-03:00`);
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; }; // rng previsível

test('janela: abre 25/12 às 09h e vai até o fim do dia 30/12 (Brasília), nem um minuto fora', () => {
  assert.equal(N.janela(t(24, 18)), 'antes'); assert.equal(N.janela(t(25, 8, 59)), 'antes'); assert.equal(N.janela(t(25, 9)), 'aberto');
  assert.equal(N.janela(t(30, 23, 59)), 'aberto'); assert.equal(N.janela(Date.parse('2026-12-31T00:00:00-03:00')), 'encerrado');
  assert.equal(N.podeJogar(t(27, 12)), true); assert.equal(N.podeJogar(Date.parse('2026-12-31T00:30:00-03:00')), false);
  assert.equal(N.faltaParaInicio(t(25, 8)), 3600 * 1000);
});

test('grade 11×11 e as 3 palavras batem com as letras (horizontal, vertical e diagonal)', () => {
  assert.equal(GRADE.length, 11); assert.ok(GRADE.every((l) => l.length === 11));
  for (const p of PALAVRAS) assert.equal(p.cells.map(([l, c]) => GRADE[l][c]).join(''), p.normal, p.texto);
  assert.deepEqual(PALAVRAS.map((p) => p.normal), ['JINGLEBELL', 'NOITEFELIZ', 'BOMNATAL']);
});

test('seleção: toque no início e no fim vale nos dois sentidos; linha torta não vale; errar não pune', () => {
  const j = N.celulasEntre(1, 0, 1, 9); assert.equal(N.palavraDaSelecao(j), 0);
  assert.equal(N.palavraDaSelecao(N.celulasEntre(1, 9, 1, 0)), 0); // ordem inversa
  assert.equal(N.palavraDaSelecao(N.celulasEntre(0, 10, 9, 10)), 1);
  assert.equal(N.palavraDaSelecao(N.celulasEntre(3, 0, 10, 7)), 2); // diagonal
  assert.equal(N.palavraDaSelecao(N.celulasEntre(10, 7, 3, 0)), 2);
  assert.equal(N.celulasEntre(0, 0, 2, 5), null); // não é reta
  assert.equal(N.palavraDaSelecao(N.celulasEntre(2, 0, 2, 5)), -1); // errou: só devolve -1, sem estado de penalidade
  assert.equal(N.palavraDaSelecao(N.celulasEntre(1, 0, 1, 9), [0]), -1); // já achada
});

test('figuras: 3 perguntas, alternativas embaralhadas e a certa sempre presente', () => {
  const q = N.criarFiguras(seq(0.1, 0.9, 0.4)); assert.equal(q.length, 3);
  assert.deepEqual(q.map((x) => x.resposta).sort(), ['Mínima', 'Semicolcheia', 'Semínima']);
  for (const x of q) { assert.deepEqual([...x.opcoes].sort(), ['Mínima', 'Semicolcheia', 'Semínima']); assert.equal(N.respostaFigura(x, x.resposta), true); assert.equal(N.respostaFigura(x, 'Mínima' === x.resposta ? 'Semínima' : 'Mínima'), false); }
});

test('boneco: só MI no índice 2 e LÁ no índice 5; nota errada não entra; completa com as duas', () => {
  let b = N.criarBoneco(); assert.deepEqual(b.slots, ['DÓ', 'RÉ', null, 'FÁ', 'SOL', null, 'SI', 'DÓ']); assert.deepEqual([...b.opcoes].sort(), ['DÓ', 'FÁ', 'LÁ', 'MI']);
  assert.deepEqual(N.lacunasAbertas(b), [2, 5]);
  let r = N.colocarNota(b, 2, 'LÁ'); assert.equal(r.ok, false); assert.deepEqual(N.lacunasAbertas(r.b), [2, 5]);
  r = N.colocarNota(b, 0, 'MI'); assert.equal(r.ok, false); // não é lacuna
  r = N.colocarNota(b, 2, 'MI'); assert.equal(r.ok, true); b = r.b; assert.equal(N.lacunasPreenchidas(b), 1); assert.equal(N.bonecoCompleto(b), false);
  assert.equal(N.colocarNota(b, 2, 'MI').ok, false); // já preenchida
  r = N.colocarNota(b, 5, 'LÁ'); assert.equal(r.ok, true); assert.equal(N.bonecoCompleto(r.b), true);
});

test('memória: 8 cartas, 4 pares, par certo fica, erro trava o 3º toque, acerto dos 4 termina', () => {
  let m = N.criarMemoria(seq(0.3, 0.7, 0.1, 0.9)); assert.equal(m.cartas.length, 8);
  const por = {}; m.cartas.forEach((c, i) => { (por[c.par] ||= []).push(i); }); assert.equal(Object.keys(por).length, MEMORIA_PARES.length); assert.ok(Object.values(por).every((v) => v.length === 2));
  const [p1, p2, p3, p4] = Object.values(por);
  let r = N.virarCarta(m, p1[0]); assert.equal(r.r, 'virou'); m = r.m;
  r = N.virarCarta(m, p1[0]); assert.equal(r.r, 'ignorado'); // mesma carta
  r = N.virarCarta(m, p2[0]); assert.equal(r.r, 'erro'); m = r.m; assert.equal(m.trava, true);
  const livre = p3[0]; assert.equal(N.virarCarta(m, livre).r, 'ignorado'); // 3º toque bloqueado
  m = N.esconderErradas(m); assert.equal(m.viradas.length, 0); assert.equal(m.trava, false);
  for (const [i, par] of [p1, p2, p3, p4].entries()) { let a = N.virarCarta(m, par[0]); m = a.m; a = N.virarCarta(m, par[1]); m = a.m; assert.equal(a.r, i === 3 ? 'fim' : 'par'); }
  assert.equal(N.memoriaCompleta(m), true); assert.equal(N.virarCarta(m, p1[0]).r, 'ignorado'); // par certo continua visível
});

test('sinos: melodia de 23 notas na ordem pedida; fora de ordem não avança e dá a pista; luzes em 5 etapas', () => {
  const seq = 'MI MI MI MI MI MI MI SOL DÓ RÉ MI FÁ FÁ FÁ MI MI MI RÉ MI RÉ MI RÉ SOL'.split(' ');
  assert.deepEqual(SINOS_SEQ, seq); assert.equal(SINOS_SEQ.length, 23);
  const idx = (n) => SINOS.findIndex((s) => s.nota === n);
  let r = N.tocarSino(0, idx('SOL')); assert.equal(r.ok, false); assert.equal(r.prog, 0); assert.equal(r.dica, 'MI');
  let prog = 0; const acesas = [];
  for (const n of seq) { r = N.tocarSino(prog, idx(n)); assert.equal(r.ok, true); prog = r.prog; acesas.push(N.luzesAcesas(prog).length); }
  assert.equal(r.fim, true); assert.equal(prog, 23); assert.equal(N.luzesAcesas(23).length, 5); assert.equal(N.luzesAcesas(23).at(-1), SINOS[4].luz);
  assert.equal(N.luzesAcesas(0).length, 0); assert.deepEqual([...new Set(acesas)], [0, 1, 2, 3, 4, 5]); // sobe de uma em uma, só chega a 5 no fim
  assert.ok(Math.abs(SINOS[0].hz - 261.63) < 0.1 && Math.abs(SINOS[4].hz - 392) < 0.1);
});

test('recompensas: 4 figurinhas, uma por fase, sem duplicar ao repetir a fase nem ao recarregar', () => {
  assert.equal(CARTAS.length, 4); assert.deepEqual(CARTAS.map((c) => c.nome), ['Paul Noel', 'Paul Decora o Natal', 'A Surpresa Musical', 'Paul Estuda no Natal']);
  assert.equal(FASES.length, 5); assert.equal(CARTAS.filter((c) => c.fase === 'memoria').length, 0); // memória não gera quinta figurinha
  let s = L.emptyState(); assert.equal(N.concluido(s), false);
  let r = N.concluirFase(s, 'caca'); assert.equal(r.carta.nome, 'Paul Estuda no Natal'); s = r.state;
  const again = N.concluirFase(s, 'caca'); assert.equal(again.carta, null); assert.equal(again.state, s); // repetir não duplica
  assert.deepEqual(s.nat.cards, ['N01']);
  s = JSON.parse(JSON.stringify(s)); // "recarregar"
  assert.equal(N.concluirFase(s, 'caca').carta, null);
  s = N.concluirFase(s, 'figuras').state; assert.equal(N.proximaFase(s), 'boneco');
  r = N.concluirFase(s, 'boneco'); assert.equal(r.carta.nome, 'Paul Noel'); s = r.state;
  r = N.concluirFase(s, 'memoria'); assert.equal(r.carta, null); s = r.state; assert.equal(N.cartasGanhas(s).length, 3); assert.equal(N.concluido(s), false);
  r = N.concluirFase(s, 'sinos'); assert.equal(r.carta.nome, 'Paul Decora o Natal'); s = r.state;
  assert.equal(N.concluido(s), true); assert.equal(N.contagemAlbum(s), '4/4'); assert.equal(s.nat.cards.length, 4);
  assert.equal(N.proximaFase(s), null);
});

test('ordem linear: só abre a fase depois das anteriores', () => {
  let s = L.emptyState(); assert.equal(N.liberada(s, 'caca'), true); assert.equal(N.liberada(s, 'figuras'), false);
  s = N.concluirFase(s, 'caca').state; assert.equal(N.liberada(s, 'figuras'), true); assert.equal(N.liberada(s, 'memoria'), false);
  assert.equal(N.liberada(s, 'caca'), true); // repetir pode
});

test('álbum: sincronizar com a nuvem junta o evento (união) e nunca apaga; sameProgress enxerga o evento', () => {
  const a = N.concluirFase(N.concluirFase(L.emptyState(), 'caca').state, 'figuras').state;
  const b = N.concluirFase(L.emptyState(), 'caca').state;
  const m = L.mergeStates(a, b); assert.deepEqual(m.nat.cards, ['N01', 'N02']); assert.equal(N.faseFeita(m, 'figuras'), true);
  assert.deepEqual(L.mergeStates(b, a).nat.cards, ['N01', 'N02']);
  assert.equal(L.mergeStates(L.emptyState(), L.emptyState()).nat, undefined); // sem evento, nada muda no estado dos alunos
  assert.equal(L.sameProgress(a, b), false); assert.equal(L.sameProgress(a, JSON.parse(JSON.stringify(a))), true);
  assert.equal(L.sameProgress(L.emptyState(), L.emptyState()), true);
});

test('Super Álbum: a carta do evento aparece destrancada só pra quem ganhou', () => {
  const s = N.concluirFase(L.emptyState(), 'caca').state;
  assert.equal(temNatal(s, { codigo: 'N01' }), true); assert.equal(temNatal(s, { codigo: 'N04' }), false); assert.equal(temNatal(L.emptyState(), { codigo: 'N01' }), false);
});

/* ---------- fase 2 de cada jogo ---------- */
const ocorrencias = (grade, palavra) => { let n = 0; const R = grade.length; for (let r = 0; r < R; r++) for (let c = 0; c < R; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]]) { let ok = true; for (let i = 0; i < palavra.length && ok; i++) { const rr = r + dr * i, cc = c + dc * i; ok = rr >= 0 && cc >= 0 && rr < R && cc < R && grade[rr][cc] === palavra[i]; } if (ok) n++; } return n; };

test('caça-palavras 2: 5 palavras, cada uma uma única vez, nas células certas', () => {
  assert.deepEqual(PALAVRAS2.map((p) => p.texto), ['PRESENTE', 'ESTRELA', 'CORAL', 'HARMONIA', 'LUZ']);
  assert.equal(GRADE2.length, 11); assert.ok(GRADE2.every((l) => l.length === 11));
  for (const p of PALAVRAS2) { assert.equal(p.cells.map(([l, c]) => GRADE2[l][c]).join(''), p.normal); assert.equal(ocorrencias(GRADE2, p.normal), 1, p.texto); }
  const achadas = []; for (const [i, p] of PALAVRAS2.entries()) { assert.equal(N.palavraDaSelecao(p.cells, achadas, PALAVRAS2), i); assert.equal(N.palavraDaSelecao([...p.cells].reverse(), achadas, PALAVRAS2), i); achadas.push(i); }
  assert.equal(N.palavraDaSelecao(PALAVRAS[0].cells, [], PALAVRAS2), -1); // palavras do nível 1 não valem no 2
});

test('figuras 2: quanto tempo vale cada uma', () => {
  assert.deepEqual(FIGURAS_TEMPO.map((q) => q.id).sort(), ['minima', 'semicolcheia', 'seminima']);
  const qs = N.criarFigurasTempo(); assert.equal(qs.length, 3);
  for (const q of qs) { assert.equal(q.opcoes.length, 3); assert.equal(N.respostaFigura(q, q.id), true); assert.equal(N.respostaFigura(q, q.opcoes.find((o) => o !== q.id)), false); }
  assert.match(FIGURAS_TEMPO.find((q) => q.id === 'minima').pergunta, /2 tempos/); assert.match(FIGURAS_TEMPO.find((q) => q.id === 'semicolcheia').pergunta, /1\/4/);
});

test('boneco: 3 rodadas (2 lacunas, 4 lacunas subindo, 3 lacunas descendo) com bolas misturadas', () => {
  assert.equal(BONECO_NIVEIS.length, 3); assert.deepEqual(BONECO_NIVEIS.map((n) => Object.keys(n.faltam).length), [2, 4, 3]);
  assert.deepEqual(BONECO_NIVEIS[1].seq, ['DÓ', 'RÉ', 'MI', 'FÁ', 'SOL', 'LÁ', 'SI', 'DÓ']);
  assert.deepEqual(BONECO_NIVEIS[2].seq, ['DÓ', 'SI', 'LÁ', 'SOL', 'FÁ', 'MI', 'RÉ', 'DÓ']);
  assert.deepEqual(Object.values(BONECO_NIVEIS[2].faltam), ['FÁ', 'MI', 'RÉ']);
  for (let nv = 0; nv < 3; nv++) {
    let b = N.criarBoneco(Math.random, nv); const n = Object.keys(b.faltam).length; assert.equal(N.lacunasAbertas(b).length, n); assert.equal(N.estagioBoneco(b), 0);
    const idx0 = +Object.keys(b.faltam)[0]; const errada = b.opcoes.find((o) => o !== b.faltam[idx0]); assert.equal(N.colocarNota(b, idx0, errada).ok, false);
    let k = 0; for (const [i, nota] of Object.entries(b.faltam)) { const r = N.colocarNota(b, +i, nota); assert.equal(r.ok, true); b = r.b; k++; assert.equal(N.estagioBoneco(b), k === n ? 2 : 1); }
    assert.equal(N.bonecoCompleto(b), true); assert.deepEqual(b.slots, BONECO_NIVEIS[nv].seq);
  }
});

test('sinos 2: só as notas que faltam (3 MI, 3 FÁ, SOL final), na ordem, com luzes em etapas', () => {
  assert.deepEqual(SINOS_LACUNAS.map((l) => l.map((i) => SINOS_SEQ[i])), [['MI', 'MI', 'MI'], ['FÁ', 'FÁ', 'FÁ'], ['SOL']]);
  const idx = (n) => SINOS.findIndex((s) => s.nota === n);
  for (let nv = 0; nv < 3; nv++) {
    let g = N.criarLacunas(nv); assert.equal(N.nLuzesLacunas(g), 0);
    const certa = SINOS_SEQ[g.falta[0]]; const errada = SINOS.find((s) => s.nota !== certa).nota; let r = N.tocarLacuna(g, idx(errada)); assert.equal(r.ok, false); assert.equal(r.dica, certa);
    for (const pos of g.falta) { r = N.tocarLacuna(g, idx(SINOS_SEQ[pos])); assert.equal(r.ok, true); g = r.g; }
    assert.equal(r.fim, true); assert.equal(N.nLuzesLacunas(g), 5);
  }
});

test('memória em 3 rodadas: 4, 6 e 8 pares, sem figura repetida e fechando com o total certo', () => {
  assert.deepEqual(MEMORIA_RODADAS.map((r) => r.length), [4, 6, 8]);
  assert.deepEqual(MEMORIA_RODADAS[0].map((p) => p.nome), ['Rena', 'Papai Noel', 'Biscoito de Natal', 'Meia de Natal']);
  for (const pares of MEMORIA_RODADAS) {
    assert.equal(new Set(pares.map((p) => p.id)).size, pares.length); assert.equal(new Set(pares.map((p) => p.img)).size, pares.length);
    let m = N.criarMemoria(Math.random, pares); assert.equal(m.cartas.length, pares.length * 2); assert.equal(m.total, pares.length);
    const por = {}; m.cartas.forEach((c, i) => (por[c.par] ||= []).push(i));
    for (const [k, [a, b]] of Object.values(por).entries()) { let r = N.virarCarta(m, a); m = r.m; r = N.virarCarta(m, b); m = r.m; assert.equal(r.r, k === pares.length - 1 ? 'fim' : 'par'); }
    assert.equal(N.memoriaCompleta(m), true);
  }
});
