// Vários alunos no mesmo aparelho: cada "conta" é um nome + um código. Trocar de conta só troca o nome e o código ativos;
// foto do perfil, coleção e figurinhas ficam separadas por nome/código (veja figurinhas/dono.js). Nada disso sobe pro servidor.
import * as CODE from './codigo.js';
const KEY = 'beaterista-aluno-contas', NOME = 'beaterista-aluno-nome', ALBUM = 'beaterista-album-code';
const get = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const set = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* ok */ } };
const clean = (n) => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 20);
export function lista() { try { const l = JSON.parse(get(KEY) || '[]'); return Array.isArray(l) ? l.filter((x) => x && x.nome && x.code) : []; } catch { return []; } }
const grava = (l) => set(KEY, JSON.stringify(l));
export const atual = () => ({ nome: get(NOME), code: CODE.saved() || get(ALBUM) });
/** Põe (ou atualiza) uma conta na lista. */
export function guardarConta({ nome, code }) {
  const n = clean(nome), c = CODE.norm(code); if (!n || !c) return;
  grava([{ nome: n, code: c }, ...lista().filter((x) => x.code !== c && x.nome.toLowerCase() !== n.toLowerCase())]);
}
/** A conta que está ativa agora entra na lista (pra dar pra voltar a ela). */
export function guardarAtual() { const a = atual(); if (a.nome && a.code) guardarConta(a); }
export function esquecer(code) { grava(lista().filter((x) => x.code !== CODE.norm(code))); CODE.liberarAparelho(code); /* libera a vaga do aparelho */ }

/* ---------- cada conta começa do zero: nada da conta anterior fica pra trás nem vai pra nova ----------
 * O que NÃO é separado por nome (estudos feitos, caminhos, marcas, avisos de boas-vindas, dados do passe) vai pro "cofre" da conta que saiu
 * e some da tela; quem entra começa vazio (e o servidor devolve o que for dele). Se a conta antiga voltar neste aparelho, o cofre dela volta junto. */
const POR_CONTA = ['beaterista-teoria-feitas', 'beaterista-estudos-vistos', 'beaterista-estudos-meta', 'beaterista-caminhos-feitos', 'beaterista-aluno-ritmo', 'beaterista-toca-aventura', 'beaterista-fuga-melhor',
  'beaterista-progresso-nuvem', 'beaterista-aluno-passe-info', 'beaterista-aluno-tipo', 'beaterista-aluno-origem', 'beaterista-aluno-escopo', 'beaterista-tutorial-visto', 'beaterista-boas-vindas-vista',
  'beaterista-entrada-paul', 'bt-show-filmes-visto', 'beaterista-recent'];
const cofreKey = (id) => `beaterista-cofre:${id}`;
const idConta = () => { const c = CODE.saved() || get(ALBUM); return c ? CODE.norm(c) : (get(NOME) ? `nome:${get(NOME).toLowerCase()}` : ''); };
/** Guarda os dados "soltos" da conta ativa no cofre dela e limpa a tela pra próxima conta. */
export function guardarNoCofre() {
  const id = idConta(); const o = {};
  for (const k of POR_CONTA) { const v = get(k); if (v) o[k] = v; set(k, ''); }
  if (id && Object.keys(o).length) set(cofreKey(id), JSON.stringify(o));
}
/** A conta que entrou recebe de volta o que era dela (se já esteve neste aparelho). */
export function abrirCofre(id) {
  const k = cofreKey(CODE.norm(id)); const raw = get(k); if (!raw) return;
  try { for (const [c, v] of Object.entries(JSON.parse(raw))) if (POR_CONTA.includes(c)) set(c, v); } catch { /* cofre ilegível: começa vazio */ }
  set(k, '');
}
/** Liga a conta: nome + código ativos (Beat Hero e álbum). Quem chama recarrega a tela. */
export function ativar({ nome, code }) { const c = CODE.norm(code); if (idConta() !== c) guardarNoCofre(); set(NOME, clean(nome)); CODE.guardar(c); set(ALBUM, c); window.__alunoNome = clean(nome); abrirCofre(c); }
/** Sem conta: só esquece o código deste aparelho (o nome vai ser digitado de novo). */
export function semConta() { guardarAtual(); guardarNoCofre(); const c0 = CODE.saved(); if (c0) CODE.liberarAparelho(c0); set(NOME, ''); CODE.sair(); set(ALBUM, ''); set('beaterista-aluno-codigo-pendente', ''); window.__alunoNome = ''; window.__alunoCodigo = ''; window.__alunoCodigoPend = ''; }
