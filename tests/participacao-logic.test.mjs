import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/participacao/logic.js';

test('pesquisa: só nota, "aprendendo" e NPS são obrigatórios; o resto é opcional', () => {
  assert.equal(L.validarPesquisa({}).ok, false); assert.equal(L.validarPesquisa({ nota: 3, aprendendo: 'sim', nps: 0 }).ok, true);
  assert.equal(L.validarPesquisa({ nota: 6, aprendendo: 'sim', nps: 5 }).campo, 'nota'); assert.equal(L.validarPesquisa({ nota: 5, aprendendo: 'talvez', nps: 5 }).campo, 'aprendendo'); assert.equal(L.validarPesquisa({ nota: 5, aprendendo: 'nao', nps: 11 }).campo, 'nps');
});
test('próxima pesquisa: 30 dias depois da última', () => {
  const d = L.proximaPesquisa('2026-11-01T12:00:00Z'); assert.equal(d.toISOString(), '2026-12-01T12:00:00.000Z'); assert.equal(L.proximaPesquisa(null), null);
  assert.equal(L.emDias('2026-12-01T12:00:00Z', Date.parse('2026-11-30T13:00:00Z')), 'amanhã'); assert.equal(L.emDias('2026-12-01T12:00:00Z', Date.parse('2026-12-02T00:00:00Z')), 'hoje'); assert.equal(L.emDias('2026-12-10T12:00:00Z', Date.parse('2026-11-30T12:00:00Z')), 'em 10 dias');
});
test('artistas: mesmo agrupamento do servidor (acento, pontuação, "the", "banda")', () => {
  for (const [a, b] of [['The Beatles', 'beatles!'], ['Legião Urbana', 'legiao urbana'], ['Banda Calypso', 'calypso'], ['AC/DC', 'ac dc'], ['  Queen ', 'QUEEN']]) assert.equal(L.normArtista(a), L.normArtista(b), `${a} = ${b}`);
  assert.notEqual(L.normArtista('Queen'), L.normArtista('Quem'));
});
test('Giro Especial: id do pacote carrega a quantidade 1 a 3 (nunca fora disso)', () => {
  assert.equal(L.giroPackId(12, 2), 'giro:12:2'); assert.equal(L.giroPackId(12, 9), 'giro:12:3'); assert.equal(L.giroPackId(12, 0), 'giro:12:1'); assert.equal(L.qtdDoPacote('giro:7:3'), 3); assert.equal(L.qtdDoPacote('giro:7:4'), 0); assert.equal(L.qtdDoPacote('roleta:1'), 0);
});
test('arquivos: tipo, limites e gravação suportada', () => {
  assert.equal(L.tipoDoArquivo('audio/webm'), 'audio'); assert.equal(L.tipoDoArquivo('video/mp4'), 'video'); assert.equal(L.tipoDoArquivo('image/png'), '');
  assert.equal(L.limiteBytes('audio'), 15 * 1048576); assert.equal(L.limiteBytes('video'), 50 * 1048576); assert.equal(L.mb(1572864), '1,5 MB');
  assert.equal(L.gravacaoSuportada({}, {}), false); assert.equal(L.gravacaoSuportada({ mediaDevices: { getUserMedia() {} } }, { MediaRecorder: function () {} }), true);
});
test('mensagens de erro do servidor existem pra cada motivo', () => {
  for (const m of ['codigo', 'cedo', 'dados', 'curto', 'limite', 'arquivo', 'sem_arquivo', 'giro', 'pedido', 'dep', 'rede']) assert.ok(L.msgMotivo(m).length > 10, m);
  assert.match(L.msgMotivo('xyz'), /tente de novo/);
});
test('o sorteio do álbum usa a quantidade do id e é igual em qualquer aparelho', async () => {
  const { drawPack } = await import('../js/figurinhas/album-logic.js'); const fs = await import('node:fs');
  const cat = JSON.parse(fs.readFileSync(new URL('../assets/figurinhas/catalogo.json', import.meta.url), 'utf8'));
  for (const q of [1, 2, 3]) { const a = drawPack(cat, `giro:5:${q}`, 3, 'semente-A'); const b = drawPack(cat, `giro:5:${q}`, 3, 'outra-semente'); assert.equal(a.length, q); assert.deepEqual(a, b); assert.equal(new Set(a).size, q); }
  assert.notDeepEqual(drawPack(cat, 'giro:5:3', 3), drawPack(cat, 'giro:6:3', 3));
});
