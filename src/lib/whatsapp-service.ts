/**
 * Unified SolarShineX WhatsApp Notification & OTP Service
 *
 * Supports two clean modes without code changes:
 * - "dev" (Default): Simulates WhatsApp delivery cleanly in server console + returns devOtp
 *   so full website login, bookings, dispatch, and reports work without Meta Business docs.
 * - "meta" (Production): Calls Official Meta WhatsApp Cloud API (graph.facebook.com) directly
 *   with zero monthly platform fees (~₹0.115/message in India).
 *
 * To switch to production later:
 * 1. Obtain free MSME/Udyam (or GST) + Meta Business Portfolio verification
 * 2. Paste WHATSAPP_PHONE_NUMBER_ID & WHATSAPP_ACCESS_TOKEN into .env
 * 3. Set WHATSAPP_MODE="meta"
 */

import { signWelcomeMagicToken } from "./auth";

export type WhatsAppEffectiveMode = "dev" | "meta";

export interface WhatsAppSendResult {
  sent: boolean;
  mode: WhatsAppEffectiveMode;
  messageId?: string;
  error?: string;
}

export interface DevWhatsAppEvent {
  id: string;
  flow: string;
  to: string;
  template: string;
  preview: string;
  headerImageUrl?: string;
  brandFooter?: string;
  actionLabel?: string;
  actionUrl?: string;
  createdAt: string;
}

const globalForWa = globalThis as unknown as {
  ssxDevWhatsAppLog?: DevWhatsAppEvent[];
};

const devLogBuffer: DevWhatsAppEvent[] =
  globalForWa.ssxDevWhatsAppLog || [];

if (!globalForWa.ssxDevWhatsAppLog) {
  globalForWa.ssxDevWhatsAppLog = devLogBuffer;
}

function recordDevEvent(event: Omit<DevWhatsAppEvent, "id" | "createdAt">) {
  devLogBuffer.unshift({
    ...event,
    id: `wa_dev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  });
  if (devLogBuffer.length > 25) {
    devLogBuffer.length = 25;
  }
}

export function getWhatsAppConfig() {
  const requestedMode = (process.env.WHATSAPP_MODE || "dev").trim().toLowerCase();
  const apiVersion = (process.env.WHATSAPP_API_VERSION || "v21.0").trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim();
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || "").trim();
  const adminPhone = (
    process.env.WHATSAPP_ADMIN_PHONE ||
    process.env.NEXT_PUBLIC_CONTACT_PHONE ||
    "9313015917"
  ).trim();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000")
    .trim()
    .replace(/\/+$/, "");
  const brandLogoUrl =
    (process.env.WHATSAPP_BRAND_LOGO_URL || "").trim() ||
    `${siteUrl}/SolarShineX-white.png`;

  const templates = {
    otp: (process.env.WHATSAPP_OTP_TEMPLATE || "solarshinex_otp").trim(),
    welcome: (process.env.WHATSAPP_WELCOME_TEMPLATE || "solarshinex_welcome").trim(),
    booking: (
      process.env.WHATSAPP_BOOKING_TEMPLATE || "solarshinex_booking_confirmed"
    ).trim(),
    dispatch: (
      process.env.WHATSAPP_DISPATCH_TEMPLATE || "solarshinex_crew_assigned"
    ).trim(),
    report: (
      process.env.WHATSAPP_REPORT_TEMPLATE || "solarshinex_cleaning_report"
    ).trim(),
    inquiry: (
      process.env.WHATSAPP_INQUIRY_TEMPLATE || "solarshinex_inquiry_ack"
    ).trim(),
  };

  const isMetaConfigured = Boolean(phoneNumberId && accessToken);
  const effectiveMode: WhatsAppEffectiveMode =
    requestedMode === "meta" && isMetaConfigured ? "meta" : "dev";

  return {
    requestedMode: requestedMode === "meta" ? "meta" : "dev",
    effectiveMode,
    apiVersion,
    phoneNumberId,
    accessToken,
    hasPhoneNumberId: Boolean(phoneNumberId),
    hasAccessToken: Boolean(accessToken),
    isMetaConfigured,
    adminPhone,
    siteUrl,
    brandLogoUrl,
    templates,
  };
}

export function getPublicWhatsAppStatus() {
  const cfg = getWhatsAppConfig();
  return {
    requestedMode: cfg.requestedMode,
    effectiveMode: cfg.effectiveMode,
    apiVersion: cfg.apiVersion,
    hasPhoneNumberId: cfg.hasPhoneNumberId,
    hasAccessToken: cfg.hasAccessToken,
    isMetaConfigured: cfg.isMetaConfigured,
    adminAlertConfigured: Boolean(toWhatsAppDigits(cfg.adminPhone)),
    templates: cfg.templates,
    recentDevEvents: devLogBuffer.slice(0, 10),
  };
}

/**
 * Normalizes Indian / international phone inputs into Meta Graph API E.164 digits (no "+").
 */
export function toWhatsAppDigits(rawPhone?: string | null): string | null {
  if (!rawPhone) return null;
  const digits = String(rawPhone).replace(/\D/g, "");
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith("91") && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return digits;
  }
  if (digits.length >= 10 && digits.length <= 15) {
    return digits;
  }
  return null;
}

function maskPhone(e164: string): string {
  if (e164.length <= 4) return "****";
  return `+${e164.slice(0, 2)} ******${e164.slice(-4)}`;
}

async function dispatchMetaRequest(payload: Record<string, unknown>): Promise<WhatsAppSendResult> {
  const cfg = getWhatsAppConfig();
  if (!cfg.isMetaConfigured) {
    return { sent: false, mode: "dev", error: "Meta WhatsApp credentials missing" };
  }

  const endpoint = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        ...payload,
      }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = data?.error?.message || `Meta Graph API HTTP ${res.status}`;
      console.warn("[SolarShineX WhatsApp META] Delivery error:", msg);
      return { sent: false, mode: "meta", error: msg };
    }

    const messageId = data?.messages?.[0]?.id;
    return { sent: true, mode: "meta", messageId };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Network error";
    console.warn("[SolarShineX WhatsApp META] Request failed:", message);
    return { sent: false, mode: "meta", error: message };
  } finally {
    clearTimeout(timer);
  }
}

async function sendTemplateOrDev(params: {
  flow: string;
  toPhone?: string | null;
  templateName: string;
  languageCode?: string;
  bodyParams: string[];
  urlButtonParam?: string;
  headerImageUrl?: string;
  previewHeaderImageUrl?: string;
  brandFooter?: string;
  devPreview: string;
  actionLabel?: string;
  actionUrl?: string;
  isSensitiveOtp?: boolean;
}): Promise<WhatsAppSendResult> {
  const cfg = getWhatsAppConfig();
  const recipient = toWhatsAppDigits(params.toPhone);
  if (!recipient) {
    return { sent: false, mode: cfg.effectiveMode, error: "Invalid WhatsApp recipient" };
  }

  if (cfg.effectiveMode === "dev") {
    console.log(
      `[SolarShineX WhatsApp DEV] flow=${params.flow} to=${maskPhone(recipient)} template=${params.templateName} :: ${params.devPreview.replace(/\n+/g, " ")}`
    );
    recordDevEvent({
      flow: params.flow,
      to: maskPhone(recipient),
      template: params.templateName,
      preview: params.isSensitiveOtp
        ? "4-digit WhatsApp OTP verification code"
        : params.devPreview,
      ...(params.previewHeaderImageUrl ? { headerImageUrl: params.previewHeaderImageUrl } : {}),
      ...(params.brandFooter ? { brandFooter: params.brandFooter } : {}),
      ...(params.actionLabel ? { actionLabel: params.actionLabel } : {}),
      ...(params.actionUrl ? { actionUrl: params.actionUrl } : {}),
    });
    return { sent: true, mode: "dev" };
  }

  const components: Record<string, unknown>[] = [];
  if (params.headerImageUrl && /^https:\/\//i.test(params.headerImageUrl)) {
    components.push({
      type: "header",
      parameters: [{ type: "image", image: { link: params.headerImageUrl } }],
    });
  }
  if (params.bodyParams.length > 0) {
    components.push({
      type: "body",
      parameters: params.bodyParams.map((text) => ({ type: "text", text })),
    });
  }
  if (params.urlButtonParam) {
    components.push({
      type: "button",
      sub_type: "url",
      index: "0",
      parameters: [{ type: "text", text: params.urlButtonParam }],
    });
  }

  return dispatchMetaRequest({
    to: recipient,
    type: "template",
    template: {
      name: params.templateName,
      language: { code: params.languageCode || "en" },
      ...(components.length > 0 ? { components } : {}),
    },
  });
}

function formatDateLabel(d: Date | string): string {
  try {
    return new Date(d).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(d);
  }
}

export const WhatsAppService = {
  /**
   * 1. Authentication OTP on WhatsApp
   */
  async sendOtp(phone: string, otpCode: string): Promise<WhatsAppSendResult> {
    const cfg = getWhatsAppConfig();
    return sendTemplateOrDev({
      flow: "OTP_AUTH",
      toPhone: phone,
      templateName: cfg.templates.otp,
      languageCode: "en",
      bodyParams: [otpCode],
      urlButtonParam: otpCode,
      devPreview: `Your SolarShineX verification OTP is ${otpCode} (valid 60s)`,
      isSensitiveOtp: true,
    });
  },

  /**
   * 1B. First-Time Customer Welcome Message with 1-Click Auto-Login CTA
   * Fires STRICTLY on brand-new user creation only.
   */
  async sendWelcomeNewUser(user: {
    id: number;
    name: string;
    phone: string;
    origin?: string;
  }): Promise<WhatsAppSendResult> {
    const cfg = getWhatsAppConfig();
    const baseOrigin = (user.origin || cfg.siteUrl || "http://localhost:3000").replace(
      /\/+$/,
      ""
    );
    const magicToken = signWelcomeMagicToken({ id: user.id, phone: user.phone });
    const magicLoginUrl = `${baseOrigin}/api/auth/magic-login?token=${encodeURIComponent(
      magicToken
    )}`;

    const welcomeBody = [
      `☀️ Welcome to SolarShineX, ${user.name}.`,
      "",
      "Your client portal account is now active. We're glad to have you with us. Enjoy a seamless solar cleaning experience with our trusted professional team.",
      "",
      "• Professional Solar Cleaning Services",
      "• Digital Before/After Proof & Output Reports",
      "• Expert Team & Priority Support",
      "",
      "Tap the button below to explore our services and schedule your first cleaning.",
    ].join("\n");

    return sendTemplateOrDev({
      flow: "WELCOME_NEW_USER",
      toPhone: user.phone,
      templateName: cfg.templates.welcome,
      languageCode: "en",
      headerImageUrl: cfg.brandLogoUrl,
      previewHeaderImageUrl: "/SolarShineX-white.png",
      bodyParams: [user.name, magicLoginUrl],
      urlButtonParam: encodeURIComponent(magicToken),
      devPreview: welcomeBody,
      brandFooter: "SolarShineX • Precision Solar Care & Telemetry",
      actionLabel: "Explore Services & Book Now",
      actionUrl: magicLoginUrl,
    });
  },

  /**
   * 2. New Booking Created -> Customer confirmation + Admin alert
   */
  async notifyBookingCreated(booking: {
    id: number;
    bookingNumber: string;
    customerName: string;
    customerPhone: string;
    serviceType: string;
    plantCapacityKw: number;
    scheduledDate: Date | string;
    scheduledTimeSlot: string | null;
    estimatedPrice: number;
    serviceAddress: string;
  }): Promise<void> {
    const cfg = getWhatsAppConfig();
    const dateLabel = formatDateLabel(booking.scheduledDate);
    const slotLabel = booking.scheduledTimeSlot || "Standard Slot";
    const reportUrl = `${cfg.siteUrl}/bookings/${booking.id}`;

    await sendTemplateOrDev({
      flow: "BOOKING_CREATED_CUSTOMER",
      toPhone: booking.customerPhone,
      templateName: cfg.templates.booking,
      bodyParams: [
        booking.customerName,
        booking.bookingNumber,
        booking.serviceType,
        `${dateLabel} (${slotLabel})`,
        `₹${booking.estimatedPrice}`,
        reportUrl,
      ],
      devPreview: `Hi ${booking.customerName}, booking ${booking.bookingNumber} (${booking.serviceType}, ${booking.plantCapacityKw} kW) confirmed for ${dateLabel} ${slotLabel}. Est: ₹${booking.estimatedPrice}. Track: ${reportUrl}`,
    });

    if (cfg.adminPhone && toWhatsAppDigits(cfg.adminPhone) !== toWhatsAppDigits(booking.customerPhone)) {
      await sendTemplateOrDev({
        flow: "BOOKING_CREATED_ADMIN",
        toPhone: cfg.adminPhone,
        templateName: cfg.templates.booking,
        bodyParams: [
          "SolarShineX Admin",
          booking.bookingNumber,
          `${booking.serviceType} (${booking.plantCapacityKw} kW) — ${booking.customerName} (${booking.customerPhone})`,
          `${dateLabel} (${slotLabel})`,
          `₹${booking.estimatedPrice}`,
          `${cfg.siteUrl}/admin/bookings`,
        ],
        devPreview: `[ADMIN ALERT] New booking ${booking.bookingNumber} from ${booking.customerName} (${booking.customerPhone}) at ${booking.serviceAddress} • ${booking.plantCapacityKw} kW • ${dateLabel}`,
      });
    }
  },

  /**
   * 3. Booking Assigned / Status Updated -> Customer + Assigned Technician
   */
  async notifyBookingUpdated(params: {
    booking: {
      id: number;
      bookingNumber: string;
      customerName: string;
      customerPhone: string;
      serviceAddress: string;
      status: string;
      scheduledDate: Date | string;
      scheduledTimeSlot: string | null;
      assignedTechnicianId?: number | null;
      assignedTechnician?: { name: string; phone: string } | null;
    };
    prevStatus?: string;
    prevTechId?: number | null;
  }): Promise<void> {
    const cfg = getWhatsAppConfig();
    const { booking, prevStatus, prevTechId } = params;
    const dateLabel = formatDateLabel(booking.scheduledDate);
    const slotLabel = booking.scheduledTimeSlot || "Standard Slot";
    const techChanged =
      booking.assignedTechnicianId &&
      booking.assignedTechnicianId !== prevTechId &&
      booking.assignedTechnician;
    const statusChanged = booking.status && booking.status !== prevStatus;

    if (!techChanged && !statusChanged) return;

    if (techChanged && booking.assignedTechnician) {
      await sendTemplateOrDev({
        flow: "DISPATCH_CUSTOMER",
        toPhone: booking.customerPhone,
        templateName: cfg.templates.dispatch,
        bodyParams: [
          booking.customerName,
          booking.bookingNumber,
          booking.assignedTechnician.name,
          booking.assignedTechnician.phone,
          `${dateLabel} (${slotLabel})`,
        ],
        devPreview: `Hi ${booking.customerName}, technician ${booking.assignedTechnician.name} (${booking.assignedTechnician.phone}) assigned to ${booking.bookingNumber} for ${dateLabel} ${slotLabel}.`,
      });

      await sendTemplateOrDev({
        flow: "DISPATCH_TECHNICIAN",
        toPhone: booking.assignedTechnician.phone,
        templateName: cfg.templates.dispatch,
        bodyParams: [
          booking.assignedTechnician.name,
          booking.bookingNumber,
          booking.customerName,
          booking.customerPhone,
          `${dateLabel} (${slotLabel}) — ${booking.serviceAddress}`,
        ],
        devPreview: `[CREW DISPATCH] Hi ${booking.assignedTechnician.name}, new job ${booking.bookingNumber}: ${booking.customerName} (${booking.customerPhone}) at ${booking.serviceAddress} on ${dateLabel} ${slotLabel}.`,
      });
    } else if (statusChanged && booking.status !== "COMPLETED") {
      await sendTemplateOrDev({
        flow: "BOOKING_STATUS_UPDATE",
        toPhone: booking.customerPhone,
        templateName: cfg.templates.dispatch,
        bodyParams: [
          booking.customerName,
          booking.bookingNumber,
          booking.status,
          dateLabel,
          slotLabel,
        ],
        devPreview: `Hi ${booking.customerName}, status update for ${booking.bookingNumber}: ${booking.status} (${dateLabel} ${slotLabel}).`,
      });
    }
  },

  /**
   * 4. Cleaning Proof & TDS Report Completed -> Customer Report Link
   */
  async notifyCleaningCompleted(params: {
    booking: {
      id: number;
      bookingNumber: string;
      customerName: string;
      customerPhone: string;
      plantCapacityKw: number;
    };
    cleaningLog: {
      waterTdsPpm?: number | null;
      panelsCleaned?: number | null;
      generationBeforeKw?: number | null;
      generationAfterKw?: number | null;
    };
  }): Promise<void> {
    const cfg = getWhatsAppConfig();
    const { booking, cleaningLog } = params;
    const reportUrl = `${cfg.siteUrl}/bookings/${booking.id}`;
    const tdsText =
      cleaningLog.waterTdsPpm !== null && cleaningLog.waterTdsPpm !== undefined
        ? `${cleaningLog.waterTdsPpm} PPM`
        : "< 30 PPM Pure RO";
    const panelsText =
      cleaningLog.panelsCleaned !== null && cleaningLog.panelsCleaned !== undefined
        ? `${cleaningLog.panelsCleaned} panels`
        : `${booking.plantCapacityKw} kW array`;

    await sendTemplateOrDev({
      flow: "CLEANING_REPORT_COMPLETED",
      toPhone: booking.customerPhone,
      templateName: cfg.templates.report,
      bodyParams: [
        booking.customerName,
        booking.bookingNumber,
        tdsText,
        panelsText,
        reportUrl,
      ],
      devPreview: `Hi ${booking.customerName}, solar cleaning completed for ${booking.bookingNumber}! Water TDS: ${tdsText}, Scope: ${panelsText}. View digital before/after proof & rate service: ${reportUrl}`,
    });
  },

  /**
   * 5. Contact / Feasibility Inquiry -> Customer ack + Admin lead alert
   */
  async notifyInquiryCreated(inquiry: {
    fullName: string;
    phoneNumber: string;
    address: string;
    solarPanelSize: string;
  }): Promise<void> {
    const cfg = getWhatsAppConfig();

    await sendTemplateOrDev({
      flow: "INQUIRY_CREATED_CUSTOMER",
      toPhone: inquiry.phoneNumber,
      templateName: cfg.templates.inquiry,
      bodyParams: [
        inquiry.fullName,
        inquiry.solarPanelSize,
        inquiry.address,
      ],
      devPreview: `Hi ${inquiry.fullName}, we received your solar cleaning inquiry (${inquiry.solarPanelSize}) for ${inquiry.address}. Our SolarShineX engineer will connect shortly!`,
    });

    if (cfg.adminPhone && toWhatsAppDigits(cfg.adminPhone) !== toWhatsAppDigits(inquiry.phoneNumber)) {
      await sendTemplateOrDev({
        flow: "INQUIRY_CREATED_ADMIN",
        toPhone: cfg.adminPhone,
        templateName: cfg.templates.inquiry,
        bodyParams: [
          `Lead: ${inquiry.fullName} (${inquiry.phoneNumber})`,
          inquiry.solarPanelSize,
          inquiry.address,
        ],
        devPreview: `[ADMIN LEAD] ${inquiry.fullName} (${inquiry.phoneNumber}) • ${inquiry.solarPanelSize} • ${inquiry.address}`,
      });
    }
  },
};
