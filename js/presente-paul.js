// Presente do Paul (área dos alunos, pra quem ainda NÃO tem código): a pessoa deixa nome + e-mail ou WhatsApp, instrumento e faixa de idade,
// e escolhe UM presente entre wallpapers, planners ou imagens pra colorir. Os contatos caem na lista da Bea (Códigos › "presente do Paul"),
// só com a caixinha "quero receber novidades" marcada eles podem receber anúncio. Servidor: supabase/023_presente_paul.sql (presente_registrar / presente_escolher).
import { h } from './util.js';
import { sheet } from './ui.js';
import { validarTexto } from './palavras-bloqueadas.js';
import * as AC from './acesso.js';
import { CONFIG } from './config.js';
import { FAIXAS, INSTRUMENTOS, ICONE_INSTRUMENTO } from './presente-config.js';
import { WALLPAPERS, PLANNERS, COLORIR_NOVAS } from './premios-config.js';

const KEY = 'beaterista-presente'; // { token, escolha }
const ler = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const gravar = (d) => { try { localStorage.setItem(KEY, JSON.stringify({ ...ler(), ...d })); } catch { /* sem armazenamento: vale só agora */ } };
const rpc = async (fn, body) => {
  const r = await fetch(`${CONFIG.SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(String(r.status)); return r.json();
};

export const POR_CATEGORIA = 3; // quantos itens da categoria escolhida a pessoa leva de presente; o resto é só com o passe
export const OPCOES = [
  { id: 'wallpaper', titulo: 'Wallpapers', sub: 'fundos de tela do Paul e da Billie', lista: () => WALLPAPERS, cls: 'wp' },
  { id: 'planner', titulo: 'Planners', sub: 'planner semanal de estudo pra imprimir', lista: () => PLANNERS, cls: 'pl' },
  { id: 'colorir', titulo: 'Para colorir', sub: 'folhas A4 com frases do Paul', lista: () => COLORIR_NOVAS, cls: 'co' },
];
const opcao = (id) => OPCOES.find((o) => o.id === id) || OPCOES[0];
/** Lista da categoria; no planner, os do instrumento da pessoa vêm primeiro. */
export function itensDe(id, instrumento = '') {
  const l = [...opcao(id).lista()]; const inst = String(instrumento || '').toLowerCase();
  return id === 'planner' && inst ? l.sort((a, b) => (b.nome.toLowerCase().includes(inst) ? 1 : 0) - (a.nome.toLowerCase().includes(inst) ? 1 : 0)) : l;
}
const img = (x) => h('img', { src: x.mini, alt: x.nome, loading: 'lazy', draggable: 'false' });

/** Passo 2: as 3 categorias, com uma prévia de cada. */
function telaEscolha(box, close) {
  const dados = ler();
  box.replaceChildren(h('div', { class: 'pz-sheet' }, h('p', { class: 'pz-lead' }, 'agora escolha o seu presente: você leva ', h('b', {}, `${POR_CATEGORIA} itens`), ' da categoria que quiser.'),
    ...OPCOES.map((o) => h('button', { type: 'button', class: `pz-cat pz-${o.cls}`, onclick: () => telaItens(box, o.id, close) },
      h('span', { class: 'pz-pilha', 'aria-hidden': 'true' }, ...itensDe(o.id, dados.instrumento).slice(0, 3).map(img)), h('span', { class: 'pz-cat-t' }, h('b', {}, o.titulo), h('small', {}, o.sub), h('em', {}, `${o.lista().length} no total · você leva ${POR_CATEGORIA}`)))),
    h('p', { class: 'pz-nota' }, 'tem vontade de ter todos? ', h('a', { href: '#/lojinha', onclick: close }, 'o passe libera tudo na aba Bônus'), '.')));
}
/** Passo 3: escolher os 3 itens. */
function telaItens(box, id, close) {
  const o = opcao(id); const dados = ler(); const marcados = new Set();
  const lista = itensDe(id, dados.instrumento);
  const botao = h('button', { type: 'button', class: 'btn primary wide', disabled: true, onclick: async () => {
    const itens = lista.filter((x) => marcados.has(x.arquivo)).map((x) => x.arquivo); botao.disabled = true;
    try { await rpc('presente_escolher', { p_token: dados.token, p_presente: id }); } catch { /* sem internet: o presente vale do mesmo jeito; o servidor só anota a categoria */ }
    gravar({ escolha: id, itens }); telaMeus(box, close); document.dispatchEvent(new CustomEvent('presente-escolhido'));
  } }, `escolha ${POR_CATEGORIA}`);
  const grade = h('div', { class: `pz-grade pz-${o.cls}`, role: 'list' });
  const pinta = () => {
    grade.replaceChildren(...lista.map((x) => { const on = marcados.has(x.arquivo); const cheio = marcados.size >= POR_CATEGORIA && !on;
      return h('button', { type: 'button', role: 'listitem', class: `pz-item${on ? ' on' : ''}${cheio ? ' cheio' : ''}`, 'aria-pressed': String(on), 'aria-label': `${on ? 'tirar' : 'escolher'} ${x.nome}`, disabled: cheio ? true : null, onclick: () => { if (on) marcados.delete(x.arquivo); else if (marcados.size < POR_CATEGORIA) marcados.add(x.arquivo); pinta(); } }, img(x), on ? h('i', { class: 'pz-ok', 'aria-hidden': 'true' }, '✓') : null); }));
    botao.disabled = marcados.size !== POR_CATEGORIA; botao.textContent = marcados.size === POR_CATEGORIA ? 'confirmar meus 3' : `escolha ${POR_CATEGORIA} (${marcados.size}/${POR_CATEGORIA})`;
  };
  pinta();
  box.replaceChildren(h('div', { class: 'pz-sheet' }, h('button', { type: 'button', class: 'pz-voltar', onclick: () => telaEscolha(box, close) }, '‹ trocar de categoria'),
    h('p', { class: 'pz-lead' }, h('b', {}, o.titulo), `: toque em ${POR_CATEGORIA} pra levar. depois de confirmar não dá pra trocar.`), grade, botao));
}
/** Passo 4 (e sempre que abrir de novo): os 3 do presente pra baixar + o resto com marca d'água. */
function telaMeus(box, close) {
  const d = ler(); const o = opcao(d.escolha); const meus = new Set(d.itens || []); const lista = itensDe(o.id, d.instrumento);
  const tem = lista.filter((x) => meus.has(x.arquivo)); const resto = lista.filter((x) => !meus.has(x.arquivo));
  box.replaceChildren(h('div', { class: 'pz-sheet' }, h('p', { class: 'pz-lead' }, 'seu presente está liberado! toque em cada imagem pra baixar. 🎁'),
    h('div', { class: `pz-grade pz-meus pz-${o.cls}`, role: 'list' }, ...tem.map((x) => h('a', { class: 'pz-item pz-baixar', role: 'listitem', href: x.arquivo, download: '', target: '_blank', rel: 'noopener', 'aria-label': `baixar ${x.nome}` }, img(x), h('span', { class: 'pz-dl' }, 'baixar')))),
    resto.length ? h('div', { class: 'pz-trava' }, h('p', { class: 'pz-lead' }, h('b', {}, `🔒 +${resto.length} só com o passe`), ' · wallpapers, planners e folhas de colorir, tudo na aba Bônus.'),
      h('div', { class: `pz-grade pz-marca pz-${o.cls}`, role: 'list' }, ...resto.slice(0, 6).map((x) => h('a', { class: 'pz-item', role: 'listitem', href: '#/lojinha', onclick: close, 'aria-label': 'liberar com o passe' }, img(x)))),
      h('a', { class: 'btn primary wide', href: '#/lojinha', onclick: close }, 'quero o passe')) : null));
}

function telaForm(box, close) {
  const dados = ler(); let inst = dados.instrumento || ''; let faixa = dados.faixa || '';
  const nome = h('input', { type: 'text', maxlength: 60, autocomplete: 'name', placeholder: 'seu nome (ou do responsável)', 'aria-label': 'Nome' });
  const email = h('input', { type: 'email', maxlength: 160, autocomplete: 'email', inputmode: 'email', placeholder: 'e-mail', 'aria-label': 'E-mail' });
  const zap = h('input', { type: 'tel', maxlength: 20, autocomplete: 'tel', inputmode: 'tel', placeholder: 'WhatsApp com DDD', 'aria-label': 'WhatsApp' });
  const outro = h('input', { type: 'text', maxlength: 40, placeholder: 'qual instrumento?', 'aria-label': 'Outro instrumento', hidden: true });
  const aceita = h('input', { type: 'checkbox' });
  const msg = h('p', { class: 'pz-msg', role: 'status' });
  const chips = (lista, atual, set, rot) => { const wrap = h('div', { class: 'chips', role: 'radiogroup', 'aria-label': rot }); const pinta = () => wrap.replaceChildren(...lista.map(([v, t]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(atual() === v), class: `chip${atual() === v ? ' on' : ''}`, onclick: () => { set(v); pinta(); outro.hidden = inst !== 'outro'; } }, ICONE_INSTRUMENTO[v] ? `${ICONE_INSTRUMENTO[v]} ${t}` : t))); pinta(); return wrap; };
  const enviar = h('button', { type: 'button', class: 'btn primary wide', onclick: async () => {
    msg.textContent = '';
    if (nome.value.trim().length < 2) { msg.textContent = 'escreva seu nome'; nome.focus(); return; }
    { const vt = validarTexto(`${nome.value} ${outro.value}`); if (!vt.ok) { msg.textContent = vt.msg; return; } }
    if (!email.value.trim() && !zap.value.trim()) { msg.textContent = 'coloque um e-mail ou um WhatsApp'; email.focus(); return; }
    if (!inst) { msg.textContent = 'escolha o instrumento'; return; }
    if (!faixa) { msg.textContent = 'escolha a faixa de idade'; return; }
    enviar.disabled = true; msg.textContent = 'enviando…';
    try {
      const r = await rpc('presente_registrar', { p_nome: nome.value.trim(), p_email: email.value.trim() || null, p_whatsapp: zap.value.trim() || null, p_instrumento: inst, p_outro: inst === 'outro' ? outro.value.trim() || null : null, p_faixa: faixa, p_aceita: aceita.checked, p_origem: 'inicio' });
      if (!r || !r.ok) { msg.textContent = r && r.motivo === 'contato' ? 'não achei um e-mail ou WhatsApp válido: confira (WhatsApp com DDD)' : 'confira os dados e tente de novo'; enviar.disabled = false; return; }
      gravar({ token: r.token, faixa, instrumento: inst }); telaEscolha(box, close);
    } catch { msg.textContent = 'sem internet agora. tente de novo daqui a pouco'; enviar.disabled = false; }
  } }, 'abrir meu presente');
  box.replaceChildren(h('form', { class: 'pz-sheet', onsubmit: (e) => e.preventDefault() }, h('p', { class: 'muted' }, 'deixe seu contato, escolha a categoria e leve 3 itens de presente. 🎁'),
    h('label', { class: 'field' }, h('span', {}, 'nome'), nome), h('label', { class: 'field' }, h('span', {}, 'e-mail'), email), h('label', { class: 'field' }, h('span', {}, 'WhatsApp'), zap),
    h('p', { class: 'pz-sub' }, 'instrumento favorito'), chips(INSTRUMENTOS, () => inst, (v) => { inst = v; }, 'instrumento'), outro,
    h('p', { class: 'pz-sub' }, 'faixa de idade'), chips(FAIXAS, () => faixa, (v) => { faixa = v; }, 'faixa de idade'),
    h('label', { class: 'pz-aceita' }, aceita, h('span', {}, 'quero receber novidades da Beaterista por e-mail/WhatsApp (opcional; dá pra pedir pra sair quando quiser)')),
    h('p', { class: 'pz-lgpd' }, 'usamos só o necessário pra entregar o presente. menores de 18: preencha com o contato do responsável.'), msg, enviar));
}

/** Abre o presente: sem cadastro → formulário; cadastrado e sem escolha → escolha; já escolheu → arquivos. */
export function abrirPresente() {
  sheet('Presente do Paul', (close) => {
    const box = h('div', { class: 'pz-box' }); const d = ler();
    if (d.escolha && (d.itens || []).length) telaMeus(box, close); else if (d.escolha) telaItens(box, d.escolha, close); else if (d.token) telaEscolha(box, close); else telaForm(box, close);
    return box;
  });
}
/** Cartão do Início/Lojinha. Some pra quem já tem código (esses já têm os bônus do passe). */
export function presenteCard() {
  if (AC.liberado()) return null;
  const d = ler(); const pronto = !!d.escolha && (d.itens || []).length > 0;
  return h('section', { class: 'pz-card', 'aria-label': 'presente do Paul' },
    h('img', { src: 'assets/paul/animacoes/web/paul-presente.webp', alt: '', width: 72, height: 72, loading: 'lazy', draggable: 'false' }),
    h('div', {}, h('b', {}, pronto ? 'seu presente do Paul' : 'presente do Paul pra você'), h('small', {}, pronto ? `você levou 3: ${opcao(d.escolha).titulo.toLowerCase()}` : 'leve 3 itens: wallpapers, planners ou folhas de colorir')),
    h('button', { type: 'button', class: 'btn primary small', onclick: abrirPresente }, pronto ? 'baixar' : 'quero'));
}
