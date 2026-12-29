import { DocumentoLegal } from "@/components/DocumentoLegal";
import { versaoTermos } from "@/lib/privacy/documentos";
export const metadata = { title: "Termos de Uso" };
export default function Page() { return <DocumentoLegal tipo="terms" versao={versaoTermos} />; }
