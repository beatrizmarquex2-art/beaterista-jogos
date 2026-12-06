// Card "campeão de estudos": aparece só na aba Estudos (com o 1º do quadro "estudos"); some sem ninguém no quadro; não aparece nas outras abas.
import { serve, launch, sleep, check, done } from './harness.mjs';
const { srv, url } = await serve(); const { browser, ctx } = await launch({ codigo: true });
let linhas = [{ nome: 'Maria S.', score: 42, eu: false }, { nome: 'Joao P.', score: 30, eu: false }];
await ctx.route('**/rest/v1/rpc/ranking_top_codigo*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(linhas) }));
const page = await ctx.newPage(); await page.setViewportSize({ width: 390, height: 844 }); const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
await page.addInitScript(() => { try { localStorage.setItem('beaterista-aluno-nome', 'Teste'); localStorage.setItem('bt-mute', '1'); localStorage.setItem('bt-show-filmes-pronto', '1'); localStorage.setItem('beaterista-tutorial-visto', '1'); } catch {} });
await page.goto(url + '/aluno.html#/estudos'); await sleep(5000);
const tx = () => page.evaluate(() => (document.querySelector('.es-camp') || {}).innerText || '');
let t = await tx(); check('estudos: card mostra o campeão e os estudos', /Maria S\./.test(t) && /42 estudos/.test(t), t.replace(/\n+/g, ' | '));
check('coroa e Paul carregados', await page.evaluate(() => [...document.querySelectorAll('.es-camp img')].every((i) => i.naturalWidth > 0)));
await page.screenshot({ path: '/tmp/claude-0/s/671677892678/scratchpad/pc/camp.png' });
await page.goto(url + '/aluno.html#/jogos'); await sleep(2500); check('jogos: sem o card', (await page.locator('.es-camp').count()) === 0);
linhas = []; await page.goto(url + '/aluno.html#/estudos'); await page.reload(); await sleep(5000); check('sem ninguém no quadro: sem card', (await page.locator('.es-camp').count()) === 0);
check('sem erros de página', errs.length === 0, errs.join(' | '));
await browser.close(); srv.close(); done();
