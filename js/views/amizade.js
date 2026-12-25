// Tela da Bea: Brinde Amizade (Natal 2026). O aluno compra o Passe com desconto e o amigo também; os dois mandam o comprovante no WhatsApp da escola
// com o código de cada um. Aqui a Bea registra o pedido, confere e marca o que já liberou pra cada um: +50 ★ cada, 1 giro épico e até 5 figurinhas.
// Os dados ficam só no app da Bea (nada vai pro aparelho do aluno): este quadro é o controle pra nunca liberar duas vezes.
import { h, uid } from '../util.js';
import { banner, toast, confirmSheet } from '../ui.js';
import * as store from '../store.js';

const KIND = 'amizade';
const limpa = (s) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, 40);
const cod = (s) => limpa(s).toUpperCase();
const dia = (t) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(t));
const MSG = 'Brinde Amizade confirmado! 🎁 Vocês dois ganharam +50 estrelas cada, 1 giro épico e até 5 figurinhas. Toque no botão de atualizar no app e confira o baú! Obrigada por trazer um amigo pro Beaterista Play.';

export function mount(host) {
  const lista = h('div', { style: 'display:grid;gap:12px' }); const resumo = h('p', { class: 'muted' }); let gone = false;
  const campo = (rot, ph, extra = {}) => h('label', { class: 'fld' }, h('span', {}, rot), h('input', { type: 'text', placeholder: ph, autocomplete: 'off', maxlength: 40, ...extra }));
  const fAluno = campo('código do aluno (quem indicou)', 'ex.: ANA123', { autocapitalize: 'characters' }); const fNomeA = campo('nome do aluno (opcional)', 'ex.: Ana');
  const fAmigo = campo('código do amigo (comprou o passe)', 'ex.: BIA456', { autocapitalize: 'characters' }); const fNomeB = campo('nome do amigo (opcional)', 'ex.: Bia');
  const CAIXA = 'display:flex;align-items:center;gap:10px;margin:6px 0'; const BOX = 'width:26px;height:26px;flex:none;margin:0';
  const conf = h('input', { type: 'checkbox', style: BOX });
  const itens = () => store.list(KIND).map((r) => ({ id: r.id, ...r.data })).sort((a, b) => (b.criado || 0) - (a.criado || 0));
  const grava = (id, patch) => store.upsert(KIND, id, patch);

  async function registrar() {
    const a = cod(fAluno.querySelector('input').value); const b = cod(fAmigo.querySelector('input').value);
    if (!a || !b) { toast('preencha o código do aluno e o do amigo'); return; }
    if (a === b) { toast('os dois códigos são iguais: confira'); return; }
    const todos = itens(); const rep = todos.find((x) => x.amigo === b || x.aluno === b || x.amigo === a);
    if (rep && !(await confirmSheet('código já registrado', `o código ${rep.amigo === b || rep.aluno === b ? b : a} já aparece em um pedido de ${dia(rep.criado)}. registrar mesmo assim?`, 'registrar'))) return;
    await grava(uid(), { aluno: a, amigo: b, nomeA: limpa(fNomeA.querySelector('input').value), nomeB: limpa(fNomeB.querySelector('input').value), conferido: conf.checked, criado: Date.now(), libAluno: false, libAmigo: false, nota: '' });
    for (const f of [fAluno, fAmigo, fNomeA, fNomeB]) f.querySelector('input').value = ''; conf.checked = false; toast('pedido registrado'); desenha();
  }
  function cartao(r) {
    const quem = (cod2, nome) => `${nome ? `${nome} · ` : ''}${cod2}`;
    const toggle = (rot, chave) => h('label', { style: CAIXA }, h('input', { type: 'checkbox', style: BOX, checked: r[chave] ? true : null, onchange: async (e) => { await grava(r.id, { [chave]: e.target.checked }); desenha(); } }), rot);
    const pronto = r.libAluno && r.libAmigo;
    return h('section', { class: 'card pad', style: pronto ? 'opacity:.78' : '' },
      h('b', {}, `${quem(r.aluno, r.nomeA)}  +  ${quem(r.amigo, r.nomeB)}`),
      h('p', { class: 'muted' }, `pedido de ${dia(r.criado)} · ${pronto ? 'tudo liberado ✓' : 'esperando liberar'}`),
      toggle('comprovante conferido (amigo comprou o passe e o aluno já tinha o dele)', 'conferido'),
      h('p', { class: 'muted', style: 'margin:6px 0 2px' }, 'cada um recebe: +50 ★ · 1 giro épico · até 5 figurinhas'),
      toggle(`já liberei pro aluno (${r.aluno})`, 'libAluno'), toggle(`já liberei pro amigo (${r.amigo})`, 'libAmigo'),
      h('div', { class: 'row', style: 'flex-wrap:wrap;gap:8px;margin-top:8px' },
        h('button', { class: 'btn primary', type: 'button', onclick: () => { if (navigator.clipboard) navigator.clipboard.writeText(MSG).then(() => toast('mensagem copiada: cole no WhatsApp')).catch(() => toast(MSG)); else toast(MSG); } }, 'copiar mensagem de confirmação'),
        h('button', { class: 'btn ghost', type: 'button', onclick: async () => { if (await confirmSheet('apagar o pedido?', 'ele some da lista (fica 30 dias na lixeira do app).', 'apagar')) { await store.remove(r.id); desenha(); } } }, 'apagar')));
  }
  function desenha() {
    if (gone) return; const todos = itens(); const lib = todos.filter((r) => r.libAluno && r.libAmigo).length;
    resumo.textContent = `${todos.length} pedido${todos.length === 1 ? '' : 's'} · ${lib} liberado${lib === 1 ? '' : 's'} · ${todos.length - lib} esperando`;
    lista.replaceChildren(...(todos.length ? todos.map(cartao) : [h('p', { class: 'muted' }, 'nenhum pedido ainda. quando um aluno mandar o comprovante no WhatsApp (18) 99180-4150, registre aqui.')]));
  }
  host.append(banner('Brinde Amizade', 'aluno com passe indicou e o amigo comprou? libere o brinde dos dois'),
    h('div', { class: 'pad-x', style: 'display:grid;gap:12px' },
      h('section', { class: 'card pad' }, h('b', {}, 'como funciona'), h('p', { class: 'muted' }, 'só vale quando o aluno JÁ TEM o passe, indicou o amigo e o amigo comprou o passe. o aluno manda o comprovante do amigo, o código de cada um e o nome no WhatsApp da escola. registre o pedido, marque quando conferir e quando liberar pra cada um. as estrelas, o giro épico e as figurinhas ainda são liberadas por você no painel do aluno: esta lista só evita liberar duas vezes.')),
      h('section', { class: 'card pad', style: 'display:grid;gap:8px' }, h('b', {}, 'novo pedido'), fAluno, fNomeA, fAmigo, fNomeB, h('label', { style: CAIXA }, conf, 'comprovante conferido'), h('button', { class: 'btn primary', type: 'button', onclick: registrar }, 'registrar pedido')),
      resumo, lista));
  desenha(); const un = store.subscribe(() => desenha());
  return () => { gone = true; un(); };
}
