"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onIdTokenChanged, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase/client";

type Usuario = {
  id: string;
  nome: string;
  email: string;
  papel: string;
};

type AuthContextType = {
  usuario: Usuario | null;
  carregando: boolean;
  logout: () => Promise<void>;
  termosPendentes: boolean;
  aceitarTermos: (versao: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  usuario: null,
  carregando: true,
  logout: async () => {},
  termosPendentes: false,
  aceitarTermos: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [termosPendentes, setTermosPendentes] = useState(false);

  useEffect(() => {
    // MÁGICA DO SIMULADOR
    const simuladorId = localStorage.getItem("simulador_id");
    const simuladorData = localStorage.getItem("simulador_usuario");

    if (simuladorId && simuladorData) {
    // Pula o Firebase e injeta o usuário falso direto no estado global!
    setUsuario(JSON.parse(simuladorData));
    setCarregando(false);
    return;
    }
    // Roda toda vez que o Firebase confirma login/logout, inclusive
    // ao recarregar a página (ele restaura a sessão salva localmente).
    let pedido: AbortController | undefined;
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      pedido?.abort();
      const controle = new AbortController();
      pedido = controle;
      if (!firebaseUser) {
        setUsuario(null);
        setTermosPendentes(false);
        setCarregando(false);
        return;
      }

      try {
        const token = await firebaseUser.getIdToken();
        if (controle.signal.aborted) return;
        const res = await fetch("/api/auth/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
          signal: controle.signal,
        });
        const data = await res.json();
        if (!controle.signal.aborted) {
          setUsuario(res.ok ? data.usuario : null);
          setTermosPendentes(res.status === 428 && data.termosPendentes === true);
        }
      } catch (err) {
        if (!controle.signal.aborted) {
          console.error(err);
          setUsuario(null);
        }
      } finally {
        if (!controle.signal.aborted) setCarregando(false);
      }
    });

    return () => {
      pedido?.abort();
      unsubscribe();
    };
  }, []);

  async function aceitarTermos(versao: string) {
    const conta = auth.currentUser;
    if (!conta) throw new Error("Entre novamente com Google.");
    const resposta = await fetch("/api/auth/sync", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: await conta.getIdToken(), aceite: versao }),
    });
    const dados = await resposta.json();
    if (!resposta.ok || auth.currentUser !== conta) throw new Error(dados.error ?? "Não foi possível registrar o aceite.");
    setUsuario(dados.usuario);
    setTermosPendentes(false);
  }

  async function logout() {
    localStorage.removeItem("simulador_id");
    localStorage.removeItem("simulador_usuario");
    setUsuario(null);
    try {
      await signOut(auth);
    } finally {
      await fetch("/api/auth/sync", { method: "DELETE" });
    }
  }

  return (
    <AuthContext.Provider value={{ usuario, carregando, logout, termosPendentes, aceitarTermos }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}