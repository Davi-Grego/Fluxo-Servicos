import { PainelAdmin } from "@/components/admin/PainelAdmin";
import { exigirAdmin } from "@/lib/auth/exigirAdmin";

export default async function AdminPage() {
  await exigirAdmin();
  return <PainelAdmin />;
}
