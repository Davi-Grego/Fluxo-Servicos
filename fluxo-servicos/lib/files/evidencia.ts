import { randomUUID } from "node:crypto";
import { mkdir, open, unlink } from "node:fs/promises";
import { join } from "node:path";
import { RegraDeNegocioError } from "@/lib/errors";

const limite = 5 * 1024 * 1024;
export const pastaEvidencias = () => process.env.TCC_EVIDENCIAS_DIR ?? "/data/evidencias";

function limitado(stream: ReadableStream<Uint8Array>, max: number) {
  let tamanho = 0;
  return stream.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(bloco, saida) {
      tamanho += bloco.length;
      if (tamanho > max) throw new RegraDeNegocioError("O comprovante deve ter até 5 MiB.");
      saida.enqueue(bloco);
    },
  }));
}

function validar(tipo: string, inicio: Buffer, fim: Buffer, tamanho: number) {
  const assinatura = (hex: string) => inicio.subarray(0, hex.length / 2).equals(Buffer.from(hex, "hex"));
  const valido =
    (tipo === "image/png" && assinatura("89504e470d0a1a0a") && inicio.toString("ascii", 12, 16) === "IHDR" && fim.subarray(-12).toString("hex") === "0000000049454e44ae426082") ||
    (tipo === "image/jpeg" && assinatura("ffd8ff") && fim.subarray(-2).toString("hex") === "ffd9") ||
    (tipo === "image/webp" && tamanho >= 20 && inicio.toString("ascii", 0, 4) === "RIFF" &&
      inicio.readUInt32LE(4) + 8 === tamanho && inicio.toString("ascii", 8, 12) === "WEBP" &&
      ["VP8 ", "VP8L", "VP8X"].includes(inicio.toString("ascii", 12, 16))) ||
    (tipo === "application/pdf" && /^%PDF-\d\.\d/.test(inicio.toString("ascii")) && /%%EOF\s*$/.test(fim.toString("latin1")));
  if (!valido) throw new RegraDeNegocioError("Conteúdo inválido. Use JPG, PNG, WebP ou PDF.");
}

export async function guardar(req: Request) {
  let tipo = req.headers.get("content-type") ?? "";
  if (!req.body) throw new RegraDeNegocioError("Anexe um comprovante.");
  let stream: ReadableStream<Uint8Array> = req.body;
  if (tipo.startsWith("multipart/form-data")) {
    const form = await new Response(limitado(stream, limite + 16384), { headers: { "content-type": tipo } })
      .formData().catch(() => { throw new RegraDeNegocioError("Formulário inválido ou acima de 5 MiB."); });
    const arquivo = form.get("comprovante");
    if (!(arquivo instanceof File)) throw new RegraDeNegocioError("Selecione um arquivo.");
    stream = arquivo.stream();
    tipo = arquivo.type;
  }
  if (!["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(tipo))
    throw new RegraDeNegocioError("Tipo de comprovante não permitido.");
  const pasta = pastaEvidencias();
  await mkdir(pasta, { recursive: true, mode: 0o700 });
  const chave = randomUUID();
  const caminho = join(pasta, chave);
  const arquivo = await open(caminho, "wx+", 0o600);
  try {
    const leitor = limitado(stream, limite).getReader();
    let tamanho = 0;
    try {
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        await arquivo.writeFile(value);
        tamanho += value.length;
      }
    } finally { leitor.releaseLock(); }
    const inicio = Buffer.alloc(Math.min(24, tamanho));
    const fim = Buffer.alloc(Math.min(128, tamanho));
    await arquivo.read(inicio, 0, inicio.length, 0);
    await arquivo.read(fim, 0, fim.length, tamanho - fim.length);
    validar(tipo, inicio, fim, tamanho);
    await arquivo.sync();
    const dir = await open(pasta, "r");
    try { await dir.sync(); } finally { await dir.close(); }
    return { chave, tipo };
  } catch (erro) {
    await unlink(caminho);
    throw erro;
  } finally { await arquivo.close(); }
}
