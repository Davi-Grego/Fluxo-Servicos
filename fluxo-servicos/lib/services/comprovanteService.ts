import { open, unlink } from "node:fs/promises";
import { Readable } from "node:stream";
import { join } from "node:path";
import { guardar, pastaEvidencias } from "@/lib/files/evidencia";
import { participante } from "./contratacaoService";
import { contratacaoRepository as repo } from "@/lib/repositories/contratacaoRepository";
import { NaoAutorizadoError, NaoEncontradoError, RegraDeNegocioError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";

import { comprovantes, type TipoComprovante as Tipo } from "@/lib/fluxo";
export async function anexar(usuarioId: string, id: string, tipo: Tipo, req: Request) {
  const c = await participante(usuarioId, id);
  const pagamento = tipo === "pagamento";
  const { parte, etapas } = comprovantes[tipo];
  if (c.parte !== parte) throw new NaoAutorizadoError();
  if (!etapas.includes(c.status) || (pagamento ? c.comprovantePagamentoTipo : c.comprovanteConclusaoTipo))
    throw new RegraDeNegocioError("Anexo indisponível nesta etapa ou já registrado.");
  const arquivo = await guardar(req);
  try {
    await repo.transacao(async tx => {
      const alterada = await tx.contratacao.updateMany({ where: { id, status: c.status, ...(pagamento
        ? { contratanteId: usuarioId, comprovantePagamentoTipo: null }
        : { servico: { contratadoId: usuarioId }, comprovanteConclusaoTipo: null }) },
        data: pagamento ? { arquivoPagamento: arquivo.chave, comprovantePagamentoTipo: arquivo.tipo }
          : { arquivoConclusao: arquivo.chave, comprovanteConclusaoTipo: arquivo.tipo } });
      if (alterada.count !== 1) throw new RegraDeNegocioError("Etapa ou comprovante já alterado.");
      await tx.notificacao.create({ data: { usuarioId: c.outro, mensagem: `Comprovante de ${tipo} anexado.` } });
    });
  } catch (erro) {
    // Uma falha de resultado incerto deixa o arquivo para a reconciliação offline.
    if (erro instanceof RegraDeNegocioError) await unlink(join(pastaEvidencias(), arquivo.chave));
    throw erro;
  }
  return { tipo, mimeType: arquivo.tipo };
}

export async function obterArquivo(usuarioId: string, id: string, tipo: Tipo) {
  await participante(usuarioId, id);
  const c = await prisma.contratacao.findUniqueOrThrow({ where: { id }, select: {
    arquivoPagamento: true, arquivoConclusao: true, comprovantePagamentoTipo: true, comprovanteConclusaoTipo: true,
  } });
  const [chave, mime] = tipo === "pagamento" ? [c.arquivoPagamento, c.comprovantePagamentoTipo] : [c.arquivoConclusao, c.comprovanteConclusaoTipo];
  if (!mime) throw new NaoEncontradoError("Comprovante não encontrado.");
  if (chave) {
    const arquivo = await open(join(pastaEvidencias(), chave), "r");
    return { mime, body: Readable.toWeb(arquivo.createReadStream()) as ReadableStream<Uint8Array> };
  }
  const legado = await repo.get_comprovante(id, tipo);
  if (!legado?.conteudo) throw new NaoEncontradoError("Comprovante não encontrado.");
  return { mime, body: new Uint8Array(legado.conteudo) };
}
