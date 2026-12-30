// Molduras do perfil: enfeites que a pessoa ganha nos jogos e que aparecem em volta da foto (topo do app e aba Perfil).
// Cada moldura tem o seu jeito de ganhar. Ficam guardadas junto do progresso do jogo (vão pra nuvem com ele); qual usar fica neste aparelho.
import { getGame, setGame } from './jogos/base.js';
/** Molduras de dias seguidos (artes da Bea, 30/dez/2026). Da maior pra menor: sem escolha, aparece a melhor que a pessoa tem. */
export const DE_SEQUENCIA = [[90, '3 meses'], [60, '60 dias'], [45, '45 dias'], [30, '1 mês'], [15, '15 dias'], [7, '7 dias']].map(([dias, nome]) => ({ id: `seq${dias}`, dias, nome, img: `assets/area/moldura-${dias}dias.webp`, como: `entre ${dias} dias seguidos no Play` }));
export const MOLDURAS = [
  { id: 'anonovo', nome: 'Virada 2027', img: 'assets/aluno/molduras/anonovo.webp', como: 'vença os 6 jogos do evento de Ano Novo' },
  { id: 'natal', nome: 'Natal', img: 'assets/aluno/molduras/natal.webp', como: 'complete o evento de Natal' },
  { id: 'ferias', nome: 'Férias', img: 'assets/aluno/molduras/ferias.webp', como: 'evento de férias (em breve)' },
  { id: 'volta', nome: 'Volta às aulas', img: 'assets/aluno/molduras/volta.webp', como: 'evento de volta às aulas (em breve)' },
  ...DE_SEQUENCIA,
  { id: 'lab', nome: 'Estúdio do Paul', img: 'assets/aluno/molduras/lab.webp', como: 'abra a porta bônus (a SAÍDA) do mapa Estúdio do Paul, na Fuga do Estúdio' },
  { id: 'amizade', nome: 'Music Friends', img: 'assets/area/moldura-amizade.webp', como: 'indique um amigo que compre o passe (Stars › resgate)' },
];
/** Molduras do pódio: valem só na semana em que a pessoa subiu (o servidor diz qual). */
export const DA_SEMANA = ['ouro', 'prata', 'bronze'].map((id, i) => ({ id, nome: `${i + 1}º da semana`, img: `assets/ranking/moldura-${id}.webp` }));
export const info = (id) => [...MOLDURAS, ...DA_SEMANA].find((m) => m.id === id);
const KEY = 'beaterista-moldura'; const KEY_SEM = 'beaterista-moldura-semana';
export const PODIO_DE = Date.parse('2027-01-01T00:00:00-03:00'); // o top 1, 2 e 3 só liga no dia 1
const daSemana = () => { if (Date.now() < PODIO_DE) return ''; try { const v = localStorage.getItem(KEY_SEM); return DA_SEMANA.some((m) => m.id === v) ? v : ''; } catch { return ''; } };
export function definirSemana(id) { if ((id || '') === daSemana()) return; try { localStorage.setItem(KEY_SEM, id || ''); } catch { return; } avisa(); }
let enviada = null; // a turma vê no ranking: manda pro servidor só quando muda
const contar = () => { const a = escolhida(); if (a === enviada) return; enviada = a; import('./ranking.js').then((RK) => RK.salvarMoldura(a)).then((ok) => { if (!ok) enviada = null; }).catch(() => { enviada = null; }); };
const avisa = () => { contar(); try { window.dispatchEvent(new CustomEvent('moldura-mudou')); } catch { /* sem janela */ } };
/** Entrega as molduras que a sequência já alcançou. */
export const conferirSequencia = (n) => DE_SEQUENCIA.filter((m) => n >= m.dias && dar(m.id)).map((m) => m.nome);
export const tem = (id) => !!((getGame('fuga').molduras || {})[id]);
export const dar = (id) => { if (tem(id)) return false; setGame('fuga', { molduras: { ...(getGame('fuga').molduras || {}), [id]: true } }); avisa(); return true; };
const lerEscolha = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
/** Qual moldura aparece agora: a que a pessoa escolheu (se ainda tem), "nenhuma" se desligou, senão a 1ª que ganhou. */
export const escolhida = () => { const e = lerEscolha(); if (e === 'nenhuma') return ''; if (e && tem(e)) return e; const m = MOLDURAS.find((x) => tem(x.id)); return m ? m.id : ''; };
/** A do pódio da semana passa na frente da escolhida. */
export const ativa = () => daSemana() || escolhida();
export const escolher = (id) => { try { localStorage.setItem(KEY, id || 'nenhuma'); } catch { /* sem armazenamento */ } avisa(); };
export const srcDe = (id) => (info(id) || {}).img || '';
/** Faz o elemento <img> de moldura acompanhar a escolha (liga e desliga sozinho). Devolve a função que para de ouvir. */
export function ligarImg(img) {
  const p = () => { const a = ativa(); img.hidden = !a; if (a) img.src = srcDe(a); };
  p(); contar(); window.addEventListener('moldura-mudou', p); return () => window.removeEventListener('moldura-mudou', p);
}
