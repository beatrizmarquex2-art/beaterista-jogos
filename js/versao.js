// Versão do app: a que está guardada neste aparelho x a que está no site agora (lida do sw.js, sempre da rede).
const NUM = (s) => { const m = /beaterista-v(\d+)/.exec(String(s || '')); return m ? Number(m[1]) : 0; };
export async function versaoGuardada() {
  try { const ks = await caches.keys(); return ks.map(NUM).sort((a, b) => a - b).pop() || 0; } catch { return 0; }
}
export async function versaoDoSite() {
  try { const r = await fetch(`sw.js?chk=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) return 0; return NUM((await r.text()).slice(0, 400)); } catch { return 0; } // sem internet: não sabe
}
/** { guardada, site, velha } — velha = o site tem número maior que o deste aparelho. */
export async function statusVersao() {
  const [guardada, site] = await Promise.all([versaoGuardada(), versaoDoSite()]);
  return { guardada, site, velha: !!(guardada && site && site > guardada) };
}
