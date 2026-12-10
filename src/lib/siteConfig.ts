// Centralized contact configuration loaded from .env
// Update NEXT_PUBLIC_CONTACT_PHONE and NEXT_PUBLIC_CONTACT_EMAIL in .env to change globally.

const RAW_PHONE = (process.env.NEXT_PUBLIC_CONTACT_PHONE || "9313015917").trim();
const DIGITS_ONLY = RAW_PHONE.replace(/\D/g, "");
const PHONE_10 = DIGITS_ONLY.length >= 10 ? DIGITS_ONLY.slice(-10) : "9313015917";
const PHONE_SPACED = `${PHONE_10.slice(0, 5)} ${PHONE_10.slice(5)}`;
const PHONE_EMAIL = (
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || "solarshinexsupport@gmail.com"
).trim();

export const SITE_CONTACT = {
  phone10: PHONE_10,
  phoneSpaced: PHONE_SPACED,
  phoneDisplay: `+91 ${PHONE_SPACED}`,
  phoneTelHref: `tel:+91${PHONE_10}`,
  phoneWaDigits: `91${PHONE_10}`,
  email: PHONE_EMAIL,
  emailMailtoHref: `mailto:${PHONE_EMAIL}`,
  officeAddress: "36, Bhagyoday Society, Thakkarbapanagar Road, Ahmedabad, Gujarat 382350",
  officeMapsDirectionsUrl:
    "https://www.google.com/maps/dir/?api=1&destination=36+Bhagyoday+Society+Thakkarbapanagar+Road+Ahmedabad+Gujarat+382350",
} as const;

export function buildWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${SITE_CONTACT.phoneWaDigits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export function buildMailtoUrl(subject?: string): string {
  return subject
    ? `${SITE_CONTACT.emailMailtoHref}?subject=${encodeURIComponent(subject)}`
    : SITE_CONTACT.emailMailtoHref;
}
