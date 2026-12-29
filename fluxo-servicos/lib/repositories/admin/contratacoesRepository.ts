import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buscarPagina, prefixo, type ConsultaAdmin } from "./paginacao";

const participantes = { id: true, nome: true } as const;
const contratacao = {
  id: true, status: true, criadoEm: true,
  contratante: { select: participantes },
  servico: { select: { id: true, titulo: true, contratado: { select: participantes } } },
} as const;

export const contratacoesAdminRepository = {
  listar(consulta: ConsultaAdmin) {
    const { busca, filtro } = consulta;
    return buscarPagina("Contratacao", consulta, Prisma.sql`
      1 = 1
      ${filtro ? Prisma.sql`AND r.status = ${filtro}` : Prisma.empty}
      ${busca ? Prisma.sql`AND (r.id = ${busca} OR r.servicoId IN (
        SELECT id FROM Servico WHERE titulo LIKE ${prefixo(busca)} ESCAPE '\\'
      ))` : Prisma.empty}
    `, ids => prisma.contratacao.findMany({ where: { id: { in: ids } }, select: contratacao }));
  },
  detalhe(id: string) {
    return prisma.contratacao.findUnique({ where: { id }, select: {
      ...contratacao, concluidoEm: true, unidade: true, quantidade: true, unitarioCentavos: true, totalCentavos: true,
    } });
  },
};
