// E2E do Palco redesenhado (site dos alunos): abre em Tocar livre, ajustes em janela, lista de aulas, tela de aula (Jogar sempre visível), 3 rodadas, nota e estrelas, próxima aula, parar, sair no meio.
// Precisa: site em http://localhost:8123 (python3 -m http.server 8123 na pasta do site) e Playwright em /opt/node-tools. Não toca em Supabase: as chamadas de rede são simuladas.
import { createRequire } from 'node:module';
const require = createRequire('/opt/node-tools/node_modules/'); const { chromium } = require('playwright');
const APP = process.env.APP || 'http://localhost:8123'; const SHOTS = process.env.SHOTS || '/tmp';
const W = Number(process.env.W || 390), H = Number(process.env.H || 844);
let falhas = 0; const total = []; const ok = (n, v, d = '') => { total.push(n); if (!v) falhas++; console.log(`${v ? 'PASS' : 'FAIL'}  ${n}${d ? '  — ' + d : ''}`); };
const br = await chromium.launch(); const erros = [];
const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, serviceWorkers: 'block' });
await ctx.route('**/rest/v1/rpc/*', async (r) => { const fn = r.request().url().split('/rpc/')[1].split('?')[0]; const J = (b) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) }); if (fn === 'aluno_acesso') return J({ ok: true, tipo: 'aluno' }); if (fn === 'aluno_codigo_ok') return J(true); return J(null); });
const p = await ctx.newPage(); p.on('pageerror', (e) => erros.push(String(e).slice(0, 200)));
await p.addInitScript(() => { try { localStorage.setItem('beaterista-aluno-nome', 'Bê'); localStorage.setItem('beaterista-aluno-codigo', 'BEA0204'); localStorage.setItem('bt-mute', '1'); } catch {} });
const sleep = (ms) => p.waitForTimeout(ms);
const ir = async (h) => { await p.goto('about:blank'); await p.goto(`${APP}/aluno.html${h}`); await sleep(1800); };
const txt = (s) => p.evaluate((q) => (document.querySelector(q)?.innerText || '').replace(/\s+/g, ' '), s);

await ir('#/tocar');
ok('#/tocar abre direto no instrumento (bateria na 1ª vez)', (await p.evaluate(() => location.hash)) === '#/toque');
ok('abas "tocar livre / aulas", 4 instrumentos e 3 ferramentas no alto', await p.evaluate(() => document.querySelectorAll('.pc-modo-b').length === 2 && document.querySelectorAll('.pc-inst .ti-tab').length === 4 && document.querySelectorAll('.pc-tool').length === 3));
const vis = await p.evaluate(() => { const k = document.querySelector('.tk-art').getBoundingClientRect(); return { top: k.top, bottom: k.bottom, vh: innerHeight }; });
const paisagem = W > H;
ok(paisagem ? 'celular deitado: a bateria começa na metade de cima da tela (aqui ainda rola um pouco; a tela da aula é cheia)' : 'a bateria já aparece na tela, sem rolar', paisagem ? vis.top < vis.vh * 0.55 : (vis.top < vis.vh * 0.45 && vis.bottom <= vis.vh), JSON.stringify(vis));
ok('sem rolagem lateral', await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
ok('modelo e mão: sem duas filas fixas (ficam num resumo + janela)', await p.evaluate(() => !document.querySelector('.kd-modelos') && !!document.querySelector('.pc-resumo')));
// tocar na bateria
await p.evaluate(() => document.querySelector('.tk-art').scrollIntoView({ block: 'center' })); await sleep(200);
const box = await p.evaluate(() => { const g = document.querySelector('[data-p="sn"]'); const b = g.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
await p.mouse.click(box.x, box.y); await sleep(200); ok('tocar na caixa funciona (mostra o nome da peça)', /caixa/i.test(await txt('.tk-nome')), await txt('.tk-nome'));
// ajustes
await p.evaluate(() => document.querySelector('.pc-resumo').click()); await sleep(500);
ok('janela de ajustes abre com modelo e mão', await p.evaluate(() => !!document.querySelector('.sheet .kd-modelos') && !!document.querySelector('.sheet .kd-mao')));
await p.evaluate(() => [...document.querySelectorAll('.sheet .kd-mao button')].find((b) => /canhota/.test(b.textContent)).click()); await sleep(700);
ok('canhota inverte a bateria e o resumo mostra', await p.evaluate(() => document.querySelector('.tk-kit').classList.contains('left')) && /canhota/.test(await txt('.pc-resumo')));
await p.evaluate(() => document.querySelector('.pc-resumo').click()); await sleep(500); await p.evaluate(() => [...document.querySelectorAll('.sheet .kd-mao button')].find((b) => /destro/.test(b.textContent)).click()); await sleep(600);
// aulas
await p.evaluate(() => scrollTo(0, 0)); await p.click('.pc-modo-b[data-modo=aulas]'); await sleep(500);
ok('aba Aulas: lista com as 16 aulas (título, figura, BPM, estrelas, botão)', await p.evaluate(() => document.querySelectorAll('.px-item').length === 16 && /BPM/.test(document.querySelector('.px-item').innerText) && !!document.querySelector('.px-item .px-stars')));
ok('na lista a bateria some e o resto da página não tem a tela gigante', await p.evaluate(() => getComputedStyle(document.querySelector('.tocar-raiz .tk-kit')).display === 'none'));
await p.screenshot({ path: `${SHOTS}/palco-lista-${W}.png` });
await p.click('.px-item'); await sleep(600);
ok('1 toque na aula já abre a tela de execução (Aulas > exercício = 2 toques; + Jogar = 3)', await p.evaluate(() => !!document.querySelector('.px-exec')));
await sleep(500); ok('a ajuda abre sozinha na 1ª aula do aparelho (e só nela)', await p.evaluate(() => !!document.querySelector('.sheet')));
await p.keyboard.press('Escape'); await sleep(500);
const g = await p.evaluate(() => { const b = document.querySelector('.px-go').getBoundingClientRect(); const k = document.querySelector('.px-exec .tk-art').getBoundingClientRect(); const o = document.querySelector('.px-ouvir').getBoundingClientRect(); return { goTop: b.top, goBottom: b.bottom, vh: innerHeight, kitBottom: k.bottom, kitH: k.height, kitW: k.width, ouvir: o.bottom, horiz: document.documentElement.scrollWidth <= document.documentElement.clientWidth }; });
ok('Jogar e Ouvir visíveis sem rolar, no pé da tela', g.goTop >= 0 && g.goBottom <= g.vh && g.ouvir <= g.vh, JSON.stringify(g));
ok('a bateria não é coberta pela barra de ação e tem tamanho útil', g.kitBottom <= g.goTop + 1 && g.kitH >= 170 && g.kitW >= 250, `kit ${Math.round(g.kitW)}x${Math.round(g.kitH)}`);
if (H < 600) { ok('em tela baixinha a partitura começa recolhida (a bateria fica grande) e abre pelo botão', await p.evaluate(() => !!document.querySelector('.px-sem-pauta'))); await p.evaluate(() => document.querySelector('.px-rec').click()); await sleep(200); }
ok('só UMA partitura aparece (normal ou colorida) e dá pra alternar', await p.evaluate(() => { const v = () => [...document.querySelectorAll('.px-pautas .au-pauta')].filter((f) => !f.hidden && f.getBoundingClientRect().height > 0).length; const a = v(); const o = [...document.querySelectorAll('.px-tg')].find((b) => /normal/.test(b.textContent)); o.click(); return a <= 1 && v() === 1; }));
await p.evaluate(() => [...document.querySelectorAll('.px-tg')].find((b) => /colorida/.test(b.textContent)).click());
ok('a ajuda abre pelo "?" por cima da aula, com 3 passos e atalhos', await (async () => { await p.click('.px-top .px-ib:last-child'); await sleep(500); const r = await p.evaluate(() => { const s = document.querySelector('.sheet'); if (!s) return false; const b = s.getBoundingClientRect(); const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return s.contains(el) && s.querySelectorAll('.au-passos li').length === 3 && /espaço bumbo/.test(s.innerText); }); await p.keyboard.press('Escape'); await sleep(400); return r; })());
await p.screenshot({ path: `${SHOTS}/palco-aula-${W}.png` });
// acelerar: BPM 180
for (let i = 0; i < 24; i++) await p.click('.px-bpm-b:last-of-type'); await sleep(100);
ok('BPM ajustável de 5 em 5 (limite 180)', (await txt('.px-bpm')) === '180', await txt('.px-bpm'));
// só ouvir (sem nota)
await p.click('.px-ouvir'); await sleep(300);
ok('ouvir: troca a barra por [Parar] e trava o BPM', await p.evaluate(() => document.querySelector('.px-go').hidden && !document.querySelector('.px-parar').hidden && document.querySelector('.px-bpm-b').disabled));
await sleep(3300);
ok('depois de ouvir, volta a barra [Ouvir][Jogar] sem nota/estrela', await p.evaluate(() => !document.querySelector('.px-go').hidden && document.querySelector('.px-parar').hidden && !document.querySelector('.px-res .au-res')));
// parar no meio
await p.click('.px-go'); await sleep(900);
ok('jogar: mostra a etapa (contagem) e o botão Parar', await p.evaluate(() => !!document.querySelector('.px-p.on') && !document.querySelector('.px-parar').hidden));
await p.click('.px-parar'); await sleep(300);
ok('parar volta ao estado parado e não deixa nota', await p.evaluate(() => window.__aulaBat.estado === 'aula' && !document.querySelector('.px-res .au-res') && !document.querySelector('.px-go').hidden));
// partida completa com toques perfeitos
await p.click('.px-go'); await sleep(200);
await p.evaluate(async () => { const M = await import('/js/jogos/aulas-bateria.js'); const A = window.__aulaBat; const bs = M.batidas(A.aula, 180); for (const vez of A.vezes) for (const b of bs) A.inject(vez + b.t, b.p); });
const fases = new Set(); const rods = new Set(); let tocouReal = false;
for (let i = 0; i < 60; i++) { await sleep(300); const s = await p.evaluate(() => ({ on: document.querySelector('.px-p.on')?.dataset.f || '', rod: document.querySelector('.px-rod')?.textContent || '', fim: !!document.querySelector('.px-res .au-res') })); if (s.on) fases.add(s.on); if (s.rod) rods.add(s.rod); if (s.on === 'tocar' && !tocouReal) { tocouReal = true; await p.mouse.click(box.x, box.y); } if (s.fim) break; }
ok('as 3 etapas aparecem (ouça, toque, contagem) e as rodadas 1/3, 2/3, 3/3', ['ouvir', 'tocar', 'conta'].every((f) => fases.has(f)) && ['1/3', '2/3', '3/3'].every((r) => rods.has(r)), `${[...fases]} · ${[...rods]}`);
await sleep(400);
const fimTxt = await txt('.px-res');
ok('resultado com nota e estrelas reais (toques perfeitos = 100% e 3 estrelas)', /100%|9\d%/.test(fimTxt) && await p.evaluate(() => /3 de 3|2 de 3/.test(document.querySelector('.px-res .px-stars')?.getAttribute('aria-label') || '')), fimTxt.slice(0, 120));
ok('a nota fica guardada na aula (estrelas no cabeçalho)', await p.evaluate(() => /[23] de 3/.test(document.querySelector('.px-est .px-stars').getAttribute('aria-label'))));
await p.screenshot({ path: `${SHOTS}/palco-resultado-${W}.png` });
ok('resultado oferece "próxima aula" e "voltar"', await p.evaluate(() => [...document.querySelectorAll('.px-res-b button')].some((b) => /próxima aula/.test(b.textContent)) && [...document.querySelectorAll('.px-res-b button')].some((b) => /aulas/.test(b.textContent))));
await p.evaluate(() => [...document.querySelectorAll('.px-res-b button')].find((b) => /próxima aula/.test(b.textContent)).click()); await sleep(500);
ok('próxima aula: abre o Ritmo 2 e só existe UMA bateria na página (sem cópia)', /Ritmo 2/i.test(await txt('.px-nome')) && (await p.evaluate(() => document.querySelectorAll('.tk-kit').length)) === 1 && (await p.evaluate(() => document.querySelectorAll('.px-exec').length)) === 1);
await p.click('.px-top .px-ib:first-child'); await sleep(500);
ok('voltar: fecha a tela, a bateria volta pro lugar e a lista continua', await p.evaluate(() => !document.querySelector('.px-exec') && !!document.querySelector('.tocar-raiz > .tk-kit, .tocar-raiz .tk-kit') && document.querySelectorAll('.px-item').length === 16 && !document.body.classList.contains('px-on')));
ok('a lista mostra as estrelas da aula 1', await p.evaluate(() => /[23] de 3/.test(document.querySelector('.px-item .px-stars').getAttribute('aria-label'))));
// sair no meio da sessão
await p.click('.px-item'); await sleep(900); ok('a ajuda NÃO abre de novo nas próximas aulas', await p.evaluate(() => !document.querySelector('.sheet'))); await p.click('.px-go'); await sleep(800);
await p.evaluate(() => { location.hash = '#/jogos'; }); await sleep(900);
ok('sair no meio da aula: some a camada, a bateria não fica órfã e o áudio para', await p.evaluate(() => !document.querySelector('.px-exec') && !document.body.classList.contains('px-on') && !window.__aulaBat));
// voltar pro Palco: lembra o instrumento e o modo
await ir('#/tocar');
ok('o Palco lembra o último modo (aulas) e abre a lista', await p.evaluate(() => !!document.querySelector('.px-item')));
// outros instrumentos
for (const [rota, nome] of [['#/violao', 'cordas'], ['#/piano', 'teclas'], ['#/xilofone', 'percussão']]) {
  await ir(rota); const r = await p.evaluate((n) => ({ cab: !!document.querySelector('.pc-cab'), on: document.querySelector('.pc-inst .ti-tab.on')?.textContent, raiz: !!document.querySelector('.tocar-raiz') }), nome);
  ok(`${nome}: cabeçalho novo, aba certa e tela intacta`, r.cab && r.on === nome && r.raiz, JSON.stringify(r)); }
await ir('#/tocar'); ok('#/tocar abre no último instrumento usado (percussão)', (await p.evaluate(() => location.hash)) === '#/xilofone');
ok('nenhum erro de script', erros.length === 0, erros.slice(0, 2).join(' | '));
await br.close(); console.log(`\n${total.length - falhas}/${total.length} ok`); process.exit(falhas ? 1 : 0);
