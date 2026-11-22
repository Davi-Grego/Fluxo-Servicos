import { NextRequest, NextResponse } from "next/server";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { tratarErro } from "@/lib/http/tratarErro";
import { adminService } from "@/lib/services/adminService";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const usuario = await getUsuarioAutenticado(req);
    await adminService.verificarPrivilegios(usuario.id);
    const { id } = await params;
    const body: unknown = await req.json();
    if (!body || typeof body !== "object" || !("status" in body)) {
      return NextResponse.json({ error: "O status deve ser informado." }, { status: 422 });
    }
    return NextResponse.json(
      await adminService.atualizarStatusDenuncia(id, body.status),
    );
  } catch (error: unknown) {
    return tratarErro(error);
  }
}
