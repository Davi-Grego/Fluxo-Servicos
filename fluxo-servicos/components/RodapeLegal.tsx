import Link from "next/link";
import { contatoPrivacidade } from "@/lib/privacy/documentos";

import { linksDocumentos } from "./LinksDocumentos";

const links = [...linksDocumentos, { href: "/settings/privacy", titulo: "Privacidade e Dados" }];

export function RodapeLegal() {
  return <footer className="border-t border-[#314c53]/15 bg-[#f7f8fc] px-5 py-5 text-sm text-[#314c53]">
    <nav aria-label="Informações jurídicas" className="mx-auto flex max-w-5xl flex-wrap gap-x-6 gap-y-3">
      {links.map(({ href, titulo }) => <Link key={href} href={href} prefetch={false} className="underline underline-offset-4">{titulo}</Link>)}
      <a href={`mailto:${contatoPrivacidade}`} className="underline underline-offset-4">Contato</a>
    </nav>
  </footer>;
}
