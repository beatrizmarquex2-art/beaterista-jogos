// Escalas: treino sem "errou", "tocar de uma vez" com bpm (contagem, avaliação nota por nota, escada de velocidade) e lá do instrumento no microfone.
import { serve, launch, sleep, check, done } from './harness.mjs';
const { srv, url } = await serve(); const { browser, ctx } = await launch();
const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
await ctx.route('**/rest/v1/rpc/aluno_acesso', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"tipo":"aluno"}' }));
await ctx.route('**/rest/v1/rpc/aluno_codigo_ok', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: 'true' }));
await page.addInitScript(() => { try { localStorage.setItem('beaterista-aluno-nome', 'Teste'); localStorage.setItem('beaterista-aluno-codigo', 'TESTE1'); } catch (e) {} });
const espera = (fn, ms = 15000) => page.waitForFunction(fn, null, { timeout: ms });
const shot = (n) => page.screenshot({ path: `${process.env.SHOTS || '/tmp'}/escala-pro-${n}.png` });
await page.goto(url + '/aluno.html#/jogos/escala'); await page.waitForSelector('.mp-node'); await page.locator('.tm-tabs button').nth(2).click(); await sleep(800);

/* treino: outra nota não vira erro, não pinta de vermelho e não toca buzzer */
check('livre abre em treino ("só avisa, sem contar erro")', await page.evaluate(() => !![...document.querySelectorAll('.vv-chip.on')].find((b) => b.textContent.includes('sem contar erro'))));
await page.evaluate(() => document.querySelector('.vv-go').click()); await espera(() => window.__escala.estado === 'jogo');
await page.evaluate(() => { window.__escala.nota(62); window.__escala.nota(67); });
check('treino: nota errada só avisa (sem "bad", sem contar erro)', await page.evaluate(() => window.__escala.erros === 0 && !document.querySelector('.vv-seq .bad') && /ouvi .* a próxima é/.test(document.querySelector('.vv-msg').textContent) && !/erros:/.test(document.querySelector('.vv-placar').textContent)), await page.evaluate(() => document.querySelector('.vv-msg').textContent));
for (const m of await page.evaluate(() => window.__escala.alvo)) await page.evaluate((n) => window.__escala.nota(n), m);
await espera(() => /escala completa/.test(document.querySelector('.vv-fim')?.textContent || ''), 6000);
check('treino: termina em "escala completa!" sem estrelas', await page.evaluate(() => !document.querySelector('.vv-res-est')));
/* contando erro (o jeito antigo) continua existindo */
await page.evaluate(() => [...document.querySelectorAll('.vv-chip')].find((b) => b.textContent.includes('conta como erro')).click()); await sleep(500);
await page.evaluate(() => document.querySelector('.vv-go').click()); await espera(() => window.__escala.estado === 'jogo');
await page.evaluate(() => window.__escala.nota(67));
check('"conta como erro": volta a contar', await page.evaluate(() => window.__escala.erros === 1 && !!document.querySelector('.vv-seq .bad')));
await page.evaluate(() => [...document.querySelectorAll('.vv-chip')].find((b) => b.textContent.includes('só avisa')).click()); await sleep(400);
check('fileiras que arrastam continuam 3 no "nota por nota"', (await page.locator('.vv-rol-fila').count()) === 3 + 0 || (await page.locator('.vv-rol-fila').count()) === 3);

/* tocar de uma vez */
await page.evaluate(() => [...document.querySelectorAll('.vv-chip')].find((b) => b.textContent.includes('tocar de uma vez')).click()); await sleep(600);
check('"tocar de uma vez": mostra bpm, divisão e sem marca ainda', await page.evaluate(() => !!document.querySelector('.vv-bpm-n') && /ainda sem marca/.test(document.querySelector('.vv-bpm-i').textContent)));
await page.evaluate(() => [...document.querySelectorAll('.vv-bpm-b')].find((b) => b.textContent === '+5').click()); await sleep(300);
await page.evaluate(() => [...document.querySelectorAll('.vv-bpm-b')].find((b) => b.textContent === '+5').click()); await sleep(300);
await page.evaluate(() => [...document.querySelectorAll('.vv-bpm-b')].find((b) => b.textContent === '+5').click()); await sleep(300); // 60 -> 75
await page.evaluate(() => { for (let i = 0; i < 9; i++) [...document.querySelectorAll('.vv-bpm-b')].find((b) => b.textContent === '+5').click(); });
await sleep(300);
const bpm0 = await page.evaluate(() => document.querySelector('.vv-bpm-n').textContent); console.log('bpm após cliques:', bpm0);
await shot('menu');
const tocaTudo = async (opts = {}) => {
  await page.evaluate(() => document.querySelector('.vv-go').click()); await espera(() => window.__escalaPro && window.__escalaPro.estado === 'jogo', 8000);
  await page.evaluate(({ tira, lag }) => new Promise((ok) => { const P = window.__escalaPro; const alvo = P.alvo; let k = 0; const um = () => { if (k >= alvo.length) return ok(); const ms = (P.tIni + k * P.passo + lag) * 1000 - performance.now(); setTimeout(() => { if (!tira.includes(k)) P.nota(alvo[k]); k++; um(); }, Math.max(0, ms)); }; um(); }), { tira: opts.tira || [], lag: opts.lag || 0 });
  await espera(() => document.querySelector('.vv-pro-res'), 15000);
};
await page.evaluate(() => [...document.querySelectorAll('.vv-bpm-b')].find((b) => b.textContent === '−5').click()); await sleep(200);
await page.evaluate(() => { for (let i = 0; i < 6; i++) [...document.querySelectorAll('.vv-bpm-b')].find((b) => b.textContent === '−5').click(); }); await sleep(300);
const bpmTxt = await page.evaluate(() => document.querySelector('.vv-bpm-n').textContent); console.log('bpm de teste:', bpmTxt);
await tocaTudo();
check('tocada limpa: "8 de 8 no tempo" (colcheias, sem o app esperar)', await page.evaluate(() => /^(\d+) de (\d+) no tempo/.test(document.querySelector('.vv-pro-res .vv-res-n').textContent) && window.__escalaProRes.limpa), await page.evaluate(() => JSON.stringify(window.__escalaProRes && { n: window.__escalaProRes.noTempo, f: window.__escalaProRes.faltou, e: window.__escalaProRes.erradas })));
await shot('resultado');
check('1ª limpa: ainda não sobe; avisa que falta mais uma', await page.evaluate(() => /mais uma limpa/.test(document.querySelector('.vv-pro-dica').textContent) && ![...document.querySelectorAll('.vv-pro-bts button')].some((b) => b.textContent.includes('subir'))));
await page.evaluate(() => [...document.querySelectorAll('.vv-pro-bts button')].find((b) => b.textContent.includes('de novo')).click()); await sleep(500);
await tocaTudo();
check('2ª limpa seguida: libera o próximo degrau (+5)', await page.evaluate(() => [...document.querySelectorAll('.vv-pro-bts button')].some((b) => /subir pra ♩ = \d+/.test(b.textContent))));
check('o melhor bpm ficou guardado na escala', await page.evaluate(() => { const g = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('beaterista-jogos'))) ).games.escala; return Object.values(g.proProg)[0].melhor > 0; }));
await page.evaluate(() => [...document.querySelectorAll('.vv-pro-bts button')].find((b) => b.textContent.includes('subir')).click()); await sleep(500);
await tocaTudo({ tira: [3], lag: 0 });
check('nota que faltou aparece na lista e a tocada não é limpa', await page.evaluate(() => window.__escalaProRes.faltou === 1 && !window.__escalaProRes.limpa && !!document.querySelector('.vv-n.r-faltou') && /não ouvi/.test(document.querySelector('.vv-pro-lista').textContent)));
check('sem erro no console', errs.length === 0, errs.join(' | '));

/* microfone: aparece o "lá do instrumento" (432 … 444 Hz), 440 marcado por padrão */
await page.evaluate(() => [...document.querySelectorAll('.vv-chip')].find((b) => b.textContent.includes('no instrumento')).click()); await sleep(500);
check('microfone: chips de lá do instrumento com 440 marcado', await page.evaluate(() => { const on = document.querySelector('.vv-chip.on[data-v="440"]'); return !!on && !!document.querySelector('.vv-chip[data-v="442"]') && !!document.querySelector('.vv-chip[data-v="432"]'); }));
await shot('mic');
await browser.close(); srv.close(); done();
