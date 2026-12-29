import { NextRequest } from "next/server";
import { responderAdmin } from "@/lib/http/admin";
import { adminService } from "@/lib/services/adminService";

export function GET(req: NextRequest) {
  return responderAdmin(req, adminService.obterPainel);
}
