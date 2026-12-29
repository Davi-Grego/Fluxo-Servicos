import { Prisma, type StatusDenuncia } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { buscarPagina, prefixo, type ConsultaAdmin } from "./paginacao";

const resumo = {
  id: true, alvoTipo: true, alvoId: true, status: true, criadoEm: true,
  denunciante: { select: { id: true, nome: true } },
} as const;

async function nomearAlvos<T extends { alvoId: string; alvoTipo: string }>(linhas: T[]) {
  const usuarios = [...new Set(linhas.filter(r => r.alvoTipo === "USUARIO").map(r => r.alvoId))];
  const servicos = [...new Set(linhas.filter(r => r.alvoTipo === "SERVICO").map(r => r.alvoId))];
  const [perfis, ofertas] = await Promise.all([
    usuarios.length ? prisma.usuario.findMany({ where: { id: { in: usuarios } }, select: { id: true, nome: true } }) : [],
    servicos.length ? prisma.servico.findMany({ where: { id: { in: servicos } }, select: { id: true, titulo: true } }) : [],
  ]);
  const nomes = new Map<string, string>([
    ...perfis.map(r => [`USUARIO:${r.id}`, r.nome] as const),
    ...ofertas.map(r => [`SERVICO:${r.id}`, r.titulo] as const),
  ]);
  return linhas.map(r => ({ ...r, alvoNome: nomes.get(`${r.alvoTipo}:${r.alvoId}`) ?? null }));
}

export const denunciasAdminRepository = {
  listar(consulta: ConsultaAdmin) {
    const { busca, filtro } = consulta;
    const termo = prefixo(busca);
    return buscarPagina("Denuncia", consulta, Prisma.sql`
      1 = 1
      ${filtro ? Prisma.sql`AND r.status = ${filtro}` : Prisma.empty}
      ${busca ? Prisma.sql`AND (r.id = ${busca} OR r.alvoId = ${busca}
        OR r.denuncianteId IN (SELECT id FROM Usuario WHERE nome LIKE ${termo} ESCAPE '\\')
        OR (r.alvoTipo = 'USUARIO' AND r.alvoId IN (SELECT id FROM Usuario WHERE nome LIKE ${termo} ESCAPE '\\'))
        OR (r.alvoTipo = 'SERVICO' AND r.alvoId IN (SELECT id FROM Servico WHERE titulo LIKE ${termo} ESCAPE '\\'))
      )` : Prisma.empty}
    `, async ids => nomearAlvos(await prisma.denuncia.findMany({ where: { id: { in: ids } }, select: resumo })));
  },
  async detalhe(id: string) {
    const denuncia = await prisma.denuncia.findUnique({ where: { id }, select: { ...resumo, motivo: true } });
    return denuncia ? (await nomearAlvos([denuncia]))[0] : null;
  },
  atualizarStatus(id: string, status: StatusDenuncia) {
    return prisma.denuncia.update({ where: { id }, data: { status }, select: { id: true, status: true } });
  },
};
