"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api/client";
import { useCacheAdmin } from "./ContextoAdmin";

export const classeAcao = "min-h-11 rounded-lg border border-[#314c53]/20 bg-white px-3 py-2 text-sm disabled:opacity-50";

export function Campo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-xs text-[#314c53]">{titulo}</dt>
    <dd className="mt-1 break-words text-sm">{children}</dd></div>;
}

export function LinkRegistro({ modulo, id, children }: { modulo: string; id: string; children: ReactNode }) {
  return <Link prefetch={false} className="underline underline-offset-4" href={`/admin/${modulo}/${encodeURIComponent(id)}`}>{children}</Link>;
}

export function useAcaoAdmin<T extends object>(url: string, inicial: T, invalidar: string[]) {
  const cache = useCacheAdmin();
  const [alteracao, setAlteracao] = useState<Partial<T>>({});
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function salvar(body: object) {
    setOcupado(true);
    setErro("");
    try {
      const resposta = await apiFetch<Partial<T>>(url, { method: "PATCH", body: JSON.stringify(body) });
      const id = url.slice(url.lastIndexOf("/") + 1);
      cache.invalidar(invalidar.flatMap(modulo => {
        const raiz = "/api/admin/" + modulo;
        return modulo === "dashboard" ? [raiz] : [raiz, raiz + "/" + id];
      }));
      setAlteracao(anterior => ({ ...anterior, ...resposta }));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Falha ao salvar.");
    } finally {
      setOcupado(false);
    }
  }
  return { registro: { ...inicial, ...alteracao }, salvar, erro, ocupado };
}
