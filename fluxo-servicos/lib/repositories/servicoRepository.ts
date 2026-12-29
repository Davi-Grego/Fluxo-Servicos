import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Formato único de serviço devolvido pelo repository (create, update e leituras)
const selectServico = {
  id: true,
  titulo: true,
  descricao: true,
  preco: true,
  unidade: true,
  criadoEm: true,
  contratadoId: true,
  categoria: { select: { id: true, nome: true } },
  contratado: { select: { id: true, nome: true } },
} as const;

const selectComOpcoes = { ...selectServico, adicionais: { orderBy: { id: "asc" as const } } };

export const servicoRepository = {
  create_servico(dados: Prisma.ServicoUncheckedCreateInput) {
    return prisma.servico.create({ data: dados, select: selectComOpcoes });
  },

  // sem contratadoId: todos (Discover). Com contratadoId: só os do usuário (Projetos).
  get_servicos(opts: { contratadoId?: string; publico?: boolean; page?: number; pageSize?: number } = {}) {
    const { contratadoId, publico = !contratadoId, page = 1, pageSize = 20 } = opts;
    return prisma.servico.findMany({
      where: {
        arquivadoEm: null,
        ...(contratadoId ? { contratadoId } : {}),
        ...(publico ? { visivel: true, contratado: { visivel: true, bloqueado: false } } : {}),
      },
      select: contratadoId ? selectComOpcoes : selectServico,
      orderBy: { criadoEm: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  },

  get_servicos_do_prestador(contratadoId: string, publico = true) {
    return prisma.servico.findMany({
      where: {
        arquivadoEm: null,
        contratadoId,
        ...(publico ? { visivel: true } : {}),
      },
      select: {
        id: true,
        titulo: true,
        descricao: true,
        preco: true,
        unidade: true,
        criadoEm: true,
        categoria: { select: { nome: true } },
      },
      orderBy: { criadoEm: "desc" },
    });
  },

  get_servicosPorCategoria(categoriaId: string, page = 1, pageSize = 20) {
    return prisma.servico.findMany({
      where: { arquivadoEm: null, categoriaId, visivel: true, contratado: { visivel: true, bloqueado: false } },
      select: selectServico,
      orderBy: { criadoEm: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  },

  get_contratadoid_by_id(id: string) {
    return prisma.servico.findUnique({
      where: { id },
      select: {
        contratadoId: true,
        visivel: true,
        arquivadoEm: true,
        contratado: { select: { visivel: true, bloqueado: true } },
      },
    });
  },

  editarOferta: <T>(editar: (tx: Prisma.TransactionClient) => Promise<T>) => prisma.$transaction(editar),
  update_servico(
    id: string,
    dados: Prisma.ServicoUncheckedUpdateInput, tx: Prisma.TransactionClient
  ) {
    return tx.servico.update({ where: { id, arquivadoEm: null }, data: dados, select: selectComOpcoes });
  },

  arquivar(id: string, contratadoId: string) {
    return prisma.servico.updateMany({ where: { id, contratadoId, arquivadoEm: null },
      data: { arquivadoEm: new Date() } });
  },

  get_servico_by_id(id: string) {
    return prisma.servico.findFirst({
      where: { id, arquivadoEm: null, visivel: true, contratado: { visivel: true, bloqueado: false } },
      select: { ...selectServico, precoCentavos: true, adicionais: { where: { ativo: true }, orderBy: { id: "asc" } } },
    });
  },
};
