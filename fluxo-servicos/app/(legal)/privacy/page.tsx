import { DocumentoLegal } from "@/components/DocumentoLegal";
import { versaoPrivacidade } from "@/lib/privacy/documentos";
export const metadata = { title: "Política de Privacidade" };
export default function Page() { return <DocumentoLegal tipo="privacy" versao={versaoPrivacidade} />; }
