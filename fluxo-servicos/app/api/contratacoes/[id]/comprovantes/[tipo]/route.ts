import { NextRequest, NextResponse } from "next/server";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { RegraDeNegocioError } from "@/lib/errors";
import { tratarErro } from "@/lib/http/tratarErro";
import { anexar, obterArquivo } from "@/lib/services/comprovanteService";

type Params = { params: Promise<{ id: string; tipo: string }> };
type TipoComprovante = "pagamento" | "conclusao";

function validarTipo(tipo: string): TipoComprovante {
  if (tipo !== "pagamento" && tipo !== "conclusao") {
    throw new RegraDeNegocioError("Tipo de comprovante inválido.");
  }
  return tipo;
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const { id, tipo: tipoParam } = await params;
    const usuario = await getUsuarioAutenticado(req);
    const tamanho = Number(req.headers.get("content-length"));
    if (tamanho > 5.5 * 1024 * 1024) {
      return NextResponse.json({ error: "O comprovante deve ter até 5 MB." }, { status: 413 });
    }

    const comprovante = await anexar(usuario.id, id, validarTipo(tipoParam), req);
    return NextResponse.json({ comprovante });
  } catch (err) {
    return tratarErro(err);
  }
}

export async function GET(req: NextRequest, { params }: Params) {
  try {
    const { id, tipo: tipoParam } = await params;
    const usuario = await getUsuarioAutenticado(req);
    const comprovante = await obterArquivo(
      usuario.id,
      id,
      validarTipo(tipoParam),
    );
    return new Response(comprovante.body, {
      headers: {
        "Content-Type": comprovante.mime,
        "Content-Disposition": "attachment",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return tratarErro(err);
  }
}
