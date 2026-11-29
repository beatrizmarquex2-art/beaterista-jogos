// Pesquisa de satisfação: 1 a cada 30 dias por aluno. Responder libera um Giro Especial surpresa; a recompensa NÃO depende das respostas (nem da nota).
import { h } from '../util.js';
import { casca, cartao, botaoArte, rosto, aviso, img } from './ui.js';
import * as API from './api.js';
import { APRENDENDO, INSTRUMENTOS, JOGOS_FAVORITOS, LIMITES, validarPesquisa, dataBR, emDias, msgMotivo } from './logic.js';

const ROTULO_NOTA = ['', 'muito ruim', 'ruim', 'normal', 'bom', 'amei'];

export function mount(host) {
  const raiz = h('div', {}, aviso('carregando…')); host.append(raiz); let vivo = true;
  API.pesquisaEstado().then((e) => { if (!vivo) return; raiz.replaceChildren(!e.ok ? casca('Pesquisa de Satisfação', '#/participa', aviso(e.motivo === 'rede' ? 'sem internet agora. volte quando conectar.' : msgMotivo(e.motivo), 'erro')) : e.disponivel ? formulario(raiz) : espera(e)); });
  return () => { vivo = false; };
}

function espera(e) {
  return casca('Pesquisa de Satisfação', '#/participa', cartao('cp-vazio', img('ico-pesquisa', '', 'cp-vazio-ico'), h('h2', {}, 'obrigado por responder!'),
    h('p', {}, 'a próxima pesquisa abre ', h('b', {}, dataBR(e.proxima)), ` (${emDias(e.proxima)}).`), h('p', { class: 'cp-peq' }, 'é uma por mês, pra gente acompanhar como o Play está pra você.'), h('a', { class: 'cp-btn amar', href: '#/participa' }, 'voltar')));
}

function formulario(raiz) {
  const r = { nota: 0, jogo: '', aprendendo: '', instrumento: '', nps: -1, melhorar: '', conteudo: '' };
  const erro = h('p', { class: 'cp-aviso erro', role: 'alert', hidden: true });
  const grupo = (titulo, ...c) => h('fieldset', { class: 'cp-pergunta' }, h('legend', {}, titulo), ...c);
  const chips = (lista, atual, set, extra = '') => { const box = h('div', { class: `cp-chips ${extra}` }); const pinta = () => [...box.children].forEach((b) => b.classList.toggle('on', b.dataset.v === atual())); lista.forEach(([v, t]) => box.append(h('button', { type: 'button', class: 'cp-chip', 'data-v': v, 'aria-pressed': 'false', onclick: () => { set(v); pinta(); [...box.children].forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v))); } }, t))); return box; };

  const faces = h('div', { class: 'cp-faces', role: 'radiogroup', 'aria-label': 'como você avalia sua experiência' });
  [1, 2, 3, 4, 5].forEach((n) => faces.append(h('button', { type: 'button', class: 'cp-face', role: 'radio', 'aria-checked': 'false', 'aria-label': `${n} de 5: ${ROTULO_NOTA[n]}`, onclick: () => { r.nota = n; [...faces.children].forEach((b, i) => { b.classList.toggle('on', i + 1 === n); b.setAttribute('aria-checked', String(i + 1 === n)); }); }, }, rosto(n, 56), h('small', {}, ROTULO_NOTA[n]))));
  const nps = h('div', { class: 'cp-nps', role: 'radiogroup', 'aria-label': 'de 0 a 10, quanto você recomendaria' });
  for (let i = 0; i <= 10; i++) nps.append(h('button', { type: 'button', class: 'cp-n', role: 'radio', 'aria-checked': 'false', onclick: () => { r.nps = i; [...nps.children].forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-checked', String(k === i)); }); } }, String(i)));
  const campoJogo = h('select', { class: 'cp-campo', 'aria-label': 'jogo favorito', onchange: (e) => { r.jogo = e.target.value; } }, h('option', { value: '' }, 'escolha um jogo…'), ...JOGOS_FAVORITOS.map((j) => h('option', { value: j }, j)));
  const outroInst = h('input', { class: 'cp-campo', type: 'text', maxlength: 40, placeholder: 'qual?', hidden: true, 'aria-label': 'outro instrumento', oninput: (e) => { r.instrumento = e.target.value.trim(); } });
  const texto = (max, ph, k, linhas = 3) => h('textarea', { class: 'cp-campo', rows: linhas, maxlength: max, placeholder: ph, 'aria-label': ph, oninput: (e) => { r[k] = e.target.value; } });
  const enviar = botaoArte('btn-enviar', 'enviar pesquisa', async () => {
    const v = validarPesquisa(r); if (!v.ok) { erro.hidden = false; erro.textContent = v.erro; erro.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    erro.hidden = true; enviar.disabled = true; const res = await API.pesquisaEnviar(r); enviar.disabled = false;
    if (!res.ok) { if (res.motivo === 'cedo') { raiz.replaceChildren(espera({ proxima: res.proxima })); return; } erro.hidden = false; erro.textContent = msgMotivo(res.motivo); return; }
    raiz.replaceChildren(obrigado(res));
  });
  return casca('Pesquisa de Satisfação', '#/participa',
    cartao('cp-intro', img('estrela', '', 'cp-intro-ico'), h('p', {}, 'responda em 1 minutinho e ', h('b', {}, 'ganhe um Giro Especial surpresa'), ' do Paul e da Billie. o presente vem sempre, qualquer que seja a sua resposta.')),
    h('form', { class: 'cp-form', onsubmit: (e) => e.preventDefault(), novalidate: '' },
      grupo('1. Como você avalia sua experiência?', faces),
      grupo('2. Qual é o seu jogo favorito?', campoJogo),
      grupo('3. Você sente que está aprendendo música?', chips(APRENDENDO, () => r.aprendendo, (v) => { r.aprendendo = v; }, 'cp-chips-col')),
      grupo('4. Qual instrumento você toca ou gostaria de aprender?', chips(INSTRUMENTOS.map((i) => [i, i]), () => (INSTRUMENTOS.includes(r.instrumento) ? r.instrumento : r.instrumento ? 'outro' : ''), (v) => { if (v === 'outro') { outroInst.hidden = false; outroInst.focus(); r.instrumento = outroInst.value.trim() || 'outro'; } else { outroInst.hidden = true; r.instrumento = v; } }), outroInst),
      grupo('5. De 0 a 10, quanto você recomendaria o Beaterista Play?', nps, h('div', { class: 'cp-nps-leg' }, h('small', {}, '0 = nada'), h('small', {}, '10 = com certeza!'))),
      grupo('6. O que podemos melhorar?', texto(LIMITES.melhorar, 'escreva aqui (opcional)', 'melhorar')),
      grupo('7. Você gostaria de encontrar algum conteúdo novo?', texto(LIMITES.conteudo, 'jogos, músicas, instrumentos… (opcional)', 'conteudo')),
      erro, h('div', { class: 'cp-acoes' }, enviar)));
}

function obrigado(res) {
  return casca('Pesquisa de Satisfação', '#/participa', cartao('cp-vazio cp-ok', img('medalha-1', '', 'cp-vazio-ico'), h('h2', {}, 'obrigado! seu Giro Especial chegou'), h('p', {}, 'o Paul e a Billie deixaram uma surpresa pra você.'),
    h('a', { class: 'cp-btn verm grande', href: res.giro ? `#/participa/giro/${res.giro}` : '#/participa/giro' }, 'abrir meu Giro Especial'), h('p', { class: 'cp-peq' }, `a próxima pesquisa abre em ${emDias(res.proxima)}.`)));
}
