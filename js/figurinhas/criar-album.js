// Criar figurinha DENTRO do Meu álbum (e não mais no Perfil): foto (selfie, câmera ou galeria), o momento, a legenda e a data.
// A legenda e a data ficam só no álbum (embaixo do espaço e na folha da figurinha), a cartinha em si continua igual: foto no modelo, com o nome.
// A foto fica só neste aparelho. Quem guarda é quem chama (`guardar(entry, { legenda, data })`), pra não depender do minhas.js.
import { h } from '../util.js';
import { sheet, toast } from '../ui.js';
import { criador } from './criador.js';
import { escolherFoto, reduzir, blobImg } from './foto-origem.js';
import { validarTexto } from '../palavras-bloqueadas.js';

export const MOMENTOS = ['baqueta quebrada', 'tocando em dupla', 'minha apresentação', 'estudo em casa', 'primeira aula', 'aula em grupo'];
const dois = (n) => String(n).padStart(2, '0');
export const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`; };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
/** '2026-11-30' -> '30 nov' (e com o ano se não for o ano de hoje). Vazio se a data não existe. */
export function dataCurta(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || '')); if (!m) return '';
  const d = `${Number(m[3])} ${MESES[Number(m[2]) - 1] || ''}`; return Number(m[1]) === new Date().getFullYear() ? d : `${d} ${m[1]}`;
}
/** Legenda e data juntas, do jeito que aparece embaixo do espaço: "baqueta quebrada! · 30 nov". */
export const legendaCompleta = (it) => [it && it.legenda, dataCurta(it && it.data)].filter(Boolean).join(' · ') || (it && it.nome) || '';

export function abrirCriador({ nome = '', guardar, aoGuardou = () => {} }) {
  sheet('criar figurinha', (close) => {
    const cfg = { modelo: 'M1', zoom: 1, ox: 0, oy: 0 }; let legenda = '', data = hojeISO(), nomeCarta = String(nome || '').slice(0, 20);
    const texto = (valor, antigo, aplicar, id) => { const vt = validarTexto(valor); if (!vt.ok) { toast(vt.msg, { ms: 5000, id }); return antigo; } aplicar(valor); return valor; };
    const inLeg = h('input', { class: 'field', type: 'text', maxlength: 32, autocomplete: 'off', placeholder: 'ex.: baqueta quebrada!', 'aria-label': 'legenda', oninput: (ev) => { ev.target.value = texto(ev.target.value, legenda, (v) => { legenda = v; }, 'legenda-linguagem'); pintaChips(); } });
    const inData = h('input', { class: 'field', type: 'date', value: data, max: hojeISO(), 'aria-label': 'data', onchange: (ev) => { data = ev.target.value || hojeISO(); } });
    const inNome = h('input', { class: 'field', type: 'text', maxlength: 20, autocomplete: 'off', placeholder: 'seu nome', value: nomeCarta, 'aria-label': 'nome na cartinha', oninput: (ev) => { ev.target.value = texto(ev.target.value, nomeCarta, (v) => { nomeCarta = v; }, 'nome-linguagem'); cri.refresh(); } });
    const chips = h('div', { class: 'ca-chips', role: 'group', 'aria-label': 'que momento foi esse?' }, ...MOMENTOS.map((m) => h('button', { type: 'button', class: 'chip-btn', 'data-momento': m, 'aria-pressed': 'false', onclick: () => { legenda = m; inLeg.value = m; pintaChips(); } }, m)));
    const pintaChips = () => chips.querySelectorAll('button').forEach((b) => { const on = b.dataset.momento === legenda; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    const cri = criador({ cfg, salvar: () => {}, nome: () => nomeCarta, titulo: 'a figurinha', semShare: true, rotuloGuardar: 'criar e guardar',
      aoGuardar: async (e) => {
        try { const item = await guardar(e, { legenda: legenda.trim(), data }); toast('figurinha criada! agora é só escolher onde colar'); close(); aoGuardou(item); return true; }
        catch (err) { toast(err.message === 'cheia' ? 'a coleção está cheia (40). apague alguma.' : err.message === 'repetida' ? 'essa figurinha já existe. mude a foto, o modelo ou o nome pra criar outra.' : err.message === 'limite2' ? 'só dá pra ter 2 figurinhas da mesma foto no mesmo modelo. troque a foto ou o modelo.' : 'não consegui guardar agora.'); return err.message === 'repetida' || err.message === 'limite2'; }
      } });
    const foto = h('button', { type: 'button', class: 'btn primary wide ca-foto', 'data-acao': 'escolher-foto', onclick: () => escolherFoto(async (f) => { try { const b = await reduzir(f); cri.setFoto(await blobImg(b)); foto.textContent = 'trocar a foto'; } catch { toast('não consegui abrir essa foto, tente outra'); } }) }, 'escolher foto');
    cri.setFoto(null);
    const box = h('div', { class: 'ca' },
      h('p', { class: 'ca-t' }, '1 · foto'), foto,
      h('p', { class: 'ca-t' }, '2 · que momento foi esse?'), chips, h('label', { class: 'muted ca-l' }, 'legenda (aparece no álbum)', inLeg), h('label', { class: 'muted ca-l' }, 'data', inData),
      h('p', { class: 'ca-t' }, '3 · a cartinha'), h('label', { class: 'muted ca-l' }, 'nome na cartinha', inNome), cri.el,
      h('p', { class: 'muted ca-priv' }, 'a foto fica só neste celular. a legenda e a data aparecem só no seu álbum.'));
    box.cleanup = () => cri.cleanup();
    return box;
  });
}
