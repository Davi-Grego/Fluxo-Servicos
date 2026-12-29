import { prisma } from "@/lib/prisma";

export const usuarioRepository = {
  buscarPorFirebaseUid(firebaseUid: string) {
    return prisma.usuario.findUnique({ where: { firebaseUid } });
  },

  criar(dados: { firebaseUid: string; email: string; nome: string; papel?: "ADMIN" | "CONTRATANTE" }) {
    return prisma.usuario.create({
      data: {
        ...dados,
        papel: dados.papel ?? "CONTRATANTE",
        perfil: { create: {} },
      },
    });
  },

  get_user_by_id(id: string) {
    return prisma.usuario.findUnique({ where: { id } });
  },

  get_perfil_publico(id: string) {
    return prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        nome: true,
        email: true,
        papel: true,
        criadoEm: true,
        bloqueado: true,
        visivel: true,
      },
    });
  },

  get_visibilidade(id: string) {
    return prisma.usuario.findUnique({
      where: { id },
      select: { bloqueado: true, visivel: true },
    });
  },

  tornarAdmin(id: string) {
    return prisma.usuario.update({
      where: { id },
      data: { papel: "ADMIN" },
      select: { id: true, papel: true },
    });
  },

  definirVisibilidade(id: string, visivel: boolean) {
    return prisma.usuario.update({
      where: { id },
      data: { visivel },
      select: { id: true, visivel: true },
    });
  },

  bloquear(id: string) {
    return prisma.usuario.update({
      where: { id },
      data: { bloqueado: true, bloqueadoEm: new Date() },
    });
  },

  desbloquear(id: string) {
    return prisma.usuario.update({
      where: { id },
      data: { bloqueado: false, bloqueadoEm: null },
    });
  },
};