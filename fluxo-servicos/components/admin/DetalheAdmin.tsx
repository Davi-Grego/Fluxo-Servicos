"use client";

import Link from "next/link";
import type { ComponentType } from "react";
import { modulos, type ModuloAdmin } from "@/lib/admin/modulos";
import { useDadosAdmin } from "./useDadosAdmin";
import { UsuarioAdminDetalhe } from "./UsuarioAdminDetalhe";
import { ContratacaoAdminDetalhe, ServicoAdminDetalhe } from "./ServicoAdminDetalhe";
import { DenunciaAdminDetalhe } from "./DenunciaAdminDetalhe";

function Registro<T>({ url, Componente }: { url: string; Componente: ComponentType<{ inicial: T }> }) {
  const resultado = useDadosAdmin<T>(url);
  if (resultado?.erro) return <p role="alert" className="text-red-800">{resultado.erro}</p>;
  if (!resultado?.dados) return <p role="status">Carregando registro…</p>;
  return <article className="space-y-5 rounded-xl border border-[#314c53]/10 bg-white p-4 sm:p-6">
    <Componente inicial={resultado.dados} />
  </article>;
}

export function DetalheAdmin({ modulo, id }: { modulo: ModuloAdmin; id: string }) {
  const url = `/api/admin/${modulo}/${encodeURIComponent(id)}`;
  return <div className="space-y-4">
    <Link href={`/admin/${modulo}`} prefetch={false} className="text-sm text-[#314c53] underline underline-offset-4">
      Voltar para {modulos[modulo].titulo.toLowerCase()}
    </Link>
    {modulo === "denuncias" ? <Registro url={url} Componente={DenunciaAdminDetalhe} />
      : modulo === "servicos" ? <Registro url={url} Componente={ServicoAdminDetalhe} />
      : modulo === "contratacoes" ? <Registro url={url} Componente={ContratacaoAdminDetalhe} />
      : <Registro url={url} Componente={UsuarioAdminDetalhe} />}
  </div>;
}
