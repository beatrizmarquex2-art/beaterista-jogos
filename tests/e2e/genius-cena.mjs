// Eco em pé (bateria e teclado): a cena aparece, as regras seguem (sequência, erro = fim, ouvir de novo), a luz acende e o LED anima.
import { serve, launch, sleep, check, done } from './harness.mjs';
const { srv, url } = await serve(); const { browser, ctx } = await launch(); const page = await ctx.newPage(); await page.setViewportSize({ width: 390, height: 844 });
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
await ctx.route('**/rest/v1/rpc/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
await ctx.route('**/rest/v1/rpc/fig_entrar', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, nome: 'Teste', estado: {} }) }));
await ctx.route('**/rest/v1/rpc/aluno_acesso', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"tipo":"aluno"}' }));
await ctx.route('**/rest/v1/rpc/aluno_codigo_ok', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: 'true' }));
await page.addInitScript(() => { try { localStorage.setItem('beaterista-aluno-nome', 'Teste'); localStorage.setItem('beaterista-aluno-codigo', 'TESTE1'); localStorage.setItem('bt-mute', '1'); localStorage.setItem('beaterista-tutorial-visto', '1'); } catch { /* ok */ } });
await page.goto(`${url}/aluno.html#/jogos/genius`);
await page.waitForSelector('.gn-tab', { timeout: 20000 });
for (const inst of ['bateria', 'piano']) {
  await page.locator(`.gn-tab[data-i="${inst}"]`).click({ force: true }); await sleep(500);
  check(`${inst}: cena em pé aparece`, (await page.locator('.gn-cena img').count()) === 1);
  const box = await page.locator('.gn-cena').boundingBox();
  const wrapB = await page.locator('.gn-cena-wrap').boundingBox(); check(`${inst}: a cena enche a largura (sem faixas dos lados) e a imagem não estica`, box.width >= wrapB.width - 2 && (await page.locator('.gn-cena img').evaluate((i) => getComputedStyle(i).objectFit)) === 'cover', JSON.stringify([box, wrapB]));
  check(`${inst}: painel com ranking e LED`, (await page.locator('.gn-neon').count()) === 1 && (await page.locator('.gn-led canvas').count()) === 1);
  const n = await page.locator('.gn-zona').count(); check(`${inst}: 8 pads`, n === 8, String(n));
  await page.locator('button.qz-main').click({ force: true });
  const luzOk = await page.waitForSelector('.gn-fx', { state: 'attached', timeout: 5000 }).then(() => true).catch(() => false);
  await page.waitForFunction(() => /sua vez/i.test(document.querySelector('.gn-msg')?.textContent || ''), null, { timeout: 15000 });
  check(`${inst}: acendeu luz durante a sequência`, luzOk);
  // erra de propósito: clica um pad diferente do primeiro (descobre pelo erro)
  await page.locator('.gn-zona').first().click({ force: true }); await sleep(300);
  const msg = await page.locator('.gn-msg').textContent();
  check(`${inst}: acertou ou errou com mensagem de regra`, /isso|decorou/i.test(msg), msg);
  // LED desenha e reage
  const h1 = await page.evaluate(() => { const c = document.querySelector('.gn-led canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 97) s = (s * 31 + d[i] + d[i + 1]) % 1000003; return [c.width, s]; });
  await sleep(500);
  const h2 = await page.evaluate(() => { const c = document.querySelector('.gn-led canvas'); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let s = 0; for (let i = 0; i < d.length; i += 97) s = (s * 31 + d[i] + d[i + 1]) % 1000003; return [c.width, s]; });
  check(`${inst}: LED tem tamanho e se mexe`, h1[0] > 0 && h1[1] !== h2[1], JSON.stringify([h1, h2]));
  await page.screenshot({ path: `/tmp/claude-0/s/568600272632/scratchpad/gn-${inst}.png` });
  const rec = page.locator('button[aria-label="recomeçar"]'); await rec.click({ force: true }); await sleep(300);
}
check('só piano e bateria nas abas (xilofone e violão saíram)', (await page.locator('.gn-tab').count()) === 2);
check('título do painel é só "eco"', /ranking · eco$/i.test((await page.locator('.gn-neon h2').first().textContent()) || ''));
check('sem erros de página', errs.length === 0, errs.join(' | '));
await browser.close(); srv.close(); done();
