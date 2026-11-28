// TOCA AQUI no kit visual da Bea: tudo que é só APARÊNCIA e EFEITO do jogo mora aqui (cabeçalho, Billie, pad ilustrado, histórico em janela, abertura, reações, vitória, derrota).
// A lógica (contagem de 4 tempos, avaliação, estrelas, progresso, microfone) continua em js/views/treinos.js, sem mudar. Só o Toca Aqui do jogo usa isto (opts.kit);
// a leitura da aba Partitura e os outros jogos que reaproveitam o motor seguem exatamente como eram.
import { h } from '../util.js';
import * as store from '../store.js';
import { sheet } from '../ui.js';
import { peca, src, TEXTURA, carregaCss, guarda, precarregaSons, esquenta, abertura, reacao, selo, combo, recorde, vitoria, derrota, transicaoFase, limpaFx, kitConfigEl, config } from './kit-fx.js';

/** Falas da Billie (robô de visor preto, cabelo escuro com mechas rosa) em cada momento do exercício. Imagem: acerto | joinha | incentivo. */
const FALAS = {
  ini: ['Vamos praticar?', 'Escolha o modo e o andamento.', 'joinha'],
  agora: ['Agora é com você!', 'Toque em contagem quando estiver pronto.', 'joinha'],
  ouvir: ['Escute primeiro!', 'As notas acendem na hora em que tocam.', 'joinha'],
  conta: ['Conta comigo!', 'Toque depois do quarto tempo.', 'joinha'],
  vez: ['Sua vez!', 'Toque agora, sem metrônomo.', 'acerto'],
  mic: ['Estou escutando!', 'Bata no seu pad ou na sua bateria.', 'joinha'],
  otimo: ['Mandou bem!', 'No tempo certinho. Que tal subir o andamento?', 'acerto'],
  bom: ['Boa! Quase lá!', 'Confira as notas pintadas e tente de novo.', 'joinha'],
  tenta: ['Vamos de novo?', 'Escute o ritmo e conte junto. Você consegue!', 'incentivo'],
};
const IMG = { acerto: 'billie-acerto', joinha: 'billie-joinha', incentivo: 'billie-incentivo' };

/** `body` = o contêiner do exercício (ganha .kit); `S` = session() do exercício; `aoVoltar` = voltar ao mapa. */
export function criaKit(body, { S, aoVoltar, subtitulo = '' }) {
  let tocando = false; let vivo = true; let streak = 0; let abriu = false; let overlay = null; let offEsc = null; const timers = new Set();
  body.classList.add('kit', 'kit-toca'); body.style.setProperty('--kit-tex', `url(${new URL(TEXTURA, document.baseURI).href})`);
  body.style.visibility = 'hidden'; // só aparece com o css do kit carregado (sem piscar sem estilo)
  const pronto = Promise.all([carregaCss('kit'), carregaCss('kit-toca-aqui')]).then(() => { if (vivo) body.style.visibility = ''; });
  esquenta(['pad-estudo', 'metronomo', 'icone-fones', 'vitoria', 'estrela', 'recorde', 'confete', 'proxima-fase']);
  const unguard = guarda(() => tocando); // o áudio pedagógico (contagem, clique, exercício tocado) está soando: jingles NÃO tocam
  body.addEventListener('pointerdown', () => { precarregaSons(); }, { once: true });
  const limpaTudo = () => { limpaFx(body); const b = body.querySelector('.kt-b'); if (b) limpaFx(b); };
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (vivo) fn(); }, ms); timers.add(id); return id; };
  const fechaOverlay = (volta = true) => {
    if (offEsc) { offEsc(); offEsc = null; }
    if (overlay) { const el = overlay; overlay = null; el.classList.add('out'); later(() => el.remove(), 220); if (volta) { const b = body.querySelector('.tr-next'); if (b && b.isConnected) try { b.focus({ preventScroll: true }); } catch { /* sem foco */ } } }
  };
  const abreOverlay = (el, ms) => {
    fechaOverlay(false); overlay = el; later(() => { if (overlay === el) fechaOverlay(); }, ms);
    const onEsc = (e) => { if (e.key === 'Escape' && overlay === el) { e.stopPropagation(); fechaOverlay(); } };
    document.addEventListener('keydown', onEsc, true); offEsc = () => document.removeEventListener('keydown', onEsc, true);
  };

  const k = {
    pronto,
    /** O áudio do exercício (ou da demonstração) começou/acabou: enquanto true, os jingles do kit ficam quietos. */
    tocando(v) { tocando = !!v; },
    estaTocando: () => tocando,
    /** Abertura do jogo (uma vez por entrada na fase). Não bloqueia o toque. */
    abre() {
      if (abriu) return; abriu = true;
      const rola = body.closest('.jg-body'); if (rola) { rola.scrollTop = 0; requestAnimationFrame(() => { if (vivo && rola.scrollTop) rola.scrollTop = 0; }); } // veio do mapa com a rolagem lá embaixo: a fase começa no topo
      pronto.then(() => { if (vivo && body.isConnected) abertura(body, { titulo: 'Toca Aqui', sub: subtitulo, ms: 900 }); });
    },
    cabecalho({ reiniciar }) {
      return h('header', { class: 'tr-fasehead kit-header' },
        h('button', { class: 'kit-nav kt-voltar', type: 'button', title: 'Voltar ao mapa', onclick: () => aoVoltar && aoVoltar() }, h('span', { 'aria-hidden': 'true' }, '‹'), h('span', { class: 'kit-voz' }, 'voltar ao mapa')),
        h('h2', { class: 'kit-heading' }, 'Toca Aqui'),
        kitConfigEl(),
        h('button', { class: 'kit-nav kt-reinicia', type: 'button', 'aria-label': 'Recomeçar este compasso', title: 'Recomeçar', onclick: reiniciar }, '↻'));
    },
    /** Billie no topo: `quando` = chave de FALAS. Devolve { el, fala(chave) } (a fala muda sem redesenhar a tela). */
    billie(quando = 'ini') {
      const img = peca('billie-joinha', 'kt-billie-img', ''); const t = h('b', {}); const s = h('small', {});
      const fala = (q) => { const [a, b, im] = FALAS[q] || FALAS.ini; t.textContent = a; s.textContent = b; img.src = src(IMG[im]); };
      fala(quando);
      return { el: h('div', { class: 'kt-billie' }, img, h('div', { class: 'kt-fala' }, t, s)), fala };
    },
    /** Os quatro tempos da contagem acendendo (só visual: o clique vem do motor). on(1..4) = tempo atual, on(5) = "agora!", on(0) = apaga. */
    tempos() {
      const el = h('ol', { class: 'kt-tempos', 'aria-hidden': 'true' }, ...[1, 2, 3, 4].map((n) => h('li', {}, String(n))));
      const on = (n) => { [...el.children].forEach((li, i) => { li.classList.toggle('on', n === i + 1); li.classList.toggle('feito', n === 5 || n > i + 1); }); el.classList.toggle('go', n === 5); };
      return { el, on };
    },
    /** Rótulo com a 1ª letra maiúscula só no visual (o texto real continua minúsculo, como o resto do app). */
    rotulo: (t) => h('span', { class: 'kt-cap' }, t),
    icone: (nome) => peca(nome, 'kt-ic', ''),
    /** Conteúdo do pad: a peça "pad de estudo" + TOQUE AQUI. A área de toque é o botão inteiro (independente do desenho). */
    padFilhos(mic) {
      return [h('span', { class: 'kt-pad-img' }, peca('pad-estudo', '', ''), h('span', { class: 'kt-pad-txt' }, mic ? 'MICROFONE' : 'TOQUE AQUI')),
        mic ? h('span', { class: 'kt-pad-leg' }, '🎙 toque no seu pad ou bateria') : null,
        h('small', {}, mic ? 'o app escuta depois da contagem' : 'pode tocar com as duas mãos na tela · ou aperte qualquer tecla')];
    },
    /** Janela do histórico (dado real: as tentativas gravadas do Toca Aqui). Foco preso, Esc fecha, devolve o foco a quem abriu. */
    historico() {
      const recs = store.list('treino').filter((r) => r.data && r.data.mode === 'leitura').sort((a, b) => b.data.at - a.data.at);
      const melhor = {}; for (const r of recs) melhor[r.data.lv] = Math.max(melhor[r.data.lv] || 0, r.data.score);
      const NIVEL = { 1: 'iniciante', 2: 'intermediário', 3: 'avançado' };
      const fmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      return sheet('Histórico', () => h('div', { class: 'sheet-body kt-hist' },
        recs.length ? h('div', {},
          h('p', { class: 'kt-hist-melhor' }, Object.entries(melhor).map(([lv, s]) => `melhor no nível ${NIVEL[lv] || lv}: ${s}%`).join(' · ')),
          h('ol', { class: 'kt-hist-lista', 'aria-label': 'Últimas tentativas' }, ...recs.slice(0, 20).map((r) => h('li', {}, h('b', {}, `${r.data.score}%`), h('span', {}, ` · nível ${NIVEL[r.data.lv] || r.data.lv} · ${r.data.bpm} BPM`), h('time', {}, fmt.format(new Date(r.data.at)))))))
          : h('p', { class: 'kt-hist-vazio' }, 'Ainda não há tentativas. Toque em “contagem” e faça a primeira!')));
    },
    /** Passou para o próximo compasso da fase. */
    proximo() { transicaoFase(body); },
    /** Fim de um compasso/fase: reação da Billie, selo, combo, recorde REAL, vitória (passou) ou derrota (não passou). Sem mexer em nota nem estrela. */
    fim({ score, final, livre, passou, est, recordeReal, aoMapa }) {
      limpaTudo(); fechaOverlay(false); streak = score >= 85 ? streak + 1 : 0;
      const peq = body.querySelector('.kt-b') || body; // selos e reações ficam na coluna do pad (perto de onde a pessoa está olhando)
      const sobe = () => { const rola = body.closest('.jg-body'); if (rola && rola.scrollTop) rola.scrollTop = 0; };
      const noTopo = () => { sobe(); later(sobe, 90); later(sobe, 420); }; // telas de fim sempre à vista, mesmo com a fase rolada até o pad (o 'cabe na tela' do jogo reavalia a altura logo depois do resultado)
      const tipo = score >= 90 ? 'acerto' : score >= 60 ? 'boa' : 'incentivo';
      if (final && !livre && passou) {
        const acoes = [['continuar', () => fechaOverlay(), true]]; if (aoMapa) acoes.push(['ver o mapa', aoMapa]);
        const el = vitoria(body, { estrelas: est || 0, titulo: 'fase concluída!', sub: `${score}% de precisão`, mascote: 'billie-acerto', acoes, novoRecorde: recordeReal });
        noTopo(); abreOverlay(el, 3800); return 'vitoria';
      }
      if (final && !livre && recordeReal) { recorde(peq); return 'recorde'; }
      if (final && !livre) {
        const el = derrota(body, { titulo: 'quase lá!', sub: `${score}% de precisão. Escute de novo, conte junto e tente outra vez: você chega lá!`, mascote: 'billie-incentivo', acoes: [['continuar', () => fechaOverlay(), true]] });
        noTopo(); abreOverlay(el, 3400); return 'derrota';
      }
      reacao(peq, tipo, { quem: 'billie', canto: 'dir', ms: 1100 });
      selo(peq, score >= 60 ? 'acerto' : 'erro', { ms: 750, alt: score >= 90 ? 'mandou bem' : score >= 60 ? 'boa, quase lá' : 'vamos de novo' });
      combo(peq, streak); return 'selo';
    },
    efeitosMudos: () => config().mudo,
    /** Parou, pausou ou reiniciou: cala o visual de efeito e o "áudio tocando". */
    parou() { tocando = false; fechaOverlay(false); limpaTudo(); },
    dispose() { vivo = false; tocando = false; unguard(); if (offEsc) { offEsc(); offEsc = null; } timers.forEach(clearTimeout); timers.clear(); limpaTudo(); body.style.visibility = ''; },
  };
  return k;
}
