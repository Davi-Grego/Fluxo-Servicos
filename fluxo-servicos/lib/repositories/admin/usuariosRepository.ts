import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buscarPagina, prefixo, type ConsultaAdmin } from "./paginacao";

const resumo = { id: true, nome: true, papel: true, visivel: true, criadoEm: true } as const;
type Atividade = "prestadores" | "contratantes";
const ordem = [{ criadoEm: "desc" }, { id: "desc" }] as const;

export const usuariosAdminRepository = {
  listar(consulta: ConsultaAdmin, atividade?: Atividade) {
    const { busca, filtro } = consulta;
    const vinculo = atividade === "prestadores"
      ? Prisma.sql`AND (r.papel = 'CONTRATADO' OR EXISTS (SELECT 1 FROM Servico WHERE contratadoId = r.id))`
      : atividade === "contratantes"
        ? Prisma.sql`AND EXISTS (SELECT 1 FROM Contratacao WHERE contratanteId = r.id)`
        : Prisma.empty;
    const termo = prefixo(busca);
    return buscarPagina("Usuario", consulta, Prisma.sql`
      r.bloqueado = 0
      ${vinculo}
      ${!atividade && filtro ? Prisma.sql`AND r.papel = ${filtro}` : Prisma.empty}
      ${atividade && filtro ? Prisma.sql`AND r.visivel = ${filtro === "visivel"}` : Prisma.empty}
      ${busca ? Prisma.sql`AND (r.id = ${busca} OR r.nome LIKE ${termo} ESCAPE '\\' OR r.email LIKE ${termo} ESCAPE '\\')` : Prisma.empty}
    `, ids => prisma.usuario.findMany({ where: { id: { in: ids } }, select: resumo }));
  },

  async detalhe(id: string, atividade?: Atividade) {
    const vinculo: Prisma.UsuarioWhereInput = atividade === "prestadores"
      ? { OR: [{ papel: "CONTRATADO" }, { servicos: { some: {} } }] }
      : atividade === "contratantes" ? { contratacoes: { some: {} } } : {};
    const usuario = await prisma.usuario.findFirst({ where: { id, ...vinculo }, select: { ...resumo, email: true, bloqueado: true } });
    if (!usuario) return null;

    const ofertas = { contratadoId: id, arquivadoEm: null };
    const pedidos = { contratanteId: id };
    const recebidos = { servico: { contratadoId: id }, contratanteId: { not: id } };
    const denuncias = { denuncianteId: id };
    const contrato = { id: true, criadoEm: true, status: true, servico: { select: { titulo: true } } } as const;
    const [servicos, pedidosFeitos, pedidosRecebidos, totalDenuncias, ofertasRecentes, feitos, recebidosRecentes, denunciasRecentes] =
      await Promise.all([
        prisma.servico.count({ where: ofertas }),
        prisma.contratacao.count({ where: pedidos }),
        prisma.contratacao.count({ where: recebidos }),
        prisma.denuncia.count({ where: denuncias }),
        prisma.servico.findMany({ where: ofertas, select: { id: true, titulo: true, criadoEm: true }, orderBy: [...ordem], take: 5 }),
        prisma.contratacao.findMany({ where: pedidos, select: contrato, orderBy: [...ordem], take: 5 }),
        prisma.contratacao.findMany({ where: recebidos, select: contrato, orderBy: [...ordem], take: 5 }),
        prisma.denuncia.findMany({ where: denuncias, select: { id: true, alvoTipo: true, criadoEm: true }, orderBy: [...ordem], take: 5 }),
      ]);
    const movimentacoes = [
      ...ofertasRecentes.map(r => ({ id: r.id, modulo: "servicos", descricao: `Publicou “${r.titulo}”`, criadoEm: r.criadoEm })),
      ...[...feitos, ...recebidosRecentes].map(r => ({
        id: r.id, modulo: "contratacoes", descricao: `${r.servico.titulo} · ${r.status}`, criadoEm: r.criadoEm,
      })),
      ...denunciasRecentes.map(r => ({ id: r.id, modulo: "denuncias", descricao: `Denúncia de ${r.alvoTipo.toLowerCase()}`, criadoEm: r.criadoEm })),
    ].sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime() || b.id.localeCompare(a.id)).slice(0, 5);

    return { ...usuario, contagens: { servicos, contratacoes: pedidosFeitos + pedidosRecebidos, denuncias: totalDenuncias }, movimentacoes };
  },
};
