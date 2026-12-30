// Depoimentos (texto, áudio ou vídeo): formulário permanente. O 1º depoimento válido libera um Giro Especial, seja qual for o teor.
// A autorização de divulgação é perguntada À PARTE (depois de enviar) e nunca condiciona o giro. Menor de idade: só publicamos com o responsável verificado pela Bea.
import { h } from '../util.js';
import { casca, cartao, botaoArte, botao, aviso, img } from './ui.js';
import * as API from './api.js';
import { PERGUNTAS_DEPOIMENTO, LIMITES, gravacaoSuportada, limiteBytes, tipoDoArquivo, mb, msgMotivo } from './logic.js';
import { confirmSheet } from '../ui.js';

const ROT = { texto: 'escrever', audio: 'gravar áudio', video: 'gravar vídeo' };
const MIMES = { audio: ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'], video: ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'] };
const mimeSuportado = (tipo) => (typeof MediaRecorder === 'undefined' ? '' : MIMES[tipo].find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || '');

export function mount(host) {
  let vivo = true; const raiz = h('div', {}); host.append(raiz); let parar = null;
  const abrir = () => { try { parar && parar(); } catch { /* ok */ } parar = null; raiz.replaceChildren(formulario(raiz, (fn) => { parar = fn; }, abrir)); };
  abrir();
  return () => { vivo = false; try { parar && parar(); } catch { /* ok */ } };
}

function formulario(raiz, setParar, recomeco) {
  const e = { tipo: 'texto', texto: '', resp: {}, blob: null, mime: '', menor: false, respNome: '', respContato: '' };
  const erro = h('p', { class: 'cp-aviso erro', role: 'alert', hidden: true });
  const area = h('div', { class: 'cp-dep-area' });
  const abas = h('div', { class: 'cp-abas', role: 'tablist', 'aria-label': 'jeito de enviar' });
  const guias = h('div', { class: 'cp-guias' }, ...PERGUNTAS_DEPOIMENTO.map(([k, t]) => h('label', { class: 'cp-guia' }, h('span', {}, t, h('small', {}, ' (opcional)')), h('input', { class: 'cp-campo', type: 'text', maxlength: 500, oninput: (ev) => { e.resp[k] = ev.target.value; } }))));
  let stream = null; let rec = null; let tempo = 0; let timer = 0;
  const limpaMidia = () => { try { rec && rec.state !== 'inactive' && rec.stop(); } catch { /* ok */ } if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; rec = null; clearInterval(timer); };
  setParar(limpaMidia);

  const desenhaArea = () => {
    limpaMidia(); area.replaceChildren();
    if (e.tipo === 'texto') { area.append(h('textarea', { class: 'cp-campo', rows: 6, maxlength: LIMITES.texto, placeholder: 'conte com as suas palavras como é jogar o Beaterista Play…', 'aria-label': 'seu depoimento', value: e.texto, oninput: (ev) => { e.texto = ev.target.value; } })); area.firstChild.value = e.texto; return; }
    const tipo = e.tipo; const previa = h('div', { class: 'cp-previa', hidden: !e.blob });
    const mostra = () => { previa.hidden = !e.blob; previa.replaceChildren(); if (!e.blob) return; const url = URL.createObjectURL(e.blob); previa.append(tipo === 'audio' ? h('audio', { src: url, controls: '' }) : h('video', { src: url, controls: '', playsinline: '', class: 'cp-video' }), h('small', {}, `${mb(e.blob.size)} · pronto pra enviar`), botao('crem', 'regravar', () => { e.blob = null; desenhaArea(); })); };
    const status = h('p', { class: 'cp-gravando', role: 'status', hidden: true });
    const gravar = botao('verm', `● ${ROT[tipo]}`, async () => {
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      erro.hidden = true;
      try {
        stream = await navigator.mediaDevices.getUserMedia(tipo === 'video' ? { audio: true, video: { facingMode: 'user' } } : { audio: true });
        const mime = mimeSuportado(tipo); rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); const pedacos = [];
        rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) pedacos.push(ev.data); };
        rec.onstop = () => { clearInterval(timer); const tipoMime = (rec && rec.mimeType) || mime || (tipo === 'audio' ? 'audio/webm' : 'video/webm'); const b = new Blob(pedacos, { type: tipoMime }); if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; status.hidden = true; gravar.textContent = `● ${ROT[tipo]}`;
          if (b.size > limiteBytes(tipo)) { erro.hidden = false; erro.textContent = `a gravação ficou grande demais (máximo ${tipo === 'audio' ? LIMITES.audioMB : LIMITES.videoMB} MB). grave um trecho menor.`; return; } e.blob = b; e.mime = tipoMime; mostra(); };
        rec.start(); tempo = 0; status.hidden = false; status.textContent = 'gravando… 0 s'; gravar.textContent = '■ parar'; timer = setInterval(() => { tempo += 1; status.textContent = `gravando… ${tempo} s`; if (tempo >= (tipo === 'audio' ? 120 : 90) && rec && rec.state === 'recording') rec.stop(); }, 1000);
      } catch { erro.hidden = false; erro.textContent = 'não consegui usar o microfone/câmera. libere a permissão no navegador ou envie um arquivo.'; }
    });
    const arquivo = h('input', { type: 'file', accept: `${tipo}/*`, class: 'cp-arquivo', 'aria-label': `escolher arquivo de ${tipo === 'audio' ? 'áudio' : 'vídeo'}`, onchange: (ev) => {
      const f = ev.target.files && ev.target.files[0]; if (!f) return; erro.hidden = true;
      if (tipoDoArquivo(f.type) !== tipo) { erro.hidden = false; erro.textContent = `escolha um arquivo de ${tipo === 'audio' ? 'áudio' : 'vídeo'}.`; return; }
      if (f.size > limiteBytes(tipo)) { erro.hidden = false; erro.textContent = `arquivo grande demais (${mb(f.size)}). máximo ${tipo === 'audio' ? LIMITES.audioMB : LIMITES.videoMB} MB.`; return; }
      e.blob = f; e.mime = f.type; mostra();
    } });
    area.append(h('div', { class: 'cp-gravar' }, gravacaoSuportada() ? gravar : h('p', { class: 'cp-peq' }, 'este aparelho não grava por aqui. escolha um arquivo:'), status), h('label', { class: 'cp-ou' }, gravacaoSuportada() ? 'ou envie um arquivo ' : '', arquivo), previa); mostra();
  };
  const pinta = () => [...abas.children].forEach((b) => { b.classList.toggle('on', b.dataset.t === e.tipo); b.setAttribute('aria-selected', String(b.dataset.t === e.tipo)); });
  ['texto', 'audio', 'video'].forEach((t) => abas.append(h('button', { type: 'button', class: 'cp-aba', role: 'tab', 'data-t': t, 'aria-selected': 'false', onclick: () => { e.tipo = t; e.blob = null; pinta(); desenhaArea(); } }, { texto: 'texto', audio: 'áudio', video: 'vídeo' }[t])));
  pinta(); desenhaArea();

  const menor = h('input', { type: 'checkbox', id: 'cp-menor', onchange: (ev) => { e.menor = ev.target.checked; resp.hidden = !e.menor; } });
  const resp = h('div', { class: 'cp-resp', hidden: true }, h('p', { class: 'cp-peq' }, 'se você tem menos de 18 anos, só publicamos seu depoimento depois que a Beaterista confirmar com o seu responsável. seu giro vem do mesmo jeito.'),
    h('input', { class: 'cp-campo', type: 'text', maxlength: 80, placeholder: 'nome do responsável', 'aria-label': 'nome do responsável', oninput: (ev) => { e.respNome = ev.target.value; } }), h('input', { class: 'cp-campo', type: 'text', maxlength: 120, placeholder: 'WhatsApp ou e-mail do responsável', 'aria-label': 'contato do responsável', oninput: (ev) => { e.respContato = ev.target.value; } }));
  const enviar = botaoArte('btn-enviar', 'enviar depoimento', async () => {
    erro.hidden = true; if (e.tipo === 'texto' && e.texto.trim().length < 10) { erro.hidden = false; erro.textContent = msgMotivo('curto'); return; } if (e.tipo !== 'texto' && !e.blob) { erro.hidden = false; erro.textContent = `grave ou escolha um ${e.tipo === 'audio' ? 'áudio' : 'vídeo'} primeiro.`; return; }
    enviar.disabled = true; let path = null; let bytes = null;
    if (e.tipo !== 'texto') {
      const rs = await API.depReservar(e.tipo, e.mime.split(';')[0], e.blob.size); if (!rs.ok) { enviar.disabled = false; erro.hidden = false; erro.textContent = msgMotivo(rs.motivo); return; }
      const subiu = await API.subirArquivo(rs.path, e.blob, e.mime.split(';')[0]); if (!subiu) { enviar.disabled = false; erro.hidden = false; erro.textContent = msgMotivo('sem_arquivo'); return; } path = rs.path; bytes = e.blob.size;
    }
    const r = await API.depEnviar({ tipo: e.tipo, texto: e.texto, resp: e.resp, path, bytes, menor: e.menor, respNome: e.respNome, respContato: e.respContato }); enviar.disabled = false;
    if (!r.ok) { erro.hidden = false; erro.textContent = msgMotivo(r.motivo); return; }
    if (r.giro) { try { localStorage.setItem('bt-dep-giro', String(Date.now())); } catch { /* sem armazenamento */ } }
    raiz.replaceChildren(depois(r, e.menor, raiz, recomeco));
  });
  const meus = h('div', { class: 'cp-meus' }); carregaMeus(meus, recomeco);
  return casca('Conte sua Experiência', '#/participa',
    cartao('cp-intro', img('ico-experiencia', '', 'cp-intro-ico'), h('p', {}, 'conte como é jogar o Play. ', h('b', {}, 'seu primeiro depoimento libera um Giro Especial'), ', seja ele elogio ou crítica.')),
    abas, h('div', { class: 'cp-form' }, area, h('details', { class: 'cp-detalhe' }, h('summary', {}, 'perguntas pra te ajudar (opcional)'), guias),
      h('label', { class: 'cp-check' }, menor, h('span', {}, 'tenho menos de 18 anos')), resp, erro, h('div', { class: 'cp-acoes' }, enviar)), meus);
}

/** Depois de enviar: o giro já está garantido; só ENTÃO perguntamos (à parte) se pode divulgar. */
function depois(r, menor, raiz, recomeco) {
  const falou = h('p', { class: 'cp-aviso', role: 'status', hidden: true });
  const resp = (sim) => async () => { const x = await API.depAutorizar(r.id, sim); falou.hidden = false; falou.className = `cp-aviso ${x.ok ? 'ok' : 'erro'}`; falou.textContent = x.ok ? (sim ? (menor ? 'obrigado! só vamos publicar depois de confirmar com o seu responsável.' : 'obrigado! a Beaterista pode escolher o seu depoimento. você pode retirar quando quiser.') : 'tudo bem! o depoimento fica só com a Beaterista.') : msgMotivo(x.motivo); if (x.ok) caixa.querySelectorAll('button').forEach((b) => { b.disabled = true; }); };
  const caixa = cartao('cp-autoriza', h('h3', {}, 'posso divulgar o seu depoimento?'), h('p', { class: 'cp-peq' }, 'é uma pergunta à parte: ', h('b', {}, 'o seu giro já está liberado'), ' e não muda com a resposta. se disser sim, a Beaterista pode escolher o seu depoimento pra mostrar na página de vendas (só com o seu primeiro nome).'),
    h('div', { class: 'cp-acoes duas' }, botaoArte('btn-confirmar', 'sim, pode divulgar', resp(true)), botao('crem', 'não, só pra Beaterista', resp(false))), falou);
  return casca('Conte sua Experiência', '#/participa', cartao('cp-vazio cp-ok', img('ico-experiencia', '', 'cp-vazio-ico'), h('h2', {}, 'valeu por contar!'),
    r.giro ? h('p', {}, 'o Paul e a Billie deixaram um Giro Especial pra você.') : h('p', {}, 'recebemos o seu depoimento. o giro do primeiro depoimento você já ganhou.'),
    r.giro ? h('a', { class: 'cp-btn verm grande', href: `#/participa/giro/${r.giro}` }, 'abrir meu Giro Especial') : null), caixa,
    h('div', { class: 'cp-acoes' }, botao('amar', 'enviar outro', recomeco), h('a', { class: 'cp-btn crem', href: '#/participa' }, 'voltar')));
}

async function carregaMeus(box, recomeco) {
  const r = await API.depMeus(); if (!r.ok || !r.deps || !r.deps.length) return;
  const linha = (d) => h('li', { class: 'cp-meu-dep' }, h('span', { class: 'cp-meu-tx' }, h('b', {}, `${{ texto: 'texto', audio: 'áudio', video: 'vídeo' }[d.tipo]} · ${new Date(d.criado_em).toLocaleDateString('pt-BR')}`), h('small', {}, d.publicado ? 'publicado' : d.autoriza ? (d.menor && !d.verificado ? 'autorizado · aguardando o responsável' : 'autorizado · a Beaterista pode escolher') : 'só com a Beaterista')),
    d.autoriza ? botao('crem', 'retirar autorização', async () => { const x = await API.depAutorizar(d.id, false); if (x.ok) { box.replaceChildren(); carregaMeus(box, recomeco); } }) : botao('azul', 'autorizar', async () => { const x = await API.depAutorizar(d.id, true); if (x.ok) { box.replaceChildren(); carregaMeus(box, recomeco); } }),
    botao('crem', 'apagar', async () => { if (!(await confirmSheet('apagar o depoimento?', 'ele some de vez. o seu giro continua seu.', 'apagar'))) return; const x = await API.depExcluir(d.id); if (x.ok) { box.replaceChildren(); carregaMeus(box, recomeco); } }));
  box.replaceChildren(h('h2', { class: 'cp-sub' }, 'meus depoimentos'), h('ul', { class: 'cp-meus-lista' }, ...r.deps.map(linha)));
}
