import { type NextRequest } from "next/server";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { privado } from "@/lib/privacy/http";
import { exportarTitular } from "@/lib/privacy/servico";
export function GET(req: NextRequest) {
  return privado(async () => exportarTitular((await getUsuarioAutenticado(req)).id), {
    "Content-Disposition": 'attachment; filename="fluxo-meus-dados.json"',
  });
}
