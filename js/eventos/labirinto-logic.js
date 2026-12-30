// Labirinto: gerado por busca em profundidade com semente, sempre tem caminho. Puro, pra testar.
export const N = 9;
export const DIRS = { c: [-1, 0, 1, 4], d: [0, 1, 2, 8], b: [1, 0, 4, 1], e: [0, -1, 8, 2] }; // [dr, dc, bit, bit oposto]
export function gerar(semente = 7, n = N) {
  let s = semente >>> 0 || 1;
  const sorteia = (k) => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % k; };
  const g = Array.from({ length: n }, () => Array(n).fill(0)); const vis = new Set(['0,0']); const pilha = [[0, 0]];
  while (pilha.length) {
    const [r, c] = pilha.at(-1);
    const viz = Object.values(DIRS).map(([dr, dc, bit, op]) => [r + dr, c + dc, bit, op]).filter(([y, x]) => y >= 0 && x >= 0 && y < n && x < n && !vis.has(`${y},${x}`));
    if (!viz.length) { pilha.pop(); continue; }
    const [y, x, bit, op] = viz[sorteia(viz.length)]; g[r][c] |= bit; g[y][x] |= op; vis.add(`${y},${x}`); pilha.push([y, x]);
  }
  return g;
}
/** Anda numa direção; para na parede (fica onde está). */
export function anda(g, [r, c], d) { const [dr, dc, bit] = DIRS[d]; return g[r][c] & bit ? [r + dr, c + dc] : [r, c]; }
/** Vai no rumo do dedo, casa por casa, até o alvo ou a primeira parede. */
export function rumo(g, pos, alvo) {
  const casas = []; let p = pos;
  for (let i = 0; i < 40; i++) {
    const dr = alvo[0] - p[0], dc = alvo[1] - p[1]; if (!dr && !dc) break;
    const vert = dr > 0 ? 'b' : 'c', horiz = dc > 0 ? 'd' : 'e';
    const ordem = Math.abs(dr) > Math.abs(dc) ? [dr && vert, dc && horiz] : [dc && horiz, dr && vert];
    const prox = ordem.filter(Boolean).map((d) => anda(g, p, d)).find(([y, x]) => y !== p[0] || x !== p[1]);
    if (!prox) break; p = prox; casas.push(p);
  }
  return casas;
}
