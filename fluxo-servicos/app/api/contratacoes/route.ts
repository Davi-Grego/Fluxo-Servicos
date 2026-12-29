import { NextRequest, NextResponse } from "next/server";
import { StatusContratacao } from "@prisma/client";
import { contratacaoService } from "@/lib/services/contratacaoService";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { tratarErro } from "@/lib/http/tratarErro";

// Painéis:
//   ?papel=contratante  -> contratações que eu fiz
//   ?papel=contratado   -> pedidos recebidos nos meus serviços
//   sem papel           -> as duas (histórico completo)
// ?status=CONCLUIDA etc. filtra por status em qualquer caso.
export async function GET(req: NextRequest) {
  try {
    const usuario = await getUsuarioAutenticado(req);
    const { searchParams } = new URL(req.url);

    const statusParam = searchParams.get("status");
    const status =
      statusParam && Object.values(StatusContratacao).includes(statusParam as StatusContratacao)
        ? (statusParam as StatusContratacao)
        : undefined;

    const papelParam = searchParams.get("papel");
    const papel =
      papelParam === "contratante" || papelParam === "contratado" ? papelParam : undefined;

    const tamanho = Number(searchParams.get("pageSize"));
    const pageSize = Number.isSafeInteger(tamanho) && tamanho > 0 ? Math.min(tamanho, 100) : 20;
    const pagina = Number(searchParams.get("page"));
    const page = Number.isSafeInteger(pagina) && pagina > 0 ? pagina : 1;
    if ((page - 1) * pageSize > Number.MAX_SAFE_INTEGER) {
      return NextResponse.json({ contratacoes: [], temMais: false });
    }

    if (searchParams.get("visao") === "painel") {
      const dados = await contratacaoService.painel(usuario.id, papelParam, searchParams.get("grupo"), page, searchParams.get("mes"));
      return NextResponse.json(dados, { headers: { "Cache-Control": "private, no-store" } });
    }

    const dados = await contratacaoService.listar(usuario.id, { status, papel, page, pageSize });
    return NextResponse.json(dados);
  } catch (err) {
    return tratarErro(err);
  }
}

// RF08 — solicitar contratação (qualquer usuário logado, exceto dono do serviço)
export async function POST(req: NextRequest) {
  try {
    const usuario = await getUsuarioAutenticado(req);
    const { servicoId, quantidade, adicionais, totalEsperado } = await req.json();
    const contratacao = await contratacaoService.criar(usuario.id, servicoId, quantidade, adicionais, totalEsperado);
    return NextResponse.json({ contratacao }, { status: 201 });
  } catch (err) {
    return tratarErro(err);
  }
}