import { StatusDenuncia } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const adminRepository = {
  async obterPainel() {
    const usuarios = await prisma.usuario.findMany({
      where: { bloqueado: false },
      select: {
        id: true,
        nome: true,
        email: true,
        papel: true,
        visivel: true,
        criadoEm: true,
      },
      orderBy: { criadoEm: "desc" },
    });
    const usuarioIds = usuarios.map((usuario) => usuario.id);

    const [servicos, contratacoes, denuncias] = await Promise.all([
      prisma.servico.findMany({
        select: {
          id: true,
          titulo: true,
          preco: true,
          criadoEm: true,
          visivel: true,
          contratadoId: true,
          categoria: { select: { nome: true } },
          contratado: { select: { id: true, nome: true } },
        },
        orderBy: { criadoEm: "desc" },
      }),
      usuarioIds.length
        ? prisma.contratacao.findMany({
            where: {
              OR: [
                { contratanteId: { in: usuarioIds } },
                { servico: { contratadoId: { in: usuarioIds } } },
              ],
            },
            select: {
              id: true,
              status: true,
              criadoEm: true,
              contratanteId: true,
              servico: {
                select: {
                  titulo: true,
                  contratadoId: true,
                },
              },
            },
            orderBy: { criadoEm: "desc" },
          })
        : [],
      usuarioIds.length
        ? prisma.denuncia.findMany({
            where: { denuncianteId: { in: usuarioIds } },
            select: {
              id: true,
              alvoTipo: true,
              criadoEm: true,
              denuncianteId: true,
            },
            orderBy: { criadoEm: "desc" },
          })
        : [],
    ]);

    const movimentacoes = new Map<
      string,
      { tipo: string; descricao: string; criadoEm: Date }[]
    >();
    const contagens = new Map<
      string,
      { servicos: number; contratacoes: number; denuncias: number }
    >();
    for (const usuario of usuarios) {
      movimentacoes.set(usuario.id, []);
      contagens.set(usuario.id, { servicos: 0, contratacoes: 0, denuncias: 0 });
    }

    for (const servico of servicos) {
      const contagem = contagens.get(servico.contratadoId);
      if (!contagem) continue;
      contagem.servicos += 1;
      movimentacoes.get(servico.contratadoId)?.push({
        tipo: "servico",
        descricao: `Publicou o serviço “${servico.titulo}”`,
        criadoEm: servico.criadoEm,
      });
    }

    for (const contratacao of contratacoes) {
      const participantes = new Set([
        contratacao.contratanteId,
        contratacao.servico.contratadoId,
      ]);
      for (const usuarioId of participantes) {
        const contagem = contagens.get(usuarioId);
        if (!contagem) continue;
        contagem.contratacoes += 1;
        movimentacoes.get(usuarioId)?.push({
          tipo: "contratacao",
          descricao: `Contratação de “${contratacao.servico.titulo}” — ${contratacao.status}`,
          criadoEm: contratacao.criadoEm,
        });
      }
    }

    for (const denuncia of denuncias) {
      const contagem = contagens.get(denuncia.denuncianteId);
      if (!contagem) continue;
      contagem.denuncias += 1;
      movimentacoes.get(denuncia.denuncianteId)?.push({
        tipo: "denuncia",
        descricao: `Denunciou um ${denuncia.alvoTipo.toLowerCase()}`,
        criadoEm: denuncia.criadoEm,
      });
    }

    const usuariosComMovimentacoes = usuarios.map((usuario) => ({
      ...usuario,
      contagens: contagens.get(usuario.id) ?? {
        servicos: 0,
        contratacoes: 0,
        denuncias: 0,
      },
      movimentacoes: (movimentacoes.get(usuario.id) ?? [])
        .sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime())
        .slice(0, 5),
    }));

    return {
      usuarios: usuariosComMovimentacoes,
      servicos,
      denuncias: await this.listarDenuncias(),
    };
  },

  async listarDenuncias() {
    const denuncias = await prisma.denuncia.findMany({
      include: {
        denunciante: { select: { id: true, nome: true, email: true } },
      },
      orderBy: { criadoEm: "desc" },
    });
    const idsUsuarios = denuncias
      .filter((denuncia) => denuncia.alvoTipo === "USUARIO")
      .map((denuncia) => denuncia.alvoId);
    const idsServicos = denuncias
      .filter((denuncia) => denuncia.alvoTipo === "SERVICO")
      .map((denuncia) => denuncia.alvoId);
    const [usuarios, servicos] = await Promise.all([
      idsUsuarios.length
        ? prisma.usuario.findMany({
            where: { id: { in: idsUsuarios } },
            select: { id: true, nome: true },
          })
        : [],
      idsServicos.length
        ? prisma.servico.findMany({
            where: { id: { in: idsServicos } },
            select: { id: true, titulo: true },
          })
        : [],
    ]);
    const nomesUsuarios = new Map(usuarios.map((usuario) => [usuario.id, usuario.nome]));
    const nomesServicos = new Map(servicos.map((servico) => [servico.id, servico.titulo]));

    return denuncias.map((denuncia) => ({
      ...denuncia,
      alvoNome:
        (denuncia.alvoTipo === "USUARIO"
          ? nomesUsuarios.get(denuncia.alvoId)
          : nomesServicos.get(denuncia.alvoId)) ?? "Alvo não encontrado",
    }));
  },

  atualizarStatusDenuncia(id: string, status: StatusDenuncia) {
    return prisma.denuncia.update({
      where: { id },
      data: { status },
    });
  },

  definirVisibilidadeServico(id: string, visivel: boolean) {
    return prisma.servico.update({
      where: { id },
      data: { visivel },
      select: { id: true, visivel: true },
    });
  },
};
