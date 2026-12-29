"use client";

import { useState } from "react";
import { ListaAcompanhamento } from "@/components/ListaAcompanhamento";
import { useAuth } from "@/lib/firebase/AuthProvider";

function mesAtual() {
  const agora = new Date();
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`;
}

function formatarMesSelecionado(valor: string) {
  const [ano, mes] = valor.split("-").map(Number);
  if (!ano || !mes) return "";
  const data = new Date(ano, mes - 1, 1);
  const mesFormatado = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
  }).format(data);
  return mesFormatado.charAt(0).toLocaleUpperCase("pt-BR") + mesFormatado.slice(1);
}

const NOMES_MESES = Array.from({ length: 12 }, (_, indice) =>
  new Intl.DateTimeFormat("pt-BR", { month: "long" })
    .format(new Date(2026, indice, 1))
    .replace(/^./, (letra) => letra.toLocaleUpperCase("pt-BR")),
);

export default function PrestadorPage() {
  const { usuario } = useAuth();
  const [mesSelecionado, setMesSelecionado] = useState(mesAtual);
  const [seletorMesAberto, setSeletorMesAberto] = useState(false);
  const [anoExibido, setAnoExibido] = useState(() => new Date().getFullYear());
  const nomeMesSelecionado = formatarMesSelecionado(mesSelecionado);

  if (!usuario) return null;

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-medium text-[#010300]">Painel do prestador</h1>
          <p className="mt-1 text-sm text-[#314c53]/70">
            Acompanhe seus serviços, resultados e avaliações.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <div className="relative flex flex-col gap-1 text-xs font-medium text-[#314c53]/70">
            Mês de referência
            <button
              type="button"
              aria-label={`Selecionar mês de referência: ${nomeMesSelecionado}`}
              aria-expanded={seletorMesAberto}
              aria-haspopup="dialog"
              aria-controls="seletor-mes"
              onClick={() => {
                const [ano] = mesSelecionado.split("-").map(Number);
                setAnoExibido(ano);
                setSeletorMesAberto((aberto) => !aberto);
              }}
              className="flex min-h-11 w-full sm:min-w-56 items-center justify-between rounded-md border border-[#314c53]/20 bg-white px-3 text-left text-sm font-normal text-[#010300] shadow-sm transition hover:bg-[#f2f7f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#314c53]/30"
            >
              <span>{nomeMesSelecionado}</span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4 text-[#314c53]"
              >
                <rect x="3.5" y="5" width="17" height="15.5" rx="2" stroke="currentColor" strokeWidth="1.5" />
                <path d="M7.5 3.5v3M16.5 3.5v3M4 9h16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            {seletorMesAberto && (
              <div
                id="seletor-mes"
                role="dialog"
                aria-label="Selecionar mês"
                className="absolute right-0 top-full z-10 mt-2 w-64 max-w-full rounded-lg border border-[#314c53]/15 bg-white p-3 text-[#010300] shadow-lg"
              >
                <div className="mb-3 flex items-center justify-between">
                  <button
                    type="button"
                    aria-label="Ano anterior"
                    onClick={() => setAnoExibido((ano) => ano - 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-lg text-[#314c53] hover:bg-[#f2f7f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#314c53]/30"
                  >
                    ‹
                  </button>
                  <span className="text-sm font-semibold">{anoExibido}</span>
                  <button
                    type="button"
                    aria-label="Próximo ano"
                    onClick={() => setAnoExibido((ano) => ano + 1)}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-lg text-[#314c53] hover:bg-[#f2f7f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#314c53]/30"
                  >
                    ›
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {NOMES_MESES.map((nomeMes, indice) => {
                    const valorMes = `${anoExibido}-${String(indice + 1).padStart(2, "0")}`;
                    const selecionado = valorMes === mesSelecionado;

                    return (
                      <button
                        key={nomeMes}
                        type="button"
                        aria-pressed={selecionado}
                        onClick={() => {
                          setMesSelecionado(valorMes);
                          setSeletorMesAberto(false);
                        }}
                        className={`rounded-md px-2 py-2 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#314c53]/30 ${
                          selecionado
                            ? "bg-[#314c53] font-medium text-white"
                            : "text-[#314c53] hover:bg-[#f2f7f5]"
                        }`}
                      >
                        {nomeMes}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <ListaAcompanhamento key={JSON.stringify([usuario.id, mesSelecionado])} parte="contratado" mes={mesSelecionado} />
    </main>
  );
}
