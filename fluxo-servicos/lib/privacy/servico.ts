import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { NaoAutorizadoError, NaoEncontradoError, RegraDeNegocioError } from "@/lib/errors";
import { getAdminAuth } from "@/lib/firebase/admin";
import { registrarExclusao } from "./ledger";
import { termosAtivos } from "./ativacao";
import { tiposPedido } from "./documentos";

const camposConta = { id: true, nome: true, email: true, papel: true, visivel: true, criadoEm: true } as const;
const camposPerfil = { bio: true, telefone: true, localizacao: true, fotoMimeType: true, exibirContatos: true } as const;
const camposPedido = { id: true, tipo: true, status: true, abertoEm: true, atualizadoEm: true, prazoEm: true, resposta: true } as const;
const camposContrato = { id: true, status: true, unidade: true, quantidade: true, totalCentavos: true, criadoEm: true, concluidoEm: true } as const;

export async function meusDados(id: string) {
  const [conta, perfil, aceites] = await prisma.$transaction([
    prisma.usuario.findUniqueOrThrow({ where: { id }, select: camposConta }),
    prisma.perfil.findUnique({ where: { usuarioId: id }, select: camposPerfil }),
    prisma.legalAcceptance.findMany({ where: { usuarioId: id }, select: {
      documento: true, versao: true, tipo: true, criadoEm: true,
    }, orderBy: { criadoEm: "desc" } }),
  ]);
  return { conta, perfil, aceites, consentimentosOpcionais: [] };
}

export async function exportarTitular(id: string) {
  const autoria = { autorId: id };
  const registro = { id: true, criadoEm: true } as const;
  const [
    dados, contratacoes, servicos, portfolio, avaliacoes, mensagens, notas, transicoes, denuncias, pedidos,
  ] = await Promise.all([
    meusDados(id),
    prisma.contratacao.findMany({ where: { OR: [{ contratanteId: id }, { servico: { contratadoId: id } }] }, select: camposContrato }),
    prisma.servico.findMany({ where: { contratadoId: id }, select: { ...registro, titulo: true, precoCentavos: true, unidade: true, arquivadoEm: true } }),
    prisma.projetoPortfolio.findMany({ where: { usuarioId: id }, select: { ...registro, titulo: true, imagemMimeType: true } }),
    prisma.avaliacao.findMany({ where: autoria, select: { ...registro, nota: true } }),
    prisma.mensagem.findMany({ where: autoria, select: registro }),
    prisma.nota.findMany({ where: autoria, select: registro }),
    prisma.transicao.findMany({ where: autoria, select: { ...registro, destino: true } }),
    prisma.denuncia.findMany({ where: { denuncianteId: id }, select: { ...registro, status: true } }),
    prisma.privacyRequest.findMany({ where: { usuarioId: id }, select: { ...camposPedido, resposta: false } }),
  ]);
  return { versaoExportacao: 1, exportadoEm: new Date(), ...dados, contratacoes, servicos, portfolio,
    avaliacoes, mensagens, notas, transicoes, denuncias, pedidos,
    escopo: "Conteúdo livre compartilhado e anexos passam por análise individual para proteger terceiros." };
}

export async function corrigirDados(id: string, body: Record<string, unknown>) {
  const { nome, exibirContatos, visivel } = body;
  if (typeof nome !== "string" || !nome.trim() || nome.trim().length > 120
      || typeof exibirContatos !== "boolean" || typeof visivel !== "boolean") {
    throw new RegraDeNegocioError("Informe valores válidos para nome e preferências de visibilidade.");
  }
  await prisma.$transaction([
    prisma.usuario.update({ where: { id }, data: { nome: nome.trim(), visivel } }),
    prisma.perfil.upsert({ where: { usuarioId: id }, create: { usuarioId: id, exibirContatos }, update: { exibirContatos } }),
  ]);
  return meusDados(id);
}

export async function abrirPedido(id: string, body: Record<string, unknown>, authTime?: number) {
  const { tipo, motivo, confirmacao } = body;
  if (typeof tipo !== "string" || !Object.hasOwn(tiposPedido, tipo)
      || (motivo !== undefined && (typeof motivo !== "string" || motivo.length > 1000))) {
    throw new RegraDeNegocioError("Tipo ou descrição inválidos.");
  }
  const exclusao = tipo === "ELIMINAR_CONTA";
  if (exclusao) {
    if (confirmacao !== "EXCLUIR MINHA CONTA") throw new RegraDeNegocioError("Confirme a exclusão da conta.");
    const idade = Math.floor(Date.now() / 1000) - (authTime ?? 0);
    if (idade < 0 || idade > 300) throw new NaoAutorizadoError("Entre novamente com Google para confirmar sua identidade.");
  }
  try {
    return await prisma.privacyRequest.create({ data: {
      usuarioId: id, tipo, motivo: typeof motivo === "string" ? motivo.trim() || null : null,
      ...(tipo === "ACESSO" ? { prazoEm: new Date(Date.now() + 15 * 86400000) } : {}),
    }, select: camposPedido });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002" && exclusao) {
      throw new RegraDeNegocioError("Já existe uma solicitação de exclusão em andamento.");
    }
    throw err;
  }
}

export async function listarPedidos(id: string | null, params: URLSearchParams) {
  const cursor = params.get("cursor");
  const status = params.get("status");
  const tipo = params.get("tipo");
  const where: Prisma.PrivacyRequestWhereInput = id ? { usuarioId: id } : {
    ...(status ? { status } : {}), ...(tipo ? { tipo } : {}),
  };
  if (cursor && !await prisma.privacyRequest.findFirst({ where: { ...where, id: cursor }, select: { id: true } })) {
    throw new RegraDeNegocioError("Página inválida para o filtro atual.");
  }
  return prisma.privacyRequest.findMany({
    where, orderBy: [{ abertoEm: "desc" }, { id: "desc" }], take: 21,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { ...camposPedido, ...(id ? {} : { usuarioId: true }) },
  }).then(rows => ({ itens: rows.slice(0, 20), proximo: rows.length > 20 ? rows[19].id : null }));
}

export async function verPedido(id: string) {
  const data = await prisma.privacyRequest.findUnique({ where: { id }, select: {
    ...camposPedido, motivo: true, usuario: { select: camposConta },
    acoes: { orderBy: [{ criadoEm: "desc" }, { id: "desc" }], take: 30, select: {
      acao: true, justificativa: true, criadoEm: true, operadorId: true,
    } },
  } });
  if (!data) throw new NaoEncontradoError("Solicitação não encontrada.");
  return data;
}

export async function atualizarPedido(operadorId: string, id: string, body: Record<string, unknown>) {
  const { status, justificativa, resposta, prazo } = body;
  if ((status !== "EM_ANALISE" && status !== "CONCLUIDO" && status !== "INDEFERIDO") ||
      typeof justificativa !== "string" || !justificativa.trim() || justificativa.length > 1000 ||
      typeof resposta !== "string" || resposta.length > 1000 ||
      ((status === "CONCLUIDO" || status === "INDEFERIDO") && !resposta.trim()) ||
      (prazo !== undefined && prazo !== null && (typeof prazo !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(prazo)))) {
    throw new RegraDeNegocioError("Informe status, justificativa, resposta e prazo válidos.");
  }
  const prazoEm = typeof prazo === "string" ? new Date(prazo + "T23:59:59.000Z") : prazo;
  if (prazoEm instanceof Date && Number.isNaN(prazoEm.getTime())) throw new RegraDeNegocioError("Prazo inválido.");
  return prisma.$transaction(async tx => {
    const pedido = await tx.privacyRequest.findUnique({ where: { id } });
    if (!pedido) throw new NaoEncontradoError("Solicitação não encontrada.");
    if (!["ABERTO","EM_ANALISE"].includes(pedido.status) || (pedido.tipo === "ELIMINAR_CONTA" && status === "CONCLUIDO")) {
      throw new RegraDeNegocioError("Transição indisponível para esta solicitação.");
    }
    await tx.privacyRequest.update({ where: { id }, data: {
      status, resposta: resposta.trim() || null, prazoEm,
      acoes: { create: { operadorId, acao: status, justificativa: justificativa.trim() } },
    } });
  });
}

async function apagarFirebase(uid: string) {
  try {
    await getAdminAuth().deleteUser(uid);
  } catch (err) {
    if ((err as { code?: string }).code !== "auth/user-not-found") throw err;
  }
}

export async function executarExclusao(operadorId: string, pedidoId: string, justificativa: unknown,
  apagarIdentidade = apagarFirebase) {
  if (!termosAtivos() || process.env.TCC_PRIVACY_DELETE_ENABLED !== "1" || !process.env.TCC_PRIVACY_LEDGER) {
    throw new RegraDeNegocioError("Execução de exclusões aguarda a configuração aprovada.");
  }
  if (typeof justificativa !== "string" || justificativa.trim().length < 10 || justificativa.length > 1000) {
    throw new RegraDeNegocioError("Registre a revisão de retenção antes da execução.");
  }
  const titular = await prisma.$transaction(async tx => {
    const pedido = await tx.privacyRequest.findUnique({ where: { id: pedidoId }, include: { usuario: true } });
    if (!pedido || pedido.tipo !== "ELIMINAR_CONTA" || !["EM_ANALISE","EM_EXECUCAO"].includes(pedido.status)) {
      throw new RegraDeNegocioError("Solicitação não está apta à execução.");
    }
    const usuario = pedido.usuario;
    if (usuario.id === operadorId) throw new NaoAutorizadoError("Outro responsável deve executar esta solicitação.");
    const emCurso = await tx.contratacao.count({ where: {
      OR: [{ contratanteId: usuario.id }, { servico: { contratadoId: usuario.id } }],
      status: { notIn: ["CONCLUIDA","CANCELADA","REJEITADA"] },
    } });
    if (emCurso) throw new RegraDeNegocioError("Há contratos em curso. Resolva essas obrigações antes da execução.");
    await tx.usuario.update({ where: { id: usuario.id }, data: { bloqueado: true, bloqueadoEm: new Date(), visivel: false } });
    if (pedido.status !== "EM_EXECUCAO") {
      await tx.privacyRequest.update({ where: { id: pedido.id }, data: {
        status: "EM_EXECUCAO", acoes: { create: { operadorId, acao: "EXECUCAO_INICIADA", justificativa } },
      } });
    }
    return usuario;
  });

  const digest = await registrarExclusao(titular.firebaseUid);
  await apagarIdentidade(titular.firebaseUid);
  await prisma.$transaction(async tx => {
    const pedido = await tx.privacyRequest.findUniqueOrThrow({ where: { id: pedidoId } });
    if (pedido.status === "CONCLUIDO") return;
    await tx.perfil.deleteMany({ where: { usuarioId: titular.id } });
    await tx.projetoPortfolio.deleteMany({ where: { usuarioId: titular.id } });
    await tx.notificacao.deleteMany({ where: { usuarioId: titular.id } });
    await tx.servico.updateMany({ where: { contratadoId: titular.id }, data: { visivel: false, arquivadoEm: new Date() } });
    await tx.usuario.update({ where: { id: titular.id }, data: {
      nome: "Conta excluída", email: titular.id + "@excluido.invalid", firebaseUid: "excluido:" + titular.id,
      papel: "CONTRATANTE", bloqueado: true, visivel: false,
    } });
    await tx.privacyDeletion.upsert({ where: { digest }, create: { digest }, update: {} });
    await tx.privacyRequest.update({ where: { id: pedidoId }, data: {
      status: "CONCLUIDO",
      resposta: "Conta removida. Registros compartilhados podem ser mantidos para resguardar obrigações e direitos.",
      acoes: { create: { operadorId, acao: "CONCLUIDO", justificativa } },
    } });
  });
}
