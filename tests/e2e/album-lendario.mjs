// Álbum lendário: abre pela aba Lendárias, a carta do baú é colada no espaço dela, o contador sobe e o estado fica salvo.
import { serve, launch, sleep, check, done } from './harness.mjs';
const { srv, url } = await serve(); const { browser, ctx } = await launch(); const page = await ctx.newPage(); await page.setViewportSize({ width: 390, height: 844 });
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
await ctx.route('**/rest/v1/rpc/aluno_acesso', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"tipo":"aluno"}' }));
await ctx.route('**/rest/v1/rpc/aluno_codigo_ok', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: 'true' }));
await page.addInitScript(() => { try { localStorage.setItem('beaterista-aluno-nome', 'Teste'); localStorage.setItem('beaterista-aluno-codigo', 'TESTE1'); localStorage.setItem('bt-mute', '1'); localStorage.setItem('beaterista-tutorial-visto', '1'); } catch { /* sem storage */ } });
await page.goto(`${url}/aluno.html#/album`); await page.waitForSelector('.fig-lista', { timeout: 20000 }); await sleep(800);
// dá 2 lendárias ao álbum (como a Bea liberando o combo faria) e reabre a aba
await page.evaluate(async () => { const S = await import('/js/store.js'); const D = await import('/js/figurinhas/dono.js'); const L = await import('/js/figurinhas/album-logic.js'); const base = (await S.get('figurinhas', D.albumId())) || L.emptyState(); await S.upsert('figurinhas', D.albumId(), { ...base, lend: ['L01', 'L04'] }); });
await page.goto(`${url}/aluno.html#/album/Lendárias`); await page.reload(); await sleep(1800);
const abrir = page.locator('.ld-abrir'); check('botão do álbum lendário na aba, com 2 pra colar', (await abrir.count()) === 1 && /2 pra colar/.test(await abrir.innerText()), await abrir.count() ? await abrir.innerText() : 'sem botão');
await abrir.click(); await page.waitForSelector('.al-tela', { timeout: 8000 }); await sleep(900);
check('o álbum abre com 6 espaços e 0 coladas', (await page.locator('.al-slot').count()) === 6 && (await page.locator('.lg-cont b').innerText()) === '0');
await page.locator('.al-colar').click({ force: true }); await sleep(2200);
check('depois de colar, o contador é 1 e o espaço 1 está colado', (await page.locator('.lg-cont b').innerText()) === '1' && (await page.locator('.al-slot.on').count()) === 1);
await page.screenshot({ path: '/tmp/claude-0/s/253708485141/scratchpad/ale-1.png' });
await page.locator('.al-colar').click({ force: true }); await sleep(2200);
check('colou a 2ª e a bandeja esvaziou', (await page.locator('.lg-cont b').innerText()) === '2' && (await page.locator('.al-vazia').count()) === 1);
await page.locator('.al-slot.on').first().click(); await sleep(900);
check('tocar numa colada abre o visor das cartas', (await page.locator('.lg-trilho').count()) === 1);
await page.screenshot({ path: '/tmp/claude-0/s/253708485141/scratchpad/ale-2.png' });
await page.locator('.lg-voltar').last().click(); await sleep(300); await page.locator('.al-tela .lg-voltar').first().click(); await sleep(600);
check('fechou o álbum e a aba mostra 0 pra colar', (await page.locator('.al-tela').count()) === 0 && !/pra colar/.test(await page.locator('.ld-abrir').innerText()));
await page.reload(); await sleep(1500); await page.locator('.ld-abrir').click(); await page.waitForSelector('.al-tela'); await sleep(700);
check('depois de recarregar, as 2 continuam coladas', (await page.locator('.lg-cont b').innerText()) === '2');
check('sem erros de página', errs.length === 0, errs.join(' | '));
await browser.close(); srv.close(); done();
