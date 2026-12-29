import { etapasAtivas, etapasCanceladas, type Parte } from "@/lib/fluxo";
import { prisma } from "@/lib/prisma";
import { Prisma, StatusContratacao } from "@prisma/client";

// List and detail responses use links. File bytes belong only to the download route.
const selectResumo = {
  unidade: true, unitarioCentavos: true, quantidade: true, totalCentavos: true, itens: true,
  id: true,
  servicoId: true,
  contratanteId: true,
  status: true,
  criadoEm: true,
  concluidoEm: true,
  comprovantePagamentoTipo: true,
  comprovanteConclusaoTipo: true,
  servico: {
    select: {
      id: true,
      titulo: true,
      preco: true,
      contratadoId: true,
      contratado: { select: { id: true, nome: true } },
    },
  },
  contratante: { select: { id: true, nome: true } },
  avaliacoes: {
    select: {
      id: true,
      autorId: true,
      nota: true,
      comentario: true,
      criadoEm: true,
      autor: { select: { id: true, nome: true } },
    },
  },
} as const;

export const contratacaoRepository = {
  transacao: <T>(operacao: (tx: Prisma.TransactionClient) => Promise<T>) => prisma.$transaction(operacao),

  oferta(tx: Prisma.TransactionClient, id: string, ids: string[]) {
    return tx.servico.findFirst({
      where: { id, arquivadoEm: null, visivel: true, contratado: { visivel: true, bloqueado: false } },
      select: { contratadoId: true, unidade: true, preco: true, precoCentavos: true,
        adicionais: { where: { ativo: true, id: { in: ids } },
          select: { id: true, nome: true, descricao: true, precoCentavos: true }, orderBy: { id: "asc" } } },
    });
  },

  async get_contratacao_by_id(id: string, usuarioId: string, tx: Prisma.TransactionClient = prisma) {
    const c = await tx.contratacao.findUnique({ where: { id }, select: selectResumo });
    if (!c) return null;
    const naoLidas = await tx.mensagem.count({ where: { contratacaoId: id, lida: false, autorId: { not: usuarioId } } });
    return { ...c, naoLidas };
  },

  participantes(id: string, tx: Prisma.TransactionClient = prisma) {
    return tx.contratacao.findUnique({ where: { id }, select: {
      contratanteId: true, servico: { select: { contratadoId: true } }, status: true,
      comprovantePagamentoTipo: true, comprovanteConclusaoTipo: true,
    } });
  },

  async get_comprovante(id: string, tipo: "pagamento" | "conclusao") {
    if (tipo === "pagamento") {
      const comprovante = await prisma.contratacao.findUnique({
        where: { id },
        select: { comprovantePagamento: true, comprovantePagamentoTipo: true },
      });
      return comprovante && {
        conteudo: comprovante.comprovantePagamento,
        mimeType: comprovante.comprovantePagamentoTipo,
      };
    }

    const comprovante = await prisma.contratacao.findUnique({
      where: { id },
      select: { comprovanteConclusao: true, comprovanteConclusaoTipo: true },
    });
    return comprovante && {
      conteudo: comprovante.comprovanteConclusao,
      mimeType: comprovante.comprovanteConclusaoTipo,
    };
  },

  async painel(usuarioId: string, parte: Parte, grupo: string, pagina: number, mes?: { gte: Date; lt: Date }) {
    const vinculo = parte === "contratante" ? { contratanteId: usuarioId } : { servico: { contratadoId: usuarioId } };
    const ativas = { ...vinculo, status: { in: etapasAtivas } };
    const canceladas = { ...vinculo, status: { in: etapasCanceladas } };
    const concluidas = {
      ...vinculo, status: StatusContratacao.CONCLUIDA,
      OR: [{ concluidoEm: mes }, { concluidoEm: null, criadoEm: mes }],
    };
    const filtro = grupo === "concluidas" ? concluidas
      : grupo === "canceladas" ? canceladas
      : grupo === "historico" ? { ...vinculo, status: { in: [StatusContratacao.CONCLUIDA, ...etapasCanceladas] } }
      : ativas;
    const [linhas, resumo] = await Promise.all([
      prisma.contratacao.findMany({
        where: filtro,
        select: {
          id: true, status: true, criadoEm: true, concluidoEm: true,
          servico: { select: { id: true, titulo: true, contratado: { select: { nome: true } } } },
          contratante: { select: { nome: true } },
        },
        orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
        skip: (pagina - 1) * 20, take: 21,
      }),
      parte === "contratado" ? Promise.all([
        prisma.contratacao.aggregate({ where: concluidas, _count: true, _sum: { totalCentavos: true } }),
        prisma.contratacao.count({ where: { ...canceladas, criadoEm: mes } }),
        prisma.contratacao.count({ where: ativas }),
      ]).then(([concluidas, canceladas, ativas]) => ({
        concluidas: concluidas._count, totalCentavos: concluidas._sum.totalCentavos ?? 0, canceladas, ativas,
      })) : null,
    ]);
    const paginaAtual = linhas.slice(0, 20);
    return { resumo, temMais: linhas.length > 20, contratacoes: await comNaoLidas(paginaAtual, usuarioId) };
  },

  // papel "contratante": eu contratei | "contratado": pedidos nos meus serviços | sem papel: os dois
  async listar_por_usuario(
    usuarioId: string,
    opcoes: {
      status?: StatusContratacao;
      papel?: "contratante" | "contratado";
      page?: number;
      pageSize?: number;
    }
  ) {
    const { status, papel, page = 1, pageSize = 20 } = opcoes;

    const vinculo =
      papel === "contratante"
        ? { contratanteId: usuarioId }
        : papel === "contratado"
          ? { servico: { contratadoId: usuarioId } }
          : {
              OR: [{ contratanteId: usuarioId }, { servico: { contratadoId: usuarioId } }],
            };

    const pagina = await prisma.contratacao.findMany({
      where: { ...(status ? { status } : {}), ...vinculo },
      select: selectResumo,
      orderBy: [{ criadoEm: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize + 1,
    });
    return comNaoLidas(pagina, usuarioId);
  },
};

async function comNaoLidas<T extends { id: string }>(pagina: T[], usuarioId: string) {
  if (!pagina.length) return [];
  const contagens = await prisma.mensagem.groupBy({
    by: ["contratacaoId"], where: { contratacaoId: { in: pagina.map(c => c.id) }, lida: false, autorId: { not: usuarioId } },
    _count: { _all: true },
  });
  const porId = new Map(contagens.map(c => [c.contratacaoId, c._count._all]));
  return pagina.map(c => ({ ...c, naoLidas: porId.get(c.id) ?? 0 }));
}
