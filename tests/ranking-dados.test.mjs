import test from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIAS, nomePublico, quadro, mesDe, progressoDeJogos, contaEstudos, baseDoMes, podio, anda, textoUnidade, categoriaPorId, sequenciaDeDias } from '../js/ranking-dados.js';

test('nome público: primeiro nome + inicial; nunca o nome inteiro', () => {
  assert.equal(nomePublico('maria clara SOUZA'), 'Maria S.'); assert.equal(nomePublico('Ana'), 'Ana'); assert.equal(nomePublico('  joão  pedro  '), 'João P.'); assert.equal(nomePublico(''), ''); assert.equal(nomePublico('Ana <b>x</b> Lima'), 'Ana L.');
  assert.ok(nomePublico('Bartolomeu de Albuquerque Cavalcanti').length <= 17);
});
test('quadros: do mês muda sozinho, de sempre não', () => {
  assert.equal(quadro('figurinhas', 'mes', new Date(2026, 10, 28)), 'rk|figurinhas|2026-11'); assert.equal(quadro('figurinhas', 'mes', new Date(2026, 11, 1)), 'rk|figurinhas|2026-12'); assert.equal(quadro('mundos', 'geral'), 'rk|mundos|geral'); assert.equal(mesDe(new Date(2027, 0, 5)), '2027-01');
});
test('mundos terminados e fases vencidas', () => {
  const est = {}; for (let i = 1; i <= 12; i++) est[`estudio:${i}`] = 1; est['estudio:B'] = 3; est['garagem:1'] = 2; est['garagem:2'] = 0; est['garagem:13'] = 3;
  assert.deepEqual(progressoDeJogos({ fuga: { est }, figurix: { est: { 'm1:1': 3, 'm1:2': 1 } }, quebra: { est } }), { fases: 12 + 1 + 2, mundos: 1 });
  assert.deepEqual(progressoDeJogos({}), { fases: 0, mundos: 0 }); assert.deepEqual(progressoDeJogos(null), { fases: 0, mundos: 0 });
});
test('estudos feitos', () => { assert.equal(contaEstudos([['a', 'b'], { x: 1, y: 2, z: 3 }, 4, null, undefined, 'x']), 9); assert.equal(contaEstudos(), 0); });
test('ranking do mês parte da contagem do início do mês', () => {
  let r = baseDoMes(null, '2026-11', { figurinhas: 40, estudos: 10, estrelas: 20 }); assert.deepEqual(r.mes, { figurinhas: 0, estudos: 0, estrelas: 0 });
  r = baseDoMes(r.base, '2026-11', { figurinhas: 47, estudos: 12, estrelas: 31 }); assert.deepEqual(r.mes, { figurinhas: 7, estudos: 2, estrelas: 11 });
  r = baseDoMes(r.base, '2026-12', { figurinhas: 50, estudos: 12, estrelas: 31 }); assert.deepEqual(r.mes, { figurinhas: 0, estudos: 0, estrelas: 0 }); assert.equal(r.base.mes, '2026-12');
  assert.equal(baseDoMes({ mes: '2026-11', figurinhas: 50, estudos: 5 }, '2026-11', { figurinhas: 40, estudos: 5 }).mes.figurinhas, 0);
});
test('pódio com 1º 2º 3º e o resto', () => {
  const p = podio([{ name: 'A', score: 9 }, { name: 'B', score: 7 }, { name: 'C', score: 5 }, { name: 'D', score: 4 }, { name: 'Z', score: 0 }]);
  assert.deepEqual(p.top3.map((x) => [x.pos, x.medalha, x.nome]), [[1, '🥇', 'A'], [2, '🥈', 'B'], [3, '🥉', 'C']]); assert.deepEqual(p.resto.map((x) => x.nome), ['D']); assert.deepEqual(podio([]), { top3: [], resto: [] });
});
test('setinhas dão a volta; categorias e unidades', () => {
  assert.equal(anda(0, -1), CATEGORIAS.length - 1); assert.equal(anda(CATEGORIAS.length - 1, 1), 0); assert.equal(textoUnidade(categoriaPorId('mundos'), 1), '1 mundo'); assert.equal(textoUnidade(categoriaPorId('mundos'), 3), '3 mundos'); assert.equal(categoriaPorId('x').id, 'mundos');
  assert.deepEqual(CATEGORIAS.filter((c) => c.mensal).map((c) => c.id), ['estrelas']); assert.equal(CATEGORIAS.length, 8); assert.ok(CATEGORIAS.some((c) => c.id === 'paulrush' && !c.mensal)); assert.equal(CATEGORIAS[CATEGORIAS.length - 1].id, 'dias');
});
test('dias seguidos: conta até hoje (ou até ontem se hoje ainda não entrou)', () => {
  const h = new Date(2026, 10, 28); assert.equal(sequenciaDeDias(['2026-11-26', '2026-11-27', '2026-11-28'], h), 3); assert.equal(sequenciaDeDias(['2026-11-26', '2026-11-27'], h), 2);
  assert.equal(sequenciaDeDias(['2026-11-25', '2026-11-27', '2026-11-28'], h), 2); assert.equal(sequenciaDeDias(['2026-11-20'], h), 0); assert.equal(sequenciaDeDias(null, h), 0); assert.equal(sequenciaDeDias(['2026-12-31', '2027-01-01'], new Date(2027, 0, 1)), 2);
});

test('Figurix com chaves só de número: de 12 em 12 fases é um mundo', () => {
  const est = {}; for (let n = 1; n <= 15; n++) est[n] = 3;
  assert.deepEqual(progressoDeJogos({ figurix: { est } }), { fases: 15, mundos: 1 });
  delete est[7]; assert.deepEqual(progressoDeJogos({ figurix: { est } }), { fases: 14, mundos: 0 });
  for (let n = 1; n <= 24; n++) est[n] = 1; assert.deepEqual(progressoDeJogos({ figurix: { est } }), { fases: 24, mundos: 2 });
});

test('Paul Rush só vira mundo com as 12 fases e figurinhas/estudos são só o total', () => {
  assert.deepEqual(progressoDeJogos({ paulrush: { concluidas: [1, 2, 3, 4, 5] } }), { fases: 5, mundos: 0 }); assert.deepEqual(progressoDeJogos({ paulrush: { concluidas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] } }), { fases: 12, mundos: 1 });
  assert.equal(categoriaPorId('figurinhas').mensal, false); assert.equal(categoriaPorId('estudos').mensal, false);
});

test('detalhe do 1º lugar: mundos por jogo (pauLta entra por fora), estudos por tipo e a legenda', async () => {
  const { mundosPorJogo, estudosPorTipo, legendaDetalhe, NOME_JOGO, NOME_ESTUDO } = await import('../js/ranking-dados.js');
  const est = {}; for (let n = 1; n <= 12; n++) est[`m1:${n}`] = 3; const fx = {}; for (let n = 1; n <= 24; n++) fx[n] = 1;
  assert.deepEqual(mundosPorJogo({ fuga: { est }, figurix: { est: fx }, toca: { est: { 'a:1': 3 } } }, { paulta: 3 }), { fuga: 1, figurix: 2, paulta: 3 });
  assert.deepEqual(mundosPorJogo(null, { paulta: 0 }), {});
  assert.deepEqual(estudosPorTipo({ teoria: ['a', 'b'], vistos: { x: 1, y: 1, z: 1 }, caminhos: null }), { teoria: 2, vistos: 3 });
  assert.equal(legendaDetalhe({ figurix: 2, paulta: 3, fuga: 1 }, NOME_JOGO), 'pauLta 3 · Figurix 2 · Fuga 1');
  assert.equal(legendaDetalhe({ teoria: 12, dic: 4, lixo: 9, dica: 0 }, NOME_ESTUDO), 'aulas com quiz 12 · dicionário 4');
  assert.equal(legendaDetalhe(null, NOME_JOGO), '');
});

test('estudos por mérito: só prova com nota máxima (3 de 3) e aula com 3 acertos contam; abrir não conta', async () => {
  const { provaPassou, aulasAprovadas, estudosMerito, totalMerito } = await import('../js/ranking-dados.js');
  assert.equal(provaPassou(33), true); assert.equal(provaPassou(23), false); assert.equal(provaPassou(13), false); assert.equal(provaPassou(11), true); assert.equal(provaPassou(1), false); assert.equal(provaPassou(undefined), false);
  assert.equal(aulasAprovadas({ tempo: 3, 'leitura:1': 2, bateria: 3 }), 2);
  assert.deepEqual(estudosMerito({ tempo: 3 }, { 'dic|bloco1': 33, 'dic|bloco2': 13, 'acorde|violao|C': 33, 'dica|4': 11, 'xx|1': 33 }), { teoria: 1, dic: 1, acorde: 1, dica: 1 });
  assert.equal(totalMerito(null, null), 0);
});

test('próximo degrau: passar quem está acima, topo e entrar no top 10', async () => {
  const { degrau } = await import('../js/ranking-dados.js');
  const l = [{ name: 'Ana', score: 10 }, { name: 'Bia', score: 7, eu: true }];
  assert.deepEqual(degrau(l, 7), { tipo: 'passar', falta: 4, nome: 'Ana' });
  assert.deepEqual(degrau([{ name: 'Bia', score: 9, eu: true }, { name: 'Ana', score: 5 }]), { tipo: 'topo', vantagem: 4 });
  const dez = Array.from({ length: 10 }, (_, i) => ({ name: `A${i}`, score: 20 - i }));
  assert.deepEqual(degrau(dez, 8), { tipo: 'entrar', falta: 4 });
  assert.equal(degrau(dez, 0), null); assert.equal(degrau([], 3), null);
});
