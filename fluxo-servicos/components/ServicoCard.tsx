"use client";

import { unidades } from "@/lib/fluxo";

import { useState } from "react";
import Link from "next/link";
import { Flag } from "lucide-react";
import DenunciaModal from "./DenunciaModal";

// Adicione aqui a tipagem correta do seu Serviço conforme a sua API
interface Servico {
  id: string;
  titulo: string;
  descricao: string;
  preco: number;
  unidade: keyof typeof unidades;
  categoria?: { nome: string };
  contratadoId: string;
  // ...outros campos que sua API retorna
}

interface Props {
  servico: Servico;
  ehDono?: boolean; // Para saber se é "Seu Serviço" igual na imagem
}

export function ServicoCard({ servico, ehDono = false }: Props) {
  const [modalDenuncia, setModalDenuncia] = useState(false);

  return (
    <>
      <div className="flex flex-col bg-white border border-[#314c53]/10 rounded-xl p-4 sm:p-6 relative font-mono transition-all hover:shadow-md">
        
        {/* RF18: Botão de Denúncia Discreto no Canto */}
        {!ehDono && (
          <button 
            onClick={() => setModalDenuncia(true)}
            className="absolute right-2 top-2 flex min-h-11 min-w-11 items-center justify-center rounded-md text-[#314c53]/75 transition-colors hover:text-red-600 focus-visible:outline-2 sm:right-3 sm:top-3"
            title="Denunciar este serviço"
          >
            <Flag className="w-4 h-4" />
          </button>
        )}

        {servico.categoria && (
          <span className="w-fit max-w-[calc(100%_-_2.5rem)] mb-4 px-3 py-1 bg-[#bbdec6]/30 text-[#5a7f78] text-[10px] font-bold uppercase tracking-wider rounded-full">
            {servico.categoria.nome}
          </span>
        )}

        <h3 className="text-lg font-bold text-[#010300] mb-3 line-clamp-2 sm:line-clamp-1">{servico.titulo}</h3>
        <p className="text-sm text-[#314c53]/80 line-clamp-3 mb-6 flex-grow">{servico.descricao}</p>

        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[#314c53]/10 pt-4 mt-auto">
          <div>
            <p className="text-[11px] text-[#314c53]/60 mb-1">Valor base</p>
            <p className="text-lg font-black text-[#314c53]">
              {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(servico.preco || 0)} / {unidades[servico.unidade]}
            </p>
          </div>
          
          {ehDono ? (
            <span className="text-xs text-[#314c53]/50">seu serviço</span>
          ) : (
            <Link 
              href={`/servicos/${servico.id}`}
              prefetch={false}
              className="inline-flex min-h-11 items-center bg-[#314c53] text-[#f7f8fc] px-4 py-2 text-xs font-bold tracking-widest uppercase hover:bg-[#010300] transition-colors rounded-sm"
            >
              Ver Serviço
            </Link>
          )}
        </div>
      </div>

      {modalDenuncia && (
        <DenunciaModal 
          alvoId={servico.id} 
          alvoTipo="SERVICO" 
          onClose={() => setModalDenuncia(false)} 
        />
      )}
    </>
  );
}