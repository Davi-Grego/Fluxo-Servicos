import type { StatusContratacao, Unidade } from "@prisma/client";

export const unidades: Record<Unidade, string> = {
  FIXO: "serviço", HORA: "hora", DIA: "dia", SEMANA: "semana", MES: "mês",
};
export const etapas: StatusContratacao[] = [
  "PENDENTE", "ACEITA", "AGENDADA", "EM_ANDAMENTO", "EM_VALIDACAO", "CONCLUIDA",
];
export type Parte = "contratante" | "contratado";
type Acao = { destino: StatusContratacao; parte: Parte; rotulo: string; evidencia: string };

export const acoes: Partial<Record<StatusContratacao, Acao[]>> = {
  PENDENTE: [
    { destino: "ACEITA", parte: "contratado", rotulo: "Aceitar solicitação", evidencia: "CONFIRMACAO" },
    { destino: "REJEITADA", parte: "contratado", rotulo: "Recusar solicitação", evidencia: "CONFIRMACAO" },
    { destino: "CANCELADA", parte: "contratante", rotulo: "Cancelar solicitação", evidencia: "CONFIRMACAO" },
  ],
  ACEITA: [{ destino: "AGENDADA", parte: "contratado", rotulo: "Registrar agendamento", evidencia: "CONFIRMACAO" }],
  AGENDADA: [{ destino: "EM_ANDAMENTO", parte: "contratado", rotulo: "Iniciar execução", evidencia: "CONFIRMACAO" }],
  EM_ANDAMENTO: [{ destino: "EM_VALIDACAO", parte: "contratado", rotulo: "Enviar para validação", evidencia: "CONCLUSAO" }],
  EM_VALIDACAO: [{ destino: "CONCLUIDA", parte: "contratante", rotulo: "Validar e concluir", evidencia: "PAGAMENTO_E_CONCLUSAO" }],
};

export type TipoComprovante = "pagamento" | "conclusao";
export const comprovantes: Record<TipoComprovante, { parte: Parte; etapas: StatusContratacao[] }> = {
  pagamento: { parte: "contratante", etapas: ["ACEITA", "AGENDADA", "EM_ANDAMENTO", "EM_VALIDACAO"] },
  conclusao: { parte: "contratado", etapas: ["EM_ANDAMENTO"] },
};

export const etapasAtivas = etapas.filter(etapa => etapa !== "CONCLUIDA");
export const etapasCanceladas: StatusContratacao[] = ["CANCELADA", "REJEITADA"];
