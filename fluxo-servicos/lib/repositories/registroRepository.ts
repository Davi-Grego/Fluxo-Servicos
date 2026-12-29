import { prisma } from "@/lib/prisma";
const autor = { select: { id: true, nome: true } };

export function registros(id: string, canal: "chat" | "notas" | "historico", antes: number, depois: number | null) {
  const consulta = {
    where: { contratacaoId: id, id: depois !== null ? { gt: depois } : antes ? { lt: antes } : undefined },
    orderBy: { id: depois !== null ? "asc" as const : "desc" as const }, take: 31,
  };
  if (canal === "historico") return prisma.transicao.findMany({ ...consulta, include: { autor } });
  if (canal === "notas") return prisma.nota.findMany({ ...consulta, include: { autor } });
  return prisma.mensagem.findMany({ ...consulta, include: { autor } });
}

export function inserir(id: string, autorId: string, canal: "chat" | "notas", conteudo: string) {
  const dados = { data: { contratacaoId: id, autorId, conteudo }, include: { autor } };
  return canal === "notas" ? prisma.nota.create(dados) : prisma.mensagem.create(dados);
}

export function marcarLidas(id: string, destinatario: string, ate: number) {
  return prisma.mensagem.updateMany({
    where: { contratacaoId: id, lida: false, autorId: { not: destinatario }, id: { lte: ate } },
    data: { lida: true },
  });
}
