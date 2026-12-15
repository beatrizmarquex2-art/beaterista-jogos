// Prêmios do passe (só pra quem comprou: tem código de acesso válido). Aparecem na Lojinha. Pra trocar um arquivo, é só trocar aqui e em assets/premios/.
// Wallpapers: os 12 que a Bea mandou (941 × 1672). Banners e planners: os que a Bea mandou (PNG sem fundo e JPG A4). Colorir: scripts/premios-gerar.py. As 3 figurinhas exclusivas chegam no baú (pacote `dado:`, uma vez só por aluno).
const P = 'assets/premios/';
const wp = (n, slug, nome) => ({ nome, arquivo: `${P}wallpaper-${n}-${slug}.jpg`, mini: `${P}wallpaper-${n}-mini.jpg` });
export const WALLPAPERS_BASE = [
  wp('01', 'billie-musica-com-atitude', 'Billie · música com atitude'), wp('02', 'paul-musica-com-atitude', 'Paul · música com atitude'),
  wp('07', 'billie-a-musica-transforma', 'Billie · a música transforma'), wp('10', 'paul-a-musica-transforma', 'Paul · a música transforma'),
  wp('08', 'billie-solte-o-som', 'Billie · solte o som'), wp('11', 'paul-solte-o-som', 'Paul · solte o som'),
  wp('09', 'billie-seu-ritmo-sua-voz', 'Billie · seu ritmo, sua voz'), wp('12', 'paul-seu-ritmo-sua-voz', 'Paul · seu ritmo, sua voz'),
  wp('05', 'paul-e-billie-case-bege', 'Paul e Billie · clara'), wp('06', 'paul-e-billie-case-vermelho', 'Paul e Billie · vermelha'),
  wp('03', 'paul-trio-bege', 'Paul · trio claro'), wp('04', 'paul-trio-escuro', 'Paul · trio escuro'),
];
const wpNovo = (slug, nome) => ({ nome, arquivo: `${P}wallpaper-${slug}.jpg`, mini: `${P}wallpaper-${slug}-mini.jpg` });
/** Curadoria da Bea (dez/2026): aba bônus mostra só 8 wallpapers, nesta ordem —
    Billie e Paul (a música transforma; seu ritmo, sua voz), Paul e Billie juntos
    (só a versão com a Billie sem touca), Paul de skate fundo preto e, por último,
    eventos especiais (Natal e gala). Os demais continuam em assets/premios/, só
    saíram da lista. WALLPAPERS_BASE não muda: o prêmio fixo da semana usa a base. */
export const WALLPAPERS = [
  wp('07', 'billie-a-musica-transforma', 'Billie · a música transforma'), wp('10', 'paul-a-musica-transforma', 'Paul · a música transforma'),
  wp('09', 'billie-seu-ritmo-sua-voz', 'Billie · seu ritmo, sua voz'), wp('12', 'paul-seu-ritmo-sua-voz', 'Paul · seu ritmo, sua voz'),
  wp('05', 'paul-e-billie-case-bege', 'Paul e Billie · sem touca'),
  wp('04', 'paul-trio-escuro', 'Paul · skate fundo preto'),
  wpNovo('paul-natal', 'Eventos especiais · Paul de Natal'), wpNovo('paul-tapete-vermelho', 'Eventos especiais · Paul de gala'),
];
const bn = (slug, nome, dica = 'PNG sem fundo') => ({ nome, dica, arquivo: `${P}banner-${slug}.png`, mini: `${P}banner-${slug}-mini.png` });
export const BANNERS = [
  bn('seu-talento', 'Seu talento faz a diferença'), bn('acredite-em-voce', 'Acredite em você'), bn('um-acorde-de-cada-vez', 'Um acorde de cada vez'),
  bn('a-pratica-amplifica', 'A prática amplifica o talento'), bn('tres-frases', 'Três frases do Paul'), bn('nunca-desista', 'Nunca desista dos seus sonhos'), bn('transforme-paixao', 'Transforme paixão em música'),
];
const pl = (slug, nome) => ({ nome, dica: 'planner semanal para colorir', arquivo: `${P}planner-${slug}-colorir.svg`, mini: `${P}planner-${slug}-colorir.svg` });
// dez/2026 (pedido da Bea): 1 planner por instrumento, versão para colorir (fundo branco). Os antigos continuam em assets/premios/, só saíram da lista.
export const PLANNERS = [
  pl('bateria', 'Bateria · para colorir'), pl('guitarra', 'Guitarra · para colorir'), pl('teclado', 'Teclado · para colorir'), pl('violao', 'Violão · para colorir'),
];
/** Colorir do passe (dez/2026, pedido da Bea): 3 folhas — Paul com pad, Aqui é Beaterista e a promocional Adquira já.
    As outras folhas continuam em assets/premios/colorir/, só saíram da lista. Check-in não muda. */
export const COLORIR_NOVAS = [
  { nome: 'A música desenvolve', arquivo: `${P}colorir/colorir-38-a-musica-desenvolve.jpg`, mini: `${P}colorir/colorir-38-mini.jpg`, dica: 'folha A4' },
  { nome: 'Aqui é Beaterista', arquivo: `${P}colorir/colorir-42-aqui-e-beaterista.jpg`, mini: `${P}colorir/colorir-42-mini.jpg`, dica: 'folha A4' },
  { nome: 'Apostila para colorir · adquira já', arquivo: `${P}colorir/colorir-adquira-ja.svg`, mini: `${P}colorir/colorir-adquira-ja.svg`, dica: 'folha A4' },
];
export const COLORIR = { nome: 'Folhas de colorir', dica: '3 folhas A4 em PDF', arquivo: `${P}colorir-paul-3-folhas.pdf`, mini: `${P}colorir-paul-mini.jpg` };
// 3 exclusivas (catálogo): P03 Paul no breakdance, P10 Paul professor, F010 retrato da Bea. Mudar os códigos muda o prêmio de quem ainda não pegou.
export const FIGURINHAS = { id: 'dado:P03,P10,F010:passe', codigos: ['P03', 'P10', 'F010'] };

// Páginas de colorir soltas (34 folhas A4 do livro de colorir): o check-in de 7 dias libera 2 por semana, na ordem.
const cl = (n, slug) => ({ nome: slug.replace(/-/g, ' '), arquivo: `${P}colorir/colorir-${String(n).padStart(2, '0')}-${slug}.jpg`, mini: `${P}colorir/colorir-${String(n).padStart(2, '0')}-mini.jpg`, dica: 'folha A4' });
export const COLORIR_PAGINAS = ['acordeon', 'amplificador', 'baixo', 'baqueta', 'bastidores', 'bateria', 'breakdance', 'cajon-dupla', 'cajon-palco', 'cajon', 'case', 'colorindo', 'congas', 'ensinando', 'estudando', 'guitarra', 'meditando', 'metronomo', 'microfone', 'oculos', 'ouvindo-musica', 'pad-metronomo', 'pad-treino', 'pandeiro', 'professor', 'sax', 'selfie', 'sonhando', 'teclado-dupla', 'teclado', 'trompete', 'ukulele', 'violino', 'xilofone'].map((s, i) => cl(i + 1, s));
/** Prêmio fixo da semana de número `n` (1 = a primeira semana fechada): 1 wallpaper e 2 folhas de colorir; passa de 12 / 34 e recomeça. */
export function premioDaSemana(n) {
  const i = Math.max(1, n | 0) - 1;
  return { wallpaper: WALLPAPERS_BASE[i % WALLPAPERS_BASE.length], colorir: [COLORIR_PAGINAS[(2 * i) % COLORIR_PAGINAS.length], COLORIR_PAGINAS[(2 * i + 1) % COLORIR_PAGINAS.length]] };
}

// 14 folhas novas (nov/2026, com frases do Paul): entram no fim da lista, então as semanas já entregues não mudam.
COLORIR_PAGINAS.push(...['a-musica-acompanha', 'brincar-e-aprender', 'oi-sou-o-paul-balao', 'a-musica-desenvolve', 'crie-sem-medo', 'foco-no-ritmo', 'sobe-o-som', 'aqui-e-beaterista', 'musica-e-atitude', 'vamos-praticar', 'hora-de-pintar', 'paul-de-skate', 'escola-beaterista', 'oi-sou-o-paul'].map((s, i) => cl(35 + i, s)));
