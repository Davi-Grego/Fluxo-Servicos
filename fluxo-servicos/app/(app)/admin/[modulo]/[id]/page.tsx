import { exigirAdmin } from "@/lib/auth/exigirAdmin";
import { notFound } from "next/navigation";
import { ehModulo } from "@/lib/admin/modulos";
import { DetalheAdmin } from "@/components/admin/DetalheAdmin";

export default async function RegistroAdmin({ params }: { params: Promise<{ modulo: string; id: string }> }) {
  await exigirAdmin();
  const { modulo, id } = await params;
  if (!ehModulo(modulo)) notFound();
  return <DetalheAdmin key={`${modulo}/${id}`} modulo={modulo} id={id} />;
}
