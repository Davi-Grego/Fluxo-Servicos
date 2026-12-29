export const controlador = "Davi Gregório";
export const contatoPrivacidade = "davigrnsilva@gmail.com";
export const versaoTermos = "1.0";
export const versaoPrivacidade = "1.0";
export const ultimaRevisao = "14/12/2026";

export const documentos = [
  { documento: "TERMOS", titulo: "Termos de Uso", versao: versaoTermos, href: "/terms" },
  { documento: "PRIVACIDADE", titulo: "Política de Privacidade", versao: versaoPrivacidade, href: "/privacy" },
] as const;

export const tiposPedido = {
  ACESSO: "Acesso e informações sobre o tratamento",
  CORRECAO: "Correção de dados",
  ANONIMIZACAO: "Anonimização",
  BLOQUEIO: "Bloqueio de dados",
  ELIMINACAO: "Eliminação de dados",
  ELIMINAR_CONTA: "Exclusão da conta",
  OUTRO: "Outro direito ou dúvida",
} as const;

export const statusPedido = {
  ABERTO: "Recebido", EM_ANALISE: "Em análise", EM_EXECUCAO: "Em execução",
  CONCLUIDO: "Concluído", INDEFERIDO: "Indeferido",
} as const;
