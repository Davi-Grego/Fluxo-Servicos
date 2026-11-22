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
    if (!body || typeof body !== "object" || !("visivel" in body)) {
      return NextResponse.json({ error: "A visibilidade deve ser informada." }, { status: 422 });
    }
    return NextResponse.json(
      await adminService.definirVisibilidadeServico(id, body.visivel),
    );
  } catch (error: unknown) {
    return tratarErro(error);
  }
}
