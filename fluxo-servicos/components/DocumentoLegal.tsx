import Link from "next/link";
import { contatoPrivacidade, ultimaRevisao } from "@/lib/privacy/documentos";
import { dataVigencia } from "@/lib/privacy/ativacao";
import { textos } from "@/lib/privacy/textos";

export function DocumentoLegal({ tipo, versao }: { tipo: keyof typeof textos; versao: string }) {
  const doc = textos[tipo];
  const vigencia = dataVigencia();
  return <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8">
    <Link href="/" prefetch={false} className="text-sm underline">Fluxo Serviços</Link>
    <h1 className="mt-6 text-3xl font-semibold sm:text-4xl">{doc.titulo}</h1>
    <p className="mt-3 text-sm text-[#314c53]">Versão {versao} · Revisão em {ultimaRevisao} · {vigencia ? `Vigência em ${vigencia}` : "Minuta para revisão, sem vigência"}</p>
    <nav aria-label="Índice do documento" className="my-8 rounded-xl border border-[#314c53]/20 bg-white p-5">
      <ul className="grid gap-2">{doc.secoes.map(([id,titulo]) => <li key={id}><a className="underline underline-offset-4" href={`#${id}`}>{titulo}</a></li>)}</ul>
    </nav>
    <article className="space-y-8">{doc.secoes.map(([id,titulo,conteudo]) => <section id={id} key={id} className="scroll-mt-4">
      <h2 className="mb-2 text-xl font-semibold">{titulo}</h2>
      <p className="leading-7">{conteudo}</p>
    </section>)}</article>
    <a className="mt-8 inline-block underline" href={`mailto:${contatoPrivacidade}`}>Contato de privacidade</a>
  </main>;
}
