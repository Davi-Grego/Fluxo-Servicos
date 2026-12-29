import { NextRequest } from "next/server";
import { responderAdmin } from "@/lib/http/admin";
import { adminService } from "@/lib/services/adminService";

export function GET(req: NextRequest, { params }: { params: Promise<{ modulo: string }> }) {
  return responderAdmin(req, async () => adminService.listar((await params).modulo, req.nextUrl.searchParams));
}
