"use client";

import { formatarData } from "@/lib/format";
import type { UsuarioAdmin } from "@/lib/admin/tipos";
import { Campo, LinkRegistro, classeAcao, useAcaoAdmin } from "./DetalhesComuns";

export function UsuarioAdminDetalhe({ inicial }: { inicial: UsuarioAdmin }) {
  const { registro, salvar, erro, ocupado } = useAcaoAdmin(`/api/admin/usuarios/${encodeURIComponent(inicial.id)}`, inicial,
    ["usuarios", "prestadores", "contratantes"]);
  return <>
    <h1 className="break-words text-2xl font-semibold">{registro.nome}</h1>
    <dl className="grid gap-3 sm:grid-cols-3">
      <Campo titulo="E-mail">{registro.email}</Campo>
      <Campo titulo="Papel">{registro.papel}</Campo>
      <Campo titulo="Cadastro">{formatarData(registro.criadoEm)}</Campo>
      <Campo titulo="Perfil">{registro.bloqueado ? "Bloqueado" : registro.visivel ? "Visível" : "Oculto"}</Campo>
      <Campo titulo="Atividade">{registro.contagens.servicos} serviços · {registro.contagens.contratacoes} contratações · {registro.contagens.denuncias} denúncias</Campo>
    </dl>
    {!registro.bloqueado && <div className="flex flex-wrap gap-2">
      <button className={classeAcao} disabled={ocupado} onClick={() => salvar({ acao: "visibilidade", visivel: !registro.visivel })}>
        {registro.visivel ? "Ocultar perfil" : "Tornar perfil visível"}
      </button>
      {registro.papel !== "ADMIN" && <button className={classeAcao} disabled={ocupado} onClick={() => salvar({ acao: "promover" })}>Tornar admin</button>}
    </div>}
    {erro && <p role="alert" className="text-red-800">{erro}</p>}
    <section className="space-y-2 border-t border-[#314c53]/15 pt-4">
      <h2 className="font-semibold">Movimentações recentes</h2>
      {registro.movimentacoes.length ? <ul className="space-y-2 text-sm">
        {registro.movimentacoes.map(m => <li key={m.modulo + m.id} className="flex flex-wrap justify-between gap-2">
          <LinkRegistro modulo={m.modulo} id={m.id}>{m.descricao}</LinkRegistro><time dateTime={m.criadoEm}>{formatarData(m.criadoEm)}</time>
        </li>)}
      </ul> : <p>Nenhuma movimentação registrada.</p>}
    </section>
  </>;
}
