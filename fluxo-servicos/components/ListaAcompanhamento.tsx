"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api/client";
import { urlAcompanhamento } from "@/lib/api/contratacoes";
import type { StatusContratacao } from "@/lib/api/types";
import { formatarData, formatarPreco } from "@/lib/format";
import type { Parte } from "@/lib/fluxo";
import { StatusBadge } from "./StatusBadge";

type Painel = {
  temMais: boolean;
  resumo: { concluidas: number; canceladas: number; ativas: number; totalCentavos: number } | null;
  contratacoes: {
    id: string;
    criadoEm: string;
    concluidoEm: string | null;
    status: StatusContratacao;
    naoLidas: number;
    contratante: { nome: string };
    servico: { id: string; titulo: string; contratado: { nome: string } };
  }[];
};

export function ListaAcompanhamento({ parte, mes }: { parte: Parte; mes?: string }) {
  const [grupo, setGrupo] = useState("ativas");
  const [pagina, setPagina] = useState(1);
  const [resultado, setResultado] = useState<{ chave: string; dados?: Painel; erro?: string }>();
  const filtros = new URLSearchParams({ visao: "painel", papel: parte, grupo, page: String(pagina) });
  if (mes) filtros.set("mes", mes);
  const chave = filtros.toString();
  useEffect(() => {
    const controle = new AbortController();
    apiFetch<Painel>(`/api/contratacoes?${chave}`, { signal: controle.signal })
      .then(dados => { if (!controle.signal.aborted) setResultado({ chave, dados }); })
      .catch(erro => { if (!controle.signal.aborted) setResultado({ chave, erro: erro.message }); });
    return () => controle.abort();
  }, [chave]);

  const dados = resultado?.chave === chave ? resultado.dados : undefined;
  const erro = resultado?.chave === chave ? resultado.erro : undefined;
  const opcoes = parte === "contratado"
    ? [["ativas", "Em andamento"], ["concluidas", "Concluídas no mês"], ["canceladas", "Canceladas ou recusadas"]]
    : [["ativas", "Em andamento"], ["historico", "Histórico"]];

  return <div className="mt-6 space-y-5">
    {dados?.resumo && <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {[
        ["Concluídas no mês", dados.resumo.concluidas],
        ["Total registrado no mês", formatarPreco(dados.resumo.totalCentavos / 100)],
        ["Canceladas ou recusadas no mês", dados.resumo.canceladas],
        ["Solicitações ativas", dados.resumo.ativas],
      ].map(([titulo, valor]) => <div key={titulo} className="rounded-lg border bg-white p-4">
        <dt className="text-xs text-[#314c53]">{titulo}</dt><dd className="mt-2 text-lg font-semibold">{valor}</dd>
      </div>)}
    </dl>}
    <nav aria-label="Filtrar contratações" className="flex flex-wrap gap-2">
      {opcoes.map(([valor, titulo]) => <button key={valor} type="button" aria-pressed={grupo === valor}
        className={`min-h-11 rounded border px-3 text-sm ${grupo === valor ? "bg-[#314c53] text-white" : "bg-white"}`}
        onClick={() => { setGrupo(valor); setPagina(1); }}>{titulo}</button>)}
    </nav>
    {erro ? <p role="alert">{erro}</p> : !dados ? <p role="status">Carregando…</p> :
      dados.contratacoes.length === 0 ? <p>Nenhuma contratação neste filtro.</p> :
        <ul className="space-y-3">{dados.contratacoes.map(contratacao => <li key={contratacao.id}>
          <Link href={urlAcompanhamento(contratacao.servico.id, contratacao.id)} prefetch={false}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#314c53]/15 bg-white p-4 hover:border-[#314c53]">
            <div className="min-w-0">
              <p className="break-words font-semibold">{contratacao.servico.titulo}</p>
              <p className="text-sm text-[#314c53]">
                {parte === "contratado" ? contratacao.contratante.nome : contratacao.servico.contratado.nome}
                {" · "}{formatarData(contratacao.concluidoEm ?? contratacao.criadoEm)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={contratacao.status} />
              {contratacao.naoLidas > 0 && <small>{contratacao.naoLidas} não lidas</small>}
            </div>
          </Link>
        </li>)}</ul>}
    {(pagina > 1 || dados?.temMais) && <nav aria-label="Paginação" className="flex items-center gap-4 text-sm">
      <button className="underline disabled:opacity-40" disabled={pagina === 1} onClick={() => setPagina(p => p - 1)}>Anterior</button>
      <span>Página {pagina}</span>
      <button className="underline disabled:opacity-40" disabled={!dados?.temMais} onClick={() => setPagina(p => p + 1)}>Próxima</button>
    </nav>}
  </div>;
}
