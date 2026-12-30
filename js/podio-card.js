// Cartão "subi no pódio": quem ficou no top 3 da semana compartilha (story, status) ou baixa. Desenhado no aparelho; nada é enviado pro servidor.
import { h } from './util.js';
import { sheet, toast } from './ui.js';
import * as D from './figurinhas/dono.js';
import { ARROBA } from './conquista.js';
import * as PS from './premio-share.js';

const W = 1080; const H = 1920; const ANTON = "'Anton', sans-serif"; const HANKEN = "'Hanken Grotesk', sans-serif";
const METAL = ['ouro', 'prata', 'bronze']; const COR = ['#ffd97a', '#e3e8f2', '#f2a96b'];
const TITULO = { estrelas: ['Mais estrelas', 'estrela', 'estrelas'], figurinhas: ['Mais figurinhas', 'figurinha', 'figurinhas'], mundos: ['Mundos completos', 'mundo', 'mundos'] };
const img = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const meuRosto = async () => { try { const bl = await D.metaLer('perfil-foto'); if (!bl) return null; const u = URL.createObjectURL(bl); const i = await img(u); URL.revokeObjectURL(u); return i; } catch { return null; } };

/** { posicao 1..3, board, nome, score } → canvas 1080×1920 */
export async function desenhar({ posicao, board, nome, score }) {
  try { await Promise.all([document.fonts.load(`400 100px ${ANTON}`), document.fonts.load(`800 40px ${HANKEN}`)]); } catch { /* fonte do sistema */ }
  const [mold, selo, rosto] = await Promise.all([img(`assets/ranking/moldura-${METAL[posicao - 1]}.webp`), img(`assets/ranking/selo-${posicao}.webp`), meuRosto()]);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); const cor = COR[posicao - 1];
  const fundo = c.createLinearGradient(0, 0, 0, H); fundo.addColorStop(0, '#141a45'); fundo.addColorStop(0.55, '#0c0f28'); fundo.addColorStop(1, '#06060f'); c.fillStyle = fundo; c.fillRect(0, 0, W, H);
  const luz = (x, y, r, t) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, t); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  luz(W / 2, 860, 760, 'rgba(84,58,168,.75)'); luz(40, 1560, 620, 'rgba(120,24,66,.55)'); luz(W - 20, 180, 620, 'rgba(120,24,66,.55)');
  c.save(); c.translate(W / 2, 860); for (let i = 0; i < 24; i++) { c.rotate(Math.PI / 12); const g = c.createRadialGradient(0, 0, 160, 0, 0, 1000); g.addColorStop(0, 'rgba(255,217,122,.16)'); g.addColorStop(1, 'rgba(255,217,122,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1000, 0, 0.11); c.fill(); } c.restore();
  let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 170; i++) { c.globalAlpha = 0.15 + rnd() * 0.65; c.fillStyle = '#ffe6a0'; c.beginPath(); c.arc(rnd() * W, rnd() * H, 1 + rnd() * 2.6, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.strokeStyle = 'rgba(217,172,74,.6)'; c.lineWidth = 3; c.beginPath(); c.roundRect(36, 36, W - 72, H - 72, 46); c.stroke();
  c.textAlign = 'center';
  const txt = (t, y, fonte, tinta, max = W - 140, esp = '0px') => { c.font = fonte; c.fillStyle = tinta; c.letterSpacing = esp; c.fillText(t, W / 2, y, max); c.letterSpacing = '0px'; };
  txt('BEATERISTA PLAY', 150, `800 30px ${HANKEN}`, '#e9c46a', W, '14px');
  const ouro = c.createLinearGradient(0, 190, 0, 330); ouro.addColorStop(0, '#fff3c4'); ouro.addColorStop(0.55, '#f5c451'); ouro.addColorStop(1, '#a9701c');
  txt('SUBI NO PÓDIO', 310, `400 128px ${ANTON}`, ouro);
  const cx = W / 2; const cy = 835; const lado = 850;
  c.save(); c.beginPath(); c.arc(cx, cy + 8, lado * 0.305, 0, 7); c.clip();
  if (rosto) c.drawImage(rosto, cx - lado * 0.31, cy - lado * 0.3, lado * 0.62, lado * 0.62);
  else { c.fillStyle = '#b3162c'; c.fillRect(0, 0, W, H); txt(String(nome).charAt(0).toLocaleUpperCase('pt-BR'), cy + 105, `400 290px ${ANTON}`, '#fff3d0'); }
  c.restore();
  if (mold) { c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 50; c.shadowOffsetY = 22; c.drawImage(mold, cx - lado / 2, cy - lado / 2, lado, lado); c.restore(); }
  txt(String(nome).toLocaleUpperCase('pt-BR'), 1375, `400 104px ${ANTON}`, '#fbf2dc');
  txt(`${posicao}º LUGAR DA SEMANA`, 1455, `400 60px ${ANTON}`, cor);
  const [titulo, um, varios] = TITULO[board] || TITULO.estrelas;
  txt(`${titulo} · ${score} ${score === 1 ? um : varios}`, 1522, `700 40px ${HANKEN}`, '#cfd6f5');
  if (selo) c.drawImage(selo, cx - 92, 1555, 184, 184);
  txt('vem tentar me passar 👀', 1790, `800 40px ${HANKEN}`, '#fbf2dc');
  txt(`Beaterista Play · play.beaterista.com.br · ${ARROBA}`, 1852, `700 28px ${HANKEN}`, '#e9c46a');
  return cv;
}

const baixar = (blob, nome) => { const u = URL.createObjectURL(blob); const a = h('a', { href: u, download: nome, hidden: true }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
const ICONE = {
  compartilhar: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.7 10.7l6.6-4.2M8.7 13.3l6.6 4.2"/>',
  story: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1"/>',
  status: '<circle cx="12" cy="12" r="9" stroke-dasharray="11 3"/><circle cx="12" cy="12" r="4"/>',
  baixar: '<path d="M12 3v12M7 11l5 5 5-5M4 20h16"/>',
};
const ic = (n) => { const s = document.createElement('span'); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONE[n]}</svg>`; return s.firstChild; };

/** Abre o cartão com os quatro botões. */
export function abrir(dados) {
  sheet('Meu pódio', () => {
    const caixa = h('div', { class: 'sheet-body pc' }, h('p', { class: 'muted' }, 'montando sua arte…'));
    desenhar(dados).then((cv) => cv.toBlob((blob) => {
      if (!blob) { caixa.replaceChildren(h('p', { class: 'muted' }, 'não deu pra montar a imagem agora.')); return; }
      const nome = 'beaterista-podio.png'; const url = URL.createObjectURL(blob);
      const manda = async (dica) => {
        const arq = new File([blob], nome, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [arq] })) { if (dica) toast(dica, { ms: 4000 }); try { await navigator.share({ files: [arq], text: 'subi no pódio da Beaterista! vem tentar me passar 🥁' }); PS.premiar('podio'); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
        baixar(blob, nome); toast('imagem baixada. agora é só postar!', { ms: 4000 });
      };
      const bt = (id, rotulo, onclick) => h('button', { type: 'button', class: `pc-bt pc-${id}`, onclick }, ic(id), h('span', {}, rotulo));
      caixa.replaceChildren(h('img', { class: 'pc-arte', src: url, alt: `${dados.nome}, ${dados.posicao}º lugar da semana` }),
        h('div', { class: 'pc-bts' }, bt('compartilhar', 'compartilhar', () => manda('')), bt('story', 'story', () => manda('escolha Instagram › Stories')), bt('status', 'status', () => manda('escolha WhatsApp › Meu status')), bt('baixar', 'baixar', () => { baixar(blob, nome); toast('imagem baixada!'); })), PS.chamada());
    }, 'image/png')).catch(() => caixa.replaceChildren(h('p', { class: 'muted' }, 'não deu pra montar a imagem agora.')));
    return caixa;
  });
}
