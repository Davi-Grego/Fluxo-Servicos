"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useAuth } from "@/lib/firebase/AuthProvider";
import NotificacoesDropdown from "./NotificacoesDropdown";

type Props = { usuario: { nome: string; email: string; papel: string } };

const navItems = [
  { href: "/discover", label: "Descobrir" },
  { href: "/projetos", label: "Projetos" },
  { href: "/contratacoes", label: "Contratações" },
  { href: "/perfil", label: "Perfil" },
  { href: "/prestador", label: "Prestador" },
];

function iniciais(nome: string) {
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function assinarMudancasDoSimulador(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function loginComSimulador() {
  return Boolean(
    localStorage.getItem("simulador_id") &&
      localStorage.getItem("simulador_usuario"),
  );
}

export function Sidebar({ usuario }: Props) {
  const pathname = usePathname();
  const { logout } = useAuth();
  const [menuAberto, setMenuAberto] = useState(false);
  const simuladorAtivo = useSyncExternalStore(
    assinarMudancasDoSimulador,
    loginComSimulador,
    () => false,
  );

  return (
    <aside className="relative z-30 grid w-full shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center bg-gradient-to-b from-[#010300] to-[#314c53] px-4 py-2 font-mono lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:flex-col lg:items-stretch lg:py-6">
      <div className="col-start-1 row-start-1 flex min-w-0 items-center justify-between gap-3">
        <Link href="/discover" onClick={() => setMenuAberto(false)} className="inline-flex min-h-11 items-center px-2 text-sm font-medium tracking-wide text-[#f7f8fc] lg:min-h-0">
          Fluxo
        </Link>
        <button
          type="button"
          aria-controls="fluxo-menu"
          aria-expanded={menuAberto}
          onClick={() => setMenuAberto(!menuAberto)}
          className="min-h-11 rounded-md px-3 text-sm text-[#f7f8fc] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#bbdec6] lg:hidden"
        >
          Menu
        </button>
      </div>

      <div
        id="fluxo-menu"
        className={`col-span-2 row-start-2 lg:mt-8 lg:flex lg:flex-1 lg:flex-col ${menuAberto ? "flex flex-col" : "hidden"}`}
      >
        <nav aria-label="Menu principal" className="grid gap-1 pt-2 min-[380px]:grid-cols-2 lg:flex lg:flex-col lg:pt-0">
          {[...navItems, { href: "/settings/privacy", label: "Privacidade e Dados" }, ...(usuario.papel === "ADMIN" ? [{ href: "/admin", label: "Administração" }] : [])].map((item) => {
            const ativo = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={["/admin", "/settings/privacy"].includes(item.href) ? false : undefined}
                aria-current={ativo ? "page" : undefined}
                onClick={() => setMenuAberto(false)}
                className={`flex min-h-11 items-center rounded-md border-l-2 px-3 py-2 text-sm transition focus-visible:outline-2 focus-visible:outline-[#bbdec6] lg:min-h-0 ${ativo
                  ? "border-[#bbdec6] bg-[#f7f8fc]/10 text-[#f7f8fc]"
                  : "border-transparent text-[#bbdec6]/80 hover:bg-[#f7f8fc]/5 hover:text-[#f7f8fc]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="col-start-2 row-start-1 lg:border-t lg:border-[#f7f8fc]/10 lg:px-2 lg:pt-4">
        <NotificacoesDropdown />
      </div>

      <div className={`col-span-2 row-start-3 mt-2 items-center gap-3 border-t border-[#f7f8fc]/10 pt-2 lg:mt-4 lg:flex lg:border-0 lg:pt-0 ${menuAberto ? "flex" : "hidden"}`}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#bbdec6] text-xs font-medium text-[#010300]">
          {iniciais(usuario.nome)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-[#f7f8fc]">{usuario.nome}</p>
          <p className="truncate text-[11px] text-[#bbdec6]/70">{usuario.email}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="min-h-11 shrink-0 text-xs text-[#bbdec6] underline underline-offset-2 hover:text-[#f7f8fc] lg:min-h-0"
        >
          {simuladorAtivo ? "Sair do simulador" : "Sair"}
        </button>
      </div>
    </aside>
  );
}
