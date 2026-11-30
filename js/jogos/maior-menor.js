// Maior ou menor? Mundo com 2 níveis de 12 fases. O Paul toca (acorde, arpejo ou pedaço de escala) e a pessoa diz se é maior ou menor (o que muda é a terça).
import { jogaQuiz } from './ouvido-quiz.js';
import { montaMundo } from './ouvido-mundo.js';
import { toca } from './ouvido-ui.js';
import { rodadaMaiorMenor, toqueDe } from './ouvido-logic.js';

const def = {
  id: 'maior-menor', gera: (f) => rodadaMaiorMenor(f), pergunta: (r) => (r.forma.startsWith('escala5') ? 'essa escala é…' : 'esse acorde é…'),
  ouvir: (r) => toca(r.midis, toqueDe(r.forma)), opcoes: () => [['maior', 'MAIOR'], ['menor', 'MENOR']], certa: (r) => r.tipo,
  explica: (r) => `era ${r.nome} ${r.tipo}: o que decide é a terça (${r.tipo === 'maior' ? 'maior, 4 semitons acima da tônica' : 'menor, 3 semitons acima da tônica'}). muita gente sente o maior mais aberto e o menor mais fechado, mas isso é só uma associação.`,
};
export const mundo = { id: 'maior-menor', nome: 'Pôr do Sol Maior e Menor', sub: 'maior ou menor? ouça a terça', tema: 'porsol', regioes: [['praia', 'Praia da terça', 'maior ou menor?'], ['farol', 'Farol dos tons', 'o ouvido afina']], jogar: (host, f, fim, ops) => jogaQuiz(host, def, f, fim, ops) };
export const mount = (host) => montaMundo(host, mundo);
