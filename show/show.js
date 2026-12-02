// Página do Show Beaterista (pública, sem login): flyer com compartilhar/baixar, ingresso com o nome da pessoa, folha pra colorir liberada depois do ingresso,
// e o "presente do Robôterista" (nome + contato -> presente_registrar, mesma função do Presente do Paul, origem "show"). Nada pessoal fica fora do aparelho, exceto o que a pessoa envia no formulário do presente.
import { CONFIG } from '../js/config.js';
import { bloqueada } from '../js/palavras-bloqueadas.js';

const URL_SHOW = 'https://jogos.beaterista.com.br/ingresso/';
const TITULO = 'Eu já garanti meu ingresso do Show Beaterista 2026! Garanta o seu também:';
const $ = (id) => document.getElementById(id);
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } } };

/* ---- depois do show (8/dez, fim do dia): a página vira um agradecimento, sem ingresso nem convite ---- */
const PASSOU = (() => { try { const q = new URLSearchParams(location.search).get('hoje'); const d = q ? new Date(`${q}T12:00:00`) : new Date(); return d.getTime() >= new Date(2026, 11, 9).getTime(); } catch { return false; } })();
if (PASSOU) {
  document.querySelector('.titulo h1').textContent = 'O show foi lindo!';
  document.querySelector('.titulo p').textContent = 'Obrigada a todos que vieram. Foi uma noite inesquecível!';
  for (const sel of ['.flyer-box', '#passo-ingresso']) { const e = document.querySelector(sel); if (e) e.hidden = true; }
  document.title = 'Show Beaterista 2026: obrigada!'; liberaColorir();
}

/* ---- compartilhar o convite: o texto que chega no WhatsApp é o título + o link (o link mostra o flyer) ---- */
$('compartilhar').addEventListener('click', async () => {
  const aviso = $('aviso-share'); aviso.textContent = '';
  const dados = { title: TITULO, text: TITULO, url: URL_SHOW };
  if (navigator.share) { try { await navigator.share(dados); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${TITULO}\n${URL_SHOW}`); aviso.textContent = 'link copiado! é só colar no WhatsApp ou nas redes.'; }
  catch { aviso.textContent = `copie o link: ${URL_SHOW}`; }
});

/* ---- ingresso com o nome + cartão de compartilhar ---- */
const PAUL = 'bruxo-teclado';   // só o Paul bruxo (versão Harry Potter)
const A = '../assets/'; const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const nomeEl = $('nome'); nomeEl.value = primeiroNome(ls.get('beaterista-show-nome') || ls.get('beaterista-aluno-nome') || '');
function DE_PRE() { try { return String(new URLSearchParams(location.search).get('de') || '').replace(/[\u0000-\u001f<>"`]/g, ' ').trim().split(/\s+/)[0].slice(0, 24); } catch { return ''; } }
const DE = (() => { try { return primeiroNome(new URLSearchParams(location.search).get('de') || '').slice(0, 24); } catch { return ''; } })();
function primeiroNome(t) { return String(t || '').replace(/[\u0000-\u001f<>"`]/g, ' ').trim().split(/\s+/)[0] || ''; }
// o primeiro nome vai na pontinha livre do ingresso (à direita), na vertical; nome grande -> letra menor até caber
const ST = { cx: 1469, cy: 327, comp: 470, larg: 170 };   // área creme do canhoto, em pixels do ingresso original (1698x836)
function desenhaNome(g, nome) {
  const t = nome.toUpperCase(); g.save(); g.translate(ST.cx, ST.cy); g.rotate(-Math.PI / 2 - 0.085);
  let fs = 150; const fonte = () => `${fs}px Anton, Impact, sans-serif`; g.font = fonte(); while ((g.measureText(t).width > ST.comp || fs * 0.74 > ST.larg) && fs > 24) { fs -= 3; g.font = fonte(); }
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const cap = fs * 0.74;
  g.lineJoin = 'round'; g.lineWidth = Math.max(3, fs * 0.035); g.strokeStyle = '#fff3d7'; g.strokeText(t, 0, cap / 2); g.fillStyle = '#7a1a2e'; g.fillText(t, 0, cap / 2);
  g.restore();
}
let ASSETS = null;
async function carrega() {
  if (ASSETS) return ASSETS; try { await Promise.all([document.fonts.load('130px Anton'), document.fonts.load('800 40px Hanken')]); } catch { /* fonte do sistema */ }
  const [selo, ing, logo] = await Promise.all([img(`${A}show-filmes/selo-vou.webp`), img(`${A}show-filmes/ingresso-livre.webp`), img(`${A}logo-beaterista-play.webp`)]);
  ASSETS = { selo, ing, logo, pauls: {} }; return ASSETS;
}
async function desenhaCartao(nome, slug) {
  const R = await carrega(); if (!R.pauls[slug]) R.pauls[slug] = await img(`${A}show-filmes/${slug}.webp`);
  const W = 1080, H = 1920; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  // fundo de cinema: vinho -> noite, com foco de luz
  let f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#4a1220'); f.addColorStop(0.55, '#2a0c14'); f.addColorStop(1, '#14090a'); g.fillStyle = f; g.fillRect(0, 0, W, H);
  f = g.createRadialGradient(W / 2, 760, 60, W / 2, 760, 760); f.addColorStop(0, 'rgba(242,193,78,.30)'); f.addColorStop(1, 'rgba(242,193,78,0)'); g.fillStyle = f; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(242,193,78,.55)'; g.lineWidth = 4; g.strokeRect(28, 28, W - 56, H - 56); g.strokeStyle = 'rgba(242,193,78,.25)'; g.lineWidth = 2; g.strokeRect(44, 44, W - 88, H - 88);
  // selo "EU VOU PRO SHOW"
  if (R.selo) { const w = 900, h = w * R.selo.naturalHeight / R.selo.naturalWidth; g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.drawImage(R.selo, (W - w) / 2, 80, w, h); g.restore(); }
  // ingresso com o nome
  if (R.ing) {
    const tw = R.ing.naturalWidth, th = R.ing.naturalHeight; const t = document.createElement('canvas'); t.width = tw; t.height = th; const tg = t.getContext('2d'); tg.drawImage(R.ing, 0, 0); desenhaNome(tg, nome);
    const w = 960, h = w * th / tw; g.save(); g.translate(W / 2, 1040); g.rotate(-0.045); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 40; g.shadowOffsetY = 18; g.drawImage(t, -w / 2, -h / 2, w, h); g.restore();
  }
  // Paul + marca + endereço
  const P = R.pauls[slug]; if (P) { const h = 450, w = h * P.naturalWidth / P.naturalHeight; g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 24; g.shadowOffsetY = 10; g.drawImage(P, 590, 1350, w, h); g.restore(); }
  // coluna da esquerda (x 70–540): logo + endereço do site, sem encostar em nada
  const lw = 450, lh = R.logo ? lw * R.logo.naturalHeight / R.logo.naturalWidth : 0; if (R.logo) g.drawImage(R.logo, 70, 1480, lw, lh);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#f2c14e'; g.font = '38px Anton, Impact, sans-serif'; g.fillText('jogos.beaterista.com.br', 74, 1480 + lh + 64);
  g.textAlign = 'center'; g.fillStyle = '#ffe9b8'; g.font = '700 34px Hanken, sans-serif'; g.fillText("Alice's Pub · 7 e 8 de dezembro · Araçatuba/SP", W / 2, 1850);
  return c;
}
const blobDe = (c) => new Promise((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('png'))), 'image/png'));
// contador de visitas (só números por dia, nada pessoal): conta a abertura e, se for a primeira vez deste aparelho no dia, também uma "única"
(() => { try { const hoje = new Date().toISOString().slice(0, 10); const nova = ls.get('beaterista-show-visto') !== hoje; ls.set('beaterista-show-visto', hoje); fetch(`${CONFIG.SUPABASE_URL}/rest/v1/rpc/show_visita`, { method: 'POST', headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_nova: nova }), keepalive: true }).catch(() => {}); } catch { /* sem contador */ } })();

/* ---- entregar imagem sem nunca sair da página (no app instalado/iphone, <a download> abre a imagem no lugar do app e não tem como voltar) ---- */
const folha = $('folha'), folhaImg = $('folha-img'); let folhaUrl = null;
const fechaFolha = () => { folha.hidden = true; folhaImg.removeAttribute('src'); if (folhaUrl) { URL.revokeObjectURL(folhaUrl); folhaUrl = null; } };
$('folha-fechar').addEventListener('click', fechaFolha); folha.addEventListener('click', (e) => { if (e.target === folha) fechaFolha(); }); document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !folha.hidden) fechaFolha(); });
const SEM_DOWNLOAD = (() => { try { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch { return true; } })();
/** 'compartilhado' | 'baixado' | 'aberto' | 'cancelado' | 'erro' */
async function entregaImagem(blob, nome, titulo) {
  const f = new File([blob], nome, { type: blob.type || 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: titulo || nome }); return 'compartilhado'; } } catch (e) { if (e && e.name === 'AbortError') return 'cancelado'; }
  if (!SEM_DOWNLOAD) { try { const u = URL.createObjectURL(f); const a = document.createElement('a'); a.href = u; a.download = nome; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return 'baixado'; } catch { /* cai na folha */ } }
  try { if (folhaUrl) URL.revokeObjectURL(folhaUrl); folhaUrl = URL.createObjectURL(f); folhaImg.src = folhaUrl; folha.hidden = false; $('folha-fechar').focus(); return 'aberto'; } catch { return 'erro'; }
}
async function baixaArquivoFixo(btn, avisoId) {
  const av = $(avisoId); if (btn.getAttribute('aria-disabled') === 'true') return; av.textContent = 'preparando a imagem…';
  try { const r = await fetch(btn.dataset.arq); if (!r.ok) throw new Error('http'); const b = await r.blob(); const res = await entregaImagem(b, btn.dataset.nome, btn.dataset.nome); av.textContent = res === 'aberto' ? 'toque e segure na imagem pra salvar. depois é só fechar.' : res === 'erro' ? 'não consegui abrir a imagem agora. tente de novo.' : res === 'cancelado' ? '' : 'pronto! 🎬'; }
  catch { av.textContent = 'sem internet agora. tente de novo daqui a pouco.'; }
}
$('baixar-flyer').addEventListener('click', () => baixaArquivoFixo($('baixar-flyer'), 'aviso-share'));
$('baixar-colorir').addEventListener('click', () => baixaArquivoFixo($('baixar-colorir'), 'aviso-colorir'));

let atual = null;   // { nome, paul: PAUL, blob, id }
const RPC = (fn, body) => fetch(`${CONFIG.SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function registra(nome) {  // guarda no Supabase (tabela show_ingressos); se falhar, o ingresso continua funcionando
  try { const r = await RPC('show_registrar', { p_nome: nome, p_personagem: PAUL, p_de: DE || null }); const j = r.ok ? await r.json() : null; return j && j.ok ? j.id : null; } catch { return null; }
}
const acao = (a) => { if (atual && atual.id) RPC('show_acao', { p_id: atual.id, p_acao: a }).catch(() => {}); };
async function gerar(novo = true) {
  const aviso = $('aviso-ing'); aviso.classList.remove('erro'); const nome = primeiroNome(nomeEl.value).slice(0, 24); nomeEl.value = nome;
  if (nome.length < 2) { aviso.textContent = 'escreva o seu primeiro nome pro ingresso sair com ele'; aviso.classList.add('erro'); nomeEl.focus(); return; }
  if (bloqueada(nome)) { aviso.textContent = 'que tal outro nome? quero manter o show agradável pra todo mundo'; aviso.classList.add('erro'); return; }
  aviso.textContent = 'montando o seu ingresso…'; ls.set('beaterista-show-nome', nome); const bt = $('gerar'); bt.disabled = true;
  try {
    const c = await desenhaCartao(nome, PAUL); const blob = await blobDe(c); const mesmo = atual && atual.nome === nome;
    atual = { nome, paul: PAUL, blob, id: atual && atual.nome === nome ? atual.id : null }; $('cartao').src = URL.createObjectURL(blob); $('resultado').hidden = false; aviso.textContent = '';
    if (!atual.id && !mesmo) registra(nome).then((id) => { if (atual && atual.nome === nome) atual.id = id; });
    if (novo === true) $('resultado').scrollIntoView({ behavior: 'smooth', block: 'center' });
  } catch { aviso.textContent = 'não consegui montar o ingresso agora. tente de novo.'; aviso.classList.add('erro'); }
  bt.disabled = false;
}
$('gerar').addEventListener('click', () => gerar(true)); nomeEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') gerar(true); });

function liberaColorir() { $('passo-colorir').classList.add('liberado'); $('passo-colorir').classList.remove('trava'); $('baixar-colorir').removeAttribute('aria-disabled'); $('colorir-img').src = '../assets/show-filmes/colorir-show-view.webp'; ls.set('beaterista-show-liberado', '1'); }
if (ls.get('beaterista-show-liberado') === '1') liberaColorir();
const arquivo = () => new File([atual.blob], `ingresso-beaterista-show-${atual.nome.replace(/[^A-Za-z0-9]+/g, '-').slice(0, 20)}.png`, { type: 'image/png' });
const salvaArquivo = () => entregaImagem(atual.blob, arquivo().name, TITULO);
$('baixar-ingresso').addEventListener('click', async () => {
  if (!atual) return; const av = $('aviso-res'); const r = await salvaArquivo(); if (r === 'cancelado' || r === 'erro') { av.textContent = r === 'erro' ? 'não consegui salvar agora. tente de novo.' : ''; return; } acao('baixou');
  av.textContent = r === 'aberto' ? 'toque e segure no ingresso pra salvar. depois é só fechar. 🎟️' : 'ingresso salvo! agora é só mostrar no dia. 🎟️'; liberaColorir(); if (r !== 'aberto') $('passo-colorir').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
$('postar').addEventListener('click', async () => {   // posta a imagem do ingresso (stories/feed/WhatsApp); sem compartilhar arquivos no aparelho, baixa a imagem pra postar
  if (!atual) return; const av = $('aviso-res'); av.textContent = ''; const f = arquivo(); const texto = `${TITULO}\n${URL_SHOW}`;
  try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: TITULO, text: texto }); acao('postou'); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const r = await salvaArquivo(); if (r === 'cancelado' || r === 'erro') return; acao('postou'); acao('baixou'); liberaColorir(); av.textContent = r === 'aberto' ? 'toque e segure na imagem pra salvar, feche e poste nos stories marcando @beaterista 🎬' : 'imagem salva! é só postar nos stories ou no feed e marcar @beaterista 🎬';
});
$('amigo').addEventListener('click', async () => {
  if (!atual) return; const av = $('aviso-res'); av.textContent = ''; const link = `${URL_SHOW}?de=${encodeURIComponent(atual.nome)}`; const texto = `${TITULO}`;
  try { if (navigator.share) { await navigator.share({ title: TITULO, text: texto, url: link }); acao('chamou_amigo'); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(`${texto}\n${link}`); acao('chamou_amigo'); av.textContent = 'link copiado! é só colar no WhatsApp e chamar a galera.'; } catch { av.textContent = `copie o link: ${link}`; }
});

/* ---- presente do Robôterista (nome + contato) ---- */
const INSTR = [['bateria', 'Bateria'], ['guitarra', 'Guitarra'], ['teclado', 'Teclado'], ['violao', 'Violão'], ['outro', 'Outro']];
const FAIXAS = [['4-12', '4 a 12 anos'], ['13-17', '13 a 17 anos'], ['18-29', '18 a 29 anos'], ['30+', '30 anos ou mais']];
const escolha = { inst: '', faixa: '' };
function chips(boxId, lista, chave) { const box = $(boxId); const pinta = () => { box.replaceChildren(...lista.map(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (escolha[chave] === v ? ' on' : ''); b.textContent = t; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(escolha[chave] === v)); b.addEventListener('click', () => { escolha[chave] = v; pinta(); }); return b; })); }; pinta(); }
chips('c-inst', INSTR, 'inst'); chips('c-faixa', FAIXAS, 'faixa');
$('p-nome').value = nomeEl.value; nomeEl.addEventListener('input', () => { if (!$('p-nome').dataset.mexeu) $('p-nome').value = nomeEl.value; }); $('p-nome').addEventListener('input', () => { $('p-nome').dataset.mexeu = '1'; });
$('form-presente').addEventListener('submit', async (e) => {
  e.preventDefault(); const msg = $('p-msg'); msg.textContent = ''; const nome = $('p-nome').value.trim(), email = $('p-email').value.trim(), zap = $('p-zap').value.trim();
  if (nome.length < 2) { msg.textContent = 'escreva o seu nome'; return; } if (!email && !zap) { msg.textContent = 'coloque um e-mail ou um WhatsApp'; return; }
  if (!escolha.inst) { msg.textContent = 'escolha o instrumento'; return; } if (!escolha.faixa) { msg.textContent = 'escolha a faixa de idade'; return; }
  const bt = $('p-enviar'); bt.disabled = true; msg.textContent = 'enviando…';
  try {
    const r = await fetch(`${CONFIG.SUPABASE_URL}/rest/v1/rpc/presente_registrar`, { method: 'POST', headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_nome: nome, p_email: email || null, p_whatsapp: zap || null, p_instrumento: escolha.inst, p_outro: null, p_faixa: escolha.faixa, p_aceita: $('p-aceita').checked, p_origem: 'show' }) });
    const j = r.ok ? await r.json() : null;
    if (!j || !j.ok) { msg.textContent = j && j.motivo === 'contato' ? 'não achei um e-mail ou WhatsApp válido (WhatsApp com DDD)' : 'confira os dados e tente de novo'; bt.disabled = false; return; }
    msg.textContent = ''; $('form-presente').hidden = true; $('feito').hidden = false; ls.set('beaterista-show-presente', '1');
  } catch { msg.textContent = 'sem internet agora. tente de novo daqui a pouco.'; bt.disabled = false; }
});
