"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api/client";
import { useAuth } from "@/lib/firebase/AuthProvider";

type Denuncia = {
  id: string;
  alvoTipo: string;
  alvoId: string;
  alvoNome: string;
  motivo: string;
  status: "PENDENTE" | "ANALISADA" | "RESOLVIDA";
  criadoEm: string;
  denunciante: { id: string; nome: string; email: string };
};

type Movimentacao = { tipo: string; descricao: string; criadoEm: string };

type UsuarioAtivo = {
  id: string;
  nome: string;
  email: string;
  papel: string;
  visivel: boolean;
  criadoEm: string;
  contagens: { servicos: number; contratacoes: number; denuncias: number };
  movimentacoes: Movimentacao[];
};

type ServicoAdmin = {
  id: string;
  titulo: string;
  preco: number;
  criadoEm: string;
  visivel: boolean;
  categoria: { nome: string };
  contratado: { id: string; nome: string };
};

type Painel = { usuarios: UsuarioAtivo[]; servicos: ServicoAdmin[]; denuncias: Denuncia[] };

const STATUS_DENUNCIA = ["PENDENTE", "ANALISADA", "RESOLVIDA"] as const;

function dataFormatada(data: string) {
  return new Date(data).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function moeda(valor: number) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function AdminPage() {
  const { usuario, carregando: carregandoAuth } = useAuth();
  const router = useRouter();
  const [painel, setPainel] = useState<Painel | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [atualizando, setAtualizando] = useState<string | null>(null);

  const buscarPainel = useCallback(() => apiFetch<Painel>("/api/admin/dashboard"), []);

  const carregarPainel = useCallback(async () => {
    try {
      setErro("");
      setPainel(await buscarPainel());
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível carregar o painel.");
    } finally {
      setCarregando(false);
    }
  }, [buscarPainel]);

  useEffect(() => {
    if (carregandoAuth) return;
    if (!usuario) {
      router.replace("/login");
      return;
    }
    if (usuario.papel !== "ADMIN") {
      router.replace("/discover");
      return;
    }
    let ativo = true;
    buscarPainel()
      .then((dados) => {
        if (ativo) {
          setErro("");
          setPainel(dados);
        }
      })
      .catch((error: unknown) => {
        if (ativo) {
          setErro(error instanceof Error ? error.message : "Não foi possível carregar o painel.");
        }
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [carregandoAuth, usuario, router, buscarPainel]);

  async function atualizar(path: string, body: unknown) {
    setAtualizando(path);
    setErro("");
    try {
      await apiFetch(path, { method: "PATCH", body: JSON.stringify(body) });
      await carregarPainel();
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível salvar a alteração.");
    } finally {
      setAtualizando(null);
    }
  }

  if (carregandoAuth || (usuario?.papel === "ADMIN" && carregando)) {
    return <main className="p-8 font-mono text-[#314c53]">Carregando painel...</main>;
  }
  if (!usuario || usuario.papel !== "ADMIN") return null;

  const denunciasPendentes = painel?.denuncias.filter((denuncia) => denuncia.status === "PENDENTE").length ?? 0;
  const servicosVisiveis = painel?.servicos.filter((servico) => servico.visivel).length ?? 0;

  return (
    <main className="min-h-screen px-5 py-8 font-mono text-[#010300] sm:px-8">
      <header className="mb-8">
        <p className="text-xs uppercase tracking-[0.2em] text-[#5a7f78]">Fluxo · Administração</p>
        <h1 className="mt-2 text-3xl font-semibold">Painel administrativo</h1>
        <p className="mt-2 text-sm text-[#314c53]/70">
          Gerencie denúncias, visibilidade e atividade da comunidade.
        </p>
      </header>

      {erro && (
        <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {erro}
        </p>
      )}

      {painel && (
        <>
          <section className="mb-10 grid gap-4 sm:grid-cols-3">
            <Resumo titulo="Usuários ativos" valor={painel.usuarios.length} />
            <Resumo titulo="Denúncias pendentes" valor={denunciasPendentes} />
            <Resumo titulo="Serviços visíveis" valor={servicosVisiveis} />
          </section>

          <section className="mb-12">
            <CabecalhoSecao titulo="Denúncias" total={painel.denuncias.length} />
            {painel.denuncias.length === 0 ? (
              <Vazio>Não há denúncias registradas.</Vazio>
            ) : (
              <div className="mt-4 grid gap-4">
                {painel.denuncias.map((denuncia) => (
                  <article key={denuncia.id} className="rounded-2xl border border-[#314c53]/10 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#5a7f78]">
                          {denuncia.alvoTipo.toLowerCase()} denunciado · {dataFormatada(denuncia.criadoEm)}
                        </p>
                        <h3 className="mt-1 font-semibold">{denuncia.alvoNome}</h3>
                        <p className="mt-1 text-sm text-[#314c53]">
                          Denunciante: {denuncia.denunciante.nome} · {denuncia.denunciante.email}
                        </p>
                      </div>
                      <select
                        aria-label={`Status da denúncia de ${denuncia.alvoNome}`}
                        value={denuncia.status}
                        disabled={atualizando === `/api/admin/denuncias/${denuncia.id}`}
                        onChange={(event) =>
                          void atualizar(`/api/admin/denuncias/${denuncia.id}`, { status: event.target.value })
                        }
                        className="rounded-lg border border-[#314c53]/20 bg-white px-3 py-2 text-sm"
                      >
                        {STATUS_DENUNCIA.map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </div>
                    <p className="mt-4 whitespace-pre-wrap rounded-xl bg-[#f7f8fc] p-4 text-sm leading-6">
                      {denuncia.motivo}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="mb-12">
            <CabecalhoSecao titulo="Usuários ativos e movimentações" total={painel.usuarios.length} />
            {painel.usuarios.length === 0 ? (
              <Vazio>Nenhum usuário ativo.</Vazio>
            ) : (
              <div className="mt-4 grid gap-4">
                {painel.usuarios.map((user) => {
                  const path = `/api/admin/usuarios/${user.id}`;
                  return (
                    <article key={user.id} className="rounded-2xl border border-[#314c53]/10 bg-white p-5 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <h3 className="font-semibold">{user.nome}</h3>
                          <p className="mt-1 text-sm text-[#314c53]/70">{user.email}</p>
                          <p className="mt-1 text-xs text-[#5a7f78]">
                            {user.papel} · membro desde {dataFormatada(user.criadoEm)}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={atualizando === path}
                            onClick={() => void atualizar(path, { acao: "visibilidade", visivel: !user.visivel })}
                            className="rounded-lg border border-[#314c53]/20 px-3 py-2 text-xs hover:bg-[#f7f8fc] disabled:opacity-50"
                          >
                            {user.visivel ? "Ocultar perfil" : "Tornar perfil visível"}
                          </button>
                          {user.papel !== "ADMIN" && (
                            <button
                              type="button"
                              disabled={atualizando === path}
                              onClick={() => void atualizar(path, { acao: "promover" })}
                              className="rounded-lg bg-[#314c53] px-3 py-2 text-xs text-white hover:bg-[#203a40] disabled:opacity-50"
                            >
                              Tornar admin
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2 text-xs text-[#314c53]">
                        <span className="rounded-full bg-[#f7f8fc] px-3 py-1">{user.contagens.servicos} serviços</span>
                        <span className="rounded-full bg-[#f7f8fc] px-3 py-1">{user.contagens.contratacoes} contratações</span>
                        <span className="rounded-full bg-[#f7f8fc] px-3 py-1">{user.contagens.denuncias} denúncias</span>
                      </div>
                      <div className="mt-4 border-t border-[#314c53]/10 pt-3">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#5a7f78]">Movimentações recentes</h4>
                        {user.movimentacoes.length === 0 ? (
                          <p className="mt-2 text-sm text-[#314c53]/60">Nenhuma movimentação registrada.</p>
                        ) : (
                          <ul className="mt-2 space-y-2">
                            {user.movimentacoes.map((movimentacao, index) => (
                              <li key={`${movimentacao.tipo}-${movimentacao.criadoEm}-${index}`} className="flex flex-wrap justify-between gap-2 text-sm">
                                <span>{movimentacao.descricao}</span>
                                <time className="text-xs text-[#314c53]/60">{dataFormatada(movimentacao.criadoEm)}</time>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section>
            <CabecalhoSecao titulo="Visibilidade dos serviços" total={painel.servicos.length} />
            {painel.servicos.length === 0 ? (
              <Vazio>Nenhum serviço cadastrado.</Vazio>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-2xl border border-[#314c53]/10 bg-white shadow-sm">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead className="bg-[#f7f8fc] text-xs uppercase text-[#5a7f78]">
                    <tr>
                      <th className="px-4 py-3">Serviço</th>
                      <th className="px-4 py-3">Prestador</th>
                      <th className="px-4 py-3">Categoria</th>
                      <th className="px-4 py-3">Preço</th>
                      <th className="px-4 py-3">Visibilidade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {painel.servicos.map((servico) => {
                      const path = `/api/admin/servicos/${servico.id}`;
                      return (
                        <tr key={servico.id} className="border-t border-[#314c53]/10">
                          <td className="px-4 py-3">
                            <p className="font-medium">{servico.titulo}</p>
                            <p className="mt-1 text-xs text-[#314c53]/60">{dataFormatada(servico.criadoEm)}</p>
                          </td>
                          <td className="px-4 py-3">{servico.contratado.nome}</td>
                          <td className="px-4 py-3">{servico.categoria.nome}</td>
                          <td className="px-4 py-3">{moeda(servico.preco)}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              disabled={atualizando === path}
                              onClick={() => void atualizar(path, { visivel: !servico.visivel })}
                              className="rounded-lg border border-[#314c53]/20 px-3 py-2 text-xs hover:bg-[#f7f8fc] disabled:opacity-50"
                            >
                              {servico.visivel ? "Ocultar serviço" : "Tornar visível"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function Resumo({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <div className="rounded-2xl border border-[#314c53]/10 bg-white p-5 shadow-sm">
      <p className="text-sm text-[#314c53]/70">{titulo}</p>
      <p className="mt-2 text-3xl font-semibold">{valor}</p>
    </div>
  );
}

function CabecalhoSecao({ titulo, total }: { titulo: string; total: number }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">{titulo}</h2>
      <span className="rounded-full bg-[#bbdec6]/50 px-3 py-1 text-xs text-[#314c53]">{total}</span>
    </div>
  );
}

function Vazio({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 rounded-xl bg-white px-4 py-6 text-sm text-[#314c53]/60">{children}</p>;
}
