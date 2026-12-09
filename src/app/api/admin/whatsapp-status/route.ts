import { NextResponse } from "next/server";
import { requireAuthRole } from "@/lib/auth";
import { getPublicWhatsAppStatus } from "@/lib/whatsapp-service";

export async function GET(request: Request) {
  const auth = await requireAuthRole(request, ["ADMIN"]);
  if (!auth.authorized) {
    return auth.response;
  }

  return NextResponse.json({
    success: true,
    status: getPublicWhatsAppStatus(),
  });
}
