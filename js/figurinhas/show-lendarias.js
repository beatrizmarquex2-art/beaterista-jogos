// Figurinhas LENDÁRIAS EXCLUSIVAS do Show Beaterista (tema filmes, 2026): 4 cartões que TODO aluno com código ganha, de graça, a partir das 19h30 de 7/dez/2026 (horário de Brasília).
// Ficam na aba Lendárias, numa seção própria (S01–S04), separada das 6 da Lojinha (L01–L06): o combo da Lojinha continua liberando só as L01–L06.
// Não grava nada no banco nem no progresso: "ter" é derivado do relógio + ter código de aluno. Puro (sem DOM) pra testar.
export const LIBERA_EM = Date.parse('2026-12-07T19:30:00-03:00');
export const SHOW_LENDARIAS = [
  { codigo: 'S01', nome: 'Alice no País das Maravilhas', img: 'assets/figurinhas/lendarias/S01.webp' },
  { codigo: 'S02', nome: 'Toy Story', img: 'assets/figurinhas/lendarias/S02-v2.webp' },
  { codigo: 'S03', nome: 'Star Wars', img: 'assets/figurinhas/lendarias/S03.webp' },
  { codigo: 'S04', nome: 'Homem de Ferro', img: 'assets/figurinhas/lendarias/S04.webp' },
];
export const VISTO_KEY = 'bt-show-lend-visto-2026';
export const liberado = (agora = Date.now()) => Number(agora) >= LIBERA_EM;
/** Tem a figurinha do Show: já passou das 19h30 E a pessoa tem código de aluno (quem só experimenta vê trancada). */
export const temShow = (comCodigo, agora = Date.now()) => !!comCodigo && liberado(agora);
/** Mostra o aviso ao entrar? Só com código, depois das 19h30 e uma única vez por aparelho. */
export const deveAvisar = (comCodigo, visto, agora = Date.now()) => !!comCodigo && !visto && liberado(agora);
/** Milissegundos até liberar (0 se já liberou). */
export const faltaMs = (agora = Date.now()) => Math.max(0, LIBERA_EM - Number(agora));
/** O baú do Show: o aluno precisa ABRIR (uma vez por aparelho) pra ver as 4 figurinhas. Guardado só no aparelho; a posse em si não depende disso. */
export const aberto = () => { try { return typeof localStorage !== 'undefined' && localStorage.getItem(VISTO_KEY) === '1'; } catch { return false; } };
export const marcarAberto = () => { try { localStorage.setItem(VISTO_KEY, '1'); } catch { /* sem armazenamento */ } };
