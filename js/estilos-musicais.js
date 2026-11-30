// Estilos musicais oficiais do Beaterista Play ("minha identidade musical"): grupos, nomes, e o que cada estilo sugere (artistas, curiosidade, o que estudar, jogos e desafio).
// A pessoa escolhe até 3 favoritos (ou escreve um estilo dela, moderado). Isso só PERSONALIZA sugestões: nenhum estilo ou artista fica bloqueado por causa da escolha.
// Texto das sugestões: linguagem simples, sem palavrões, sem gíria passageira e sem artistas de letra pesada (a maioria dos alunos é criança e adolescente).
import { bloqueada } from './palavras-bloqueadas.js';
/** Texto livre: letras, números, espaço e & ' + . - (no máximo `max`); palavra que não pode (palavras-bloqueadas.js) fica de fora. Mesma regra do "sobre mim" do passe. */
const limpaLivre = (v, max) => { const t = String(v || '').replace(/[^\p{L}\p{N} &'+.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max); return t && !bloqueada(v) && !bloqueada(t) ? t : ''; };

export const MAX_ESTILOS = 3;
export const MAX_CUSTOM = 24;

/** Grupos e estilos (ordem oficial). `id` é o que fica guardado. */
export const GRUPOS = [
  ['Rock & alternativo', [['rock-classico', 'Rock clássico'], ['pop-punk', 'Pop punk'], ['indie-rock', 'Indie rock'], ['emo', 'Emo'], ['grunge', 'Grunge'], ['nu-metal', 'Nu metal'], ['rock-nacional', 'Rock nacional'], ['heavy-metal', 'Heavy metal']]],
  ['Música brasileira', [['mpb', 'MPB'], ['sertanejo', 'Sertanejo'], ['bossa-nova', 'Bossa nova'], ['baiao', 'Baião'], ['pagode', 'Pagode']]],
  ['Pop & urbano', [['pop', 'Pop'], ['k-pop', 'K-pop'], ['trap', 'Trap'], ['rap', 'Rap'], ['rnb', 'R&B'], ['reggaeton', 'Reggaeton']]],
  ['Eletrônica & atmosférica', [['eletronica', 'Música eletrônica'], ['lo-fi', 'Lo-fi']]],
  ['Outros universos musicais', [['reggae', 'Reggae'], ['gospel', 'Gospel'], ['country', 'Country'], ['classica', 'Música clássica'], ['blues', 'Blues'], ['instrumental', 'Instrumental']]],
];
export const ESTILOS = GRUPOS.flatMap(([, l]) => l.map(([id, nome]) => ({ id, nome })));
const POR_ID = new Map(ESTILOS.map((e) => [e.id, e]));
export const ehOficial = (id) => POR_ID.has(id);

/* ---------- um item guardado é o id oficial ("rock-classico") ou "x:texto do aluno" ---------- */
const CUSTOM = 'x:';
/** Confere o que a pessoa escreveu em "meu estilo": { item, erro } (item = "x:texto" limpo e moderado). */
export function checarCustom(raw) {
  const texto = limpaLivre(raw, MAX_CUSTOM);
  const cru = String(raw || '').trim();
  if (!cru) return { item: '', erro: 'escreva o nome do estilo antes.' };
  if (!texto) return { item: '', erro: 'essa palavra não pode aqui. tente outro nome!' };
  const igual = ESTILOS.find((e) => e.nome.toLowerCase() === texto.toLowerCase()); // já é um dos oficiais: usa o oficial
  return { item: igual ? igual.id : `${CUSTOM}${texto}`, erro: '' };
}
/** O item serve? Oficial sempre; "x:texto" só se passar na moderação. Nunca confia no que vem de fora (nuvem, sala). */
export function valido(item) {
  const v = String(item || '');
  if (POR_ID.has(v)) return v;
  if (v.startsWith(CUSTOM)) { const t = limpaLivre(v.slice(CUSTOM.length), MAX_CUSTOM); return t ? `${CUSTOM}${t}` : ''; }
  return '';
}
/** Lista limpa: só itens válidos, sem repetir, no máximo 3. */
export function limpaLista(lista) {
  const out = []; for (const x of Array.isArray(lista) ? lista : []) { const v = valido(x); if (v && !out.includes(v)) out.push(v); if (out.length >= MAX_ESTILOS) break; } return out;
}
export const rotulo = (item) => { const v = valido(item); return POR_ID.has(v) ? POR_ID.get(v).nome : v.startsWith(CUSTOM) ? v.slice(CUSTOM.length) : ''; };
export const iconeDe = (item) => (POR_ID.has(valido(item)) ? valido(item) : 'outro');
/** Os rótulos de uma lista (pra mostrar em cartões). */
export const rotulos = (lista) => limpaLista(lista).map(rotulo);
/** De um rótulo ("Pop punk") ou texto de volta pro item guardado (usado pra ler o que veio da sala, que manda os nomes). */
export function itemDeRotulo(texto) { const t = String(texto || '').trim(); const e = ESTILOS.find((x) => x.nome.toLowerCase() === t.toLowerCase()); return e ? e.id : valido(`${CUSTOM}${t}`); }

/* ---------- sugestões que mudam conforme os favoritos ---------- */
// artistas: nomes conhecidos e de conteúdo livre pra todas as idades quando possível; trap, rap e reggaeton ficam sem nomes de artistas (de propósito: o conteúdo varia muito) e sugerem o que ouvir NO som.
// estudar: o que treinar no instrumento; jogos: rotas do app; desafio: uma meta pequena.
const SUG = {
  'rock-classico': { artistas: ['Queen', 'Led Zeppelin', 'The Beatles'], curiosidade: 'No rock clássico a caixa da bateria costuma marcar o 2 e o 4 do compasso.', estudar: 'levada de rock em 4 tempos na bateria', jogos: ['ritmo/drum'], desafio: 'toque a levada de rock por 1 minuto sem acelerar.' },
  'pop-punk': { artistas: ['Blink-182', 'Paramore', 'Green Day'], curiosidade: 'O pop punk usa andamento rápido e os acordes de força (power chords), que têm só duas notas.', estudar: 'colcheias rápidas no chimbal, em 160 BPM', jogos: ['ritmo/drum'], desafio: 'faça 8 compassos de colcheias no chimbal em 140 BPM.' },
  'indie-rock': { artistas: ['Arctic Monkeys', 'The Strokes', 'Los Hermanos'], curiosidade: 'Indie vem de "independente": o estilo nasceu de bandas que gravavam em selos pequenos.', estudar: 'acordes abertos no violão com batida simples', jogos: ['toca'], desafio: 'toque 4 acordes seguidos sem parar a batida.' },
  'emo': { artistas: ['My Chemical Romance', 'Paramore', 'Fresno'], curiosidade: 'O emo nasceu do hardcore, nos Estados Unidos dos anos 1980.', estudar: 'acordes com troca de dinâmica: fraco e forte', jogos: ['ritmo/drum'], desafio: 'toque uma frase começando bem fraquinho e terminando forte.' },
  'grunge': { artistas: ['Nirvana', 'Pearl Jam', 'Soundgarden'], curiosidade: 'O grunge surgiu em Seattle, no fim dos anos 1980.', estudar: 'acordes de força com som pesado e ritmo marcado', jogos: ['ritmo/drum'], desafio: 'toque a mesma levada 3 vezes mudando só a força.' },
  'nu-metal': { artistas: ['Linkin Park', 'Korn', 'Evanescence'], curiosidade: 'O nu metal mistura metal com rap e com elementos de música eletrônica, como a mesa de DJ.', estudar: 'levada pesada com bumbo marcando o tempo', jogos: ['ritmo/drum'], desafio: 'toque 8 compassos com o bumbo em todos os tempos.' },
  'rock-nacional': { artistas: ['Legião Urbana', 'Titãs', 'Paralamas do Sucesso'], curiosidade: 'O rock brasileiro dos anos 1980 teve bandas que marcaram uma geração, como Legião Urbana, Titãs e Paralamas.', estudar: 'levada de rock com virada no fim da frase', jogos: ['ritmo/drum'], desafio: 'toque uma levada e termine com uma virada curta.' },
  'heavy-metal': { artistas: ['Iron Maiden', 'Black Sabbath', 'Metallica'], curiosidade: 'O Black Sabbath é apontado como um dos pioneiros do heavy metal.', estudar: 'bumbo duplo em semicolcheias, devagar', jogos: ['ritmo/drum'], desafio: 'toque 4 compassos de semicolcheias em 80 BPM, sem acelerar.' },
  'mpb': { artistas: ['Elis Regina', 'Caetano Veloso', 'Gilberto Gil'], curiosidade: 'A MPB reúne vários ritmos brasileiros e valoriza a letra e os acordes bem trabalhados.', estudar: 'acordes de sétima no violão ou no teclado', jogos: ['toca'], desafio: 'toque 4 acordes seguidos ouvindo a troca de cada um.' },
  'sertanejo': { artistas: ['Chitãozinho & Xororó', 'Zezé Di Camargo & Luciano', 'Marília Mendonça'], curiosidade: 'A viola caipira tem 10 cordas, organizadas em 5 pares.', estudar: 'acordes de dó, sol e lá menor com batida constante', jogos: ['toca'], desafio: 'toque dó, sol e lá menor sem errar a troca.' },
  'bossa-nova': { artistas: ['João Gilberto', 'Tom Jobim', 'Vinicius de Moraes'], curiosidade: 'A bossa nova nasceu no Rio de Janeiro nos anos 1950, e a batida de violão de João Gilberto virou sua marca.', estudar: 'batida suave no violão, com poucas notas', jogos: ['toca'], desafio: 'toque uma música bem baixinho, só com o dedo.' },
  'baiao': { artistas: ['Luiz Gonzaga', 'Dominguinhos', 'Sivuca'], curiosidade: 'Luiz Gonzaga é chamado de Rei do Baião. O ritmo costuma levar sanfona, zabumba e triângulo.', estudar: 'o ritmo do baião: tempo 1 forte, depois a síncope', jogos: ['jogos/figurix'], desafio: 'conte em voz alta "um e dois e" enquanto bate o ritmo.' },
  'pagode': { artistas: ['Zeca Pagodinho', 'Grupo Revelação', 'Beth Carvalho'], curiosidade: 'O pagode usa cavaquinho, pandeiro e tantã, e o clima é de roda de samba.', estudar: 'semicolcheias no pandeiro, em andamento médio', jogos: ['jogos/rudimentos'], desafio: 'faça 8 compassos de semicolcheias alternando as mãos.' },
  'pop': { artistas: ['Michael Jackson', 'Ed Sheeran', 'Taylor Swift'], curiosidade: 'Pop vem de "popular": são músicas feitas para a gente cantar junto.', estudar: 'ritmo em 4 tempos com refrão que se repete', jogos: ['jogos/toca'], desafio: 'toque o ritmo do refrão da sua música e repita 4 vezes.' },
  'k-pop': { artistas: ['BTS', 'BLACKPINK', 'TWICE'], curiosidade: 'K-pop vem de "Korean pop", da Coreia do Sul: os grupos juntam canto, dança e muito ensaio.', estudar: 'sincronizar a batida com o passo de uma coreografia', jogos: ['jogos/toca'], desafio: 'bata o pulso da música com o pé enquanto toca.' },
  'trap': { artistas: [], curiosidade: 'O trap usa o chimbal em notas bem rápidas e graves de 808, nome de uma bateria eletrônica clássica.', estudar: 'chimbal em semicolcheias com bumbo espaçado', jogos: ['ritmo/drum'], desafio: 'toque 4 compassos de semicolcheias no chimbal em 70 BPM.' },
  'rap': { artistas: [], curiosidade: 'O hip hop tem quatro elementos: o MC, o DJ, o breaking (dança) e o grafite.', estudar: 'ritmo marcado com pausas e entrada bem no tempo', jogos: ['jogos/toca'], desafio: 'fale uma frase em ritmo, batendo o pulso ao mesmo tempo.' },
  'rnb': { artistas: ['Alicia Keys', 'Stevie Wonder', 'Whitney Houston'], curiosidade: 'R&B vem de "rhythm and blues": ritmo e melodia cantada com muito sentimento.', estudar: 'ritmo suave com notas fantasma na caixa', jogos: ['ritmo/drum'], desafio: 'toque a levada bem leve, quase sem som, por 8 compassos.' },
  'reggaeton': { artistas: [], curiosidade: 'O reggaeton é conhecido pelo ritmo "dembow", com bumbo marcando os quatro tempos.', estudar: 'bumbo nos 4 tempos e caixa no contratempo', jogos: ['ritmo/drum'], desafio: 'toque o bumbo nos 4 tempos por 8 compassos.' },
  'eletronica': { artistas: ['Daft Punk', 'Calvin Harris', 'Alok'], curiosidade: 'Na música eletrônica a pulsação costuma ser de quatro por quatro, com o bumbo em todos os tempos.', estudar: 'bumbo em todos os tempos com chimbal no contratempo', jogos: ['ritmo/drum'], desafio: 'toque bumbo nos 4 tempos e chimbal no "e" por 8 compassos.' },
  'lo-fi': { artistas: ['Nujabes', 'Jinsang', 'Tomppabeats'], curiosidade: 'Lo-fi vem de "low fidelity": o som imperfeito é de propósito, e funciona bem para estudar.', estudar: 'melodia lenta e relaxada no teclado', jogos: ['jogos/toca'], desafio: 'toque uma melodia de 4 notas bem devagar.' },
  'reggae': { artistas: ['Bob Marley', 'Jimmy Cliff', 'Cidade Negra'], curiosidade: 'O reggae nasceu na Jamaica e marca o contratempo, o "e" do tempo, no violão e na guitarra.', estudar: 'batida no contratempo (o "e" de cada tempo)', jogos: ['jogos/toca'], desafio: 'conte "1 e 2 e 3 e 4 e" e toque só nos "e".' },
  'gospel': { artistas: ['Kirk Franklin', 'Aline Barros', 'Fernandinho'], curiosidade: 'Gospel vem de "good news", que quer dizer boa notícia.', estudar: 'acordes com notas bem sustentadas no teclado', jogos: ['jogos/toca'], desafio: 'segure cada acorde durante quatro tempos antes de trocar.' },
  'country': { artistas: ['Johnny Cash', 'Dolly Parton', 'Shania Twain'], curiosidade: 'O country nasceu no sul dos Estados Unidos, e o violão, o banjo e o violino são comuns.', estudar: 'baixo e acorde alternados no violão', jogos: ['jogos/toca'], desafio: 'alterne a nota grave e o acorde por 8 compassos.' },
  'classica': { artistas: ['Mozart', 'Beethoven', 'Tchaikovsky'], curiosidade: 'A orquestra tem quatro famílias de instrumentos: cordas, madeiras, metais e percussão.', estudar: 'ler uma melodia curta na partitura', jogos: ['paulta'], desafio: 'leia 4 compassos da partitura e toque devagar.' },
  'blues': { artistas: ['B.B. King', 'Muddy Waters', 'Etta James'], curiosidade: 'O blues clássico tem 12 compassos e usa só três acordes.', estudar: 'blues de 12 compassos na bateria ou no teclado', jogos: ['ritmo/drum'], desafio: 'conte os 12 compassos do blues sem perder o fio.' },
  'instrumental': { artistas: ['Antônio Carlos Jobim', 'Hermeto Pascoal', 'Yo-Yo Ma'], curiosidade: 'Na música instrumental não tem letra: o instrumento "canta" a melodia.', estudar: 'melodia bem cantada no teclado, com frases e respiros', jogos: ['jogos/toca'], desafio: 'toque uma melodia como se estivesse cantando, com respiro entre as frases.' },
};
const SUG_PADRAO = { artistas: [], curiosidade: 'Todo estilo tem a sua história. Pergunte para a sua professora ou professor de onde ele vem!', estudar: 'o ritmo da sua música favorita, devagar', jogos: ['jogos/toca'], desafio: 'toque o pulso da sua música favorita por 1 minuto.' };
export const sugestaoDe = (item) => SUG[valido(item)] || SUG_PADRAO;
export const NOME_JOGO = { 'ritmo/drum': 'Hero Drum', 'toca': 'Toca Aqui', 'jogos/toca': 'Toca Aqui', 'jogos/figurix': 'Figurix', 'jogos/rudimentos': 'Rudimentix', 'paulta': 'pauLta' };
export const ROTA_JOGO = { 'ritmo/drum': '#/ritmo/drum', 'toca': '#/jogos/toca', 'jogos/toca': '#/jogos/toca', 'jogos/figurix': '#/jogos/figurix', 'jogos/rudimentos': '#/jogos/rudimentos', 'paulta': '#/paulta' };

/** Sugestões juntando os favoritos (nada é bloqueado: é só uma ajuda pra escolher). `rnd` serve pra testar (escolhe 1 curiosidade). */
export function sugestoes(lista, rnd = Math.random) {
  const itens = limpaLista(lista); if (!itens.length) return null;
  const sug = itens.map(sugestaoDe); const unico = (a) => [...new Set(a)];
  const curios = sug.map((s) => s.curiosidade);
  return {
    artistas: unico(sug.flatMap((s) => s.artistas)).slice(0, 6),
    curiosidade: curios[Math.floor(rnd() * curios.length)],
    estudar: unico(sug.map((s) => s.estudar)),
    jogos: unico(sug.flatMap((s) => s.jogos)).map((j) => ({ rota: ROTA_JOGO[j], nome: NOME_JOGO[j] })).filter((j) => j.rota),
    desafio: sug[Math.floor(rnd() * sug.length)].desafio,
  };
}
