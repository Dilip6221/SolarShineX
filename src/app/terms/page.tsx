import type { Metadata } from "next";
import LegalPageShell from "@/components/LegalPageShell";
import { SITE_CONTACT } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Terms & Service Policy | SolarShineX",
  description:
    "Service scheduling, weather rescheduling, OEM-safe soft water standards, and AMC terms for SolarShineX.",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      badge="Service & Safety Standards"
      title="Terms & Service Policy"
      updatedAt="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">1. Pure-Water Cleaning Standard</h2>
        <p>
          All scheduled solar panel wash operations use demineralized soft water (&lt; 30 PPM TDS) and non-abrasive soft nylon brushes in accordance with Tier-1 solar panel OEM warranty guidelines.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">2. Weather &amp; Slot Rescheduling</h2>
        <p>
          For technician safety during rain, lightning, or high winds, visits may be rescheduled free of cost to the next available morning or afternoon window. Customers may also reschedule at no extra fee inside the <strong>My Bookings</strong> portal prior to dispatch.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">3. Site Access &amp; Commercial Billing</h2>
        <p>
          Customers agree to provide safe terrace/roof ladder or shaft access during the booked time window. Commercial and industrial GST invoices are issued upon service completion. Questions? Reach us at{" "}
          <a href={SITE_CONTACT.emailMailtoHref} className="text-amber-400 underline">
            {SITE_CONTACT.email}
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
