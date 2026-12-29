import { NextRequest } from "next/server";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { tratarErro } from "@/lib/http/tratarErro";
import { listarRegistros, publicar, confirmarLeitura } from "@/lib/services/registroService";

type Params = { params: Promise<{ id: string; canal: string }> };
export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id, canal } = await params;
    const u = await getUsuarioAutenticado(req);
    return Response.json(await listarRegistros(u.id, id, canal, req.nextUrl.searchParams));
  } catch (err) { return tratarErro(err); }
}
export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id, canal } = await params;
    const u = await getUsuarioAutenticado(req);
    return Response.json({ registro: await publicar(u.id, id, canal, (await req.json()).conteudo) }, { status: 201 });
  } catch (err) { return tratarErro(err); }
}
export async function PATCH(req: NextRequest, { params }: Params) {
  try {
    const { id, canal } = await params;
    const u = await getUsuarioAutenticado(req);
    await confirmarLeitura(u.id, id, canal, (await req.json()).ate);
    return new Response(null, { status: 204 });
  } catch (err) { return tratarErro(err); }
}
