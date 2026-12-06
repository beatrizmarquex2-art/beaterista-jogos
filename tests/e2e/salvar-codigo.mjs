// Guia "guardar o código": pelo site (3 passos: copiar, salvar como app, colar no app) e dentro do app (salvar senha, baixar, notas, enviar).
import { serve, launch, sleep, check, done } from './harness.mjs';
const { srv, url } = await serve(); const { browser, ctx } = await launch({ codigo: true });
const SS = '/tmp/claude-0/s/671677892678/scratchpad/pc/';
async function abre(ua, standalone) {
  const page = await ctx.newPage(); await page.setViewportSize({ width: 390, height: 844 }); const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await ctx.route('**/*.supabase.co/**', (r) => r.fallback());
  await page.addInitScript(([ua, sa]) => { try { localStorage.setItem('beaterista-aluno-nome', 'Teste'); localStorage.setItem('bt-mute', '1'); localStorage.setItem('bt-show-filmes-pronto', '1'); localStorage.setItem('beaterista-tutorial-visto', '1'); localStorage.setItem('beaterista-codigo-pergunta', JSON.stringify({ entrada: 'x', instalado: 'x' })); } catch {} if (ua) Object.defineProperty(navigator, 'userAgent', { get: () => ua }); if (sa) { const m = window.matchMedia.bind(window); window.matchMedia = (q) => (/standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : m(q)); } }, [ua, standalone]);
  await page.goto(url + '/aluno.html#/inicio'); await sleep(4500);
  await page.evaluate(() => document.querySelectorAll('.sf-fundo').forEach((e) => e.remove()));
  await page.evaluate(async () => { const m = await import('./js/salvar-codigo.js'); m.guardarAgora('Teste'); }); await sleep(900);
  const txt = await page.evaluate(() => (document.querySelector('.al-guardar') || {}).innerText || '');
  return { page, txt, errs };
}
let r = await abre('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1', false);
check('site no iPhone: 3 passos com "Adicionar à Tela de Início"', /3 passos/i.test(await r.page.title() + await r.page.evaluate(() => document.body.innerText)) && /copie o seu código/.test(r.txt) && /Adicionar à Tela de Início/.test(r.txt) && /cole o código/.test(r.txt), r.txt.replace(/\n+/g, ' | ').slice(0, 200));
await r.page.screenshot({ path: SS + 'sc-ios.png' }); await r.page.close();
r = await abre('Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', false);
check('site no Android: "Instalar app"', /Instalar app/.test(r.txt) && !/Adicionar à Tela de Início/.test(r.txt), r.txt.replace(/\n+/g, ' | ').slice(0, 200));
await r.page.screenshot({ path: SS + 'sc-and.png' }); await r.page.close();
r = await abre('Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36', true);
check('dentro do app (Android): salvar senha + "permitir" + baixar/notas/enviar', /salvar senha/i.test(r.txt) && /permitir/.test(r.txt) && /baixar/i.test(r.txt) && /enviar pra mim/.test(r.txt), r.txt.replace(/\n+/g, ' | ').slice(0, 260));
await r.page.screenshot({ path: SS + 'sc-app.png' });
check('o código não aparece inteiro na tela', /•/.test(r.txt));
check('sem erros de página', r.errs.length === 0, r.errs.join(' | '));
await browser.close(); srv.close(); done();
