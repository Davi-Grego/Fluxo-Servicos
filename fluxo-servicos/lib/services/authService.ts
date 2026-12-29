import { prisma } from "@/lib/prisma";
import { termosAtivos } from "@/lib/privacy/ativacao";
import { versaoTermos } from "@/lib/privacy/documentos";
import { digestConta } from "@/lib/privacy/ledger";
import { getAdminAuth } from "@/lib/firebase/admin";
import { usuarioRepository } from "@/lib/repositories/usuarioRepository";

const EMAIL_ADMIN_INICIAL = "davigrns@gmail.com";

export class TokenInvalidoError extends Error {}
export class ContaBloqueadaError extends Error {}
export class TermosPendentesError extends Error {}

async function autenticarToken(token: string, aceite?: unknown) {
  let decoded;
  try {
    decoded = await getAdminAuth().verifyIdToken(token);
  } catch {
    throw new TokenInvalidoError();
  }

  let usuario = await usuarioRepository.buscarPorFirebaseUid(decoded.uid);
  if (!usuario && process.env.TCC_PRIVACY_LEDGER
    && await prisma.privacyDeletion.findUnique({ where: { digest: digestConta(decoded.uid) } })) {
    throw new ContaBloqueadaError();
  }
  if (usuario?.bloqueado) throw new ContaBloqueadaError();

  if (termosAtivos()) {
    const chave = { documento: "TERMOS", versao: versaoTermos };
    const aceitou = usuario && await prisma.legalAcceptance.findUnique({
      where: { usuarioId_documento_versao: { usuarioId: usuario.id, ...chave } },
      select: { usuarioId: true },
    });
    if (!aceitou && aceite !== versaoTermos) throw new TermosPendentesError();
    if (usuario && !aceitou) {
      await prisma.legalAcceptance.upsert({
        where: { usuarioId_documento_versao: { usuarioId: usuario.id, ...chave } },
        create: { usuarioId: usuario.id, ...chave, tipo: "ACEITE_CONTRATUAL" },
        update: {},
      });
    }
  }

  if (!usuario) {
    usuario = await prisma.usuario.create({ data: {
      firebaseUid: decoded.uid, email: decoded.email ?? "", nome: decoded.name ?? "",
      papel: decoded.email_verified && decoded.email?.trim().toLowerCase() === EMAIL_ADMIN_INICIAL
        ? "ADMIN" : "CONTRATANTE",
      perfil: { create: {} },
      ...(termosAtivos() ? { aceites: { create: {
        documento: "TERMOS", versao: versaoTermos, tipo: "ACEITE_CONTRATUAL",
      } } } : {}),
    } });
  }
  return { usuario, exp: decoded.exp, authTime: decoded.auth_time };
}

export const authService = {
  autenticarToken,
  async sincronizarUsuario(token: string) {
    return (await autenticarToken(token)).usuario;
  },
};
