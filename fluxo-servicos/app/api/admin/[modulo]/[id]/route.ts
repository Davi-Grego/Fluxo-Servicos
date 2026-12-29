import { NextRequest } from "next/server";
import { RegraDeNegocioError } from "@/lib/errors";
import { responderAdmin } from "@/lib/http/admin";
import { adminService } from "@/lib/services/adminService";

type Params = { params: Promise<{ modulo: string; id: string }> };

export function GET(req: NextRequest, { params }: Params) {
  return responderAdmin(req, async () => {
    const { modulo, id } = await params;
    return adminService.obter(modulo, id);
  });
}

export function PATCH(req: NextRequest, { params }: Params) {
  return responderAdmin(req, async () => {
    const { modulo, id } = await params;
    const body: unknown = await req.json().catch(() => { throw new RegraDeNegocioError("JSON inválido."); });
    return adminService.atualizar(modulo, id, body);
  });
}
