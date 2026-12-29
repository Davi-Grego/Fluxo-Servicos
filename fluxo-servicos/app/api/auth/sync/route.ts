import { NextRequest, NextResponse } from "next/server";
import { adminCookie, criarTicketAdmin } from "@/lib/auth/adminTicket";
import { authService, ContaBloqueadaError, TermosPendentesError, TokenInvalidoError } from "@/lib/services/authService";

const headers = { "Cache-Control": "private, no-store" };

function origemLocal(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return null;
  try {
    const url = new URL(origin);
    const host = req.headers.get("host");
    return (url.protocol === "http:" || url.protocol === "https:") && url.host === host && url.origin === origin ? url : null;
  } catch {
    return null;
  }
}

function definirCookie(res: NextResponse, origem: URL, sessao: { valor: string; segundos: number } | null) {
  res.cookies.set(adminCookie, sessao?.valor ?? "", {
    httpOnly: true,
    secure: origem.protocol === "https:" || origem.hostname === "localhost",
    sameSite: "strict",
    path: "/admin",
    maxAge: sessao?.segundos ?? 0,
  });
  return res;
}

export async function POST(req: NextRequest) {
  const origem = origemLocal(req);
  if (!origem) return NextResponse.json({ error: "Origem inválida" }, { status: 403, headers });

  const dados: unknown = await req.json().catch(() => null);
  if (!dados || typeof dados !== "object" || !("token" in dados) || typeof dados.token !== "string") {
    return definirCookie(NextResponse.json({ error: "Token inválido" }, { status: 401, headers }), origem, null);
  }

  try {
    const { usuario, exp } = await authService.autenticarToken(dados.token, "aceite" in dados ? dados.aceite : undefined);
    const sessao = usuario.papel === "ADMIN" ? criarTicketAdmin(usuario.firebaseUid, exp) : null;
    return definirCookie(NextResponse.json({ usuario }, { headers }), origem, sessao);
  } catch (err) {
    if (err instanceof TermosPendentesError) return definirCookie(NextResponse.json({ termosPendentes: true }, { status: 428, headers }), origem, null);
    const [error, status] = err instanceof ContaBloqueadaError ? ["Conta bloqueada", 403]
      : err instanceof TokenInvalidoError ? ["Token inválido", 401] : ["Erro interno", 500];
    return definirCookie(NextResponse.json({ error }, { status, headers }), origem, null);
  }
}

export function DELETE(req: NextRequest) {
  const origem = origemLocal(req);
  if (!origem) return NextResponse.json({ error: "Origem inválida" }, { status: 403, headers });
  return definirCookie(new NextResponse(null, { status: 204, headers }), origem, null);
}
