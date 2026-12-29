"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api/client";
import type { Contratacao } from "@/lib/api/types";
import { useAuth } from "@/lib/firebase/AuthProvider";
import { formatarData } from "@/lib/format";
import ContratacaoActions from "@/components/ContratacaoActions";
import { RegistrosContratacao } from "@/components/RegistrosContratacao";

function Acompanhamento({ servicoId, contratacaoId }: { servicoId: string; contratacaoId: string }) {
  const [contratacao, setContratacao] = useState<Contratacao | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const controle = new AbortController();
    const url = `/api/contratacoes/${encodeURIComponent(contratacaoId)}?servicoId=${encodeURIComponent(servicoId)}`;
    apiFetch<{ contratacao: Contratacao }>(url, { signal: controle.signal })
      .then(dados => { if (!controle.signal.aborted) setContratacao(dados.contratacao); })
      .catch(e => { if (!controle.signal.aborted) setErro(e.message); });
    return () => controle.abort();
  }, [servicoId, contratacaoId]);

  if (erro) return <p role="alert" className="p-6 text-red-700">{erro}</p>;
  if (!contratacao) return <p role="status" className="p-6">Carregando contratação…</p>;

  const { parte, servico, contratante, criadoEm } = contratacao;
  return <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-8 sm:py-10">
    <Link href={parte === "contratado" ? "/prestador" : "/contratacoes"} className="text-sm text-[#314c53] underline underline-offset-4">
      {parte === "contratado" ? "Voltar ao painel do prestador" : "Voltar às contratações"}
    </Link>
    <header className="rounded-xl bg-[#314c53] p-5 text-white sm:p-7">
      <h1 className="break-words text-2xl font-semibold">{servico.titulo}</h1>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
        <div><dt className="text-[#bbdec6]">Cliente</dt><dd className="break-words">{contratante.nome}</dd></div>
        <div><dt className="text-[#bbdec6]">Prestador</dt><dd className="break-words">{servico.contratado.nome}</dd></div>
        <div><dt className="text-[#bbdec6]">Solicitado em</dt><dd>{formatarData(criadoEm)}</dd></div>
      </dl>
    </header>
    <RegistrosContratacao id={contratacao.id} naoLidas={contratacao.naoLidas}
      resumo={<ContratacaoActions contratacao={contratacao} onUpdate={setContratacao} />} />
  </main>;
}

export default function AcompanhamentoPage() {
  const { id, contratacaoId } = useParams<{ id: string; contratacaoId: string }>();
  const { usuario } = useAuth();
  if (!usuario) return null;
  return <Acompanhamento key={JSON.stringify([usuario.id, id, contratacaoId])} servicoId={id} contratacaoId={contratacaoId} />;
}
