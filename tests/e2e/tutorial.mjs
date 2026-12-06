// "Tutorial do Play": abre sozinho na 1ª vez, mostra os passos com destaque, dá pra pular, o "?" do Paul abre só a aba, e o menu reabre.
import { serve, launch, sleep, check, done } from './harness.mjs';
const { srv, url } = await serve(); const { browser, ctx } = await launch({ codigo: true });
const page = await ctx.newPage(); await page.setViewportSize({ width: 390, height: 844 }); const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
await ctx.route('**/*.supabase.co/**', (r) => r.fallback());
await page.addInitScript(() => { try { localStorage.setItem('beaterista-aluno-nome', 'Teste'); localStorage.setItem('bt-mute', '1'); localStorage.setItem('bt-show-filmes-pronto', '1'); localStorage.setItem('beaterista-codigo-pergunta', JSON.stringify({ entrada: 'TESTE1', instalado: 'TESTE1' })); } catch {} });
await page.goto(url + '/aluno.html#/inicio'); await sleep(5500);
const st = () => page.evaluate(() => { const t = document.getElementById('tut'); return t ? { tit: t.querySelector('.tut-titulo').textContent, cont: t.querySelector('.tut-cont').textContent, luz: t.querySelector('.tut-luz').style.width, semAlvo: t.classList.contains('sem-alvo') } : null; });
let s = await st(); check('abre sozinho na primeira vez (passo 1)', !!s && /Tutorial/.test(s.tit) && /^1 de /.test(s.cont), JSON.stringify(s));
await page.click('.tut-vai'); await sleep(1500); s = await st(); check('passo 2: página inicial destaca o passe', !!s && /inicial/i.test(s.tit) && !s.semAlvo && parseFloat(s.luz) > 20, JSON.stringify(s));
await page.click('.tut-volta'); await sleep(800); s = await st(); check('Voltar leva ao passo 1', !!s && /^1 de /.test(s.cont));
await page.click('.tut-vai'); await sleep(1700); await page.click('.tut-vai'); await sleep(1800); s = await st(); check('passo 3: as abas (barra inteira destacada, 3 de 4)', !!s && /abas/i.test(s.tit) && /^3 de 4/.test(s.cont) && !s.semAlvo, JSON.stringify(s));
await page.screenshot({ path: '/tmp/claude-0/s/671677892678/scratchpad/pc/t-cel.png' });
await page.click('.tut-pula'); await sleep(600); check('Pular fecha', !(await st()));
check('pulou: marcou como visto', await page.evaluate(() => localStorage.getItem('beaterista-tutorial-visto') === '1'));
await page.reload(); await sleep(5500); check('não abre de novo sozinho', !(await st()));
// "?" do Paul
await page.goto(url + '/aluno.html#/jogos'); await sleep(2000);
check('aba Jogos tem o "?" do Paul', (await page.locator('#tut-q:visible').count()) === 1);
await page.click('#tut-q'); await sleep(1500); s = await st(); check('"?" abre só o passo de Jogos (1 de 1)', !!s && s.tit === 'Jogos' && s.cont === '1 de 1', JSON.stringify(s));
await page.screenshot({ path: '/tmp/claude-0/s/671677892678/scratchpad/pc/t-jogos.png' });
await page.keyboard.press('Escape'); await sleep(500);
await page.goto(url + '/aluno.html#/jogos/memoria'); await sleep(1500); check('dentro de um jogo não tem "?"', (await page.locator('#tut-q:visible').count()) === 0);
// menu
await page.goto(url + '/aluno.html#/jogos'); await sleep(1500); await page.evaluate(() => document.querySelectorAll('.sf-fundo').forEach((e) => e.remove())); await page.click('.al-opt'); await sleep(500);
await page.click('text=Tutorial do Play'); await sleep(1200); s = await st(); check('menu: "Tutorial do Play" reabre a apresentação', !!s && /Tutorial/.test(s.tit));
await page.keyboard.press('Escape'); await sleep(500);
// final
await page.goto(url + '/aluno.html#/inicio'); await sleep(1500);
const ic = await page.evaluate(() => [...document.querySelectorAll('.bottom-nav .nav-ic')].map((i) => i.naturalWidth > 0).join());
check('abas com os ícones da Bea carregados', ic.split(',').length >= 5 && !ic.includes('false'), ic);
check('sem erros de página', errs.length === 0, errs.join(' | ')); await browser.close(); srv.close(); done();
