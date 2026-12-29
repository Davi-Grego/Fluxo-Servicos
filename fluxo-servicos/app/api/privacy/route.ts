import { type NextRequest } from "next/server";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { privado, lerObjeto } from "@/lib/privacy/http";
import { corrigirDados, meusDados } from "@/lib/privacy/servico";

export function GET(req: NextRequest) {
  return privado(async () => meusDados((await getUsuarioAutenticado(req)).id));
}
export function PATCH(req: NextRequest) {
  return privado(async () => corrigirDados((await getUsuarioAutenticado(req)).id, await lerObjeto(req)));
}
