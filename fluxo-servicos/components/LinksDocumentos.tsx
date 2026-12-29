import Link from "next/link";
import { documentos } from "@/lib/privacy/documentos";

export const linksDocumentos = [
  ...documentos,
  { href: "/cookies", titulo: "Política de Cookies" },
] as const;

export function LinksDocumentos() {
  return (
    <nav aria-label="Termos e políticas">
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-[#314c53]">
        {linksDocumentos.map(({ href, titulo }) => (
          <li key={href}><Link href={href} prefetch={false} className="underline underline-offset-4">{titulo}</Link></li>
        ))}
      </ul>
    </nav>
  );
}
