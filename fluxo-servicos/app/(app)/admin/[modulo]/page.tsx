import { exigirAdmin } from "@/lib/auth/exigirAdmin";
import { notFound } from "next/navigation";
import { ehModulo } from "@/lib/admin/modulos";
import { ListaAdmin } from "@/components/admin/ListaAdmin";

export default async function SecaoAdmin({ params }: { params: Promise<{ modulo: string }> }) {
  await exigirAdmin();
  const { modulo } = await params;
  if (!ehModulo(modulo)) notFound();
  return <ListaAdmin key={modulo} modulo={modulo} />;
}
