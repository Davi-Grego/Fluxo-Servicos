"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api/client";
import { STATUS_LABEL } from "@/lib/format";
import type { StatusContratacao } from "@/lib/api/types";

type Canal = "chat" | "notas" | "historico";
type Linha = { id: number; criadoEm: string; autor: { nome: string }; conteudo: string; origem?: string;
  anterior?: StatusContratacao; destino?: StatusContratacao; evidencia?: string };
type Pagina = { registros: Linha[]; temMais: boolean };
const titulos = { chat: "Chat", notas: "Work Notes", historico: "Histórico de etapas" };

function Lista({ url, canal, aoLer }: { url: string; canal: Canal; aoLer: () => void }) {
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [anteriores, setAnteriores] = useState(false);
  const [pronto, setPronto] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [conteudo, setConteudo] = useState("");
  const [erro, setErro] = useState("");
  const atualizar = useRef<() => Promise<void>>(async () => {});
  useEffect(() => {
    const controle = new AbortController();
    let ultimo: number | null = null;
    let reconhecido = 0;
    let consultando = false;
    let repetir = false;
    async function carregar() {
      if (document.hidden || controle.signal.aborted) return;
      if (consultando) { repetir = true; return; }
      consultando = true;
      try {
        let continuar;
        do {
          const inicial = ultimo === null;
          const pagina = await apiFetch<Pagina>(url + (inicial ? "" : `?depois=${ultimo}`), { signal: controle.signal });
          if (controle.signal.aborted) return;
          if (inicial) setAnteriores(pagina.temMais);
          if (pagina.registros.length) {
            setLinhas(lista => [...lista, ...pagina.registros]);
            ultimo = pagina.registros[pagina.registros.length - 1].id;
          } else { ultimo ??= 0; }
          continuar = !inicial && pagina.temMais;
        } while (continuar && !document.hidden);
        if (canal === "chat" && ultimo > reconhecido && !document.hidden) {
          await apiFetch(url, { method: "PATCH", body: JSON.stringify({ ate: ultimo }), signal: controle.signal });
          reconhecido = ultimo;
          aoLer();
        }
        setErro("");
        setPronto(true);
      } catch (e) { if (!controle.signal.aborted) setErro(e instanceof Error ? e.message : "Falha ao carregar."); }
      finally {
        consultando = false;
        if (repetir) { repetir = false; void carregar(); }
      }
    }
    atualizar.current = carregar;
    void carregar();
    const timer = canal === "chat" ? window.setInterval(carregar, 15000) : undefined;
    document.addEventListener("visibilitychange", carregar);
    return () => {
      controle.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", carregar);
    };
  }, [url, canal, aoLer]);

  async function mais() {
    setOcupado(true);
    try {
      const pagina = await apiFetch<Pagina>(url + `?antes=${linhas[0].id}`);
      setLinhas(lista => [...pagina.registros, ...lista]);
      setAnteriores(pagina.temMais);
    } catch (e) { setErro(e instanceof Error ? e.message : "Falha ao carregar."); }
    finally { setOcupado(false); }
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    try {
      await apiFetch(url, { method: "POST", body: JSON.stringify({ conteudo }) });
      setConteudo("");
      await atualizar.current();
    } catch (e) { setErro(e instanceof Error ? e.message : "Falha ao enviar."); }
    finally { setOcupado(false); }
  }

  return <section aria-label={titulos[canal]} className="space-y-3 rounded-lg bg-[#f7f8fc] p-4">
    {anteriores && <button className="underline" disabled={ocupado} onClick={mais}>Carregar anteriores</button>}
    {!linhas.length && <p className="text-sm">{pronto ? "Nenhum registro." : "Carregando…"}</p>}
    <ol className="max-h-80 space-y-3 overflow-auto">
      {linhas.map(l => <li key={l.id} className="rounded border border-[#314c53]/10 bg-white p-3 text-sm">
        <strong>{l.autor.nome}</strong> · <time dateTime={l.criadoEm}>{new Date(l.criadoEm).toLocaleString("pt-BR")}</time>
        {l.origem && <small> · {l.origem === "MANUAL" ? "Nota manual" : "Nota automática"}</small>}
        {l.destino && <p>{l.anterior ? STATUS_LABEL[l.anterior] : "Solicitado"} → {STATUS_LABEL[l.destino]}</p>}
        <p className="whitespace-pre-wrap break-words">{l.conteudo}</p>
        {l.evidencia && <small>{({ CONFIRMACAO: "Confirmação do participante", SOLICITACAO: "Solicitação registrada",
          CONCLUSAO: "Comprovante de execução", PAGAMENTO_E_CONCLUSAO: "Pagamento e execução confirmados" } as Record<string,string>)[l.evidencia]}</small>}
      </li>)}
    </ol>
    {canal !== "historico" && <form onSubmit={enviar} className="grid gap-2">
      <label>{canal === "chat" ? "Mensagem" : "Nova nota ou correção"}
        <textarea required maxLength={4000} className="block w-full rounded border bg-white p-2" value={conteudo} onChange={e => setConteudo(e.target.value)} />
      </label>
      <button className="justify-self-start rounded bg-[#314c53] px-4 py-2 text-sm text-white" disabled={!pronto || ocupado || !conteudo.trim()}>Enviar</button>
    </form>}
    {erro && <p role="alert">{erro} <button className="underline" onClick={() => atualizar.current()}>Tentar novamente</button></p>}
  </section>;
}

export function RegistrosContratacao({ id, naoLidas, resumo }: {
  id: string; naoLidas: number; resumo: React.ReactNode;
}) {
  const [canal, setCanal] = useState<Canal | "resumo">("resumo");
  const [lidas, setLidas] = useState(false);
  const aoLer = useCallback(() => setLidas(true), []);
  const secoes = { resumo: "Visão geral", ...titulos } as const;
  return <div className="overflow-hidden rounded-xl border border-[#314c53]/15 bg-white">
    <nav aria-label="Seções da contratação" className="flex flex-wrap gap-1 border-b border-[#314c53]/15 p-2">
      {(Object.keys(secoes) as (keyof typeof secoes)[]).map(secao =>
        <button key={secao} type="button" aria-pressed={canal === secao} aria-controls="painel-contratacao"
          className={`min-h-11 rounded px-3 py-2 text-sm ${canal === secao ? "bg-[#314c53] text-white" : "text-[#314c53] hover:bg-[#f7f8fc]"}`}
          onClick={() => setCanal(secao)}>
          {secoes[secao]}{secao === "chat" && !lidas && naoLidas > 0 ? ` (${naoLidas} não lidas)` : ""}
        </button>)}
    </nav>
    <div id="painel-contratacao" className="p-4 sm:p-6">
      <h2 className="mb-3 text-lg font-semibold">{secoes[canal]}</h2>
      {canal === "resumo" ? resumo :
        <Lista key={canal} url={`/api/contratacoes/${encodeURIComponent(id)}/registros/${canal}`} canal={canal} aoLer={aoLer} />}
    </div>
  </div>;
}
