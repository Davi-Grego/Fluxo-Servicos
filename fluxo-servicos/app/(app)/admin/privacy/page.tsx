import { exigirAdmin } from "@/lib/auth/exigirAdmin";
import { ListaPrivacidade } from "@/components/admin/PrivacidadeAdmin";
export const metadata = { title: "Privacidade e Dados" };
export default async function Page() {
  await exigirAdmin();
  return <ListaPrivacidade />;
}
