"use client";

import type { DenunciaAdmin } from "@/lib/admin/tipos";
import { statusDenuncia } from "@/lib/admin/modulos";
import { formatarData } from "@/lib/format";
import { Campo, LinkRegistro, classeAcao, useAcaoAdmin } from "./DetalhesComuns";

export function DenunciaAdminDetalhe({ inicial }: { inicial: DenunciaAdmin }) {
  const { registro, salvar, erro, ocupado } = useAcaoAdmin(`/api/admin/denuncias/${encodeURIComponent(inicial.id)}`, inicial,
    ["denuncias", "dashboard"]);
  const moduloAlvo = registro.alvoTipo === "USUARIO" ? "usuarios" : "servicos";
  return <>
    <h1 className="break-words text-2xl font-semibold">Denúncia de {registro.alvoNome ?? "alvo não encontrado"}</h1>
    <dl className="grid gap-3 sm:grid-cols-3">
      <Campo titulo="Alvo">
        {registro.alvoNome ? <LinkRegistro modulo={moduloAlvo} id={registro.alvoId}>{registro.alvoNome}</LinkRegistro> : registro.alvoId}
      </Campo>
      <Campo titulo="Denunciante"><LinkRegistro modulo="usuarios" id={registro.denunciante.id}>{registro.denunciante.nome}</LinkRegistro></Campo>
      <Campo titulo="Registrada em">{formatarData(registro.criadoEm)}</Campo>
    </dl>
    <p className="whitespace-pre-wrap break-words rounded-lg bg-[#f7f8fc] p-4 text-sm">{registro.motivo}</p>
    <label className="grid w-fit gap-1 text-sm">Status da denúncia
      <select value={registro.status} disabled={ocupado} onChange={e => salvar({ status: e.target.value })} className={classeAcao}>
        {statusDenuncia.map(status => <option key={status} value={status}>{status}</option>)}
      </select>
    </label>
    {erro && <p role="alert" className="text-red-800">{erro}</p>}
  </>;
}
