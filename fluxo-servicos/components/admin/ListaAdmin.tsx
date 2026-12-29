"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { modulos, type ModuloAdmin } from "@/lib/admin/modulos";
import type { ItemAdmin } from "@/lib/admin/tipos";
import { formatarData, formatarPreco, STATUS_LABEL } from "@/lib/format";
import { unidades } from "@/lib/fluxo";
import { useCacheAdmin } from "./ContextoAdmin";

type Pagina = { itens: ItemAdmin[]; proximoCursor: string | null };

function resumo(item: ItemAdmin) {
  if ("alvoTipo" in item) return [item.alvoNome ?? "Alvo não encontrado", `${item.status} · ${item.denunciante.nome}`];
  if ("servico" in item) return [item.servico.titulo, `${STATUS_LABEL[item.status]} · ${item.contratante.nome}`];
  if ("categoria" in item) {
    return [item.titulo,
      `${item.contratado.nome} · ${item.categoria.nome} · ${formatarPreco(item.preco)} / ${unidades[item.unidade]} · ${item.visivel ? "Visível" : "Oculto"}`];
  }
  return [item.nome, `${item.papel} · ${item.visivel ? "Perfil visível" : "Perfil oculto"}`];
}

function Paginas({ url, modulo }: { url: string; modulo: ModuloAdmin }) {
  const [pagina, setPagina] = useState<Pagina>();
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const pedido = useRef<AbortController | null>(null);
  const cache = useCacheAdmin();

  const carregar = useCallback((cursor: string | null) => {
    if (pedido.current) return;
    const controle = new AbortController();
    pedido.current = controle;
    setOcupado(true);
    setErro("");
    const caminho = cursor ? url + "&cursor=" + encodeURIComponent(cursor) : url;
    void cache.ler<Pagina>(caminho, controle.signal)
      .then(dados => {
        if (!controle.signal.aborted) setPagina(anterior => ({
          ...dados, itens: cursor ? [...(anterior?.itens ?? []), ...dados.itens] : dados.itens,
        }));
      })
      .catch(e => { if (!controle.signal.aborted) setErro(e.message); })
      .finally(() => {
        if (pedido.current === controle) { pedido.current = null; setOcupado(false); }
      });
  }, [cache, url]);

  useEffect(() => {
    const inicio = setTimeout(() => carregar(null), 0);
    return () => {
      clearTimeout(inicio);
      pedido.current?.abort();
      pedido.current = null;
    };
  }, [carregar]);

  return <>
    {pagina && (pagina.itens.length ? <ul className="grid gap-3">
      {pagina.itens.map(item => {
        const [titulo, detalhe] = resumo(item);
        return <li key={item.id}>
          <Link href={`/admin/${modulo}/${encodeURIComponent(item.id)}`} prefetch={false}
            className="block rounded-xl border border-[#314c53]/10 bg-white p-4 hover:border-[#314c53]">
            <span className="block break-words font-semibold">{titulo}</span>
            <span className="block break-words text-sm text-[#314c53]">{detalhe}</span>
            <time dateTime={item.criadoEm} className="text-xs text-[#314c53]/75">{formatarData(item.criadoEm)}</time>
          </Link>
        </li>;
      })}
    </ul> : <p>Nenhum registro encontrado.</p>)}
    {ocupado && <p role="status">Carregando registros…</p>}
    {erro && <p role="alert" className="text-red-800">{erro}</p>}
    {(pagina?.proximoCursor || erro) && <button type="button" disabled={ocupado} onClick={() => carregar(pagina?.proximoCursor ?? null)}
      className="min-h-11 rounded-lg border border-[#314c53]/20 bg-white px-4 text-sm disabled:opacity-50">
      {erro ? "Tentar novamente" : "Carregar mais"}
    </button>}
  </>;
}

export function ListaAdmin({ modulo }: { modulo: ModuloAdmin }) {
  const config = modulos[modulo];
  const [texto, setTexto] = useState("");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("");
  const termo = texto.trim();
  useEffect(() => {
    const timer = setTimeout(() => setBusca(termo), 300);
    return () => clearTimeout(timer);
  }, [termo]);

  const parametros = new URLSearchParams({ q: busca, filtro });
  const url = `/api/admin/${modulo}?${parametros}`;
  return <section className="space-y-5">
    <h1 className="text-3xl font-semibold">{config.titulo}</h1>
    <div className="grid gap-3 rounded-xl border border-[#314c53]/10 bg-white p-4 sm:grid-cols-[2fr_1fr]">
      <label className="grid gap-1 text-sm">Pesquisar
        <input type="search" value={texto} maxLength={80} placeholder={config.busca} onChange={e => setTexto(e.target.value)}
          className="min-h-11 rounded-lg border border-[#314c53]/20 px-3" />
      </label>
      <label className="grid gap-1 text-sm">Filtro
        <select value={filtro} onChange={e => setFiltro(e.target.value)} className="min-h-11 rounded-lg border border-[#314c53]/20 px-3">
          <option value="">Todos</option>
          {Object.entries(config.filtros).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
        </select>
      </label>
    </div>
    {termo.length === 1 ? <p>Digite ao menos dois caracteres.</p> :
      termo !== busca ? <p role="status">Buscando…</p> : <Paginas key={url} url={url} modulo={modulo} />}
  </section>;
}
