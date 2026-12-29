import { NextRequest, NextResponse } from "next/server";
import { adminCookie } from "@/lib/auth/adminTicket";
import { adminAtivo } from "@/lib/auth/exigirAdmin";

export async function proxy(req: NextRequest) {
  if (await adminAtivo(req.cookies.get(adminCookie)?.value)) return NextResponse.next();

  return NextResponse.redirect(new URL("/", req.url), {
    status: 307,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export const config = { matcher: "/admin/:path*" };
