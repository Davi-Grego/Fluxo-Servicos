"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { apiFetch } from "@/lib/api/client";

import { criarCacheLeitura } from "@/lib/admin/cacheLeitura";

const ContextoAdmin = createContext<ReturnType<typeof criarCacheLeitura> | null>(null);

export function CacheAdmin({ children }: { children: ReactNode }) {
  const [cache] = useState(() => criarCacheLeitura(url => apiFetch(url)));
  return <ContextoAdmin.Provider value={cache}>{children}</ContextoAdmin.Provider>;
}

export function useCacheAdmin() {
  const cache = useContext(ContextoAdmin);
  if (!cache) throw new Error("Cache administrativo indisponível");
  return cache;
}
