import type { Papel, StatusDenuncia } from "@prisma/client";
import type { StatusContratacao, Unidade } from "@/lib/api/types";

type Registro = { id: string; criadoEm: string };
type Pessoa = { id: string; nome: string };

export type UsuarioAdmin = Registro & Pessoa & {
  papel: Papel; visivel: boolean; email: string; bloqueado: boolean;
  contagens: { servicos: number; contratacoes: number; denuncias: number };
  movimentacoes: { id: string; modulo: string; descricao: string; criadoEm: string }[];
};

export type ServicoAdmin = Registro & {
  titulo: string; preco: number; unidade: Unidade; visivel: boolean; categoria: { nome: string }; contratado: Pessoa;
  descricao: string; arquivadoEm: string | null;
};

export type ContratacaoAdmin = Registro & {
  status: StatusContratacao; contratante: Pessoa; servico: { id: string; titulo: string; contratado: Pessoa };
  concluidoEm: string | null; unidade: Unidade; quantidade: number | null; unitarioCentavos: number | null; totalCentavos: number | null;
};

export type DenunciaAdmin = Registro & {
  alvoTipo: string; alvoId: string; alvoNome: string | null; status: StatusDenuncia; denunciante: Pessoa; motivo: string;
};

export type ItemAdmin =
  | Pick<UsuarioAdmin, "id" | "criadoEm" | "nome" | "papel" | "visivel">
  | Omit<ServicoAdmin, "descricao" | "arquivadoEm">
  | Pick<ContratacaoAdmin, "id" | "criadoEm" | "status" | "contratante" | "servico">
  | Omit<DenunciaAdmin, "motivo">;
