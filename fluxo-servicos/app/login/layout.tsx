import { RodapeLegal } from "@/components/RodapeLegal";
export const metadata = { title: "Entrar e cadastrar" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}<RodapeLegal /></>;
}
