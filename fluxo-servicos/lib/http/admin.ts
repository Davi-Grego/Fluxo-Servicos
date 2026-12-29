import { NextRequest, NextResponse } from "next/server";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { adminService } from "@/lib/services/adminService";
import { tratarErro } from "@/lib/http/tratarErro";

export async function responderAdmin(req: NextRequest, operacao: () => unknown) {
  try {
    adminService.verificarPrivilegios(await getUsuarioAutenticado(req));
    return NextResponse.json(await operacao(), { headers: { "Cache-Control": "private, no-store" } });
  } catch (erro) {
    return tratarErro(erro);
  }
}
