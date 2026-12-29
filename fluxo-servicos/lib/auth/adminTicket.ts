import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";

export const adminCookie = "tcc_admin_page";
const MAX_SECONDS = 3600;
const processo = globalThis as typeof globalThis & { tccAdminKey?: Buffer };

function chave() {
  if (!processo.tccAdminKey) {
    const arquivo = process.env.TCC_ADMIN_SESSION_KEY_FILE;
    const valor = arquivo ? readFileSync(arquivo) : randomBytes(32);
    if (valor.length !== 32) throw new Error("Chave da sessão administrativa inválida.");
    processo.tccAdminKey = valor;
  }
  return processo.tccAdminKey;
}

function assinar(payload: string) {
  return createHmac("sha256", chave()).update(payload).digest();
}

// Esta sessão serve apenas para renderizar páginas. As APIs exigem o token Firebase.
export function criarTicketAdmin(firebaseUid: string, exp: number, agora = Math.floor(Date.now() / 1000)) {
  const fim = Math.min(exp, agora + MAX_SECONDS);
  if (!Number.isSafeInteger(fim) || fim <= agora) return null;
  const payload = Buffer.from(JSON.stringify([firebaseUid, fim])).toString("base64url");
  return { valor: payload + "." + assinar(payload).toString("base64url"), segundos: fim - agora };
}

export function verificarTicketAdmin(ticket: string, agora = Math.floor(Date.now() / 1000)) {
  if (!/^[A-Za-z0-9_-]{1,1024}\.[A-Za-z0-9_-]{43}$/.test(ticket)) return null;
  const [payload, assinatura] = ticket.split(".");
  const assinaturaBytes = Buffer.from(assinatura, "base64url");
  if (assinaturaBytes.length !== 32 || !timingSafeEqual(assinaturaBytes, assinar(payload))) return null;
  try {
    const [uid, exp] = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof uid === "string" && uid && Number.isSafeInteger(exp) && exp > agora ? uid : null;
  } catch {
    return null;
  }
}
