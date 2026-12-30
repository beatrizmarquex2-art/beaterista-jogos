// Entrada nova da área dos alunos (modelo A "palco", desenhada com a Bea em nov/2026). Só monta a tela; quem confere nome e código é o aluno.js (callbacks).
// Seções: Paul + frase · atalhos (Lojinha clicável) · "por que Paul?" · experimentar grátis · já sou aluno · acesso completo (em breve)
// · veja por dentro (celulares que arrastam) · Beatriz Marques · produtos do Paul · direitos autorais · botão fixo "testar grátis agora".
import { h } from './util.js';
import { toast } from './ui.js';
import { icon } from './util.js';
import { TERMO_DE_USO, DIREITOS } from './termo-de-uso.js';
import { AVISO_REAJUSTE, emOferta } from './oferta-precos.js';
import { MARCA, PASSE_NOME, TXT_PIX, TXT_CARTAO, TXT_SELO, URL_PIX, URL_CARTAO, pixAtivo, CHAMADAS, BENEFICIOS } from './oferta.js';
import { ligarCompra } from './escolha-pagamento.js';

const A = 'assets/entrada/';
// Passe anual: cartão pela Hotmart (URL_CARTAO). O Pix (e a janela de escolha de pagamento) só aparece com pixAtivo() (js/oferta.js).
const PAULS = [[`${A}paul-meditando.webp`, 'Paul meditando', 170], [`${A}paul-professor.webp`, 'Paul ensinando no quadro', 215], [`${A}paul-guitarra.webp`, 'Paul tocando guitarra', 215]];
const KEY = 'beaterista-entrada-paul';
const sorteia = () => { let ult = -1; try { ult = Number(sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY) ?? -1); } catch { /* sem storage */ } let i = Math.floor(Math.random() * PAULS.length); if (i === ult) i = (i + 1) % PAULS.length; try { localStorage.setItem(KEY, String(i)); sessionStorage.setItem(KEY, String(i)); } catch { /* ok */ } return PAULS[i]; };

const JOGOS = [
  ['s-herodrum', 'Hero Drum', 'Toque nas notas que descem, no tempo certo: bumbo, caixa, chimbal e tom. Quanto mais acerta, mais estrelas.'],
  ['s-paulrush', 'Rush', 'Corra com o Paul, desvie dos obstáculos e escolha a pista da resposta certa. Vai acelerando sozinho até 3x. Errou 1 pergunta ou bateu 3 vezes, acabou.'],
  ['s-beathero', 'Beat Hero', 'Toque no tempo certo e ganhe XP, com músicas de vários estilos.'],
  ['s-detetive', 'Detetive Note', 'Ouça a pista e monte o ritmo na ordem certa, com cartas. Cada caso treina a sua escuta.'],
  ['s-figurix', 'Figurix', '62 fases pra dominar semínima, colcheia, pausas e muito mais: caça-palavras, memória, tetris e quiz.'],
  ['s-uno', 'Uno Musical', 'Jogue a carta da mesma cor ou da mesma figura. Reconhecer as figuras é o segredo!'],
  ['s-paulbox', 'PaulBox', 'Toque num Paul pra ele entrar, monte a banda e troque o ritmo. Dá até pra gravar 20 segundos.'],
  ['s-velha', 'Jogo da Velha Musical', 'Marque o quadrado respondendo curiosidades sobre música, teoria, artistas e mais.'],
  ['s-memoria', 'Memória musical', 'Ache os pares: palco e estúdio, equipamentos, instrumentos, figuras e pausas.'],
  ['s-aventura', 'Modo aventura', 'Avance pelo mapa, região por região, e treine semínima e pausa tocando no ritmo.'],
  ['s-inicio', 'Início', 'Ranking, roleta grátis do dia e as novidades do Paul, tudo logo na primeira tela.'],
  ['s-dicionario', 'Dicionário musical', 'Busque um termo e entenda na hora: pulso, BPM, metrônomo, compasso e muito mais.'],
  ['s-estudos', 'Estudos', 'Dicionário, aulas do Paul, acordes e ritmos e jogos que ensinam, tudo num lugar só.'],
  ['s-pecas', 'Aulas do Paul', 'Leia a pauta e descubra qual peça da bateria toca. Cada aula tem quiz.'],
  ['s-acordes', 'Acordes no teclado', 'Veja as teclas de cada acorde, maior e menor, e ouça no piano ou no elétrico.'],
  ['s-violao', 'Acordes no violão', 'Veja o desenho de cada acorde e monte no braço do violão.'],
  ['s-vinil', 'Palco', 'Escolha bateria, cordas, teclas ou percussão e toque. Tem metrônomo, afinador e cronômetro.'],
  ['s-album', 'Seu álbum', 'Cole as figurinhas página por página, num álbum com o seu nome na capa.'],
  ['s-figurinha', 'Minha figurinha', 'Ponha a sua foto numa figurinha com moldura e mostre pra galera.'],
];
const UNIVERSO = [
  ['Já tem', true, 'Beaterista Play', 'Jogos, estudos, palco e álbum de figurinhas, tudo com o Robôterista Paul.'],
  ['Em breve', false, 'Episódios no YouTube', 'A turma do Paul em episódios: música, ritmo e aventura pra assistir e aprender.', 'https://www.youtube.com/@beateristadrummer'],
  ['Em breve', false, 'Jornal semanal', 'Toda semana, as novidades do universo Beaterista: jogos novos, figurinhas e eventos.'],
];
const D = 'assets/entrada/divulga/';
const SITE_ENTRAR = 'https://jogos.beaterista.com.br/?entrar';
const GAL_BRINDES = { titulo: 'Brindes do mês', intro: 'Papéis de parede de dezembro, de presente pra você. Baixe e coloque no seu celular!', grade: true, itens: [['brinde-tapete-vermelho', 'Paul no tapete vermelho'], ['brinde-natal', 'Paul no Natal']], fecho: 'Obrigada por fazer parte do Beaterista Team!' };
const GAL_AGENDA = { titulo: 'Agenda do mês', intro: 'Tudo o que acontece em dezembro na Beaterista.', itens: [['agenda-dezembro-2026', 'Agenda de dezembro 2026']] };
const GAL_DIVULGA = { titulo: 'Faça nosso site alcançar mais gente!', intro: 'Baixe os cartazes ou compartilhe com quem vai gostar: amigos, família e escolas.', itens: [['cartaz-jogos-musicais', 'Beaterista Play: jogos musicais'], ['cartaz-aprender-virou-jogo', 'Aprender música virou jogo!'], ['cartaz-musica-alem-da-tela', 'Música além da tela'], ['cartaz-tempo-de-tela', 'Tempo de tela que ensina'], ['cartaz-conheca-o-site', 'Conheça o site'], ['cartaz-jogos-apostilas-cards', 'Jogos, apostilas, cards e figurinhas'], ['cartaz-apostilas-em-casa', 'Apostilas, cards e atividades em casa']], fecho: 'Obrigada por fazer parte do Beaterista Team!', paul: 'assets/paul/animacoes/web/paul-presente.webp' };
/** Baixar e compartilhar uma imagem (celular: abre a folha de compartilhar com o arquivo; sem suporte, cai pro link do site). */
async function compartilha(url, nome, titulo) {
  try { const r = await fetch(url); const b = await r.blob(); const f = new File([b], `${nome}.jpg`, { type: b.type || 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: titulo, text: 'Beaterista Play · play.beaterista.com.br · @beaterista.play' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { if (navigator.share) { await navigator.share({ title: titulo, text: 'Conheça o Beaterista Play!', url: SITE_ENTRAR }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(SITE_ENTRAR); toast('Link copiado! Cole onde quiser.'); } catch { toast('Use o botão Baixar e envie a imagem.'); }
}
/** Tela cheia com as imagens, cada uma com Baixar e Compartilhar. */
function galeria(cfg) {
  const fecha = () => { ov.remove(); document.documentElement.classList.remove('en-gal-on'); };
  const item = ([f, nome]) => h('figure', { class: 'en-gal-i' }, h('img', { src: `${D}${f}.jpg`, alt: nome, loading: 'lazy', decoding: 'async' }),
    h('div', { class: 'en-gal-bt' }, h('a', { class: 'b', href: `${D}${f}.jpg`, download: `${f}.jpg` }, 'Baixar'), h('button', { type: 'button', class: 'c', onclick: () => compartilha(`${D}${f}.jpg`, f, nome) }, 'Compartilhar')));
  const ov = h('div', { class: 'en-gal', role: 'dialog', 'aria-modal': 'true', 'aria-label': cfg.titulo },
    h('div', { class: 'en-gal-top' }, h('b', {}, cfg.titulo), h('button', { type: 'button', class: 'x', 'aria-label': 'Fechar', onclick: fecha }, '✕')),
    h('p', { class: 'en-gal-in' }, cfg.intro),
    h('div', { class: `en-gal-l${cfg.grade ? ' g2' : ''}` }, ...cfg.itens.map(item)),
    cfg.fecho ? h('div', { class: 'en-gal-fim' }, cfg.paul ? h('img', { src: cfg.paul, alt: '', width: 120, height: 120, loading: 'lazy' }) : null, h('b', {}, cfg.fecho)) : null,
    h('button', { type: 'button', class: 'en-gal-ok', onclick: fecha }, 'Fechar'));
  document.documentElement.classList.add('en-gal-on'); document.body.append(ov);
}
const APOSTILAS = [['assets/loja/ritmo.webp', 'Ritmo e Figuras', '100 páginas · PDF', 'R$ 29,90'], ['assets/loja/harmonia.webp', 'Harmonia e Melodia', '102 páginas · PDF', 'R$ 29,90'], ['assets/loja/pratica.webp', 'Na Prática', '48 atividades · PDF', 'R$ 19,90'], ['assets/loja/memoria.webp', 'Jogo da Memória Musical', '61 pares de cartas · PDF', 'R$ 19,90']];
const PASSOS = [['Imprima', 'PDF em A4, pronto pra sua impressora. Em preto e branco gasta pouca tinta.'], ['Recorte', 'Nos cards, as linhas tracejadas mostram onde cortar. Cada carta tem 63 × 88 mm.'], ['Aprenda brincando', 'Embaralhe, vire as cartas e fale em voz alta: o Paul explica e a criança (ou o adulto) aprende.']];
const REDES = [['Instagram', '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/>'], ['TikTok', '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.4 2.6 2 4.3 5 4.5"/>'], ['YouTube', '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l5-2.8z" fill="currentColor" stroke="none"/>']];

const svg = (inner, n = 22) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', n); s.setAttribute('height', n); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.9'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = inner; return s; };

/** Monta a entrada. `p`: { links: [[nome, href]], onExperimentar(nome), onEntrar(nome, codigo), onLojinha(), pedido: elemento (código que a professora ainda vai liberar) }. Devolve { el, foco() }. */
export function entradaNova(p) {
  const [pSrc, pAlt, pH] = sorteia(); const PIX = pixAtivo();
  const nome1 = h('input', { class: 'en-f', type: 'text', maxlength: 20, autocomplete: 'username', autocapitalize: 'words', 'aria-label': 'Seu nome', placeholder: 'Seu nome' });
  const nome2 = h('input', { class: 'en-f', type: 'text', maxlength: 20, autocomplete: 'username', autocapitalize: 'words', 'aria-label': 'Seu nome de verdade', placeholder: 'Seu nome de verdade' });
  const cod = h('input', { class: 'en-f en-cod', type: 'text', maxlength: 14, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Código de aluno', placeholder: 'Código de aluno' });
  const err1 = h('p', { class: 'en-err', role: 'alert' }); const err2 = h('p', { class: 'en-err', role: 'alert' });
  const exp = h('button', { type: 'button', class: 'en-btn y', onclick: () => p.onExperimentar(nome1.value, err1) }, 'experimentar');
  const ent = h('button', { type: 'button', class: 'en-btn r', onclick: () => p.onEntrar(nome2.value, cod.value, err2) }, 'entrar');
  for (const [c, f] of [[nome1, () => exp.click()], [nome2, () => cod.focus()], [cod, () => ent.click()]]) c.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); f(); } });
  const boxExp = h('section', { class: 'en-box', id: 'en-experimentar' }, h('h2', {}, 'experimentar ', h('span', {}, 'grátis')), h('p', { class: 'en-sub' }, 'Acesso limitado'), nome1, err1, exp);
  const boxAluno = h('section', { class: 'en-box' }, h('h2', {}, 'já sou ', h('span', {}, 'aluno')), h('p', { class: 'en-sub' }, 'Acesso completo'), nome2, cod, p.pedido || null, err2, ent);
  const modal = h('div', { class: 'en-modal', hidden: true, onclick: () => { modal.hidden = true; } }, h('img', { src: `${A}por-que-paul.jpg`, alt: 'Por que Paul? Meu nome é uma homenagem ao Paul McCartney, um dos músicos favoritos da Bea.' }), h('i', { 'aria-hidden': 'true' }, '×'));
  const irLoja = (e) => { e.preventDefault(); p.onLojinha(); };
  const rol = (cls, ...kids) => h('div', { class: `en-rol ${cls || ''}`.trim() }, ...kids);
  const tile = (ic, txt, extra = {}) => h(extra.href ? 'a' : 'div', { class: `en-tile${extra.amarelo ? ' am' : ''}`, ...(extra.href ? { href: extra.href, onclick: irLoja } : {}) }, h('b', {}, icon(ic, 28)), txt, extra.sub ? h('small', {}, extra.sub) : null);
  const bea = h('section', { class: 'en-sec en-bea' }, h('h3', {}, 'quem ', h('span', {}, 'ensina')),
    h('img', { class: 'en-col', src: `${A}bea-colagem.jpg`, alt: 'Beatriz Marques, a prof. Bea: tocando bateria, em eventos e no estúdio', loading: 'lazy' }),
    h('b', { class: 'en-nome' }, 'Beatriz Marques'),
    h('p', { class: 'en-t2' }, 'Fundadora da Escola de Música Beaterista e professora de bateria há mais de 10 anos. Mais de 300 mil seguidores somados em suas redes sociais, alcançou com seus vídeos didáticos mais de 25 milhões de visualizações e continua impactando através dos cursos on-line, e-books e novas ferramentas como jogos, cards e plataformas interativas para alcançar evolução e resultados com uma linguagem que faz diferença no aprendizado.'),
    h('p', { class: 'en-par-t' }, 'Parceiros da Bea'), h('img', { class: 'en-par', src: `${A}parceiros-branco.png`, alt: 'Pad Gorilla, Spark Cajons e Nagano Drums', loading: 'lazy' }));
  const prod = h('section', { class: 'en-sec' }, h('h3', {}, 'produtos ', h('span', {}, 'do Paul')),
    h('p', { class: 'en-pq' }, 'Materiais em PDF pra imprimir em casa, em preto e branco: gasta pouca tinta.'),
    rol('', ...APOSTILAS.map(([src, t, s, pr]) => h('div', { class: 'en-prod' }, h('span', { class: 'en-tag' }, 'apostilas'), h('img', { src, alt: t, loading: 'lazy' }), h('b', {}, t), h('small', {}, s), h('em', {}, pr)))),
    h('div', { class: 'en-cv' }, h('img', { src: `${A}cards-venda.jpg`, alt: 'Cards do Robôterista Paul: Teoria 150 cartas, Instrumentos 90 cartas e Dicionário musical 120 palavras, R$ 19,90 cada. Combo dos 3 baralhos R$ 49,90.', loading: 'lazy' })),
    h('h4', { class: 'en-ibr' }, 'imprima, recorte e ', h('span', {}, 'aprenda brincando')),
    h('div', { class: 'en-passos' }, ...PASSOS.map(([t, d], i) => h('div', { class: 'en-c3' }, h('i', {}, String(i + 1)), h('b', {}, t), h('p', {}, d)))),
    h('img', { class: 'en-nalojinha', src: `${A}paul-na-lojinha.webp`, alt: 'Paul segurando os 3 baralhos: Teoria, Instrumentos e Dicionário. Na Lojinha.', width: 318, height: 350, loading: 'lazy' }),
    h('a', { class: 'en-adq', href: '#/lojinha', onclick: irLoja }, 'Adquira já na lojinha'));
  const el = h('div', { class: 'en' },
    h('div', { class: 'en-top' }, h('img', { class: 's', src: 'assets/logo-512.png', alt: '', width: 42, height: 42 }), h('img', { class: 'n', src: 'assets/logo-nome.png', alt: 'Beaterista, escola de música', width: 88, height: 30 }), h('span', { class: 'sp' }),
      ...REDES.map(([n, d], i) => { const l = (p.links || []).find((x) => x[0] === n); return h('a', { class: 'en-red', href: l ? l[1] : '#', target: '_blank', rel: 'noopener noreferrer', 'aria-label': n }, svg(d)); })),
    h('header', { class: 'en-hero' }, h('img', { class: 'en-logo', src: `${A}logo-play-hero.webp`, alt: 'Beaterista Play', width: 300, height: 99, decoding: 'async' }),
      h('p', { class: 'en-mao' }, h('b', { class: 'en-start' }, 'Dê START nas suas aulas!'), h('br'), 'Te ensino música através de ', h('b', {}, 'jogos interativos'), ', ', h('b', {}, 'mini aulas didáticas'), ', te levo pro ', h('b', {}, 'palco'), ' comigo e ainda ', h('b', {}, 'colecionamos juntos'), '! ', h('span', { class: 'en-epico' }, 'Vai ser épico!')),
      h('img', { class: 'en-paul', src: pSrc, alt: pAlt, style: `height:${pH}px` }),
      // rabisco da Bea: uma setinha e o nome do personagem, escritos à mão, apontando pro Paul
      (() => { const r = h('div', { class: 'en-rabisco', 'aria-hidden': 'true' }); r.innerHTML = '<svg viewBox="0 0 70 60" width="60" height="52" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M64 6C36 6 16 20 10 48"/><path d="M2 36l8 14 14-12"/></svg><span><b>Robôterista</b><b class="p">Paul</b></span>'; return r; })()),
    h('div', { class: 'en-tiles' }, tile('bulb', 'Jogos'), tile('study', 'Estudos'), tile('nota', 'Palco'), tile('bag', 'Lojinha', { href: '#/lojinha', amarelo: true, sub: 'Toque aqui' })),
    rol('en-cds', ...[
      ['assets/paul/animacoes/web/paul-detetive.webp', 'Por que Paul?', 'Será que você já adivinhou? Toque pra descobrir.', () => { modal.hidden = false; }],
      ['assets/paul/animacoes/web/paul-celular.webp', 'Brindes do mês', 'Papéis de parede de dezembro, de presente.', () => galeria(GAL_BRINDES)],
      ['assets/paul/animacoes/web/paul-pensativo.webp', 'Agenda do mês', 'O que vem por aí em dezembro.', () => galeria(GAL_AGENDA)],
      ['assets/paul/animacoes/web/paul-presente.webp', 'Divulgue o site', 'Faça nosso site alcançar mais gente!', () => galeria(GAL_DIVULGA)],
    ].map(([img, t, d, fn]) => h('button', { type: 'button', class: 'en-pqp en-cd', onclick: fn }, h('img', { class: 'det', src: img, alt: '', loading: 'lazy' }), h('span', {}, h('b', {}, t), h('small', {}, d)), h('i', { 'aria-hidden': 'true' }, '›')))),
    boxExp, boxAluno,
    h('section', { class: 'en-sec' }, h('h3', {}, 'veja ', h('span', {}, 'por dentro')), h('p', { class: 'en-pq' }, 'Telas reais do app. Cada jogo diz o que desenvolve.'),
      rol('', ...JOGOS.map(([f, n, d]) => h('div', { class: 'en-jg' }, h('div', { class: 'ph' }, h('img', { src: `${A}${f}.jpg`, alt: `Tela: ${n}`, loading: 'lazy' })), h('b', {}, n), h('p', {}, d))))),
    h('section', { class: 'en-box passe', id: 'en-passe' }, h('img', { class: 'en-passe-paul', src: `${A}paul-passes.webp`, alt: 'Paul segurando três passes Beaterista Play', width: 132, height: 132, draggable: 'false', decoding: 'async' }), h('img', { class: 'en-passe-logo', src: 'assets/logo-beaterista-play.webp', alt: MARCA, width: 133, height: 44, decoding: 'async', draggable: 'false' }), h('small', { class: 'en-passe-tag' }, PASSE_NOME), h('h2', {}, 'aprenda música ', h('span', {}, 'jogando.')),
      h('p', { class: 'p1' }, CHAMADAS.verbos, ' Jogos educativos, desafios musicais, figurinhas e aulas com o Robôterista Paul, no seu ritmo.'),
      h('p', { class: 'p2' }, PIX ? CHAMADAS.ano : CHAMADAS.anoSemPix),
      h('div', { class: 'pr solo' }, h('div', {}, h('b', { class: 'pix' }, PIX ? TXT_PIX : TXT_CARTAO), h('small', {}, PIX ? `No Pix, pagamento único · ${TXT_SELO.toLowerCase()} · ou ${TXT_CARTAO} no cartão` : 'No cartão, pagamento único · Pix em breve'))),
      h('ul', { class: 'en-passe-lista' }, ...BENEFICIOS.map((b) => h('li', {}, b))),
      // Pix e cartão direto na página: o Pix em destaque (amarelo), o cartão logo abaixo (vermelho). Sem Pix ativo, só o cartão.
      PIX ? h('div', { class: 'en-passe-duo' },
        h('a', { class: 'en-btn y en-passe-btn', href: URL_PIX, 'data-compra': 'pix' }, h('b', {}, '⚡ comprar com Pix'), h('small', {}, `${TXT_PIX} · ${TXT_SELO.toLowerCase()}`)),
        h('a', { class: 'en-btn r en-passe-btn', href: URL_CARTAO, target: '_blank', rel: 'noopener noreferrer', 'data-compra': 'cartao' }, h('b', {}, '💳 comprar com cartão'), h('small', {}, `${TXT_CARTAO} · pela Hotmart`)))
        : h('a', { class: 'en-btn y en-passe-btn', href: URL_CARTAO, target: '_blank', rel: 'noopener noreferrer', 'data-compra': 'cartao' }, '🎮 quero meu passe anual'),
      emOferta() ? h('p', { class: 'en-reajuste' }, '⏳ ', AVISO_REAJUSTE()) : null,
      h('p', { class: 'p3' }, 'Já é aluno da escola Beaterista? Seu acesso anual está incluso! ', h('a', { href: '#en-experimentar', onclick: (e) => { e.preventDefault(); boxAluno.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => cod.focus({ preventScroll: true }), 450); } }, 'entre com seu código.'))),
    h('section', { class: 'en-sec en-uni' }, h('h3', {}, 'um ', h('span', {}, 'universo musical')), h('p', { class: 'en-pq' }, 'Eu criei um universo musical pra você aprender, jogar e colecionar. E ele está só começando:'),
      rol('', ...UNIVERSO.map(([tag, ja, t, d, link]) => h('div', { class: 'en-uni-c' }, h('span', { class: `em${ja ? ' ja' : ''}` }, tag), h('b', {}, t), h('p', {}, d), link ? h('a', { href: link, target: '_blank', rel: 'noopener noreferrer' }, 'Espiar o canal ›') : null)))),
    bea, prod,
    h('p', { class: 'en-dir' }, DIREITOS, h('br'), TERMO_DE_USO),
    h('div', { class: 'en-fixo' }, h('button', { type: 'button', onclick: () => { boxExp.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => nome1.focus({ preventScroll: true }), 450); } }, 'Testar grátis agora')),
    modal);
  return { el, foco: () => {} };
}
