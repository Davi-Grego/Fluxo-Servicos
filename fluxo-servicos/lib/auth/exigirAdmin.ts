import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminCookie, verificarTicketAdmin } from "@/lib/auth/adminTicket";
import { usuarioRepository } from "@/lib/repositories/usuarioRepository";

export async function adminAtivo(cookie?: string) {
  const uid = cookie && verificarTicketAdmin(cookie);
  const usuario = uid ? await usuarioRepository.buscarPorFirebaseUid(uid) : null;
  return usuario?.papel === "ADMIN" && !usuario.bloqueado;
}

export async function exigirAdmin() {
  if (!await adminAtivo((await cookies()).get(adminCookie)?.value)) redirect("/");
}
