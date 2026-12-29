import type { Prisma, StatusContratacao } from "@prisma/client";
import { contratacaoRepository as repo } from "@/lib/repositories/contratacaoRepository";
import { NaoEncontradoError, NaoAutorizadoError, RegraDeNegocioError } from "@/lib/errors";
import { acoes, type Parte } from "@/lib/fluxo";
import { centavos, texto } from "./condicoes";

export async function participante(usuarioId: string, id: string, tx?: Prisma.TransactionClient) {
  const c = await repo.participantes(id, tx);
  if (!c) throw new NaoEncontradoError("Contratação não encontrada.");
  const parte = c.contratanteId === usuarioId ? "contratante" : c.servico.contratadoId === usuarioId ? "contratado" : null;
  if (!parte) throw new NaoAutorizadoError("Você não participa desta contratação.");
  return { ...c, parte, outro: parte === "contratado" ? c.contratanteId : c.servico.contratadoId };
}

type Resumo = NonNullable<Awaited<ReturnType<typeof repo.get_contratacao_by_id>>>;
function formatar(c: Resumo, usuarioId: string) {
  const { comprovantePagamentoTipo, comprovanteConclusaoTipo, ...dados } = c;
  return {
    ...dados,
    parte: c.contratanteId === usuarioId ? "contratante" as const : "contratado" as const,
    comprovantePagamentoUrl: comprovantePagamentoTipo ? `/api/contratacoes/${c.id}/comprovantes/pagamento` : null,
    comprovanteConclusaoUrl: comprovanteConclusaoTipo ? `/api/contratacoes/${c.id}/comprovantes/conclusao` : null,
    avaliacaoFeitaPeloUsuario: c.avaliacoes.some(a => a.autorId === usuarioId),
  };
}

async function registrar(tx: Prisma.TransactionClient, dados: Prisma.TransicaoUncheckedCreateInput) {
  return tx.transicao.create({ data: {
    ...dados,
    nota: { create: { contratacaoId: dados.contratacaoId, autorId: dados.autorId,
      origem: "TRANSICAO", conteudo: `${dados.anterior ?? "SOLICITADO"} → ${dados.destino}. ${dados.conteudo}` } },
  } });
}

export const contratacaoService = {
  async criar(contratanteId: string, servicoId: string, quantidade: number = 1, adicionais: unknown = [], esperado?: unknown) {
    if (typeof servicoId !== "string" || !servicoId) throw new RegraDeNegocioError("Informe o serviço.");
    if (!Array.isArray(adicionais) || adicionais.length > 40 || adicionais.some(id => typeof id !== "string") ||
        new Set(adicionais).size !== adicionais.length) throw new RegraDeNegocioError("Seleção de adicionais inválida.");
    if (!Number.isSafeInteger(quantidade) || quantidade < 1 || quantidade > 10000)
      throw new RegraDeNegocioError("Contrate de 1 a 10.000 unidades inteiras.");

    return repo.transacao(async tx => {
      const oferta = await repo.oferta(tx, servicoId, adicionais);
      if (!oferta) throw new NaoEncontradoError("Serviço indisponível.");
      if (oferta.contratadoId === contratanteId) throw new RegraDeNegocioError("Você não pode contratar seu serviço.");
      if (oferta.unidade === "FIXO" && quantidade !== 1) throw new RegraDeNegocioError("Preço fixo exige quantidade 1.");
      if (oferta.adicionais.length !== adicionais.length) throw new RegraDeNegocioError("Adicional indisponível neste serviço.");
      const unitarioCentavos = oferta.precoCentavos ?? centavos(oferta.preco);
      const totalCentavos = oferta.adicionais.reduce((v, a) => v + a.precoCentavos, quantidade * unitarioCentavos);
      if (totalCentavos > 2147483647) throw new RegraDeNegocioError("Valor total fora do limite.");
      if (esperado !== undefined && esperado !== totalCentavos)
        throw new RegraDeNegocioError("O preço da oferta mudou. Atualize a página para revisar o total.");
      const c = await tx.contratacao.create({ data: { servicoId, contratanteId, quantidade,
        unidade: oferta.unidade, unitarioCentavos, totalCentavos, itens: oferta.adicionais }, select: { id: true } });
      await registrar(tx, { contratacaoId: c.id, autorId: contratanteId, anterior: null, destino: "PENDENTE",
        conteudo: "Solicitação recebida.", evidencia: "SOLICITACAO" });
      await tx.notificacao.create({ data: { usuarioId: oferta.contratadoId, mensagem: "Nova solicitação de contratação." } });
      return formatar((await repo.get_contratacao_by_id(c.id, contratanteId, tx))!, contratanteId);
    });
  },

  async obter(usuarioId: string, id: string, servicoId?: string) {
    const c = await repo.get_contratacao_by_id(id, usuarioId);
    if (!c || (servicoId !== undefined && c.servicoId !== servicoId)) throw new NaoEncontradoError("Contratação não encontrada.");
    if (c.contratanteId !== usuarioId && c.servico.contratadoId !== usuarioId) throw new NaoAutorizadoError();
    return formatar(c, usuarioId);
  },

  painel(usuarioId: string, parte: string | null, grupo: string | null, pagina: number, mes: string | null) {
    const cliente = parte === "contratante";
    if (!cliente && parte !== "contratado") throw new RegraDeNegocioError("Painel inválido.");
    const grupos = cliente ? ["ativas", "historico"] : ["ativas", "concluidas", "canceladas"];
    if (!grupo || !grupos.includes(grupo)) throw new RegraDeNegocioError("Filtro inválido.");
    if (cliente) return repo.painel(usuarioId, parte, grupo, pagina);
    if (!mes || !/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(mes)) throw new RegraDeNegocioError("Mês inválido.");
    const [ano, numero] = mes.split("-").map(Number);
    // Os painéis usam o mês civil do servidor, em Brasília.
    const periodo = { gte: new Date(Date.UTC(ano, numero - 1, 1, 3)), lt: new Date(Date.UTC(ano, numero, 1, 3)) };
    return repo.painel(usuarioId, parte, grupo, pagina, periodo);
  },

  async listar(usuarioId: string, opcoes: { status?: StatusContratacao; papel?: Parte; page?: number; pageSize: number }) {
    const linhas = await repo.listar_por_usuario(usuarioId, opcoes);
    return { contratacoes: linhas.slice(0, opcoes.pageSize).map(c => formatar(c, usuarioId)), temMais: linhas.length > opcoes.pageSize };
  },

  async transicionar(usuarioId: string, id: string, destino: StatusContratacao, anterior: StatusContratacao,
    justificativa: unknown, confirmado: unknown) {
    const conteudo = texto(justificativa, "Justificativa", 2000);
    if (confirmado !== true || !Object.hasOwn(acoes, anterior)) throw new RegraDeNegocioError("Confirme a transição e a etapa de origem.");
    await repo.transacao(async tx => {
      const c = await participante(usuarioId, id, tx);
      const acao = acoes[anterior]?.find(a => a.destino === destino);
      if (!acao) throw new RegraDeNegocioError("Transição indisponível.");
      if (acao.parte !== c.parte) throw new NaoAutorizadoError("Participante sem permissão para esta transição.");
      if (c.status !== anterior) {
        const feita = await tx.transicao.findUnique({ where: { contratacaoId_destino: { contratacaoId: id, destino } } });
        if (feita?.anterior === anterior && feita.autorId === usuarioId && feita.conteudo === conteudo) return;
        throw new RegraDeNegocioError("A etapa mudou. Atualize a contratação.");
      }
      if (destino === "EM_VALIDACAO" && !c.comprovanteConclusaoTipo)
        throw new RegraDeNegocioError("Anexe o comprovante de execução.");
      if (destino === "CONCLUIDA" && !(c.comprovantePagamentoTipo && c.comprovanteConclusaoTipo))
        throw new RegraDeNegocioError("Anexe os comprovantes de pagamento e execução.");
      const alterada = await tx.contratacao.updateMany({ where: { id, status: anterior }, data: {
        status: destino, ...(destino === "CONCLUIDA" && { concluidoEm: new Date() }) } });
      if (alterada.count !== 1) throw new RegraDeNegocioError("Etapa alterada por outro participante.");
      await registrar(tx, { contratacaoId: id, autorId: usuarioId, anterior, destino, conteudo, evidencia: acao.evidencia });
      await tx.notificacao.create({ data: { usuarioId: c.outro, mensagem: `Etapa da contratação atualizada para ${destino}.` } });
    });
    return this.obter(usuarioId, id);
  },
};
