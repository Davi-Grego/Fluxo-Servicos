import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buscarPagina, prefixo, type ConsultaAdmin } from "./paginacao";

const resumo = {
  id: true, titulo: true, preco: true, unidade: true, criadoEm: true, visivel: true,
  categoria: { select: { nome: true } }, contratado: { select: { id: true, nome: true } },
} as const;
export const servicosAdminRepository = {
  listar(consulta: ConsultaAdmin) {
    const { busca, filtro } = consulta;
    return buscarPagina("Servico", consulta, Prisma.sql`
      r.arquivadoEm IS NULL
      ${filtro ? Prisma.sql`AND r.visivel = ${filtro === "visivel"}` : Prisma.empty}
      ${busca ? Prisma.sql`AND (r.id = ${busca} OR r.titulo LIKE ${prefixo(busca)} ESCAPE '\\')` : Prisma.empty}
    `, ids => prisma.servico.findMany({ where: { id: { in: ids } }, select: resumo }));
  },
  detalhe(id: string) {
    return prisma.servico.findUnique({ where: { id }, select: { ...resumo, descricao: true, arquivadoEm: true } });
  },
  definirVisibilidade(id: string, visivel: boolean) {
    return prisma.servico.update({ where: { id }, data: { visivel }, select: { id: true, visivel: true } });
  },
};
