import { prisma } from "@/lib/prisma";

export const adminRepository = {
  async obterPainel() {
    const [usuariosAtivos, denunciasPendentes, servicosVisiveis] = await Promise.all([
      prisma.usuario.count({ where: { bloqueado: false } }),
      prisma.denuncia.count({ where: { status: "PENDENTE" } }),
      prisma.servico.count({ where: { arquivadoEm: null, visivel: true } }),
    ]);
    return { usuariosAtivos, denunciasPendentes, servicosVisiveis };
  },
};
