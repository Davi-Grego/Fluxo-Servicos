import { exigirAdmin } from "@/lib/auth/exigirAdmin";
import { DetalhePrivacidade } from "@/components/admin/PrivacidadeAdmin";
export const metadata = { title: "Solicitação de privacidade" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await exigirAdmin();
  return <DetalhePrivacidade id={(await params).id} />;
}
