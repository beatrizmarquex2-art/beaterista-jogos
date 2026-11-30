// Ícones ilustrados dos estilos musicais (um por estilo): traço grosso azul-marinho, cores chapadas da identidade do Beaterista Play
// (vinho, dourado, creme, azul e petróleo). Desenhados aqui em SVG (48×48), sem emoji. Cada valor é o miolo do <svg>.
const N = '#142036'; const V = '#951d34'; const O = '#f7b733'; const C = '#fff4d6'; const A = '#17365b'; const P = '#1f6f78'; const G = '#3f8f46';
const T = `fill="none" stroke="${N}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`; // só traço
const S = (fill) => `fill="${fill}" stroke="${N}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`; // preenchido com contorno


/** Violão (acústico) ou guitarra (elétrica) em pé, girados 38°. `corpo` = cor do corpo. */
const instrumentoCorda = (corpo, eletrica) => {
  const corpoSvg = eletrica
    ? `<path d="M17 26c-3 2-4 6-3 9 0 3 2 4 4 4-1 3 1 6 6 6s7-3 6-6c2 0 4-1 4-4 1-3 0-7-3-9-2-1-3-2-3-4h-8c0 2-1 3-3 4z" ${S(corpo)}/><rect x="19.500" y="30" width="9" height="2.600" rx="1" ${S(N)}/><rect x="19.500" y="35" width="9" height="2.600" rx="1" ${S(N)}/><rect x="20" y="41" width="8" height="2" rx="1" ${S(O)}/>`
    : `<path d="M18 22c-4 1-6 5-4 8-3 2-4 6-2 9 2 4 7 6 12 6s10-2 12-6c2-3 1-7-2-9 2-3 0-7-4-8-2-1-3-2-3-4h-6c0 2-1 3-3 4z" ${S(corpo)}/><circle cx="24" cy="33" r="3.800" ${S(N)}/><rect x="19" y="42" width="10" height="2.400" rx="1" ${S(C)}/>`;
  return `<g transform="rotate(38 24 24)"><rect x="22" y="9" width="4" height="15" ${S(C)}/><rect x="20.500" y="2" width="7" height="8" rx="1.500" ${S(N)}/>${corpoSvg}</g>`;
};

export const ICONES = {
  // ROCK & ALTERNATIVO
  'rock-classico': instrumentoCorda(V, true),
  'pop-punk': `<path d="m24 4 5 11 12-2-7 10 8 9-12 1-3 11-4-11-12-1 8-9-7-10 12 2z" ${S(O)}/><path d="M20 21h8l-4 8z" ${S(V)}/>`,
  'indie-rock': `<rect x="5" y="12" width="38" height="25" rx="4" ${S(C)}/><rect x="10" y="17" width="28" height="10" rx="2" ${S(A)}/><circle cx="17" cy="32" r="3" ${S(O)}/><circle cx="31" cy="32" r="3" ${S(O)}/><path d="M17 32h14" ${T}/><circle cx="17" cy="22" r="2.5" ${S(C)}/><circle cx="31" cy="22" r="2.5" ${S(C)}/>`,
  'emo': `<path d="M24 42C9 31 6 22 11 15c4-5 11-3 13 2 2-5 9-7 13-2 5 7 2 16-13 27z" ${S(V)}/><path d="m25 14-5 9 6 3-4 9" ${T} stroke="${C}"/><path d="m25 14-5 9 6 3-4 9" ${T} stroke-width="1" stroke="${N}"/>`,
  'grunge': `<rect x="6" y="6" width="36" height="36" rx="4" ${S(V)}/><path d="M6 18h36M6 30h36M18 6v36M30 6v36" stroke="${N}" stroke-width="3.2"/><rect x="18" y="18" width="12" height="12" fill="${O}" opacity=".85"/><rect x="6" y="6" width="36" height="36" rx="4" ${T}/>`,
  'nu-metal': `<circle cx="22" cy="26" r="17" ${S(N)}/><circle cx="22" cy="26" r="11" fill="none" stroke="#36496b" stroke-width="1.6"/><circle cx="22" cy="26" r="6" fill="none" stroke="#36496b" stroke-width="1.4"/><circle cx="22" cy="26" r="4.2" ${S(V)}/><path d="M42 5 33 24" ${T} stroke-width="3.4"/><circle cx="42" cy="5" r="3" ${S(O)}/><rect x="29" y="22" width="8" height="6" rx="1.500" ${S(C)} transform="rotate(-25 33 25)"/>`,
  'rock-nacional': `<path d="M24 5c10 0 17 3 17 3s-1 20-6 27c-4 6-11 9-11 9s-7-3-11-9C8 28 7 8 7 8s7-3 17-3z" ${S(G)}/><path d="m24 15 3.6 7.4 8 1.2-5.8 5.7 1.4 8L24 33.4l-7.2 3.9 1.4-8-5.8-5.7 8-1.2z" ${S(O)}/>`,
  'heavy-metal': `<path d="M11 6h26v17c0 10-7 16-13 19-6-3-13-9-13-19z" ${S(N)}/><path d="m27 9-9 15h7l-4 14 12-18h-8z" ${S(O)}/>`,
  // MÚSICA BRASILEIRA
  'mpb': instrumentoCorda(O, false),
  'sertanejo': `<path d="M4 33c3 4 9 6 20 6s17-2 20-6c-3 1-6 0-8-3-2-6-4-17-12-17S16 24 14 30c-2 3-5 4-10 3z" ${S('#b9793a')}/><path d="M15 29c4 2 14 2 18 0" ${T} stroke="${V}" stroke-width="4"/>`,
  'bossa-nova': `<circle cx="24" cy="19" r="9" ${S(O)}/><path d="M24 6v3M11 19H8M40 19h-3M15 10l-2-2M33 10l2-2" ${T}/><path d="M3 33c4-5 7-5 10 0s6 5 10 0 7-5 11 0 6 5 10 0" ${T} stroke="${P}" stroke-width="3.4"/><path d="M3 41c4-5 7-5 10 0s6 5 10 0 7-5 11 0 6 5 10 0" ${T} stroke="${A}" stroke-width="3.4"/>`,
  'baiao': `<rect x="5" y="9" width="10" height="30" rx="3" ${S(V)}/><rect x="33" y="9" width="10" height="30" rx="3" ${S(V)}/><path d="M15 11v26M19 12v24M23 12v24M27 12v24M31 11v26" ${T} stroke="${C}" stroke-width="3"/><path d="M15 11v26M33 11v26" ${T}/><circle cx="10" cy="17" r="1.6" fill="${O}"/><circle cx="10" cy="24" r="1.6" fill="${O}"/><circle cx="38" cy="17" r="1.6" fill="${O}"/>`,
  'pagode': `<circle cx="24" cy="24" r="16" ${S(C)}/><circle cx="24" cy="24" r="11" ${S('#d9b97a')}/><rect x="20" y="3" width="8" height="5" rx="1.5" ${S(O)}/><rect x="20" y="40" width="8" height="5" rx="1.5" ${S(O)}/><rect x="3" y="20" width="5" height="8" rx="1.5" ${S(O)}/><rect x="40" y="20" width="5" height="8" rx="1.5" ${S(O)}/><circle cx="24" cy="24" r="3" ${S(V)}/>`,
  // POP & URBANO
  'pop': `<path d="M24 4c1 9 4 12 14 14-10 2-13 5-14 14-1-9-4-12-14-14 10-2 13-5 14-14z" ${S(O)}/><path d="M37 29c.5 4 2 5.5 6 6-4 .5-5.5 2-6 6-.5-4-2-5.5-6-6 4-.5 5.500-2 6-6z" ${S(V)}/><path d="M10 33c.4 3 1.6 4.200 4.500 4.500-2.900.3-4.100 1.500-4.500 4.500-.4-3-1.600-4.200-4.500-4.500 2.900-.3 4.100-1.500 4.500-4.500z" ${S(A)}/>`,
  'k-pop': `<path d="M24 20 38 42" ${T} stroke-width="7"/><path d="M24 20 38 42" fill="none" stroke="${C}" stroke-width="3" stroke-linecap="round"/><circle cx="21" cy="14" r="10" ${S(V)}/><path d="M21 21c-6-4-8-7-6-10 2-2 5-1 6 1 1-2 4-3 6-1 2 3 0 6-6 10z" ${S(C)}/><path d="M21 3V1M11 6 9 4M31 6l2-2M9 14H6M36 14h3" ${T} stroke-width="2"/>`,
  'trap': `<ellipse cx="24" cy="18" rx="17" ry="5" ${S(O)}/><path d="M7 18v3c0 3 8 5 17 5s17-2 17-5v-3" ${S('#d9971a')}/><path d="M24 26v16" ${T} stroke-width="3.4"/><path d="M12 43h24" ${T} stroke-width="3.4"/><path d="M24 14v4" ${T} stroke="${V}"/>`,
  'rap': `<rect x="15" y="4" width="18" height="26" rx="9" ${S(A)}/><path d="M15 12h18M15 18h18M15 24h18" stroke="${C}" stroke-width="1.6"/><path d="M9 24c0 9 6 14 15 14s15-5 15-14" ${T}/><path d="M24 38v6M16 44h16" ${T} stroke-width="3"/>`,
  'rnb': `<path d="M24 41C11 33 8 25 12 19c3-4 9-3 12 2 3-5 9-6 12-2 4 6 1 14-12 22z" ${S(V)}/><path d="M22 31V17l8-2.500v9.500" ${T} stroke="${C}" stroke-width="2.800"/><ellipse cx="19.500" cy="31.500" rx="3.600" ry="2.800" ${S(C)}/><ellipse cx="27.500" cy="24.500" rx="3.600" ry="2.800" ${S(C)}/>`,
  'reggaeton': `<rect x="7" y="6" width="34" height="36" rx="6" ${S(N)}/><circle cx="24" cy="29" r="9.500" ${S(V)}/><circle cx="24" cy="29" r="4" ${S(O)}/><circle cx="24" cy="14" r="3.500" ${S(A)}/><circle cx="24" cy="14" r="1" fill="${C}"/>`,
  // ELETRÔNICA & ATMOSFÉRICA
  'eletronica': `<rect x="4" y="6" width="40" height="36" rx="5" ${S(N)}/><path d="M12 36V24M20 36V14M28 36V20M36 36V10" stroke-width="5" stroke-linecap="round" stroke="${O}"/><path d="M12 36V30M20 36V24M28 36V28M36 36V20" stroke-width="5" stroke-linecap="round" stroke="${V}"/>`,
  'lo-fi': `<path d="M9 18h25v13c0 7-5 12-12 12S9 38 9 31z" ${S(C)}/><path d="M34 21h4a5 5 0 0 1 0 12h-4" ${T} stroke-width="3"/><path d="M16 6c-2 3 2 4 0 7M23 5c-2 3 2 4 0 8M30 6c-2 3 2 4 0 7" ${T} stroke="${P}" stroke-width="2.4"/><path d="M12 25h19" stroke="${V}" stroke-width="3"/>`,
  // OUTROS UNIVERSOS MUSICAIS
  'reggae': `<path d="M24 6c8 4 14 10 14 18 0 7-6 12-14 18-8-6-14-11-14-18C10 16 16 10 24 6z" ${S(G)}/><path d="M24 12v30M24 22l8-6M24 30l9-7M24 22l-8-6M24 30l-9-7" ${T} stroke-width="2.2"/><path d="M6 44h36" stroke="${V}" stroke-width="3" stroke-linecap="round"/><path d="M12 44h24" stroke="${O}" stroke-width="3" stroke-linecap="round"/>`,
  'gospel': `<path d="M8 25c5-9 14-11 20-6 3-4 8-5 12-3-2 5-6 8-11 8 1 4-1 8-5 10l1-5c-6 3-13 1-17-4z" ${S(C)}/><path d="M28 19c3-3 6-4 10-3" ${T} stroke-width="2"/><circle cx="33" cy="20" r="1.4" fill="${N}"/><path d="m38 16 5-1-4 4" ${S(O)}/><path d="M13 30c-2 5-1 9 2 13" ${T}/><path d="M6 14c3-4 6-6 10-7" ${T} stroke="${O}"/>`,
  'country': `<path d="m24 4 5.500 11.500 12 .5-9.200 8 3.200 12-11.500-6.500L12.500 36l3.200-12-9.200-8 12-.5z" ${S(O)}/><circle cx="24" cy="4.500" r="2.500" ${S(C)}/><circle cx="41.500" cy="16" r="2.500" ${S(C)}/><circle cx="35" cy="36" r="2.500" ${S(C)}/><circle cx="13" cy="36" r="2.500" ${S(C)}/><circle cx="6.500" cy="16" r="2.500" ${S(C)}/>`,
  'classica': `<rect x="4" y="12" width="40" height="26" rx="3" ${S(C)}/><path d="M12 12v14M20 12v26M28 12v26M36 12v14" ${T} stroke-width="2"/><rect x="9" y="12" width="6" height="16" rx="1.500" ${S(N)}/><rect x="25" y="12" width="6" height="16" rx="1.500" ${S(N)}/><rect x="33" y="12" width="6" height="16" rx="1.500" ${S(N)}/>`,
  'blues': `<rect x="3" y="14" width="42" height="20" rx="4" ${S('#b8bec9')}/><path d="M3 24h42" ${T} stroke-width="1.600"/><g fill="${N}"><rect x="8" y="17" width="3.500" height="4" rx=".8"/><rect x="14" y="17" width="3.500" height="4" rx=".8"/><rect x="20" y="17" width="3.500" height="4" rx=".8"/><rect x="26" y="17" width="3.500" height="4" rx=".8"/><rect x="32" y="17" width="3.500" height="4" rx=".8"/><rect x="8" y="27" width="3.500" height="4" rx=".8"/><rect x="14" y="27" width="3.500" height="4" rx=".8"/><rect x="20" y="27" width="3.500" height="4" rx=".8"/><rect x="26" y="27" width="3.500" height="4" rx=".8"/><rect x="32" y="27" width="3.500" height="4" rx=".8"/></g><rect x="3" y="14" width="6" height="20" rx="2" ${S(V)}/><rect x="39" y="14" width="6" height="20" rx="2" ${S(V)}/><path d="M40 8c1-3 4-3 5-1" ${T} stroke="${A}"/>`,
  'instrumental': `<path d="M18 36V12l22-5v24" ${T} stroke-width="3"/><path d="M18 18l22-5" ${T} stroke-width="5"/><ellipse cx="13" cy="36" rx="6.500" ry="5" ${S(N)} transform="rotate(-18 13 36)"/><ellipse cx="35" cy="31" rx="6.500" ry="5" ${S(N)} transform="rotate(-18 35 31)"/><path d="M18 18l22-5" fill="none" stroke="${O}" stroke-width="2" stroke-linecap="round"/>`,
  // estilo escrito pela própria pessoa
  'outro': `<path d="m24 4 5.500 12.500 13.500 1.200-10.300 9 3.300 13.300L24 32.600 12 40l3.300-13.300L5 17.700l13.500-1.200z" ${S(C)}/><path d="M24 15v14M17 22h14" ${T} stroke="${V}" stroke-width="3.400"/>`,
};

/** <svg> pronto (string) do ícone de um estilo. `px` = lado em pixels. */
export const svgIcone = (id, px = 40) => `<svg viewBox="0 0 48 48" width="${px}" height="${px}" role="img" aria-hidden="true" focusable="false">${ICONES[id] || ICONES.outro}</svg>`;
