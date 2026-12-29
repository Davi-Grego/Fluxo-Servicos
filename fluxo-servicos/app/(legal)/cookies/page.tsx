import { DocumentoLegal } from "@/components/DocumentoLegal";
import { versaoPrivacidade } from "@/lib/privacy/documentos";
export const metadata = { title: "Política de Cookies" };
export default function Page() { return <DocumentoLegal tipo="cookies" versao={versaoPrivacidade} />; }
