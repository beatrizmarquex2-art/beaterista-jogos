// Escala "de uma vez": tempo das notas, avaliação da tocada (com atraso fixo do microfone) e escada de velocidade.
import test from 'node:test'; import assert from 'node:assert/strict';
import * as P from '../js/jogos/escala-pro-logic.js';

const ALVO = [60, 62, 64, 65, 67, 69, 71, 72];
const toca = (passo, t0, { lag = 0, jitter = () => 0, tira = [], troca = {} } = {}) => ALVO.map((m, k) => ({ t: t0 + k * passo + lag + jitter(k), midi: troca[k] ?? m })).filter((_, k) => !tira.includes(k));

test('passo e limites de bpm por divisão e jeito de tocar', () => {
  assert.equal(P.passoSeg(120, 2), 0.25); assert.equal(P.passoSeg(60, 1), 1);
  assert.ok(P.bpmMaximo(4, 'mic') < P.bpmMaximo(4, 'tela')); assert.equal(P.bpmMaximo(1, 'tela'), P.BPM_MAX);
  assert.equal(P.limitaBpm(999, 2, 'mic'), P.bpmMaximo(2, 'mic')); assert.equal(P.limitaBpm(5, 1, 'tela'), P.BPM_MIN); assert.equal(P.limitaBpm('x', 1, 'tela'), 60);
});
test('tocada perfeita = tudo no tempo e limpa', () => {
  const r = P.avalia({ alvo: ALVO, passo: 0.25, t0: 10, eventos: toca(0.25, 10) });
  assert.equal(r.noTempo, 8); assert.equal(r.faltou, 0); assert.equal(r.erradas, 0); assert.ok(r.limpa); assert.equal(r.regularMs, 0);
});
test('atraso fixo do microfone não conta contra: o que vale é ser regular', () => {
  const r = P.avalia({ alvo: ALVO, passo: 0.25, t0: 10, eventos: toca(0.25, 10, { lag: 0.18 }), entrada: 'mic' });
  assert.equal(r.noTempo, 8); assert.ok(r.limpa); assert.ok(Math.abs(r.atrasoMs - 180) <= 15, `atraso ${r.atrasoMs}`);
});
test('nota fora do tempo é "cedo" ou "tarde", mas continua sendo nota certa', () => {
  const ev = toca(0.4, 5); ev[3].t -= 0.15; ev[5].t += 0.15;
  const r = P.avalia({ alvo: ALVO, passo: 0.4, t0: 5, eventos: ev });
  assert.equal(r.itens[3].estado, 'cedo'); assert.equal(r.itens[5].estado, 'tarde'); assert.equal(r.certas, 8); assert.equal(r.erradas, 0); assert.equal(r.noTempo, 6);
});
test('faltou e errada são diferentes, e a errada mostra o que foi ouvido', () => {
  const r = P.avalia({ alvo: ALVO, passo: 0.4, t0: 0, eventos: toca(0.4, 0, { tira: [2], troca: { 4: 66 } }) });
  assert.equal(r.itens[2].estado, 'faltou'); assert.equal(r.itens[4].estado, 'errada'); assert.equal(r.itens[4].ouvida, 66); assert.ok(!r.limpa);
});
test('microfone: qualquer oitava vale, e o clique agudo do metrônomo é ignorado', () => {
  const ev = toca(0.4, 0).map((e) => ({ ...e, midi: e.midi - 12 })); for (let k = 0; k < 8; k++) ev.push({ t: k * 0.4 + 0.02, midi: 93 });
  const r = P.avalia({ alvo: ALVO, passo: 0.4, t0: 0, eventos: ev, entrada: 'mic' });
  assert.equal(r.noTempo, 8); assert.equal(r.erradas, 0);
  const t = P.avalia({ alvo: ALVO, passo: 0.4, t0: 0, eventos: ev.slice(0, 8), entrada: 'tela' });
  assert.equal(t.erradas, 8, 'na tela a oitava tem que ser a certa');
});
test('nada tocado = tudo faltou, sem quebrar', () => {
  const r = P.avalia({ alvo: ALVO, passo: 0.3, t0: 0, eventos: [] }); assert.equal(r.faltou, 8); assert.ok(!r.limpa); assert.equal(r.regularMs, 0);
});
test('escada: 2 limpas seguidas no mesmo bpm liberam +5; errar zera; guarda o melhor', () => {
  let r = P.registra({}, 'maior:0:2', 60, true); assert.equal(r.sugestao, null); assert.equal(r.melhor, 60);
  r = P.registra(r.prog, 'maior:0:2', 60, true); assert.equal(r.sugestao, 65);
  r = P.registra(r.prog, 'maior:0:2', 65, true); assert.equal(r.sugestao, null);
  r = P.registra(r.prog, 'maior:0:2', 65, false); r = P.registra(r.prog, 'maior:0:2', 65, true); assert.equal(r.sugestao, null, 'errar zera a contagem');
  assert.equal(r.melhor, 65);
  const p0 = {}; P.registra(p0, 'x', 60, true); assert.deepEqual(p0, {}, 'não muta o que entrou');
  assert.equal(P.registra({ k: { melhor: 200, bpmSeg: 208, seguidas: 1 } }, 'k', 208, true).sugestao, null, 'no teto não sobe mais');
});
