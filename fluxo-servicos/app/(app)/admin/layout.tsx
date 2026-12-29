"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { modulos } from "@/lib/admin/modulos";
import { useAuth } from "@/lib/firebase/AuthProvider";
import { CacheAdmin } from "@/components/admin/ContextoAdmin";

const secoes = [["/admin", "Visão geral"], ["/admin/privacy", "Privacidade e Dados"], ...Object.entries(modulos).map(([id, modulo]) => [`/admin/${id}`, modulo.titulo])];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { usuario, carregando } = useAuth();
  const router = useRouter();
  const caminho = usePathname();
  const autorizado = usuario?.papel === "ADMIN";

  useEffect(() => {
    if (!carregando && !autorizado) router.replace("/");
  }, [autorizado, carregando, router]);

  if (!autorizado) return null;
  return <CacheAdmin key={usuario.id}>
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-6 font-mono text-[#010300] sm:px-8">
      <nav aria-label="Administração" className="mb-6 flex flex-wrap gap-1 rounded-xl border border-[#314c53]/10 bg-white p-2">
        {secoes.map(([href, titulo]) => {
          const ativo = caminho === href || (href !== "/admin" && caminho.startsWith(href + "/"));
          return <Link key={href} href={href} prefetch={false} aria-current={ativo ? "page" : undefined}
            className={`rounded-lg px-3 py-2.5 text-sm ${ativo ? "bg-[#314c53] text-white" : "text-[#314c53] hover:bg-[#f7f8fc]"}`}>
            {titulo}
          </Link>;
        })}
      </nav>
      {children}
    </main>
  </CacheAdmin>;
}
