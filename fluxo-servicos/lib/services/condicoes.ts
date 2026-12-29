import { Prisma, Unidade } from "@prisma/client";
import { RegraDeNegocioError } from "@/lib/errors";

export function texto(valor: unknown, campo: string, limite: number) {
  if (typeof valor !== "string" || !valor.trim() || valor.trim().length > limite)
    throw new RegraDeNegocioError(`${campo} deve ter de 1 a ${limite} caracteres.`);
  return valor.trim();
}

export function centavos(valor: unknown) {
  if ((typeof valor !== "string" && typeof valor !== "number") ||
      !/^\d{1,8}(\.\d{1,12})?$/.test(String(valor)))
    throw new RegraDeNegocioError("Preço inválido.");
  const resultado = new Prisma.Decimal(valor).times(100).toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP).toNumber();
  if (resultado < 1 || resultado > 2147483647) throw new RegraDeNegocioError("Preço fora do limite.");
  return resultado;
}

export function unidadeValida(valor: unknown): Unidade {
  if (!Object.values(Unidade).includes(valor as Unidade)) throw new RegraDeNegocioError("Unidade inválida.");
  return valor as Unidade;
}

export function opcoesOferta(valor: unknown) {
  if (!Array.isArray(valor) || valor.length > 40) throw new RegraDeNegocioError("Informe até 40 adicionais.");
  return valor.map(item => {
    if (!item || typeof item !== "object" || typeof item.ativo !== "boolean" ||
      (item.id !== undefined && (typeof item.id !== "string" || !item.id.trim()))) throw new RegraDeNegocioError("Adicional inválido.");
    return {
      id: item.id as string | undefined, nome: texto(item.nome, "Nome do adicional", 100),
      descricao: texto(item.descricao, "Descrição do adicional", 500),
      ativo: item.ativo as boolean, precoCentavos: centavos(item.preco),
    };
  });
}
