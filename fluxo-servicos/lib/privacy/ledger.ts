import { createHash } from "node:crypto";
import { open, readFile } from "node:fs/promises";
import { prisma } from "@/lib/prisma";

export function digestConta(uid: string) {
  return createHash("sha256").update(uid).digest("hex");
}

async function lerLedger(arquivo: string) {
  const linhas = (await readFile(arquivo, "utf8")).trim().split("\n").filter(Boolean);
  if (linhas.some(linha => !/^[a-f0-9]{64}$/.test(linha))) throw new Error("Registro de exclusões inconsistente");
  return new Set(linhas);
}

export async function registrarExclusao(uid: string) {
  const arquivo = process.env.TCC_PRIVACY_LEDGER;
  if (!arquivo) throw new Error("Registro externo de exclusões indisponível");
  const digest = digestConta(uid);
  if (!(await lerLedger(arquivo)).has(digest)) {
    const fd = await open(arquivo, "a");
    try {
      await fd.write(digest + "\n");
      await fd.sync();
    } finally {
      await fd.close();
    }
  }
  return digest;
}

export async function verificarRestauracao() {
  const arquivo = process.env.TCC_PRIVACY_LEDGER;
  if (!arquivo) {
    if (process.env.TCC_PRIVACY_DELETE_ENABLED === "1") throw new Error("Configure o registro externo de exclusões");
    return;
  }
  const digest = await lerLedger(arquivo);
  if (!digest.size) return;
  const aplicadas = await prisma.privacyDeletion.findMany({ select: { digest: true } });
  for (const item of aplicadas) digest.delete(item.digest);
  if (digest.size) throw new Error("Restauracao bloqueada até reconciliar exclusões");
}
