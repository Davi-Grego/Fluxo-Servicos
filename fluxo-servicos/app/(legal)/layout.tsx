import { RodapeLegal } from "@/components/RodapeLegal";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col bg-[#f7f8fc] text-[#010300]">
    <div className="flex-1">{children}</div>
    <RodapeLegal />
  </div>;
}
