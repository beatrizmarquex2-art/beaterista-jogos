// A festa da lendária abre sozinha ao entrar no app (sem abrir o álbum), uma vez só.
import { serve, launch, sleep, check, done } from './harness.mjs';
const { srv, url } = await serve(); const { browser, ctx } = await launch(); const page = await ctx.newPage(); await page.setViewportSize({ width: 390, height: 844 });
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
let estado = { lend: ['L01', 'L02'] };
await ctx.route('**/rest/v1/rpc/fig_entrar', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, nome: 'Teste', estado }) }));
await ctx.route('**/rest/v1/rpc/fig_salvar', (r) => { try { estado = JSON.parse(r.request().postData()).p_estado; } catch { /* ok */ } r.fulfill({ status: 200, contentType: 'application/json', body: 'true' }); });
await ctx.route('**/rest/v1/rpc/aluno_acesso', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"tipo":"aluno"}' }));
await ctx.route('**/rest/v1/rpc/aluno_codigo_ok', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: 'true' }));
await page.addInitScript(() => { try { localStorage.setItem('beaterista-aluno-nome', 'Teste'); localStorage.setItem('beaterista-aluno-codigo', 'TESTE1'); localStorage.setItem('bt-mute', '1'); localStorage.setItem('beaterista-tutorial-visto', '1'); } catch { /* sem storage */ } });
await page.goto(`${url}/aluno.html#/jogos`);
await page.waitForSelector('.ft', { timeout: 20000 }); await sleep(600);
check('ao entrar, a festa abre sozinha', (await page.locator('.ft-carta').count()) === 1);
await page.screenshot({ path: '/tmp/claude-0/s/253708485141/scratchpad/fe-1.png' });
for (let k = 0; k < 4; k++) { await page.locator('.ft-carta').click({ force: true }); await sleep(1300); }
await page.locator('.ft-colar').click({ force: true }); await sleep(1200);
check('termina e leva pra aba Lendárias', /Lend/.test(decodeURIComponent(await page.evaluate(() => location.hash))));
check('salvou na nuvem que a festa foi vista', !!(estado.lendFesta && estado.lendFesta.L01 && estado.lendFesta.L02), JSON.stringify(estado));
await page.reload(); await sleep(6000);
check('na próxima entrada não repete', (await page.locator('.ft').count()) === 0);
check('sem erros de página', errs.length === 0, errs.join(' | '));
await browser.close(); srv.close(); done();
