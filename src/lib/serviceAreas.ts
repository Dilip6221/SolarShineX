import { prisma } from "@/lib/prisma";

export function extractPincode(address: string): string | null {
  const match = String(address || "").match(/\b[1-9]\d{5}\b/);
  return match?.[0] || null;
}

export async function validateServiceArea(address: string, suppliedPincode?: string | null) {
  const pincode = String(suppliedPincode || extractPincode(address) || "").trim();
  const areas = await (prisma as any).serviceArea.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  if (!/^\d{6}$/.test(pincode)) {
    return {
      allowed: false,
      pincode: null,
      area: null,
      message: "Please include a valid 6-digit area pincode in the installation address.",
    };
  }

  const area = areas.find((item: { pincode: string }) => item.pincode === pincode);
  if (!area) {
    return {
      allowed: false,
      pincode,
      area: null,
      message:
        "This location is outside our current service areas. Please select one of the supported Ahmedabad areas.",
    };
  }

  return {
    allowed: true,
    pincode,
    area: area.name,
    message: `Service available in ${area.name}.`,
  };
}
