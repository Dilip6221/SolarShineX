export interface BookingSlotDef {
  id: string;
  label: string;
  title: string;
  shortTime: string;
  cutoffHourIst: number; // Hour (24h IST) after which same-day slot can no longer be booked
}

export const MAX_BOOKINGS_PER_SLOT = 3;

export const BOOKING_TIME_SLOTS: BookingSlotDef[] = [
  {
    id: "morning",
    label: "Morning (07:00 AM - 11:00 AM)",
    title: "Morning",
    shortTime: "7–11 AM",
    cutoffHourIst: 10, // Cutoff at 10:00 AM IST for 7-11 AM slot
  },
  {
    id: "midday",
    label: "Mid-Day (02:00 PM - 05:00 PM)",
    title: "Mid-Day",
    shortTime: "2–5 PM",
    cutoffHourIst: 13, // Cutoff at 1:00 PM IST for 2-5 PM slot
  },
  {
    id: "afternoon",
    label: "Late Afternoon (05:00 PM - 07:00 PM)",
    title: "Afternoon",
    shortTime: "5–7 PM",
    cutoffHourIst: 18, // Cutoff at 6:00 PM IST for 5-7 PM slot
  },
];

/**
 * Returns current date ("YYYY-MM-DD") and current hour (0-23) in IST (Asia/Kolkata).
 */
export function getIstNowParts(referenceDate: Date = new Date()): {
  dateStr: string;
  hour: number;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(referenceDate);
  const map: Record<string, string> = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const hour = Number(map.hour === "24" ? 0 : map.hour);
  return {
    dateStr: `${map.year}-${map.month}-${map.day}`,
    hour,
  };
}

/**
 * Checks whether a date + slot combination is already in the past (based on IST cutoff).
 */
export function isSlotPastForDate(
  dateStr: string,
  slotLabel: string,
  referenceDate: Date = new Date()
): boolean {
  if (!dateStr) return false;
  const istNow = getIstNowParts(referenceDate);

  if (dateStr < istNow.dateStr) return true;
  if (dateStr > istNow.dateStr) return false;

  // Same day (Today in IST): check slot cutoff hour
  const slotDef = BOOKING_TIME_SLOTS.find((s) => s.label === slotLabel);
  if (!slotDef) return false;

  return istNow.hour >= slotDef.cutoffHourIst;
}

/**
 * Formats a Date (UTC midnight stored by Prisma for YYYY-MM-DD) or ISO string into "YYYY-MM-DD".
 */
export function toDateKey(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
