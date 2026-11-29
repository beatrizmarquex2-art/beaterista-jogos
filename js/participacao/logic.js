// Central de Participação · regras puras (sem tela, sem rede): validação, datas, nomes de artista, ids dos giros. Testável em Node.
// As regras que valem de verdade moram no SERVIDOR (supabase/025_central_participacao.sql); aqui só evitamos mandar coisa que o servidor vai recusar.

export const INTERVALO_PESQUISA_DIAS = 30;

/** As 7 perguntas da pesquisa (a 1 e a 5 são notas). A recompensa NÃO depende de nenhuma resposta. */
export const APRENDENDO = [['sim', 'sim, bastante'], ['mais-ou-menos', 'mais ou menos'], ['nao', 'ainda não']];
export const INSTRUMENTOS = ['bateria', 'teclado', 'violão', 'guitarra', 'baixo', 'canto', 'outro'];
export const JOGOS_FAVORITOS = ['Paul Rush', 'PaulBox', 'Hero Drum', 'Piano Hero', 'Beat Hero', 'Toca Aqui', 'Detetive Note', 'Figurix', 'Rudimentix', 'pauLta', 'Eco do Paul', 'Mundo do Ouvido', 'Escalas', 'Uno Musical', 'Jogo da Velha', 'Memória', 'Stop', 'Cara a Cara', 'outro'];

export const CATEGORIAS_PEDIDO = [
  ['novo-jogo', 'Novo jogo'], ['novas-fases', 'Novas fases'], ['instrumentos', 'Instrumentos virtuais'], ['visual', 'Melhorias visuais'],
  ['figurinhas', 'Novas figurinhas'], ['bug', 'Erros e bugs'], ['conteudo', 'Conteúdos educativos'], ['outros', 'Outros'],
];
export const STATUS_PEDIDO = [['recebido', 'Recebido'], ['analise', 'Em análise'], ['planejado', 'Planejado'], ['desenvolvimento', 'Em desenvolvimento'], ['implementado', 'Implementado']];
export const nomeStatus = (s) => (STATUS_PEDIDO.find(([k]) => k === s) || [, 'Recebido'])[1];
export const nomeCategoria = (c) => (CATEGORIAS_PEDIDO.find(([k]) => k === c) || [, 'Outros'])[1];

export const PERGUNTAS_DEPOIMENTO = [
  ['gosta', 'O que você mais gosta no Beaterista Play?'],
  ['aprendeu', 'O que aprendeu utilizando a plataforma?'],
  ['jogo', 'Qual jogo você recomendaria?'],
  ['mudou', 'O que mudou na sua relação com a música?'],
];
export const LIMITES = { texto: 2000, melhorar: 1000, conteudo: 1000, pedidoTitulo: 80, pedidoDescricao: 800, artista: 80, musica: 80, comentario: 400, videoMB: 50, audioMB: 15 };

/** Confere as respostas da pesquisa. Devolve { ok, erro? } (erro = o que falta, em português). Só nota, "aprendendo" e NPS são obrigatórios. */
export function validarPesquisa(r = {}) {
  if (!Number.isInteger(r.nota) || r.nota < 1 || r.nota > 5) return { ok: false, erro: 'escolha uma carinha de 1 a 5 na primeira pergunta', campo: 'nota' };
  if (!APRENDENDO.some(([k]) => k === r.aprendendo)) return { ok: false, erro: 'conte se você sente que está aprendendo música', campo: 'aprendendo' };
  if (!Number.isInteger(r.nps) || r.nps < 0 || r.nps > 10) return { ok: false, erro: 'dê uma nota de 0 a 10 pra recomendação', campo: 'nps' };
  return { ok: true };
}

/** Quando a próxima pesquisa abre: 30 dias depois da última. Aceita Date/ISO. */
export const proximaPesquisa = (ultima) => { if (!ultima) return null; const d = new Date(ultima); return Number.isNaN(+d) ? null : new Date(+d + INTERVALO_PESQUISA_DIAS * 864e5); };
export const dataBR = (d) => { const x = new Date(d); return Number.isNaN(+x) ? '' : x.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }); };
/** "em 12 dias" / "amanhã" / "hoje". */
export function emDias(d, agora = Date.now()) {
  const n = Math.ceil((+new Date(d) - agora) / 864e5); if (n <= 0) return 'hoje'; if (n === 1) return 'amanhã'; return `em ${n} dias`;
}

/** Mesmo agrupamento do servidor (cp_norm): minúsculas, sem acento, sem pontuação e sem "the/a/o/banda" no começo. Serve pra avisar "esse já está na lista". */
export function normArtista(t) {
  let s = String(t || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '');
  s = s.replace(/^(the|a|o|as|os|banda|grupo|conjunto) +/, ''); return s.replace(/ +/g, '');
}

/** Id do pacote que o Giro Especial entrega no álbum: `giro:<id do servidor>:<quantidade>`. O mesmo id em qualquer aparelho = nunca entrega em dobro. */
export const giroPackId = (id, qtd) => `giro:${Number(id)}:${Math.min(3, Math.max(1, Number(qtd) || 1))}`;
/** Quantidade de figurinhas que o id carrega (1 a 3). */
export const qtdDoPacote = (packId) => { const m = /^giro:\d+:([123])$/.exec(String(packId)); return m ? Number(m[1]) : 0; };

/** O aparelho grava áudio/vídeo? (MediaRecorder + getUserMedia) */
export const gravacaoSuportada = (nav = typeof navigator !== 'undefined' ? navigator : {}, win = typeof window !== 'undefined' ? window : {}) => !!(nav.mediaDevices && nav.mediaDevices.getUserMedia && win.MediaRecorder);
/** Tipos aceitos no arquivo escolhido: devolve 'audio' | 'video' | '' */
export const tipoDoArquivo = (mime) => (/^audio\//.test(mime || '') ? 'audio' : /^video\//.test(mime || '') ? 'video' : '');
export const limiteBytes = (tipo) => (tipo === 'audio' ? LIMITES.audioMB : LIMITES.videoMB) * 1048576;
export const mb = (b) => `${(b / 1048576).toFixed(1).replace('.', ',')} MB`;

/** Textos de erro devolvidos pelo servidor (motivo → frase pro aluno). */
export const MSG_MOTIVO = {
  codigo: 'seu código não está valendo agora. confira em "opções" ou fale com a Beaterista.',
  cedo: 'a próxima pesquisa ainda não abriu.',
  dados: 'confira as respostas e tente de novo.',
  curto: 'escreva um pouquinho mais (pelo menos 10 letras).',
  limite: 'você já mandou bastante hoje. volte amanhã!',
  arquivo: 'esse arquivo não pode ser enviado (tipo ou tamanho).',
  sem_arquivo: 'o arquivo não terminou de subir. tente de novo.',
  giro: 'esse giro não está disponível.',
  pedido: 'esse pedido não existe mais.',
  dep: 'não achei esse depoimento.',
  rede: 'sem internet agora. tente de novo quando voltar.',
};
export const msgMotivo = (m) => MSG_MOTIVO[m] || 'não deu certo agora. tente de novo daqui a pouco.';
