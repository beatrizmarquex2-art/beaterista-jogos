// Sala de Natal (evento): o Jogo da Memória Natalino em 2 celulares, de graça pra qualquer um dentro do Play (sem passe), de 25/12 às 9h até 30/12.
// Reusa a sala por código e a mesa da memória (4, 8 ou 12 pares, 12 cartas novas). Sem passe só entra em sala de Natal: ver `salaLivre` em jogos/online.js.
import { h } from '../util.js';
import { toast } from '../ui.js';
import { lobby, definirSalaAuto, meuNomeSala, salaAtual, FRASES, falaRotulo } from '../jogos/online.js';
import { montarFalas } from '../jogos/falas-sala.js';
import { mostrarSala, mesaNova } from '../kids/memoria-sala.js';
import { TEMA_NATAL_SALA, PARES_SALA } from './sala-tema.js';
import * as N from './logic.js';
import { cartaoAmizade } from './amizade.js';
import { URL_CARTAO, jaTemPasse } from '../oferta.js';
import { ligarCompra } from '../escolha-pagamento.js';

const SITE = 'https://jogos.beaterista.com.br';
const AV_KEY = 'bt-natal-avatar'; const PARES_KEY = 'bt-natal-sala-pares';
const AVATARES = [['paul', 'Paul', 'assets/jogos/fx/paul-acerto.webp'], ['billie', 'Billie', 'assets/jogos/fx/billie-joinha.webp']];
const ler = (k, d) => { try { return localStorage.getItem(k) || d; } catch { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sem armazenamento */ } };
/** Relógio do evento (só em localhost dá pra simular outro horário nos testes). */
const agora = () => { try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.__natalAgora) return Number(window.__natalAgora); } catch { /* relógio real */ } return Date.now(); };
export const salaNatalAberta = () => N.janela(agora()) === 'aberto';

function css() {
  for (const [href, k] of [['css/natal.css', 'natal'], ['css/natal-sala.css', 'natalSala']]) { // botões do evento (nev-btn) + visual da sala
    if (document.querySelector(`link[data-${k === 'natal' ? 'natal' : 'natal-sala'}]`)) continue;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; l.dataset[k] = '1'; document.head.append(l);
  }
}
const face = (it) => h('img', { class: 'mem-card-img', src: it.img, alt: it.name, draggable: 'false', decoding: 'async' });

/** Card da aba Jogos (no lugar do azul "já tem código de aluno") enquanto o evento está aberto: digite o código da sala de Natal ou crie uma. */
export function cartaoSalaNatal(aoVoltarCodigoAluno) {
  css();
  const msg = h('p', { class: 'jg-msg', role: 'status', 'aria-live': 'polite' });
  const inp = h('input', { type: 'text', class: 'jg-code-in jg-code-big', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: '_ _ _ _ _', 'aria-label': 'código da sala de Natal',
    oninput: (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); }, onkeydown: (e) => { if (e.key === 'Enter') ir(); } });
  function ir() { const c = inp.value.trim().toUpperCase(); if (c.length !== 5) { msg.textContent = 'o código tem 5 letras ou números'; return; } definirSalaAuto('memoria', c, false); location.hash = '#/natal/sala'; }
  return h('section', { class: 'card pad ns-card bmr', 'aria-label': 'Sala de Natal' },
    h('img', { class: 'ns-card-paul', src: 'assets/jogos/fx/paul-acerto.webp', alt: '', 'aria-hidden': 'true', draggable: 'false' }),
    h('div', { class: 'ns-card-corpo' }, h('b', { class: 'ns-card-t' }, 'Código Sala de Natal'), h('small', {}, 'jogo da memória natalino com um amigo, de graça, até 30/12'),
      h('div', { class: 'jg-actions row jg-entrar' }, inp, h('button', { class: 'btn primary', type: 'button', onclick: ir }, 'entrar')),
      h('div', { class: 'ns-card-links' }, h('a', { href: '#/natal/sala' }, 'criar sala de Natal'), aoVoltarCodigoAluno ? h('button', { type: 'button', class: 'ns-link', onclick: aoVoltarCodigoAluno }, 'tenho código de aluno') : null), msg));
}

/** Cartão do passe que abre depois da partida (arte da Bea + 4 botões). Só pra quem ainda não tem o passe. */
function cartaoPasse() {
  if (jaTemPasse()) return;
  const veu = h('div', { class: 'ns-veu bmr', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Passe Anual do Beaterista Play' });
  const fechar = () => { veu.remove(); document.removeEventListener('keydown', esc); }; const esc = (e) => { if (e.key === 'Escape') fechar(); };
  const comprar = (txt, cls) => ligarCompra(h('a', { class: `nev-btn ${cls}`, href: URL_CARTAO, target: '_blank', rel: 'noopener noreferrer', 'data-compra': 'escolha', onclick: () => setTimeout(fechar, 300) }, txt), 'natal-sala');
  veu.append(h('div', { class: 'ns-passe' }, h('img', { class: 'ns-passe-arte', src: 'assets/natal-sala/passe.webp', alt: 'Paul Paul Noel, presente do Robôterista: estendemos a promoção de lançamento de 15 a 31 de dezembro por R$ 49,90', draggable: 'false' }),
    h('div', { class: 'ns-passe-acoes' }, comprar('QUERO GARANTIR O PASSE', 'vermelho'),
      h('button', { type: 'button', class: 'nev-btn amarelo', onclick: () => { fechar(); location.hash = '#/jogos'; toast('coloque o seu código de aluno no campo da aba Jogos', { ms: 5000 }); } }, 'JÁ TENHO O PASSE'),
      comprar('MEU FAMILIAR QUER UM PASSE TAMBÉM', 'amarelo'),
      h('button', { type: 'button', class: 'ns-fechar', onclick: fechar }, 'Fechar, quero perder o desconto'))));
  document.body.append(veu); document.addEventListener('keydown', esc); const b = veu.querySelector('a,button'); if (b) b.focus();
}

/** Chat da sala: SÓ as 6 frases prontas (sem texto livre). Mostra as últimas mensagens dos dois e os botões pra responder. */
function montarChat() {
  const log = h('ul', { class: 'ns-chat-log', 'aria-live': 'polite', 'aria-label': 'conversa da sala' }); const msgs = [];
  const nomeDe = (seat) => { const s = salaAtual(); return s && s.conn ? s.conn.nomeDe(seat, 'o outro') : 'o outro'; };
  const pinta = () => log.replaceChildren(...msgs.slice(-4).map((m) => h('li', { class: m.eu ? 'eu' : '' }, h('b', {}, m.eu ? 'você' : m.quem), ': ', m.txt)));
  const onFala = (e) => { const d = e.detail; if (!d || typeof d.k !== 'string' || !d.k.startsWith('f:')) return; msgs.push({ eu: !!d.eu, quem: nomeDe(d.seat), txt: falaRotulo(d.k) }); pinta(); };
  document.addEventListener('bt-fala-sala', onFala);
  const bots = FRASES.map(([id, rot]) => h('button', { type: 'button', class: 'ns-frase', onclick: () => { const s = salaAtual(); if (s && s.conn) s.conn.falar(`f:${id}`); } }, rot));
  const el = h('section', { class: 'ns-chat', 'aria-label': 'chat da sala (só frases prontas)' }, h('p', { class: 'ns-lab' }, 'chat da sala'), log, h('div', { class: 'ns-frases', role: 'group', 'aria-label': 'frases prontas' }, ...bots));
  return { el, off() { document.removeEventListener('bt-fala-sala', onFala); } };
}

function compartilhar({ me, placar, nome }) {
  const eu = placar[me]; const outro = placar[1 - me]; const rival = nome(1 - me);
  const texto = `Joguei a Memória de Natal do Beaterista Play com ${rival}: eu ${eu} x ${outro}! Joga com a gente, é de graça: ${SITE}`;
  if (navigator.share) navigator.share({ title: 'Memória de Natal · Beaterista Play', text: texto }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(texto).then(() => toast('placar copiado! cole no status ou numa conversa', { ms: 4000 })).catch(() => toast(texto));
  else toast(texto);
}

/** Tela da sala de Natal. Devolve a função de limpeza. */
export function mount(host) {
  css(); let gone = false; let sala = null; let lob = null; let falas = null; let chat = null;
  const raiz = h('div', { class: 'ns bmr' }); host.replaceChildren(raiz);
  const aberta = salaNatalAberta();
  const avatar = () => ler(AV_KEY, 'paul'); let pares = PARES_SALA.includes(Number(ler(PARES_KEY, 8))) ? Number(ler(PARES_KEY, 8)) : 8;
  function lobbyTela() {
    if (sala) { sala.destroy(); sala = null; } if (falas) { falas.off(); falas.el.remove(); falas = null; } if (chat) { chat.off(); chat = null; } if (lob) { lob.close(); lob = null; }
    if (!aberta) { raiz.replaceChildren(h('div', { class: 'ns-topo' }, h('h1', {}, 'SALA DE NATAL'), h('p', {}, N.janela(agora()) === 'antes' ? 'a sala abre junto com o evento: dia 25/12 às 09:00!' : 'a sala de Natal já encerrou. até o próximo!')), h('a', { class: 'nev-btn amarelo', href: '#/jogos' }, 'VOLTAR PRA JOGOS')); return; }
    const botAv = (id, nm, src) => h('button', { type: 'button', role: 'radio', class: `ns-av${avatar() === id ? ' on' : ''}`, 'aria-checked': String(avatar() === id), onclick: () => { gravar(AV_KEY, id); lobbyTela(); } }, h('img', { src, alt: '', draggable: 'false' }), h('span', {}, nm));
    const botPares = (n) => h('button', { type: 'button', role: 'radio', class: `ns-pares${pares === n ? ' on' : ''}`, 'aria-checked': String(pares === n), onclick: () => { pares = n; gravar(PARES_KEY, String(n)); lobbyTela(); } }, `${n} pares`);
    lob = lobby({ jogo: 'memoria', makeState: () => mesaNova(TEMA_NATAL_SALA, pares, true), onStart: iniciar });
    raiz.replaceChildren(
      h('div', { class: 'ns-topo' }, h('em', {}, 'ho ho ho!'), h('h1', {}, 'SALA DE NATAL'), h('p', {}, 'Jogo da Memória Natalino com um amigo. De graça, até 30/12 às 23:59.')),
      h('div', { class: 'ns-bloco' }, h('p', { class: 'ns-lab' }, 'quem joga com você?'), h('div', { class: 'ns-avs', role: 'radiogroup', 'aria-label': 'escolha o Paul ou a Billie' }, ...AVATARES.map(([id, nm, src]) => botAv(id, nm, src)))),
      h('div', { class: 'ns-bloco' }, h('p', { class: 'ns-lab' }, 'quantos pares? (vale pra quem cria a sala)'), h('div', { class: 'ns-pp', role: 'radiogroup', 'aria-label': 'quantidade de pares' }, ...PARES_SALA.map(botPares))),
      h('div', { class: 'ns-bloco ns-lobby' }, lob.el),
      cartaoAmizade(),
      h('a', { class: 'ns-voltar', href: '#/jogos' }, 'voltar pra Jogos'));
  }
  function iniciar(conn, estado) {
    if (gone) return; const stage = h('div', { class: 'ns-stage' });
    const [id, nm, src] = AVATARES.find((a) => a[0] === avatar()) || AVATARES[0];
    const bot = { set() { /* o avatar fica fixo */ } };
    raiz.replaceChildren(h('div', { class: 'ns-topo peq' }, h('img', { class: 'ns-eu', src, alt: nm }), h('h1', {}, 'SALA DE NATAL'), h('small', {}, meuNomeSala() ? `${meuNomeSala()} · ${nm}` : nm)), stage);
    falas = montarFalas(); raiz.append(falas.el); chat = montarChat(); raiz.append(chat.el);
    sala = mostrarSala({ stage, themes: () => [TEMA_NATAL_SALA], locked: () => false, face, bot, confirmaRevanche: true, compartilhar,
      aoFim: () => setTimeout(() => { if (!gone) cartaoPasse(); }, 1400), back: () => { sala = null; lobbyTela(); } }, conn, estado);
    void id;
  }
  lobbyTela();
  return () => { gone = true; if (sala) sala.destroy(); if (falas) falas.off(); if (chat) chat.off(); if (lob) lob.close(); document.querySelectorAll('.ns-veu').forEach((x) => x.remove()); };
}
