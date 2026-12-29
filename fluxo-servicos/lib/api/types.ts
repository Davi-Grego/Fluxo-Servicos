import type { Unidade, StatusContratacao } from "@prisma/client";
export type { Unidade, StatusContratacao };
export type Item = { id: string; nome: string; descricao: string; precoCentavos: number };
export type Opcao = Item & { ativo: boolean };

export type Categoria = { id: string; nome: string };

export type Servico = {
  unidade: Unidade;
  adicionais?: Opcao[];
  id: string;
  titulo: string;
  descricao: string;
  preco: number;
  criadoEm: string;
  contratadoId: string;
  categoria: Categoria;
  contratado: { id: string; nome: string };
};

export type AvaliacaoContratacao = {
  id: string;
  autorId: string;
  nota: number;
  comentario: string | null;
  criadoEm: string;
  autor: { id: string; nome: string };
};

export type Contratacao = {
  parte: import("@/lib/fluxo").Parte;
  unidade: Unidade;
  quantidade: number | null;
  unitarioCentavos: number | null;
  totalCentavos: number | null;
  itens: Item[] | null;
  naoLidas: number;
  id: string;
  status: StatusContratacao;
  criadoEm: string;
  concluidoEm: string | null;
  comprovantePagamentoUrl: string | null;
  comprovanteConclusaoUrl: string | null;
  avaliacaoFeitaPeloUsuario: boolean;
  avaliacoes: AvaliacaoContratacao[];
  servico: {
    id: string;
    titulo: string;
    preco: number;
    contratadoId: string;
    contratado: { id: string; nome: string };
  };
  contratante: { id: string; nome: string };
};