"use client";

import type { ContratacaoAdmin, ServicoAdmin } from "@/lib/admin/tipos";
import { unidades } from "@/lib/fluxo";
import { formatarData, formatarPreco, STATUS_LABEL } from "@/lib/format";
import { Campo, LinkRegistro, classeAcao, useAcaoAdmin } from "./DetalhesComuns";

export function ServicoAdminDetalhe({ inicial }: { inicial: ServicoAdmin }) {
  const { registro, salvar, erro, ocupado } = useAcaoAdmin(`/api/admin/servicos/${encodeURIComponent(inicial.id)}`, inicial,
    ["servicos", "dashboard"]);
  return <>
    <h1 className="break-words text-2xl font-semibold">{registro.titulo}</h1>
    <p className="whitespace-pre-wrap break-words">{registro.descricao}</p>
    <dl className="grid gap-3 sm:grid-cols-3">
      <Campo titulo="Prestador"><LinkRegistro modulo="usuarios" id={registro.contratado.id}>{registro.contratado.nome}</LinkRegistro></Campo>
      <Campo titulo="Categoria">{registro.categoria.nome}</Campo>
      <Campo titulo="Preço">{formatarPreco(registro.preco)} / {unidades[registro.unidade]}</Campo>
      <Campo titulo="Anúncio">{registro.arquivadoEm ? "Arquivado" : registro.visivel ? "Visível" : "Oculto"}</Campo>
      <Campo titulo="Criado em">{formatarData(registro.criadoEm)}</Campo>
    </dl>
    {!registro.arquivadoEm && <button className={classeAcao} disabled={ocupado} onClick={() => salvar({ visivel: !registro.visivel })}>
      {registro.visivel ? "Ocultar serviço" : "Tornar visível"}
    </button>}
    {erro && <p role="alert" className="text-red-800">{erro}</p>}
  </>;
}

export function ContratacaoAdminDetalhe({ inicial: registro }: { inicial: ContratacaoAdmin }) {
  const { servico, contratante } = registro;
  return <>
    <h1 className="break-words text-2xl font-semibold">{servico.titulo}</h1>
    <dl className="grid gap-3 sm:grid-cols-3">
      <Campo titulo="Serviço"><LinkRegistro modulo="servicos" id={servico.id}>{servico.titulo}</LinkRegistro></Campo>
      <Campo titulo="Contratante"><LinkRegistro modulo="usuarios" id={contratante.id}>{contratante.nome}</LinkRegistro></Campo>
      <Campo titulo="Prestador"><LinkRegistro modulo="usuarios" id={servico.contratado.id}>{servico.contratado.nome}</LinkRegistro></Campo>
      <Campo titulo="Etapa">{STATUS_LABEL[registro.status]}</Campo>
      <Campo titulo="Solicitada em">{formatarData(registro.criadoEm)}</Campo>
      {registro.concluidoEm && <Campo titulo="Concluída em">{formatarData(registro.concluidoEm)}</Campo>}
      {registro.unitarioCentavos !== null && <Campo titulo="Preço acordado">{formatarPreco(registro.unitarioCentavos / 100)} / {unidades[registro.unidade]}</Campo>}
      {registro.quantidade !== null && <Campo titulo="Quantidade">{registro.quantidade}</Campo>}
      <Campo titulo="Total">{registro.totalCentavos === null ? "Valor histórico indisponível" : formatarPreco(registro.totalCentavos / 100)}</Campo>
    </dl>
  </>;
}
