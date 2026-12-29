import { type NextRequest } from "next/server";
import { confirmarOperadorFirebase, lerObjeto, operador, privado } from "@/lib/privacy/http";
import { atualizarPedido, executarExclusao, verPedido } from "@/lib/privacy/servico";

type Contexto = { params: Promise<{ id: string }> };

export function GET(req: NextRequest, { params }: Contexto) {
  return privado(async () => {
    await operador(req);
    return verPedido((await params).id);
  });
}
export function PATCH(req: NextRequest, { params }: Contexto) {
  return privado(async () => {
    const admin = await operador(req);
    const body = await lerObjeto(req);
    const { id } = await params;
    if (body.executar === true) {
      await confirmarOperadorFirebase(req);
      await executarExclusao(admin.id, id, body.justificativa);
    } else {
      await atualizarPedido(admin.id, id, body);
    }
    return verPedido(id);
  });
}
