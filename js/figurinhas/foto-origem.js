// De onde vem a foto (perfil e figurinha do Meu álbum): uma folha com 3 jeitos, sem botão separado de "tirar foto".
//   selfie = câmera da frente · câmera = câmera de trás · galeria = uma foto que já está no celular.
// O <input> é criado dentro do toque (o iPhone só abre a câmera/galeria assim) e fica no <body> até a pessoa escolher.
import { h } from '../util.js';
import { sheet } from '../ui.js';

export const ORIGENS = [
  ['selfie', 'selfie', 'câmera da frente', { capture: 'user' }],
  ['camera', 'câmera', 'câmera de trás', { capture: 'environment' }],
  ['galeria', 'galeria', 'uma foto que já está no celular', {}],
];

/** Foto escolhida -> JPEG de no máximo 1400 px (o navegador já corrige a rotação do celular). */
export async function reduzir(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('imagem')); i.src = url; });
    const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height);
    return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('blob'))), 'image/jpeg', 0.9));
  } finally { URL.revokeObjectURL(url); }
}
export const blobImg = (b) => new Promise((ok, no) => { const u = URL.createObjectURL(b), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = () => no(new Error('imagem')); i.src = u; });

let solto = null; // input da última escolha (sai do <body> quando a próxima começa)
/** Abre a folha e chama `aoEscolher(file)` quando a pessoa pega a foto. Quem cancela não recebe nada. */
export function escolherFoto(aoEscolher, { titulo = 'escolher foto' } = {}) {
  sheet(titulo, (close) => {
    const op = ([id, nome, sub, attrs]) => h('button', { type: 'button', class: 'fo-op', 'data-origem': id, onclick: () => {
      if (solto) { solto.remove(); solto = null; }
      const inp = h('input', { type: 'file', accept: 'image/*', hidden: true, 'aria-hidden': 'true', ...attrs });
      inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.remove(); if (solto === inp) solto = null; if (f) aoEscolher(f); });
      document.body.append(inp); solto = inp; inp.click(); close();
    } }, h('b', {}, nome), h('small', {}, sub));
    return h('div', { class: 'fo' }, ...ORIGENS.map(op));
  });
}
