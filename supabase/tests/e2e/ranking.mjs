// E2E do ranking por código: o app de verdade (Chromium) + as funções SQL de verdade (Postgres local; NUNCA o Supabase de produção).
// Precisa: stubs + 026 aplicados no banco local `t` (veja LEIAME.md), site em http://localhost:8123, pacote `pg` em /tmp/pgshim.
import { createRequire } from 'node:module';
const require = createRequire('/opt/node-tools/node_modules/'); const { chromium } = require('playwright');
const { Client } = createRequire('/tmp/pgshim/node_modules/')('pg');
const APP = process.env.APP || 'http://localhost:8123'; const SHOTS = process.env.SHOTS || '/tmp';
const pg = new Client({ host: '/tmp/pgt', port: 5544, user: 'postgres', database: 't' }); await pg.connect();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let falhas = 0; const total = [];
const ok = (n, v, d = '') => { total.push(n); if (!v) falhas++; console.log(`${v ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`); };
await pg.query(`truncate public.ranking_perfil, public.ranking_codigo, public.fig_aluno, public.aluno_progresso, public.alunos_codigos;
 insert into public.alunos_codigos(code, nome, ativo) values ('BEA0204','Bê',true),('FER001','Fernando',true),('RAU002','Raul',true),('LET003','Leticia',true),('OFF004','Off',false);
 insert into public.fig_aluno(code, aluno, nomes, coladas) values ('BEA0204','Bê',array['Beatriz','Bê','Beatriz Marques'],73),('FER001','Fernando Batagelo',array['Fernando Batagelo'],50),('RAU002','Raul',array['Raul'],70),('LET003','Leticia',array['Leticia'],5),('OFF004','Off',array['Off'],99);`);
let fila = Promise.resolve(); const rodar = (fn) => (fila = fila.then(fn, fn));
async function rpc(fn, args) { return rodar(async () => { const n = Object.keys(args || {}); await pg.query('begin'); try { await pg.query('set local role anon'); const r = await pg.query(`select * from public.${fn}(${n.map((k, i) => `${k} => $${i + 1}`).join(', ')})`, n.map((k) => (args[k] !== null && typeof args[k] === 'object' ? JSON.stringify(args[k]) : args[k]))); await pg.query('commit'); return { status: 200, body: r.rows }; } catch (e) { await pg.query('rollback'); return { status: 400, body: { message: e.message } }; } }); }
const browser = await chromium.launch(); const erros = [];
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
await ctx.route('**/rest/v1/rpc/*', async (route) => {
  const fn = route.request().url().split('/rpc/')[1].split('?')[0]; let args = {}; try { args = JSON.parse(route.request().postData() || '{}'); } catch { /* ok */ }
  const J = (b, s = 200) => route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(b) });
  if (fn === 'aluno_acesso') return J({ ok: true, tipo: 'aluno' }); if (fn === 'aluno_codigo_ok') return J(true);
  if (fn === 'ranking_top_codigo') { const r = await rpc(fn, args); return J(r.body, r.status); }
  if (['ranking_meu_perfil', 'ranking_perfil_salvar', 'ranking_enviar'].includes(fn)) { const r = await rpc(fn, args); return J(r.status === 200 ? r.body[0][fn] : r.body, r.status); }
  return J(null);
});
const page = await ctx.newPage(); page.on('pageerror', (e) => erros.push(String(e).slice(0, 200)));
await page.addInitScript(() => { try { localStorage.setItem('beaterista-aluno-nome', 'Bê'); localStorage.setItem('beaterista-aluno-codigo', 'BEA0204'); localStorage.setItem('bt-mute', '1'); } catch {} });
const txt = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
const ir = async (h, ms = 2500) => { await page.goto('about:blank'); await page.goto(`${APP}/aluno.html${h}`); await sleep(ms); };
const noQuadro = async (re) => { for (let i = 0; i < 9; i++) { if (re.test(await page.evaluate(() => (document.querySelector('.rk-tit') || {}).innerText || ''))) return true; await page.evaluate(() => document.querySelectorAll('.rk-seta')[1].click()); await sleep(400); } return false; };

await ir('#/ranking', 3000);
ok('ranking abre e acha o quadro "Mais figurinhas"', await noQuadro(/MAIS FIGURINHAS/i)); await page.evaluate(() => [...document.querySelectorAll('.rk-abas button')].find((b) => /de sempre/.test(b.textContent))?.click()); await sleep(1500);
let t = await txt();
ok('Fernando B. aparece SEM ter aberto o ranking (50 figurinhas), junto de Raul e do Bê', /Fernando B\./.test(t) && /Raul/.test(t) && /Bê/.test(t) && /70 figurinhas/.test(t) && /50 figurinhas/.test(t), t.slice(t.indexOf('MAIS FIG'), t.indexOf('MAIS FIG') + 250));
ok('inativo (99) NÃO aparece', !/Off/.test(t));
await page.screenshot({ path: `${SHOTS}/rk-1-figurinhas.png` });
await page.click('.rk-nome-b'); await sleep(900);
ok('janela "meu nome no ranking" lista os nomes que já usei (um só perfil)', await page.evaluate(() => { const b = [...document.querySelectorAll('.rk-nomes button')].map((x) => x.textContent); return b.length >= 3 && b.includes('Beatriz M.') && b.includes('Bê'); }));
await page.screenshot({ path: `${SHOTS}/rk-2-nome.png` });
await page.evaluate(() => [...document.querySelectorAll('.rk-nomes button')].find((x) => x.textContent === 'Beatriz M.').click()); await page.evaluate(() => [...document.querySelectorAll('.sheet .btn.primary')].find((x) => /salvar/.test(x.textContent)).click()); await sleep(1800);
t = await txt(); ok('depois de escolher, aparece "Beatriz M." uma vez só e o "Bê" sai da lista', /Beatriz M\./.test(t) && (t.match(/Beatriz M\./g) || []).length === 1 && !/ Bê 7|Bê 73/.test(t), t.slice(t.indexOf('MAIS FIG'), t.indexOf('MAIS FIG') + 220));
ok('o servidor guardou a escolha por código', ((await pg.query("select nome from public.ranking_perfil where code='BEA0204'")).rows[0] || {}).nome === 'Beatriz M.');
await page.evaluate(() => { document.querySelector('.rk-toggle input').click(); }); await sleep(1800);
t = await txt(); ok('desligar "aparecer no ranking" tira a pessoa do quadro (mesmo o calculado pelo servidor)', !/Beatriz M\./.test(t) && /Fernando B\./.test(t));
await page.evaluate(() => { document.querySelector('.rk-toggle input').click(); }); await sleep(1800); t = await txt(); ok('ligar de novo: volta', /Beatriz M\./i.test(t), t.slice(t.indexOf('MAIS FIG'), t.indexOf('MAIS FIG') + 200));
await page.evaluate(async () => { const RK = await import('/js/ranking.js'); await RK.enviar('rk|paulrush|geral', 123456); });
const pr = (await pg.query("select score from public.ranking_codigo where board='rk|paulrush|geral' and code='BEA0204'")).rows[0]; ok('Paul Rush: o app envia por código e o servidor limita a entrada (60.000)', !!pr && pr.score === 60000, JSON.stringify(pr));
await ir('#/ranking', 2500); const achou = await noQuadro(/PAUL RUSH/i); t = await txt();
ok('quadro "Paul Rush" existe e mostra a pontuação', achou && /60000 pontos|60\.000 pontos/.test(t), t.slice(t.indexOf('PAUL RUSH'), t.indexOf('PAUL RUSH') + 160)); await page.screenshot({ path: `${SHOTS}/rk-3-paulrush.png` });
ok('nenhum erro de script', erros.length === 0, erros.slice(0, 2).join(' | '));
await browser.close(); await pg.end(); console.log(`\n${total.length - falhas}/${total.length} ok`); process.exit(falhas ? 1 : 0);
