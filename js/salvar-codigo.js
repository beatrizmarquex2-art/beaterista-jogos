// "Quer guardar o seu código?": depois de entrar com o código (e quando o app é adicionado à tela de início), oferece guardar no gerenciador
// de senhas do aparelho, copiar, compartilhar (Notas, WhatsApp…) ou baixar. Nada vai pra servidor: tudo fica no aparelho da pessoa.
import { h } from './util.js';
import { sheet, toast } from './ui.js';
import * as CODE from './codigo.js';

const ASK_KEY = 'beaterista-codigo-pergunta'; // { entrada: código, instalado: código } = já perguntamos
const lerAsk = () => { try { return JSON.parse(localStorage.getItem(ASK_KEY) || '{}') || {}; } catch { return {}; } };
const gravaAsk = (o) => { try { localStorage.setItem(ASK_KEY, JSON.stringify(o)); } catch { /* sem armazenamento: pergunta de novo na próxima */ } };
export const jaPerguntou = (tipo, code) => lerAsk()[tipo] === code;
const marcar = (tipo, code) => gravaAsk({ ...lerAsk(), [tipo]: code });
/** O app está aberto como ícone na tela de início (PWA)? */
export const instalado = () => { try { return !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch { return false; } };

/** Pede ao gerenciador de senhas do navegador pra guardar (nome = usuário, código = senha). Sem truques de formulário: o Safari/iPhone costuma oferecer "salvar senha" sozinho quando o formulário de entrada some da tela; se não oferecer, valem as outras opções (enviar, copiar, baixar). */
export async function guardarNoGerenciador(nome, code) {
  let feito = false;
  try { if (window.PasswordCredential && navigator.credentials && navigator.credentials.store) { await navigator.credentials.store(new window.PasswordCredential({ id: String(nome || 'aluno'), name: String(nome || 'aluno'), password: code })); feito = true; } } catch { /* navegador sem suporte */ }
  return feito;
}
const texto = (code) => `meu código de aluno da Beaterista: ${code}\nsite: https://jogos.beaterista.com.br`;
async function copiar(code) { try { await navigator.clipboard.writeText(code); toast('código copiado!', { ms: 2200 }); return true; } catch { toast('não consegui copiar. anote o código na tela.', { ms: 3200 }); return false; } }
async function compartilhar(code) {
  if (navigator.share) { try { await navigator.share({ title: 'meu código Beaterista', text: texto(code) }); return true; } catch { return false; } }
  return copiar(code);
}
function baixar(code, nome) {
  try { const url = URL.createObjectURL(new Blob([`${texto(code)}\naluno: ${nome || ''}\n`], { type: 'text/plain' })); const a = h('a', { href: url, download: 'codigo-beaterista.txt' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); toast('arquivo baixado!', { ms: 2200 }); } catch { /* sem download */ }
}

/** iPhone/iPad (inclui iPadOS, que se apresenta como Mac com toque) ou Android: muda só o texto de "como instalar". */
export const plataforma = () => { try { const u = navigator.userAgent || ''; if (/iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'ios'; if (/Android/.test(u)) return 'android'; } catch { /* sem navigator */ } return 'outro'; };
const PASSO_INSTALAR = {
  ios: 'toque no botão de compartilhar (o quadradinho com a setinha pra cima, no Safari) e escolha “Adicionar à Tela de Início”. depois toque em “Adicionar”.',
  android: 'toque nos 3 pontinhos do navegador (canto de cima) e escolha “Instalar app” ou “Adicionar à tela inicial”. depois toque em “Instalar”.',
  outro: 'no menu do navegador, escolha “Instalar app” ou “Adicionar à tela inicial”.',
};
const passo = (n, titulo, ...resto) => h('li', { class: 'al-passo' }, h('span', { class: 'al-passo-n', 'aria-hidden': 'true' }, String(n)), h('div', { class: 'al-passo-c' }, h('b', {}, titulo), ...resto));

/** A folha "guardar o seu código" (sem mostrar o código inteiro na tela). Dois caminhos:
 *  - pelo site (ainda não instalado): guia em 3 passos: copiar o código → salvar o site como app → abrir o app e colar o código;
 *  - dentro do app: salvar a senha (no Android, tocar em “permitir” lá em cima) e depois baixar, colar nas Notas ou enviar pra mim. */
function folhaGuardar(tipo, nome, code) {
  const dentro = instalado(); const sis = plataforma();
  sheet(dentro ? 'app na tela de início! 🎉' : 'guarde seu código em 3 passos', (close) => {
    const ok = (msg) => { toast(msg, { ms: 2600 }); };
    const mascara = h('div', { class: 'al-lock-code', role: 'status', 'aria-label': 'seu código, escondido por segurança' }, CODE.mascarar(code));
    const nota = h('small', { class: 'muted' }, 'por segurança o código não aparece inteiro. os botões guardam ele certinho.');
    const agora = h('button', { class: 'btn ghost wide', type: 'button', onclick: close }, 'agora não');
    if (!dentro) {
      return h('div', { class: 'sheet-body al-guardar' }, mascara,
        h('ol', { class: 'al-passos' },
          passo(1, 'copie o seu código', h('button', { class: 'btn small', type: 'button', onclick: () => copiar(code) }, 'copiar código')),
          passo(2, 'salve o site como app', h('p', {}, PASSO_INSTALAR[sis])),
          passo(3, 'abra o app e cole o código', h('p', {}, 'abra o app pelo ícone novo na tela e cole o código quando ele pedir. aí ele fica salvo no app! 🎉'))),
        nota, agora);
    }
    return h('div', { class: 'sheet-body al-guardar' },
      h('p', {}, 'agora o app está na sua tela de início. guarde o seu código pra não perder:'), mascara,
      h('ol', { class: 'al-passos' },
        passo(1, 'salvar senha', h('button', { class: 'btn primary small', type: 'button', onclick: async () => { await guardarNoGerenciador(nome, code); ok('pronto! se o aparelho perguntar, toque em “salvar senha”.'); } }, 'salvar senha'),
          sis === 'android' ? h('p', {}, 'no Android, toque em “permitir” (ou “salvar”) no aviso que aparece lá em cima.') : h('p', {}, 'se o aparelho perguntar, toque em “salvar senha”.')),
        passo(2, 'ou guarde de outro jeito', h('div', { class: 'row', style: 'gap:8px;flex-wrap:wrap' },
          h('button', { class: 'btn small', type: 'button', onclick: () => baixar(code, nome) }, 'baixar arquivo'),
          h('button', { class: 'btn small', type: 'button', onclick: () => copiar(code) }, 'copiar pras Notas'),
          h('button', { class: 'btn small', type: 'button', onclick: async () => { if (await compartilhar(code)) close(); } }, 'enviar pra mim')))),
      nota, agora);
  });
}
/** Abre a pergunta "quer guardar o seu código?". `tipo` = 'entrada' (acabou de entrar) ou 'instalado' (adicionou à tela de início). Pergunta 1 vez por tipo e por código. */
export function perguntarSalvar(tipo, nome) {
  const code = CODE.saved(); if (!code || jaPerguntou(tipo, code)) return false;
  marcar(tipo, code); folhaGuardar(tipo, nome, code); return true;
}
/** Botão "guardar meu código" do Perfil: abre a mesma folha quando a pessoa quiser, sem a regra de perguntar só 1 vez. */
export function guardarAgora(nome) { const code = CODE.saved(); if (code) folhaGuardar('entrada', nome, code); else toast('ainda sem código neste aparelho.'); }

/** Liga os gatilhos: logo depois que a pessoa libera o acesso com um código, quando o app é instalado (Android/Chrome: appinstalled) e na 1ª abertura como ícone (iPhone/iPad). */
const FLAG = 'beaterista-perguntar-codigo';
/** A primeira tela chama isto quando a pessoa entrou com código: o shell do app (que ainda vai montar) faz a pergunta. */
export const agendar = () => { try { sessionStorage.setItem(FLAG, '1'); } catch { /* sem sessão */ } };
export function ligar({ nome = () => '' } = {}) {
  let ag = false; try { ag = sessionStorage.getItem(FLAG) === '1'; sessionStorage.removeItem(FLAG); } catch { /* ok */ }
  if (ag) setTimeout(() => perguntarSalvar(instalado() ? 'instalado' : 'entrada', nome()), 1500);
  document.addEventListener('aluno-acesso', (ev) => { if (ev.detail) setTimeout(() => perguntarSalvar(instalado() ? 'instalado' : 'entrada', nome()), 1500); });
  window.addEventListener('appinstalled', () => setTimeout(() => perguntarSalvar('instalado', nome()), 800));
  if (instalado() && CODE.saved()) setTimeout(() => perguntarSalvar('instalado', nome()), 2500);
}
