"use client";

import { type FormEvent, useState } from "react";
import { apiFetch } from "@/lib/api/client";
import { apiFetchArquivo } from "@/lib/api/download";
import type { Contratacao } from "@/lib/api/types";
import { acoes, comprovantes, etapas, unidades, type TipoComprovante } from "@/lib/fluxo";
import { formatarPreco, STATUS_LABEL } from "@/lib/format";
import AvaliacaoModal from "./AvaliacaoModal";

interface Props {
  contratacao: Contratacao;
  onUpdate: (c: Contratacao) => void;
}

const extensaoPorTipo: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export default function ContratacaoActions({ contratacao, onUpdate }: Props) {
  const [modalAberto, setModalAberto] = useState(false);
  const [loading, setLoading] = useState(false);
  const [justificativa, setJustificativa] = useState("");
  const [erro, setErro] = useState("");

  const { parte, status } = contratacao;
  const podeAnexar = (tipo: TipoComprovante) =>
    comprovantes[tipo].parte === parte && comprovantes[tipo].etapas.includes(status);
  const podeAnexarPagamento = podeAnexar("pagamento");
  const podeAnexarConclusao = podeAnexar("conclusao");
  const opcoes = acoes[status]?.filter(acao => acao.parte === parte) ?? [];
  const etapa = etapas.indexOf(contratacao.status);
  async function atualizar() {
    const { contratacao: atual } = await apiFetch<{ contratacao: Contratacao }>(`/api/contratacoes/${contratacao.id}`);
    onUpdate(atual);
  }

  async function anexarComprovante(event: FormEvent<HTMLFormElement>, tipo: TipoComprovante) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const arquivo = formData.get("comprovante");
    if (!(arquivo instanceof File) || !arquivo.size) {
      setErro("Selecione um arquivo para anexar.");
      return;
    }

    setLoading(true);
    setErro("");
    try {
      await apiFetch(`/api/contratacoes/${contratacao.id}/comprovantes/${tipo}`, {
        method: "POST",
        body: arquivo,
      });
      await atualizar();
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Não foi possível anexar o comprovante.");
    } finally {
      setLoading(false);
    }
  }

  async function baixarComprovante(tipo: TipoComprovante, url: string) {
    setLoading(true);
    setErro("");
    try {
      const arquivo = await apiFetchArquivo(url);
      const objectUrl = URL.createObjectURL(arquivo);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `comprovante-${tipo}-${contratacao.id}.${extensaoPorTipo[arquivo.type] ?? "bin"}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Não foi possível baixar o comprovante.");
    } finally {
      setLoading(false);
    }
  }

  async function alterarStatus(novoStatus: Contratacao["status"]) {
    if (!confirm(`Registrar sua confirmação para “${STATUS_LABEL[novoStatus]}”?`)) return;

    setLoading(true);
    setErro("");
    try {
      const resposta = await apiFetch<{ contratacao: Contratacao }>(`/api/contratacoes/${contratacao.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: novoStatus, anterior: contratacao.status, justificativa, confirmado: true }),
      });
      setJustificativa("");
      onUpdate(resposta.contratacao);
    } catch (err: unknown) {
      setErro(err instanceof Error ? err.message : "Não foi possível atualizar o status.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 flex flex-col gap-4">
      <section className="space-y-2 text-sm">
        {contratacao.totalCentavos !== null && contratacao.unitarioCentavos !== null ? <>
          <p>{contratacao.quantidade} × {formatarPreco(contratacao.unitarioCentavos / 100)} por {unidades[contratacao.unidade]}</p>
          {contratacao.itens?.map(i => <p key={i.id}>{i.nome} · {formatarPreco(i.precoCentavos / 100)} <small>{i.descricao}</small></p>)}
          <strong>Total acordado {formatarPreco(contratacao.totalCentavos / 100)}</strong>
        </> : <p>Contratação anterior ao registro de preços. Valor acordado indisponível.</p>}
        <p className="pt-2 font-bold">{STATUS_LABEL[contratacao.status]}</p>
        {etapa >= 0 && <ol className="flex flex-wrap gap-1" aria-label="Etapas da contratação">
          {["Solicitado", ...etapas.map(e => STATUS_LABEL[e])].map((nome, indice) =>
            <li key={nome} aria-current={indice === etapa + 1 ? "step" : undefined}
              className={`rounded px-2 py-1 text-xs ${indice <= etapa + 1 ? "bg-[#314c53] text-white" : "bg-[#f7f8fc] text-[#314c53]"}`}>{nome}</li>)}
        </ol>}
      </section>
      {!!opcoes.length && <div className="space-y-2">
        <label className="text-sm">Justificativa{contratacao.status === "ACEITA" && " com data e horário combinados"}
          <textarea className="block w-full rounded border p-2" value={justificativa} maxLength={2000} onChange={e => setJustificativa(e.target.value)} />
        </label>
        <div className="flex flex-wrap gap-2">{opcoes.map(a => <button key={a.destino} type="button"
          className="rounded bg-[#314c53] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
          disabled={loading || !justificativa.trim()} onClick={() => alterarStatus(a.destino)}>{a.rotulo}</button>)}</div>
      </div>}
      {["ACEITA", "AGENDADA", "EM_ANDAMENTO", "EM_VALIDACAO"].includes(contratacao.status) && (
        <section className="grid gap-4 rounded-xl border border-[#314c53]/10 bg-[#f7f8fc] p-4 sm:grid-cols-2">
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#314c53]">Comprovante de pagamento</h4>
            {contratacao.comprovantePagamentoUrl ? (
              <button
                type="button"
                onClick={() => baixarComprovante("pagamento", contratacao.comprovantePagamentoUrl!)}
                disabled={loading}
                className="text-sm font-bold text-[#5a7f78] underline disabled:opacity-50"
              >
                Baixar comprovante anexado
              </button>
            ) : podeAnexarPagamento ? (
              <form onSubmit={(event) => anexarComprovante(event, "pagamento")} className="space-y-2">
                <input
                  type="file"
                  name="comprovante"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  required
                  className="block w-full text-xs text-[#314c53] file:mr-2 file:rounded-full file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-bold"
                />
                <button disabled={loading} className="rounded-sm bg-[#314c53] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                  {loading ? "Enviando..." : "Anexar pagamento"}
                </button>
              </form>
            ) : (
              <p className="text-xs text-[#314c53]/60">Aguardando comprovante do contratante.</p>
            )}
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#314c53]">Comprovante de conclusão</h4>
            {contratacao.comprovanteConclusaoUrl ? (
              <button
                type="button"
                onClick={() => baixarComprovante("conclusao", contratacao.comprovanteConclusaoUrl!)}
                disabled={loading}
                className="text-sm font-bold text-[#5a7f78] underline disabled:opacity-50"
              >
                Baixar comprovante anexado
              </button>
            ) : podeAnexarConclusao ? (
              <form onSubmit={(event) => anexarComprovante(event, "conclusao")} className="space-y-2">
                <input
                  type="file"
                  name="comprovante"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  required
                  className="block w-full text-xs text-[#314c53] file:mr-2 file:rounded-full file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-bold"
                />
                <button disabled={loading} className="rounded-sm bg-[#314c53] px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                  {loading ? "Enviando..." : "Anexar conclusão"}
                </button>
              </form>
            ) : (
              <p className="text-xs text-[#314c53]/60">Aguardando comprovante de conclusão do prestador.</p>
            )}
          </div>
        </section>
      )}

      {contratacao.status === "CONCLUIDA" &&
        parte === "contratante" &&
        !contratacao.avaliacaoFeitaPeloUsuario && (
          <button
            onClick={() => setModalAberto(true)}
            className="w-fit rounded-sm bg-[#bbdec6] px-4 py-2 text-xs font-bold uppercase tracking-widest text-[#010300] hover:bg-[#5a7f78] hover:text-white"
          >
            Avaliar serviço
          </button>
        )}

      {contratacao.status === "CONCLUIDA" && (
        <div className="flex flex-wrap gap-4">
          {contratacao.comprovantePagamentoUrl && (
            <button
              type="button"
              onClick={() => baixarComprovante("pagamento", contratacao.comprovantePagamentoUrl!)}
              disabled={loading}
              className="text-xs font-bold text-[#5a7f78] underline"
            >
              Baixar pagamento
            </button>
          )}
          {contratacao.comprovanteConclusaoUrl && (
            <button
              type="button"
              onClick={() => baixarComprovante("conclusao", contratacao.comprovanteConclusaoUrl!)}
              disabled={loading}
              className="text-xs font-bold text-[#5a7f78] underline"
            >
              Baixar conclusão
            </button>
          )}
        </div>
      )}

      {contratacao.avaliacoes.length > 0 && <section aria-label="Avaliações" className="space-y-2">
        <h3 className="font-semibold">Avaliações</h3>
        {contratacao.avaliacoes.map(avaliacao => <article key={avaliacao.id} className="rounded border p-3 text-sm">
          <p>{avaliacao.autor.nome} · {avaliacao.nota}/5</p>
          {avaliacao.comentario && <p className="whitespace-pre-wrap break-words">{avaliacao.comentario}</p>}
        </article>)}
      </section>}
      {erro && <p className="text-sm font-bold text-red-600" role="alert">{erro}</p>}

      {modalAberto && (
        <AvaliacaoModal
          contratacaoId={contratacao.id}
          onClose={() => setModalAberto(false)}
          onSuccess={() => atualizar().catch(() => setErro("Atualize para visualizar a avaliação."))}
        />
      )}
    </div>
  );
}
