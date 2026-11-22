import { NextRequest, NextResponse } from "next/server";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { tratarErro } from "@/lib/http/tratarErro";
import { adminService } from "@/lib/services/adminService";

export async function GET(req: NextRequest) {
  try {
    const usuario = await getUsuarioAutenticado(req);
    await adminService.verificarPrivilegios(usuario.id);
    return NextResponse.json(await adminService.obterPainel());
  } catch (error: unknown) {
    return tratarErro(error);
  }
}
