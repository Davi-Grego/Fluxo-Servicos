import { NextResponse, type NextRequest } from "next/server";
import { getUsuarioAutenticado } from "@/lib/auth/getUsuarioAutenticado";
import { adminService } from "@/lib/services/adminService";
import { authService } from "@/lib/services/authService";
import { getAdminAuth } from "@/lib/firebase/admin";
import { NaoAutorizadoError, RegraDeNegocioError } from "@/lib/errors";
import { tratarErro } from "@/lib/http/tratarErro";

const headers = { "Cache-Control": "private, no-store" };
export async function privado<T>(operacao: () => Promise<T>, extras: Record<string,string> = {}) {
  try {
    return NextResponse.json(await operacao(), { headers: { ...headers, ...extras } });
  } catch (erro) {
    const res = tratarErro(erro);
    res.headers.set("Cache-Control", headers["Cache-Control"]);
    return res;
  }
}

export async function lerObjeto(req: NextRequest) {
  const body: unknown = await req.json().catch(() => null);
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new RegraDeNegocioError("Dados inválidos.");
  }
  return body as Record<string, unknown>;
}

export async function operador(req: NextRequest) {
  const usuario = await getUsuarioAutenticado(req);
  adminService.verificarPrivilegios(usuario);
  return usuario;
}

export async function autenticacaoRecente(req: NextRequest) {
  const token = req.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/)?.[1];
  if (!token) throw new NaoAutorizadoError("Confirme sua identidade.");
  const sessao = await authService.autenticarToken(token);
  const idade = Math.floor(Date.now() / 1000) - sessao.authTime;
  if (!Number.isFinite(idade) || idade < 0 || idade > 300) {
    throw new NaoAutorizadoError("Entre novamente com Google para confirmar sua identidade.");
  }
  return sessao;
}

export async function confirmarOperadorFirebase(req: NextRequest) {
  const sessao = await autenticacaoRecente(req);
  adminService.verificarPrivilegios(sessao.usuario);
  const token = req.headers.get("authorization")?.slice(7) ?? "";
  try {
    await getAdminAuth().verifyIdToken(token, true);
  } catch {
    throw new NaoAutorizadoError("Não foi possível confirmar a sessão administrativa no Firebase.");
  }
  return sessao.usuario;
}
