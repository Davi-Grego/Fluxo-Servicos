// app/api/admin/denuncias/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { adminService } from "@/lib/services/adminService";
import { tratarErro } from "@/lib/http/tratarErro";

export async function GET(req: NextRequest) {
  try {
    const usuario = await getUsuarioAutenticado(req);
    await adminService.verificarPrivilegios(usuario.id);
    const denuncias = await adminService.listarDenuncias();
    return NextResponse.json(denuncias);
  } catch (error: unknown) {
    return tratarErro(error);
  }
}