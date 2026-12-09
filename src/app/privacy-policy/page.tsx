import type { Metadata } from "next";
import LegalPageShell from "@/components/LegalPageShell";
import { SITE_CONTACT } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Privacy Policy | SolarShineX",
  description:
    "How SolarShineX protects customer mobile numbers, rooftop location coordinates, and before/after site proof records.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      badge="Customer Data Protection"
      title="Privacy Policy"
      updatedAt="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">1. Information We Collect</h2>
        <p>
          When you book a solar cleaning visit or request a callback, SolarShineX collects your name, mobile number, service address, optional GPS rooftop coordinates, and plant capacity (kW) strictly to dispatch our field crew and send digital service proof.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">2. Before &amp; After Site Photography</h2>
        <p>
          Technicians capture timestamped before-and-after cleaning photos and water TDS purity readings for quality verification inside your private <strong>My Bookings</strong> dashboard. We do not publish private customer identities without explicit consent.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-white">3. Security &amp; Contact</h2>
        <p>
          We never sell or rent customer phone numbers or site addresses to third-party brokers. For data deletion or support inquiries, contact us at{" "}
          <a href={SITE_CONTACT.emailMailtoHref} className="text-amber-400 underline">
            {SITE_CONTACT.email}
          </a>{" "}
          or call {SITE_CONTACT.phoneDisplay}.
        </p>
      </section>
    </LegalPageShell>
  );
}
