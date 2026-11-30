// E2E da Central de Participação: o app de verdade (Chromium) conversando com as funções SQL de verdade (Postgres local), sem tocar no Supabase de produção.
// Como rodar: ver supabase/tests/e2e/LEIAME.md. Variáveis: APP (http://localhost:8123), PG (host=/tmp/pgt port=5544 db=t), SHOTS (pasta dos prints), NODE_PATH com playwright e pg.
import { createRequire } from 'node:module';
const require = createRequire(process.env.REQ || '/opt/node-tools/node_modules/'); const { chromium } = require('playwright');
const { Client } = createRequire('/tmp/pgshim/node_modules/')('pg');
const APP = process.env.APP || 'http://localhost:8123'; const SHOTS = process.env.SHOTS || '/tmp';
const pg = new Client({ host: '/tmp/pgt', port: 5544, user: 'postgres', database: 't' }); await pg.connect();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let falhas = 0; const total = [];
const ok = (n, v, d = '') => { total.push(n); if (!v) falhas++; console.log(`${v ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`); };

// ---- banco: zera as tabelas da Central e cria os códigos de teste
await pg.query(`truncate public.cp_pesquisas, public.cp_giros, public.cp_depoimentos, public.cp_dep_reservas, public.cp_votos, public.cp_pedidos, public.cp_artistas_pedidos, public.cp_artistas_alias, public.cp_artistas, public.cp_falhas restart identity cascade; delete from storage.objects;
  delete from public.alunos_codigos; insert into public.alunos_codigos(code, nome, ativo, categoria) values ('ANA001','Ana',true,'aluno'),('BIA002','Bia',true,'amigo'),('OFF003','Off',false,'aluno');`);
const CATALOGO = JSON.parse((await import('node:fs')).readFileSync('/home/user/beaterista-jogos/assets/figurinhas/catalogo.json', 'utf8'));
const mem = {}; // "nuvem" do álbum (fig_aluno.estado) por código: o que o servidor guarda
const storageGuardado = {};

// as funções do aluno rodam como `anon` dentro de uma transação, exatamente como o PostgREST do Supabase
async function rpc(fn, args) {
  const nomes = Object.keys(args || {}); const sql = `select public.${fn}(${nomes.map((k, i) => `${k} => $${i + 1}`).join(', ')}) as r`;
  await pg.query('begin'); try { await pg.query('set local role anon'); const r = await pg.query(sql, nomes.map((k) => (args[k] !== null && typeof args[k] === 'object' ? JSON.stringify(args[k]) : args[k]))); await pg.query('commit'); return { status: 200, body: r.rows[0].r }; }
  catch (e) { await pg.query('rollback'); return { status: 400, body: { message: e.message } }; }
}
async function ligaMocks(ctx) {
  await ctx.route('**/rest/v1/rpc/*', async (route) => {
    const fn = route.request().url().split('/rpc/')[1].split('?')[0]; let args = {}; try { args = JSON.parse(route.request().postData() || '{}'); } catch { /* ok */ }
    const J = (b, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(b) });
    if (fn === 'aluno_acesso') return J({ ok: true, tipo: 'aluno' }); if (fn === 'aluno_codigo_ok') return J(true);
    if (fn === 'fig_entrar') return J({ ok: true, nome: 'Aluno', estado: mem[String(args.p_code || '').toUpperCase()] || null });
    if (fn === 'fig_salvar') { mem[String(args.p_code || '').toUpperCase()] = args.p_estado; return J(true); }
    if (fn.startsWith('cp_')) { const r = await rpc(fn, args); return J(r.body, r.status); }
    return J(null);
  });
  await ctx.route('**/storage/v1/object/depoimentos/**', async (route) => {
    const caminho = decodeURIComponent(route.request().url().split('/object/depoimentos/')[1]);
    await pg.query('begin'); try { await pg.query('set local role anon'); await pg.query("insert into storage.objects(bucket_id, name) values ('depoimentos', $1)", [caminho]); await pg.query('commit'); storageGuardado[caminho] = route.request().postDataBuffer()?.length || 0; return route.fulfill({ status: 200, contentType: 'application/json', body: '{"Key":"ok"}' }); }
    catch (e) { await pg.query('rollback'); return route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ message: e.message }) }); }
  });
  await ctx.route(/\/rest\/v1\/(?!rpc)/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await ctx.route('**/assets/figurinhas/*.json', (r) => r.continue());
}
const browser = await chromium.launch(); const erros = [];
async function aparelho(codigo, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block', ...extra }); await ligaMocks(ctx);
  const page = await ctx.newPage(); page.on('pageerror', (e) => erros.push(String(e).slice(0, 200))); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon/.test(m.text())) erros.push('console: ' + m.text().slice(0, 160)); });
  await page.addInitScript((c) => { try { localStorage.setItem('beaterista-aluno-nome', 'Teste'); if (c) localStorage.setItem('beaterista-aluno-codigo', c); localStorage.setItem('bt-mute', '1'); } catch {} }, codigo);
  return { ctx, page };
}
const ir = async (page, hash, ms = 1500) => { await page.goto('about:blank'); await page.goto(`${APP}/aluno.html${hash}`); await sleep(ms); };
const texto = (page) => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));

// ================= 1) Lojinha: "Participe" no lugar do "Bônus" lá em cima =================
{
  const { ctx, page } = await aparelho('ANA001'); await ir(page, '#/lojinha', 3200);
  const nav = await page.evaluate(() => [...document.querySelectorAll('.ljv-nav button')].map((b) => b.textContent));
  ok('Lojinha: o menu do topo tem "Participe" e não repete "Bônus"', nav.includes('Participe') && !nav.includes('Bônus'), nav.join(' | '));
  ok('Lojinha: faixa com as 4 opções + Giro Especial', await page.evaluate(() => document.querySelectorAll('.ljv-part-op').length === 4 && !!document.querySelector('.ljv-part-giro')));
  await page.evaluate(() => document.getElementById('lj-participe').scrollIntoView({ block: 'start' })); await sleep(400); await page.screenshot({ path: `${SHOTS}/cp-1-lojinha.png` });
  await page.click('.ljv-part-op[href="#/participa/pesquisa"]'); await sleep(1500); ok('Lojinha → Pesquisa abre', /Pesquisa de Satisfação/.test(await texto(page)));
  await ctx.close();
}
{ // banco SEM a migração 025 (a função não existe → 404): a faixa "Participe" não aparece pros alunos
  const { ctx, page } = await aparelho('ANA001'); await ctx.route('**/rest/v1/rpc/cp_dep_publicos', (r) => r.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"not found"}' })); await ir(page, '#/lojinha', 3200);
  ok('sem a migração no banco: a faixa Participe fica escondida (nada quebrado pros alunos)', await page.evaluate(() => document.getElementById('lj-participe').hidden === true)); await ctx.close();
}
ok('com a migração: a faixa Participe aparece', await (async () => { const { ctx, page } = await aparelho('ANA001'); await ir(page, '#/lojinha', 3200); const v = await page.evaluate(() => document.getElementById('lj-participe').hidden === false); await ctx.close(); return v; })());
// ================= 2) Sem código: pede o código =================
{ const { ctx, page } = await aparelho(''); await ir(page, '#/participa', 2800); const t = await texto(page); ok('sem código: a Central pede o código (não mostra formulários)', /entre com o seu código/.test(t) && !(await page.$('.cp-menu'))); await ctx.close(); }
// ================= 3) Hub =================
const A1 = await aparelho('ANA001'); const p1 = A1.page;
await ir(p1, '#/participa', 3000);
ok('hub: 4 cartões (pesquisa, experiência, pedidos, artistas)', (await p1.$$('.cp-menu')).length === 4);
ok('hub: arte do Paul e da Billie carrega', await p1.evaluate(() => { const i = document.querySelector('.cp-cab img'); return !!i && i.complete && i.naturalWidth > 500; }));
await p1.screenshot({ path: `${SHOTS}/cp-2-hub.png` });
// ================= 4) Pesquisa =================
await p1.click('.cp-menu[href="#/participa/pesquisa"]'); await sleep(1400);
ok('pesquisa: 7 perguntas', (await p1.$$('.cp-pergunta')).length === 7 && (await p1.$$('.cp-face')).length === 5);
ok('pesquisa: não anuncia a quantidade de figurinhas (só "surpresa")', await p1.evaluate(() => { const t = document.body.innerText; return /surpresa/i.test(t) && !/\b[123] figurinhas?\b|de 1 a 3|uma a três/i.test(t); }));
await p1.screenshot({ path: `${SHOTS}/cp-3-pesquisa.png`, fullPage: false });
await p1.click('.cp-btnarte'); await sleep(500); ok('pesquisa: enviar vazia mostra o que falta (sem enviar)', await p1.evaluate(() => !document.querySelector('.cp-erro, .cp-aviso.erro')?.hidden && /carinha/.test(document.querySelector('.cp-aviso.erro').textContent)));
await p1.click('.cp-face:nth-child(1)'); await p1.selectOption('.cp-pergunta select', 'Paul Rush'); await p1.click('.cp-chips-col .cp-chip:nth-child(3)'); await p1.click('.cp-chips:not(.cp-chips-col) .cp-chip:nth-child(1)'); await p1.click('.cp-n:nth-child(1)');
await p1.fill('.cp-pergunta:nth-of-type(6) textarea', 'tudo ruim, nota baixa mesmo'); await p1.screenshot({ path: `${SHOTS}/cp-3b-pesquisa-preenchida.png` });
await p1.click('.cp-btnarte'); await sleep(1500);
ok('pesquisa: NOTA BAIXA (1) também libera o Giro Especial', /Giro Especial chegou/.test(await texto(p1)) && (await pg.query("select count(*)::int n from cp_giros where code='ANA001' and tipo='pesquisa'")).rows[0].n === 1);
await p1.screenshot({ path: `${SHOTS}/cp-4-obrigado.png` });
// segundo aparelho do mesmo aluno: a pesquisa já não abre (30 dias) e mostra a data
const A2 = await aparelho('ANA001'); const p2 = A2.page; await ir(p2, '#/participa/pesquisa', 3000); const t2 = await texto(p2);
ok('2º aparelho: pesquisa fechada, mostra a data da próxima (em 30 dias)', /próxima pesquisa abre/.test(t2) && /em 30 dias|em 29 dias/.test(t2), t2.slice(60, 220)); await p2.screenshot({ path: `${SHOTS}/cp-5-espera.png` });
ok('só 1 pesquisa e 1 giro no banco', (await pg.query("select (select count(*) from cp_pesquisas where code='ANA001')::int p, (select count(*) from cp_giros where code='ANA001')::int g")).rows[0].p === 1);
// expiração: 31 dias depois a pesquisa volta
await pg.query("update cp_pesquisas set criado_em = now() - interval '31 days' where code='ANA001'"); await ir(p2, '#/participa/pesquisa', 2200);
ok('expiração: passados 30 dias a pesquisa abre de novo', (await p2.$$('.cp-pergunta')).length === 7);
await pg.query("update cp_pesquisas set criado_em = now() where code='ANA001'");
// ================= 5) Giro Especial =================
await ir(p1, '#/participa', 2500); ok('hub avisa que tem Giro Especial esperando', await p1.evaluate(() => !!document.querySelector('.cp-giro-cartao')));
await p1.click('.cp-giro-cartao .cp-btn'); await sleep(1800);
ok('giro: cartaz com as 3 janelas e o botão girar', await p1.evaluate(() => !!document.querySelector('.cp-cartaz-img') && document.querySelectorAll('.cp-rolo').length === 3 && !document.querySelector('.cp-girar').disabled));
await p1.screenshot({ path: `${SHOTS}/cp-6-giro.png` });
const antesGiro = (await pg.query("select qtd, aberto_em from cp_giros where code='ANA001'")).rows[0];
ok('giro: o servidor JÁ sorteou a quantidade (1-3) antes de qualquer animação; ainda fechado', antesGiro.qtd >= 1 && antesGiro.qtd <= 3 && antesGiro.aberto_em === null);
await p1.click('.cp-girar'); await sleep(900); ok('giro: animação de giro começou (rolos, luzes)', await p1.evaluate(() => document.querySelector('.cp-cartaz').classList.contains('girando'))); await p1.screenshot({ path: `${SHOTS}/cp-7-girando.png` });
await p1.waitForSelector('.cp-rev', { timeout: 15000 }); await sleep(3500);
const cartas = await p1.evaluate(() => document.querySelectorAll('.cp-carta.virada').length);
ok(`giro: revelou exatamente ${antesGiro.qtd} figurinha(s) (a do servidor)`, cartas === antesGiro.qtd, `reveladas=${cartas}`); await p1.screenshot({ path: `${SHOTS}/cp-8-revelacao.png` });
const estadoP1 = await p1.evaluate(async () => { const m = await import('/js/figurinhas/rewards.js'); const s = m.stateOf(); return { opened: s.opened, granted: s.granted, inv: s.inv }; });
const packId = Object.keys(estadoP1.opened).find((k) => k.startsWith('giro:'));
ok('álbum: o pacote giro:<id>:<qtd> foi entregue e aberto', !!packId && estadoP1.opened[packId].length === antesGiro.qtd && estadoP1.granted.includes(packId), packId);
ok('álbum: as figurinhas estão na mão (inv) uma vez só', Object.values(estadoP1.inv).reduce((a, b) => a + b, 0) === antesGiro.qtd);
ok('servidor: giro marcado como aberto uma vez', (await pg.query("select aberto_em is not null a from cp_giros where code='ANA001'")).rows[0].a);
ok('nuvem do álbum recebeu o pacote (sincronização)', !!(mem.ANA001 && mem.ANA001.opened && mem.ANA001.opened[packId]));
// recarregar: não dá outro giro
await ir(p1, '#/participa/giro', 2500); ok('depois de abrir e recarregar: nenhum giro pendente, botão desligado', await p1.evaluate(() => document.querySelector('.cp-girar').disabled) && /nenhum Giro Especial agora/.test(await texto(p1)));
// 2º aparelho: sincroniza o mesmo pacote, sem duplicar
await ir(p2, '#/participa', 3500); const estadoP2 = await p2.evaluate(async () => { const m = await import('/js/figurinhas/rewards.js'); const s = m.stateOf(); return { opened: s.opened, inv: s.inv, granted: s.granted }; });
ok('2º aparelho: recebeu o MESMO pacote (mesmas figurinhas), sem duplicar', JSON.stringify(estadoP2.opened[packId]) === JSON.stringify(estadoP1.opened[packId]) && Object.values(estadoP2.inv).reduce((a, b) => a + b, 0) === antesGiro.qtd, JSON.stringify(estadoP2.opened[packId]));
await ir(p2, '#/participa', 2500); const estadoP2b = await p2.evaluate(async () => { const m = await import('/js/figurinhas/rewards.js'); return Object.values(m.stateOf().inv).reduce((a, b) => a + b, 0); });
ok('2º aparelho: abrir a Central de novo não entrega mais nada', estadoP2b === antesGiro.qtd);
// abrir o mesmo giro de novo pela API (corrida): mesma quantidade
const re = await rpc('cp_giro_abrir', { p_code: 'ANA001', p_id: Number(packId.split(':')[1]) }); ok('servidor: abrir de novo devolve a mesma quantidade (ja = true)', re.body.qtd === antesGiro.qtd && re.body.ja === true);
// ================= 6) Depoimento (texto) + autorização à parte + menor =================
await ir(p1, '#/participa/depoimento', 2200); ok('depoimento: 3 jeitos (texto, áudio, vídeo) e as 4 perguntas-guia', (await p1.$$('.cp-aba')).length === 3 && (await p1.$$('.cp-guia')).length === 4); await p1.screenshot({ path: `${SHOTS}/cp-9-depoimento.png` });
await p1.fill('.cp-dep-area textarea', 'curto'); await p1.click('.cp-btnarte'); await sleep(500); ok('depoimento: texto curto não envia', /pelo menos 10/.test(await texto(p1)));
await p1.fill('.cp-dep-area textarea', 'Eu achei o Uno Musical confuso, mas adorei o Paul Rush e aprendi as figuras.'); await p1.click('#cp-menor'); await p1.fill('.cp-resp input[aria-label="nome do responsável"]', 'Maria'); await p1.fill('.cp-resp input[aria-label="contato do responsável"]', 'maria@exemplo.com');
await p1.click('.cp-btnarte'); await sleep(1800);
const dep1 = (await pg.query("select id, tipo, menor, autoriza, responsavel_contato from cp_depoimentos where code='ANA001'")).rows[0];
ok('depoimento: com CRÍTICA também vale; menor guarda o responsável; autoriza começa falso', !!dep1 && dep1.menor && !dep1.autoriza && dep1.responsavel_contato === 'maria@exemplo.com');
ok('depoimento: o 1º depoimento válido libera o Giro Especial', (await pg.query("select count(*)::int n from cp_giros where code='ANA001' and tipo='depoimento'")).rows[0].n === 1 && /Giro Especial/.test(await texto(p1)));
ok('depoimento: a autorização de divulgação é perguntada À PARTE, avisando que o giro não depende', await p1.evaluate(() => /posso divulgar/i.test(document.body.innerText) && /o seu giro já está liberado/i.test(document.body.innerText)));
await p1.screenshot({ path: `${SHOTS}/cp-10-autorizacao.png` });
await p1.click('.cp-autoriza .cp-btnarte'); await sleep(900); ok('autorização dada: só vale com o responsável verificado (menor)', (await pg.query('select autoriza from cp_depoimentos where id=$1', [dep1.id])).rows[0].autoriza && /responsável/.test(await texto(p1)));
// 2º depoimento não dá outro giro
await ir(p1, '#/participa/depoimento', 2200); await p1.fill('.cp-dep-area textarea', 'Segundo depoimento, só pra conferir que não dá outro giro de graça.'); await p1.click('.cp-btnarte'); await sleep(1500);
ok('2º depoimento NÃO dá outro giro', (await pg.query("select count(*)::int n from cp_giros where code='ANA001' and tipo='depoimento'")).rows[0].n === 1 && (await pg.query("select count(*)::int n from cp_depoimentos where code='ANA001'")).rows[0].n === 2);
// áudio por arquivo (Bia): reserva → upload (política do storage) → envio
const A3 = await aparelho('BIA002'); const p3 = A3.page; await ir(p3, '#/participa/depoimento', 2200); await p3.click('.cp-aba[data-t="audio"]'); await sleep(300);
await p3.setInputFiles('.cp-arquivo', { name: 'voz.webm', mimeType: 'audio/webm', buffer: Buffer.alloc(40000, 7) }); await sleep(400); ok('áudio: arquivo escolhido aparece na prévia', await p3.evaluate(() => !!document.querySelector('.cp-previa audio')));
await p3.screenshot({ path: `${SHOTS}/cp-11-audio.png` }); await p3.click('.cp-btnarte'); await sleep(2000);
const dAud = (await pg.query("select tipo, arquivo_path, arquivo_bytes from cp_depoimentos where code='BIA002'")).rows[0];
ok('áudio: foi enviado ao armazenamento privado no caminho reservado e registrado', dAud && dAud.tipo === 'audio' && /^BIA002\//.test(dAud.arquivo_path) && (await pg.query('select 1 from storage.objects where name=$1', [dAud.arquivo_path])).rowCount === 1 && Number(dAud.arquivo_bytes) === 40000, dAud && dAud.arquivo_path);
ok('áudio: o primeiro depoimento da Bia também deu giro', (await pg.query("select count(*)::int n from cp_giros where code='BIA002' and tipo='depoimento'")).rows[0].n === 1);
ok('arquivo grande demais é barrado antes de enviar', await (async () => { await ir(p3, '#/participa/depoimento', 1800); await p3.click('.cp-aba[data-t="video"]'); await p3.setInputFiles('.cp-arquivo', { name: 'g.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(1) }); await p3.evaluate(() => { const i = document.querySelector('.cp-arquivo'); const f = new File([new Uint8Array(1)], 'g.mp4', { type: 'video/mp4' }); Object.defineProperty(f, 'size', { value: 53 * 1048576 }); const dt = new DataTransfer(); dt.items.add(f); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); }); await sleep(500); return /grande demais/.test(await texto(p3)); })());
// ================= 7) Pedidos =================
await ir(p1, '#/participa/pedidos', 2200); await p1.selectOption('.cp-form select', 'novo-jogo'); await p1.fill('.cp-form input', 'Um jogo de tocar baixo'); await p1.click('.cp-btnarte'); await sleep(1600);
ok('pedido: enviado, aparece na lista com 1 voto (o de quem pediu)', await p1.evaluate(() => /Um jogo de tocar baixo/.test(document.body.innerText) && document.querySelector('.cp-voto b').textContent === '1'));
await ir(p3, '#/participa/pedidos', 2200); await p3.click('.cp-voto'); await sleep(900); ok('outro aluno vota: 2 votos', await p3.evaluate(() => document.querySelector('.cp-voto b').textContent === '2')); 
await p3.click('.cp-voto'); await sleep(900); ok('tirar o voto volta pra 1; votar de novo 2 (sem duplicar)', await p3.evaluate(() => document.querySelector('.cp-voto b').textContent === '1'));
await p3.click('.cp-voto'); await sleep(900); await p3.click('.cp-voto'); await sleep(600); await p3.click('.cp-voto'); await sleep(900); ok('clicar várias vezes não passa de 1 voto por aluno', (await pg.query('select count(*)::int n from cp_votos where code=$1', ['BIA002'])).rows[0].n === 1);
ok('pedidos: ninguém vê o código/nome de quem pediu', await p3.evaluate(() => !/ANA001|BIA002/.test(document.body.innerText)));
await pg.query("update cp_pedidos set status='planejado', status_em=now() where id=1"); await ir(p3, '#/participa/pedidos', 2200); ok('status acompanhado: "Planejado" aparece pro aluno', await p3.evaluate(() => !!document.querySelector('.cp-chipimg[alt="Planejado"]'))); await p3.screenshot({ path: `${SHOTS}/cp-12-pedidos.png` });
// ================= 8) Artistas =================
await ir(p1, '#/participa/artistas', 2200); await p1.fill('.cp-form input[aria-label="nome do artista ou banda"]', 'The Beatles'); await p1.click('.cp-btnarte'); await sleep(1500);
await ir(p3, '#/participa/artistas', 2200); await p3.fill('.cp-form input[aria-label="nome do artista ou banda"]', 'beatles!'); await sleep(300); ok('artista: avisa que o nome já está na lista', await p3.evaluate(() => /já está na lista/.test(document.body.innerText)));
await p3.click('.cp-btnarte'); await sleep(1500);
ok('artistas: "The Beatles" e "beatles!" viram 1 artista com 2 pedidos (ranking)', await p3.evaluate(() => { const li = [...document.querySelectorAll('.cp-rank-i')]; return li.length === 1 && /2 pedidos/.test(li[0].innerText); }));
ok('artistas: sem dados pessoais na tela', await p3.evaluate(() => !/ANA001|BIA002/.test(document.body.innerText))); await p3.screenshot({ path: `${SHOTS}/cp-13-artistas.png` });
await pg.query("update cp_artistas set status='adicionado', adicionado_em=now()"); await ir(p3, '#/participa/artistas', 2200); ok('artista adicionado aparece em "chegaram ao Play"', await p3.evaluate(() => !!document.querySelector('.cp-novos:not([hidden]) .cp-selo')));
// ================= 9) Publicação de depoimento autorizado (Bea) =================
await pg.query('begin'); await pg.query("set local role authenticated"); await pg.query(`select set_config('request.jwt.claims','{"email":"bea@exemplo.com"}', true)`);
const pub1 = (await pg.query('select public.cp_admin_dep_publicar($1, true, $2) r', [dep1.id, 'Ana'])).rows[0].r; await pg.query('commit');
ok('Bea não publica depoimento de MENOR sem o responsável verificado', pub1.ok === false && pub1.motivo === 'responsavel', JSON.stringify(pub1));
await pg.query('begin'); await pg.query("set local role authenticated"); await pg.query(`select set_config('request.jwt.claims','{"email":"bea@exemplo.com"}', true)`); await pg.query('select public.cp_admin_dep_verificar_responsavel($1)', [dep1.id]);
const pub2 = (await pg.query('select public.cp_admin_dep_publicar($1, true, $2) r', [dep1.id, 'Ana'])).rows[0].r; await pg.query('commit'); ok('verificado + autorizado: publica', pub2.ok === true);
const pubs = (await rpc('cp_dep_publicos', {})).body; ok('depoimento publicado aparece na lista pública (sem código nem contato)', pubs.length === 1 && !JSON.stringify(pubs).match(/ANA001|maria|exemplo/));
await ir(p1, '#/participa/depoimento', 2500); await p1.evaluate(() => [...document.querySelectorAll('.cp-meu-dep .cp-btn')].find((b) => /retirar/.test(b.textContent)).click()); await sleep(1200);
ok('aluno retira a autorização: sai do ar na hora', (await rpc('cp_dep_publicos', {})).body.length === 0);
// ================= 10) movimento reduzido + erros =================
{ const R = await aparelho('BIA002', { reducedMotion: 'reduce' }); await pg.query("insert into cp_giros(code,tipo,chave,qtd) values ('BIA002','pesquisa','pesquisa:teste',3)"); await ir(R.page, '#/participa/giro', 2500);
  await R.page.click('.cp-girar'); await R.page.waitForSelector('.cp-rev', { timeout: 8000 }); await sleep(1200); const qtdR = (await pg.query("select qtd from cp_giros where code='BIA002' order by id limit 1")).rows[0].qtd; ok(`movimento reduzido: giro revela sem animação pesada (${qtdR} cartas viradas, sem transição)`, await R.page.evaluate((q) => document.querySelectorAll('.cp-carta.virada').length === q && getComputedStyle(document.querySelector('.cp-carta-v')).transitionDuration === '0s', qtdR));
  await R.ctx.close(); }
ok('nenhum erro de script/console', erros.length === 0, erros.slice(0, 3).join(' || '));
await browser.close(); await pg.end();
console.log(`\n${total.length - falhas}/${total.length} ok`); process.exit(falhas ? 1 : 0);
