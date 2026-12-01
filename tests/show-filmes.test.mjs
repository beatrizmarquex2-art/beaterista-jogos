import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const sf = createRequire(import.meta.url)('../js/show-filmes.js');
const h = (hh) => new Date(2026, 10, 30, hh, 5);

test('um Paul diferente por hora, e a roda fecha sem quebrar na meia-noite', () => {
  const N = sf.PAULS.length; assert.equal(N, 16);
  const seq = [...Array(N).keys()].map((i) => sf.paulDe(h(i)).id);
  assert.equal(new Set(seq).size, N); // 16 horas seguidas = 16 Pauls diferentes
  // a roda não reinicia à meia-noite: 23h e 0h do dia seguinte são Pauls vizinhos na lista
  const i23 = sf.PAULS.findIndex((p) => p.id === sf.paulDe(new Date(2026, 10, 30, 23, 5)).id); assert.equal(sf.paulDe(new Date(2026, 11, 1, 0, 5)).id, sf.PAULS[(i23 + 1) % N].id);
  sf.PAULS.forEach((p) => assert.ok(p.id && p.nome && p.fala));
});
test('vale até o fim do dia 8/dez', () => {
  assert.equal(sf.ativo(new Date(2026, 11, 8, 23, 59)), true);
  assert.equal(sf.ativo(new Date(2026, 11, 9, 0, 0)), false);
});
test('contagem regressiva', () => {
  assert.equal(sf.faltam(new Date(2026, 10, 30, 14)), 'faltam 7 dias');
  assert.equal(sf.faltam(new Date(2026, 11, 6, 9)), 'é amanhã!');
  assert.equal(sf.faltam(new Date(2026, 11, 7, 9)), 'é hoje!');
  assert.equal(sf.faltam(new Date(2026, 11, 8, 9)), 'rola hoje também!');
});
test('dias do show: segunda 7 e terça 8; chave muda a cada hora', () => {
  assert.equal(sf.DIAS[0].dia.getDay(), 1);
  assert.equal(sf.DIAS[1].dia.getDay(), 2);
  assert.notEqual(sf.chaveHora(h(10)), sf.chaveHora(h(11)));
});
