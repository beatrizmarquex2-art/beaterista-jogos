// Caça-palavras do Ano Novo (arte da Bea). Puro, sem DOM, pra testar.
export const GRADE = ['PFERIASW', 'RFPCLPRP', 'OOHALVII', 'JGOUZITN', 'EOJGZTMB', 'TSWHUNOS', 'OMUSICAX', 'HANONOVO'];
export const PALAVRAS = [['FERIAS', 'férias'], ['MUSICA', 'música'], ['RITMO', 'ritmo'], ['ANONOVO', 'ano novo'], ['PROJETO', 'projeto']];
/** Casas entre duas pontas, em linha reta (deitada, em pé ou diagonal). Fora disso, só a primeira. */
export function linha([r0, c0], [r1, c1]) {
  const dr = r1 - r0, dc = c1 - c0, n = Math.max(Math.abs(dr), Math.abs(dc));
  if (dr && dc && Math.abs(dr) !== Math.abs(dc)) return [[r0, c0]];
  return Array.from({ length: n + 1 }, (_, i) => [r0 + Math.sign(dr) * i, c0 + Math.sign(dc) * i]);
}
/** A seleção forma alguma palavra (nos dois sentidos)? Devolve a chave ou null. */
export function achou(casas) {
  const t = casas.map(([r, c]) => GRADE[r][c]).join(''); const v = [...t].reverse().join('');
  const p = PALAVRAS.find(([k]) => k === t || k === v); return p ? p[0] : null;
}
