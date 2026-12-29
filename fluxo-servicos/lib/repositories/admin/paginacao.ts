import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type ConsultaAdmin = { busca: string; filtro: string; cursor?: string; limite: number };
type Modelo = "Usuario" | "Servico" | "Contratacao" | "Denuncia";

export function prefixo(busca: string) {
  return busca.replace(/[\\%_]/g, caractere => "\\" + caractere) + "%";
}

// A primeira consulta percorre o índice de ordenação e limita os IDs antes de hidratar relações.
export async function buscarPagina<T extends { id: string }>(
  modelo: Modelo, { cursor, limite }: ConsultaAdmin, filtros: Prisma.Sql,
  carregar: (ids: string[]) => Promise<T[]>,
) {
  const tabela = Prisma.raw(modelo); // Identificador fixo escolhido pelo repository.
  const posicao = cursor ? Prisma.sql`AND (r.criadoEm, r.id) < (
    SELECT criadoEm, id FROM ${tabela} WHERE id = ${cursor}
  )` : Prisma.empty;
  const chaves = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT r.id FROM ${tabela} r WHERE ${filtros} ${posicao}
    ORDER BY r.criadoEm DESC, r.id DESC LIMIT ${limite + 1}
  `);
  const ids = chaves.slice(0, limite).map(r => r.id);
  const porId = new Map((ids.length ? await carregar(ids) : []).map(r => [r.id, r]));
  return {
    itens: ids.flatMap(id => { const item = porId.get(id); return item ? [item] : []; }),
    proximoCursor: chaves.length > limite ? ids[ids.length - 1] : null,
  };
}
