import { type NextRequest } from "next/server";
import { operador, privado } from "@/lib/privacy/http";
import { listarPedidos } from "@/lib/privacy/servico";
import { documentos } from "@/lib/privacy/documentos";

export function GET(req: NextRequest) {
  return privado(async () => {
    await operador(req);
    return { ...await listarPedidos(null, req.nextUrl.searchParams), documentos };
  });
}
