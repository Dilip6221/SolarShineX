"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Phone, Mail, MapPin, Navigation } from "lucide-react";
import { SITE_CONTACT } from "@/lib/siteConfig";

interface ServiceItem {
  id: number | string;
  slug: string;
  title: string;
}

const DEFAULT_SERVICES: ServiceItem[] = [
  { id: 1, slug: "residential-cleaning", title: "Residential Cleaning" },
  { id: 2, slug: "commercial-cleaning", title: "Commercial Cleaning" },
  { id: 3, slug: "office-cleaning", title: "Office Cleaning" },
  { id: 4, slug: "hospital-cleaning", title: "Hospital Cleaning" },
  { id: 5, slug: "factory-cleaning", title: "Factory Cleaning" },
  { id: 6, slug: "industrial-cleaning", title: "Industrial Cleaning" },
  { id: 7, slug: "solar-amc", title: "Solar AMC" },
];

export default function Footer() {
  const pathname = usePathname();
  const router = useRouter();
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);

  // Fetch live active services from database
  useEffect(() => {
    let isMounted = true;
    async function fetchServices() {
      try {
        const res = await fetch("/api/services");
        const data = await res.json();
        if (
          isMounted &&
          data?.success &&
          Array.isArray(data.services) &&
          data.services.length > 0
        ) {
          setServices(
            data.services.map((s: any) => ({
              id: s.id,
              slug: s.slug || `service-${s.id}`,
              title: s.title,
            }))
          );
        }
      } catch (err) {
        // Fallback to defaults
      }
    }
    fetchServices();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleNavClick = (e: React.MouseEvent, sectionId: string) => {
    e.preventDefault();
    if (pathname === "/") {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
        window.history.pushState(null, "", `#${sectionId}`);
      }
    } else {
      router.push(`/#${sectionId}`);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <footer className="relative bg-[#08080a] border-t border-white/10 text-white/70 overflow-hidden font-sans">
      {/* Top 3-Column Content Container */}
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12 pt-16 sm:pt-20">
        <div className="grid gap-12 pb-12 sm:pb-16 md:grid-cols-12 md:gap-8">
          
          {/* Column 1: Brand & Editorial Slogan (md:col-span-5) */}
          <div className="md:col-span-5 space-y-5">
            <Link href="/" className="inline-block group">
              <Image
                src="/solarshinexmain.png"
                alt="SolarShineX - Solar Cleaning & Maintenance"
                width={240}
                height={65}
                className="h-14 sm:h-16 w-auto object-contain transition-transform duration-500 group-hover:scale-105"
              />
            </Link>

            <p className="max-w-sm text-sm leading-relaxed text-white/60">
              Demineralized pure-water solar panel washing (&lt; 30 PPM TDS) and
              scheduled Annual Maintenance Contracts (AMC) restoring peak solar
              generation across residential, commercial, hospital, and industrial rooftops.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6 text-xs text-white/60">
              <a
                href={SITE_CONTACT.phoneTelHref}
                className="inline-flex items-center gap-2 hover:text-[#d4b27a] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#d4b27a] shrink-0" />
                <span>{SITE_CONTACT.phoneDisplay}</span>
              </a>
              <a
                href={SITE_CONTACT.emailMailtoHref}
                className="inline-flex items-center gap-2 hover:text-[#d4b27a] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#d4b27a] shrink-0" />
                <span>{SITE_CONTACT.email}</span>
              </a>
            </div>
          </div>

          {/* Column 2: Dynamic Services from DB (md:col-span-3) */}
          <div className="md:col-span-3">
            <h3 className="text-xs uppercase tracking-[0.3em] text-[#d4b27a] font-semibold">
              Services
            </h3>
            <ul className="mt-6 space-y-3">
              {services.slice(0, 7).map((service) => (
                <li key={service.id}>
                  <Link
                    href={`/services/${service.slug}`}
                    className="group relative text-white/70 transition-colors hover:text-[#f8f5f0] text-sm inline-block"
                  >
                    <span>{service.title}</span>
                    <span className="absolute -bottom-0.5 left-0 h-px w-full origin-right scale-x-0 bg-[#d4b27a] transition-transform duration-500 ease-out group-hover:origin-left group-hover:scale-x-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Follow Us & Social Hub (md:col-span-4) */}
          <div className="md:col-span-4">
            <h3 className="text-xs uppercase tracking-[0.3em] text-[#d4b27a] font-semibold">
              Follow us
            </h3>

            {/* Circular Luxury Social Buttons (Exact size-11 rounded-full) */}
            <div className="mt-6 flex gap-3">
              {/* Facebook */}
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="grid size-11 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-500 hover:-translate-y-1 hover:border-[#d4b27a] hover:bg-[#d4b27a] hover:text-[#1c1917]"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>

              {/* Instagram */}
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="grid size-11 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-500 hover:-translate-y-1 hover:border-[#d4b27a] hover:bg-[#d4b27a] hover:text-[#1c1917]"
              >
                <svg
                  className="w-4 h-4 fill-none stroke-current stroke-2"
                  viewBox="0 0 24 24"
                >
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>

              {/* Twitter / X */}
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                aria-label="X (formerly Twitter)"
                className="grid size-11 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-500 hover:-translate-y-1 hover:border-[#d4b27a] hover:bg-[#d4b27a] hover:text-[#1c1917]"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>

              {/* YouTube */}
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="grid size-11 place-items-center rounded-full border border-white/15 text-white/70 transition-all duration-500 hover:-translate-y-1 hover:border-[#d4b27a] hover:bg-[#d4b27a] hover:text-[#1c1917]"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
            </div>

            <p className="mt-6 max-w-xs text-sm text-white/60">
              Stay connected for our latest rooftop solar cleanups, pure-water
              field transformations, and seasonal AMC maintenance guides.
            </p>

            <div className="pt-4 space-y-2">
              <div className="flex items-start gap-2 text-xs text-white/60">
                <MapPin className="w-3.5 h-3.5 text-[#d4b27a] shrink-0 mt-0.5" />
                <span>36, Bhagyoday Society, Thakkarbapanagar, Ahmedabad</span>
              </div>
              <a
                href={SITE_CONTACT.officeMapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 ml-5 text-xs font-semibold text-[#d4b27a] hover:text-[#f8f5f0] transition-colors"
              >
                <Navigation className="w-3 h-3" />
                <span>View Direction</span>
                <span className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  ↗
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Screen Watermark (Matches Kanaiya Films Reference Exactly) */}
      <p
        aria-hidden="true"
        className="pointer-events-none select-none whitespace-nowrap text-center font-display text-[15vw] leading-[0.8] tracking-tight text-white/[0.05] py-4 sm:py-6"
      >
        SolarShineX
      </p>
      {/* Bottom Bar: Copyright & Back To Top */}
      <div className="max-w-7xl mx-auto px-6 sm:px-8 lg:px-12">
        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pb-16 pt-6 text-xs text-white/60 md:flex-row md:pb-6">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <p>© 2026 <span className="text-[#d4b27a]">SolarShineX.</span> All Rights Reserved.</p>
            <Link href="/privacy-policy" className="hover:text-[#d4b27a] transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#d4b27a] transition-colors">
              Terms &amp; Service Policy
            </Link>
          </div>
          <button
            type="button"
            onClick={scrollToTop}
            className="group flex items-center gap-2 uppercase tracking-[0.25em] transition-colors hover:text-[#f8f5f0] cursor-pointer"
            aria-label="Back to top"
          >
            <span>Back to top</span>
            <span className="text-[#d4b27a] text-sm leading-none transition-transform duration-500 group-hover:-translate-y-1">
              ↑
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}
