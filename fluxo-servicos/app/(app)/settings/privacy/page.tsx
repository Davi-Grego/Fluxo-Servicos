"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LinksDocumentos } from "@/components/LinksDocumentos";
import { reauthenticateWithPopup } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase/client";
import { apiFetch } from "@/lib/api/client";
import { contatoPrivacidade, statusPedido, tiposPedido } from "@/lib/privacy/documentos";

type Dados = {
  conta: { nome: string; email: string; papel: string; visivel: boolean };
  perfil: { bio?: string; telefone?: string; localizacao?: string; exibirContatos?: boolean } | null;
  aceites: { documento: string; versao: string; tipo: string; criadoEm: string }[];
};
type Pedido = { id: string; tipo: keyof typeof tiposPedido; status: keyof typeof statusPedido; resposta?: string; prazoEm?: string };
type Lista = { itens: Pedido[]; proximo: string | null };

const input = "w-full rounded-lg border border-[#314c53]/30 bg-white px-3 py-2";
const button = "rounded-lg bg-[#314c53] px-4 py-2 text-white disabled:opacity-50";
const section = "space-y-4 rounded-xl border border-[#314c53]/15 bg-white p-5";

export default function PrivacySettings() {
  const [dados, setDados] = useState<Dados>();
  const [lista, setLista] = useState<Lista>();
  const [tipo, setTipo] = useState<keyof typeof tiposPedido>("ACESSO");
  const [motivo, setMotivo] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    const controle = new AbortController();
    apiFetch<Dados>("/api/privacy", { signal: controle.signal })
      .then(setDados).catch(e => { if (!controle.signal.aborted) setErro(e.message); });
    return () => controle.abort();
  }, []);

  async function agir(fn: () => Promise<void>) {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try { await fn(); }
    catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível concluir."); }
    finally { setOcupado(false); }
  }

  async function carregar(cursor?: string) {
    const pagina = await apiFetch<Lista>("/api/privacy/requests" + (cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""));
    setLista(anterior => cursor && anterior ? { ...pagina, itens: [...anterior.itens, ...pagina.itens] } : pagina);
  }

  return <main className="mx-auto max-w-3xl space-y-6 px-5 py-8">
    <header><h1 className="text-3xl font-semibold">Privacidade e Dados</h1><p className="mt-2 text-[#314c53]">Consulte sua conta, ajuste a visibilidade ou envie solicitações ao responsável.</p></header>
    {erro && <p role="alert" className="text-red-800">{erro}</p>}
    {mensagem && <p role="status">{mensagem}</p>}
    {dados ? <form className={section} onSubmit={e => {
      e.preventDefault();
      void agir(async () => {
        const atualizado = await apiFetch<Dados>("/api/privacy", { method: "PATCH", body: JSON.stringify({
          nome: dados.conta.nome, visivel: dados.conta.visivel, exibirContatos: dados.perfil?.exibirContatos ?? false,
        }) });
        setDados(atualizado);
        setMensagem("Preferências e nome salvos.");
      });
    }}>
      <h2 className="text-xl font-semibold">Dados e visibilidade</h2>
      <label className="block">Nome <input className={input} value={dados.conta.nome} required maxLength={120}
        onChange={e => setDados({ ...dados, conta: { ...dados.conta, nome: e.target.value } })} /></label>
      <p>E-mail da conta: {dados.conta.email}. Para corrigi-lo, solicite a alteração pelo canal de privacidade.</p>
      <Link href="/perfil" prefetch={false} className="underline">Editar telefone, foto, biografia e localização</Link>
      <label className="block"><input type="checkbox" checked={dados.conta.visivel}
        onChange={e => setDados({ ...dados, conta: { ...dados.conta, visivel: e.target.checked } })} /> Exibir meu perfil</label>
      <label className="block"><input type="checkbox" checked={dados.perfil?.exibirContatos ?? false}
        onChange={e => setDados({ ...dados, perfil: { bio: dados.perfil?.bio, telefone: dados.perfil?.telefone,
          localizacao: dados.perfil?.localizacao, exibirContatos: e.target.checked } })} /> Mostrar e-mail e telefone no perfil visível</label>
      <button className={button} disabled={ocupado}>Salvar</button>
    </form> : !erro && <p role="status">Carregando seus dados…</p>}
    <section className={section}>
      <h2 className="text-xl font-semibold">Exportação</h2>
      <button disabled={ocupado} className={button} onClick={() => void agir(async () => {
        const dadosExportados = await apiFetch("/api/privacy/export");
        const url = URL.createObjectURL(new Blob([JSON.stringify(dadosExportados, null, 2)], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "fluxo-meus-dados.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      })}>Baixar meus dados em JSON</button>
      <p className="text-sm">Você pode pedir material adicional pelo canal de privacidade. Registros compartilhados exigem avaliação para proteger outras pessoas.</p>
    </section>
    <section className={section}>
      <h2 className="text-xl font-semibold">Consentimentos e documentos</h2>
      <p>Esta versão utiliza mecanismos essenciais e não oferece finalidades opcionais de rastreamento.</p>
      <LinksDocumentos />
      <ul className="list-inside list-disc">{dados?.aceites.map(a => <li key={a.documento+a.versao}>
        {a.documento} {a.versao} · {new Date(a.criadoEm).toLocaleDateString("pt-BR")}
      </li>)}</ul>
    </section>
    <form className={section} onSubmit={e => {
      e.preventDefault();
      void agir(async () => {
        if (tipo === "ELIMINAR_CONTA") {
          if (!auth.currentUser) throw new Error("Entre novamente com Google.");
          await reauthenticateWithPopup(auth.currentUser, googleProvider);
        }
        await apiFetch("/api/privacy/requests", { method: "POST", body: JSON.stringify({ tipo, motivo, confirmacao }) });
        setConfirmacao("");
        setMotivo("");
        setMensagem("Solicitação recebida.");
        await carregar();
      });
    }}>
      <h2 className="text-xl font-semibold">Solicitações do titular</h2>
      <label className="block">Tipo <select className={input} value={tipo} onChange={e => {
        setTipo(e.target.value as keyof typeof tiposPedido); setConfirmacao("");
      }}>
        {Object.entries(tiposPedido).map(([id,nome]) => <option key={id} value={id}>{nome}</option>)}
      </select></label>
      <label className="block">Descrição opcional <textarea className={input} value={motivo} maxLength={1000} onChange={e => setMotivo(e.target.value)} /></label>
      {tipo === "ELIMINAR_CONTA" && <fieldset className="space-y-3 rounded border border-[#314c53]/20 p-3">
        <legend>Confirmação de exclusão</legend>
        <p>Após análise, você perderá acesso à conta, perfil e portfólio. Contratos e registros compartilhados podem ser mantidos para cumprir obrigações ou proteger direitos. Cópias de segurança são reconciliadas antes de uma restauração.</p>
        <label className="block">Digite EXCLUIR MINHA CONTA <input className={input} required value={confirmacao} onChange={e => setConfirmacao(e.target.value)} /></label>
      </fieldset>}
      <button className={button} disabled={ocupado || (tipo === "ELIMINAR_CONTA" && confirmacao !== "EXCLUIR MINHA CONTA")}>Enviar solicitação</button>
    </form>
    <section className={section}>
      <h2 className="text-xl font-semibold">Acompanhamento</h2>
      <button className={button} disabled={ocupado} onClick={() => void agir(() => carregar())}>Consultar solicitações</button>
      {lista && <ul className="space-y-3">{lista.itens.map(p => <li className="border-t pt-3" key={p.id}>
        <strong>{tiposPedido[p.tipo]}</strong> · {statusPedido[p.status]}
        {p.prazoEm && <span> · Prazo {new Date(p.prazoEm).toLocaleDateString("pt-BR")}</span>}
        {p.resposta && <p>{p.resposta}</p>}
      </li>)}</ul>}
      {lista && !lista.itens.length && <p>Nenhuma solicitação.</p>}
      {lista?.proximo && <button className="underline" disabled={ocupado} onClick={() => void agir(() => carregar(lista.proximo!))}>Carregar mais</button>}
      <a href={`mailto:${contatoPrivacidade}`} className="block underline">Contato de privacidade</a>
    </section>
  </main>;
}
