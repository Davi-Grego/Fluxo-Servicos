"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { reauthenticateWithPopup } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase/client";
import { apiFetch } from "@/lib/api/client";
import { documentos, statusPedido, tiposPedido } from "@/lib/privacy/documentos";

type Pedido = { id: string; tipo: keyof typeof tiposPedido; status: keyof typeof statusPedido;
  prazoEm?: string; motivo?: string; resposta?: string; usuario?: { id: string; nome: string; email: string };
  acoes?: { acao: string; justificativa: string; criadoEm: string; operadorId: string }[] };
type Lista = { itens: Pedido[]; proximo: string | null };
type Aceite = { documento: string; versao: string; tipo: string; criadoEm: string };
const input = "w-full rounded-lg border border-[#314c53]/30 bg-white px-3 py-2";
const botao = "rounded-lg bg-[#314c53] px-4 py-2 text-white disabled:opacity-50";
const data = (valor: string) => new Date(valor).toLocaleString("pt-BR");

export function ListaPrivacidade() {
  const [status, setStatus] = useState("");
  const [tipo, setTipo] = useState("");
  const [cursor, setCursor] = useState("");
  const [lista, setLista] = useState<Lista>();
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(true);
  useEffect(() => {
    const c = new AbortController();
    const q = new URLSearchParams({ status, tipo, cursor });
    apiFetch<Lista>("/api/admin/privacy?" + q, { signal: c.signal })
      .then(p => { if (!c.signal.aborted) setLista(p); })
      .catch(e => { if (!c.signal.aborted) setErro(e.message); })
      .finally(() => { if (!c.signal.aborted) setOcupado(false); });
    return () => c.abort();
  }, [tipo,status,cursor]);
  function filtro(set: (value: string) => void, value: string) {
    setLista(undefined);
    setErro("");
    setOcupado(true);
    setCursor("");
    set(value);
  }

  return <section className="space-y-5">
    <h1 className="text-3xl font-semibold">Privacy &amp; Data Management</h1>
    <div className="grid gap-3 sm:grid-cols-2">
      <label>Status<select className={input} value={status} onChange={e => filtro(setStatus,e.target.value)}>
        <option value="">Todos</option>{Object.entries(statusPedido).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
      </select></label>
      <label>Solicitação<select className={input} value={tipo} onChange={e => filtro(setTipo,e.target.value)}>
        <option value="">Todas</option>{Object.entries(tiposPedido).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
      </select></label>
    </div>
    {erro && <p role="alert">{erro}</p>}
    {ocupado && <p role="status">Carregando solicitações…</p>}
    {lista && <ul className="grid gap-3">{lista.itens.map(p => <li key={p.id} className="rounded border bg-white p-3">
      <Link href={`/admin/privacy/${p.id}`} prefetch={false} className="underline">{tiposPedido[p.tipo]}</Link>
      <p>{statusPedido[p.status]} {p.prazoEm && `· Prazo ${data(p.prazoEm)}`}</p>
    </li>)}</ul>}
    {lista && !lista.itens.length && <p>Nenhuma solicitação.</p>}
    {cursor && <button className="mr-3 underline" onClick={() => { setCursor(""); setOcupado(true); }}>Primeira página</button>}
    {lista?.proximo && <button className="underline" disabled={ocupado} onClick={() => { setCursor(lista.proximo!); setOcupado(true); }}>Próxima página</button>}
    <h2 className="text-xl font-semibold">Versões atuais</h2>
    <ul>{documentos.map(d => <li key={d.documento}><Link href={d.href} prefetch={false} className="underline">{d.titulo} · {d.versao}</Link></li>)}</ul>
  </section>;
}

export function DetalhePrivacidade({ id }: { id: string }) {
  const [pedido,setPedido] = useState<Pedido>();
  const [aceites,setAceites] = useState<Aceite[]>();
  const [status,setStatus] = useState("EM_ANALISE");
  const [justificativa,setJustificativa] = useState("");
  const [resposta,setResposta] = useState("");
  const [prazo,setPrazo] = useState("");
  const [erro,setErro] = useState("");
  const [ocupado,setOcupado] = useState(false);
  const url = "/api/admin/privacy/" + encodeURIComponent(id);
  const preencher = useCallback((p: Pedido) => {
    setPedido(p);setResposta(p.resposta ?? "");setPrazo(p.prazoEm?.slice(0,10) ?? "");
  },[]);
  useEffect(() => {
    const c = new AbortController();
    apiFetch<Pedido>(url, { signal:c.signal }).then(p => { if (!c.signal.aborted) preencher(p); })
      .catch(e => { if (!c.signal.aborted) setErro(e.message); });
    return () => c.abort();
  },[url,preencher]);
  async function agir(fn: () => Promise<void>) {
    setErro("");setOcupado(true);
    try { await fn(); } catch(e) { setErro(e instanceof Error ? e.message : "Falha."); }
    finally { setOcupado(false); }
  }
  const aberto = pedido?.status === "ABERTO" || pedido?.status === "EM_ANALISE";
  const excluir = pedido?.tipo === "ELIMINAR_CONTA";
  return <section className="space-y-5">
    <Link href="/admin/privacy" prefetch={false} className="underline">Voltar às solicitações</Link>
    <h1 className="text-3xl font-semibold">Solicitação de privacidade</h1>
    {erro && <p role="alert">{erro}</p>}
    {pedido && <>
      <p>{tiposPedido[pedido.tipo]} · {statusPedido[pedido.status]}</p>
      <p>Titular: {pedido.usuario?.nome} · {pedido.usuario?.email}</p>
      {pedido.motivo && <p className="whitespace-pre-wrap">{pedido.motivo}</p>}
      {pedido.resposta && <p className="whitespace-pre-wrap">Resposta: {pedido.resposta}</p>}
      {pedido.prazoEm && <p>Prazo: {data(pedido.prazoEm)}</p>}
      {(aberto || pedido.status === "EM_EXECUCAO") && <form className="space-y-3 rounded-lg border bg-white p-4" onSubmit={e => {
        e.preventDefault();
        void agir(async () => preencher(await apiFetch<Pedido>(url, {method:"PATCH", body:JSON.stringify({status,justificativa,resposta,prazo:prazo||null})})));
      }}>
        {aberto && <>
          <label>Status<select className={input} value={status} onChange={e => setStatus(e.target.value)}>
            <option value="EM_ANALISE">Em análise</option>
            {!excluir && <option value="CONCLUIDO">Concluído</option>}
            <option value="INDEFERIDO">Indeferido</option>
          </select></label>
          <label>Prazo<input className={input} type="date" value={prazo} onChange={e => setPrazo(e.target.value)} /></label>
          <label>Resposta ao titular<textarea className={input} maxLength={1000} value={resposta} onChange={e => setResposta(e.target.value)} /></label>
        </>}
        <label>Justificativa interna<textarea className={input} required maxLength={1000} value={justificativa} onChange={e => setJustificativa(e.target.value)} /></label>
        {aberto && <button className={botao} disabled={ocupado}>Registrar decisão</button>}
        {excluir && pedido.status !== "ABERTO" && <button type="button" className={botao} disabled={ocupado || justificativa.trim().length < 10}
          onClick={() => void agir(async () => {
            if (!window.confirm("Confirma a decisão de exclusão e a revisão da retenção dos registros compartilhados?")) return;
            if (!auth.currentUser) throw new Error("Entre novamente.");
            await reauthenticateWithPopup(auth.currentUser, googleProvider);
            preencher(await apiFetch<Pedido>(url, {method:"PATCH",body:JSON.stringify({executar:true,justificativa})}));
          })}>Executar exclusão analisada</button>}
      </form>}
      <h2 className="text-xl font-semibold">Histórico administrativo</h2>
      <ul className="space-y-2">{pedido.acoes?.map(a => <li key={a.criadoEm+a.acao} className="border-t pt-2">{data(a.criadoEm)} · {a.acao} · {a.justificativa}</li>)}</ul>
      {pedido.usuario && <button className={botao} disabled={ocupado} onClick={() => void agir(async () => {
        setAceites(await apiFetch<Aceite[]>("/api/admin/privacy/acceptances?pedidoId="+encodeURIComponent(pedido.id)));
      })}>Consultar registros de aceite</button>}
      {aceites && <ul>{aceites.map(a => <li key={a.documento+a.versao}>{a.documento} {a.versao} · {a.tipo} · {data(a.criadoEm)}</li>)}</ul>}
    </>}
  </section>;
}
