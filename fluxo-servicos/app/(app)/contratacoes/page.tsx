"use client";

import { ListaAcompanhamento } from "@/components/ListaAcompanhamento";
import { useAuth } from "@/lib/firebase/AuthProvider";

export default function ContratacoesPage() {
  const { usuario } = useAuth();
  if (!usuario) return null;

  return <main className="mx-auto max-w-4xl px-4 py-6 sm:px-8 sm:py-10">
    <h1 className="text-2xl font-medium text-[#010300]">Contratações</h1>
    <ListaAcompanhamento key={usuario.id} parte="contratante" />
  </main>;
}
