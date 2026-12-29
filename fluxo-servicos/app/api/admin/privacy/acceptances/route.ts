import { type NextRequest } from "next/server";
import { operador, privado } from "@/lib/privacy/http";
import { prisma } from "@/lib/prisma";
import { NaoEncontradoError } from "@/lib/errors";
export function GET(req: NextRequest) {
  return privado(async () => {
    const admin = await operador(req);
    const id = req.nextUrl.searchParams.get("pedidoId");
    const pedido = id && await prisma.privacyRequest.findUnique({ where: { id }, select: { usuarioId: true } });
    if (!id || !pedido) throw new NaoEncontradoError("Solicitação não encontrada.");
    return prisma.$transaction(async tx => {
      await tx.privacyAction.create({ data: { pedidoId: id, operadorId: admin.id, acao: "CONSULTA_ACEITES",
        justificativa: "Consulta vinculada à solicitação de titular." } });
      return tx.legalAcceptance.findMany({ where: { usuarioId: pedido.usuarioId }, orderBy: { criadoEm: "desc" }, take: 50 });
    });
  });
}
