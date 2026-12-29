"use client";

import Link from "next/link";
import { useDadosAdmin } from "@/components/admin/useDadosAdmin";

type Painel = { usuariosAtivos: number; denunciasPendentes: number; servicosVisiveis: number };

export function PainelAdmin() {
  const resultado = useDadosAdmin<Painel>("/api/admin/dashboard");
  const dados = resultado?.dados;
  return <>
    <h1 className="mb-6 text-3xl font-semibold">Painel administrativo</h1>
    {resultado?.erro ? <p role="alert">{resultado.erro}</p> : !dados ? <p role="status">Carregando indicadores…</p> :
      <section aria-label="Indicadores" className="grid gap-4 sm:grid-cols-3">
        {[
          ["Usuários ativos", dados.usuariosAtivos, "usuarios"],
          ["Denúncias pendentes", dados.denunciasPendentes, "denuncias"],
          ["Serviços visíveis", dados.servicosVisiveis, "servicos"],
        ].map(([titulo, numero, destino]) => <Link key={destino} href={`/admin/${destino}`} prefetch={false}
          className="rounded-2xl border border-[#314c53]/10 bg-white p-5 shadow-sm hover:border-[#314c53]">
          <p className="text-sm text-[#314c53]">{titulo}</p><p className="mt-2 text-3xl font-semibold">{numero}</p>
        </Link>)}
      </section>}
  </>;
}
