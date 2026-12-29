import { type NextRequest } from "next/server";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { autenticacaoRecente, lerObjeto, privado } from "@/lib/privacy/http";
import { abrirPedido, listarPedidos } from "@/lib/privacy/servico";

export function GET(req: NextRequest) {
  return privado(async () => listarPedidos((await getUsuarioAutenticado(req)).id, req.nextUrl.searchParams));
}
export function POST(req: NextRequest) {
  return privado(async () => {
    const body = await lerObjeto(req);
    if (body.tipo === "ELIMINAR_CONTA") {
      const sessao = await autenticacaoRecente(req);
      return abrirPedido(sessao.usuario.id, body, sessao.authTime);
    }
    return abrirPedido((await getUsuarioAutenticado(req)).id, body);
  });
}
