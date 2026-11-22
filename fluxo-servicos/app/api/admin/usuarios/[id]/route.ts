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
    if (!body || typeof body !== "object" || !("acao" in body)) {
      return NextResponse.json({ error: "Ação administrativa inválida." }, { status: 422 });
    }

    if (body.acao === "promover") {
      return NextResponse.json(await adminService.promoverUsuario(id));
    }
    if (body.acao === "visibilidade" && "visivel" in body) {
      return NextResponse.json(
        await adminService.definirVisibilidadeUsuario(id, body.visivel),
      );
    }
    return NextResponse.json({ error: "Ação administrativa inválida." }, { status: 422 });
  } catch (error: unknown) {
    return tratarErro(error);
  }
}
