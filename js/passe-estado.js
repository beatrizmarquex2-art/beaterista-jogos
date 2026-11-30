// Estado do passe do aluno (ativo ou não, tipo, texto e rodapé do cartão "meu passe"). Puro: testado em tests/passe-estado.test.mjs.
const dia = (iso) => { try { return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso)); } catch { return ''; } };
/** Estado do passe: { ativo, tipo, texto, rodape, motivo }. Puro (testável). */
export function estadoDoPasse({ liberado, info, falha = '' } = {}) {
  const tipo = (info && info.tipo) || '';
  if (!liberado) return { ativo: false, tipo, texto: falha || 'Seu passe não está ativo neste aparelho.', rodape: 'Com o passe você libera todos os jogos, as aulas completas e guarda o progresso.' };
  if (tipo === 'prof') return { ativo: true, tipo, texto: 'Acesso total de professora.', rodape: 'Sem data de validade.' };
  if (tipo === 'turma') return { ativo: true, tipo, texto: 'Você tem acesso gratuito a todos os jogos porque faz parte da Escola de Música Beaterista.', rodape: 'Acesso gratuito enquanto sua matrícula estiver ativa.' };
  const ate = info && (info.passe_pago_ate || info.expira_em);
  return { ativo: true, tipo: tipo || 'passe', texto: tipo === 'passe' ? 'Seu passe anual está ativo: jogos, aulas e conquistas liberados.' : 'Seu acesso está ativo: jogos, aulas e conquistas liberados.', rodape: ate && dia(ate) ? `Válido até ${dia(ate)}.` : 'Acesso completo liberado.' };
}

