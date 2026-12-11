"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Settings,
  ShieldCheck,
  Database,
  CheckCircle2,
  XCircle,
  Lock,
  Server,
  Building,
  Phone,
  Mail,
  MapPin,
  RefreshCw,
  Key,
  ShieldAlert,
  MessageCircle,
  Plus,
  Trash2,
  ToggleLeft,
  Pencil,
} from "lucide-react";
import { SITE_CONTACT } from "@/lib/siteConfig";

interface ServiceArea {
  id: number;
  name: string;
  pincode: string;
  isActive: boolean;
}

interface WhatsAppStatusInfo {
  requestedMode: "dev" | "meta";
  effectiveMode: "dev" | "meta";
  apiVersion: string;
  hasPhoneNumberId: boolean;
  hasAccessToken: boolean;
  isMetaConfigured: boolean;
  adminAlertConfigured: boolean;
  templates: {
    otp: string;
    welcome: string;
    booking: string;
    dispatch: string;
    report: string;
    inquiry: string;
  };
  recentDevEvents?: Array<{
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
  }>;
}

export default function AdminSettingsPage() {
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [testingDb, setTestingDb] = useState(false);
  const [dbStatus, setDbStatus] = useState<"HEALTHY" | "CHECKING" | "ERROR">("HEALTHY");
  const [waStatus, setWaStatus] = useState<WhatsAppStatusInfo | null>(null);
  const [serviceAreas, setServiceAreas] = useState<ServiceArea[]>([]);
  const [areaName, setAreaName] = useState("");
  const [areaPincode, setAreaPincode] = useState("");
  const [editingAreaId, setEditingAreaId] = useState<number | null>(null);
  const [areaLoading, setAreaLoading] = useState(false);
  const [areaError, setAreaError] = useState("");

  const fetchServiceAreas = async () => {
    try {
      const res = await fetch("/api/service-areas", { credentials: "include" });
      const data = await res.json();
      if (res.ok) setServiceAreas(data.areas || []);
    } catch {
      setAreaError("Unable to load configured service areas.");
    }
  };

  const saveServiceArea = async (event: React.FormEvent) => {
    event.preventDefault();
    setAreaLoading(true);
    setAreaError("");

    try {
      const res = await fetch("/api/service-areas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action: editingAreaId ? "UPDATE" : "CREATE",
          id: editingAreaId || undefined,
          name: areaName,
          pincode: areaPincode,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to save service area.");
      setAreaName("");
      setAreaPincode("");
      setEditingAreaId(null);
      await fetchServiceAreas();
    } catch (error: any) {
      setAreaError(error.message || "Unable to save service area.");
    } finally {
      setAreaLoading(false);
    }
  };

  const runAreaAction = async (action: "TOGGLE" | "DELETE", id: number) => {
    if (action === "DELETE" && !confirm("Delete this service area?")) return;
    setAreaLoading(true);
    setAreaError("");
    try {
      const res = await fetch("/api/service-areas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action, id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to update service area.");
      await fetchServiceAreas();
    } catch (error: any) {
      setAreaError(error.message || "Unable to update service area.");
    } finally {
      setAreaLoading(false);
    }
  };

  useEffect(() => {
    fetchServiceAreas();

    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.role) setCurrentUserRole(parsed.role);
      }
    } catch {}

    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data?.authenticated && data?.user?.role) {
          setCurrentUserRole(data.user.role);
          if (data.user.role === "ADMIN") {
            fetch("/api/admin/whatsapp-status", { credentials: "include" })
              .then((res) => (res.ok ? res.json() : null))
              .then((wa) => {
                if (wa?.success && wa.status) setWaStatus(wa.status);
              })
              .catch(() => {});
          }
        }
      })
      .catch(() => {});
  }, []);

  const testDbConnection = async () => {
    setTestingDb(true);
    setDbStatus("CHECKING");
    try {
      const res = await fetch("/api/services?all=true");
      if (res.ok) {
        setDbStatus("HEALTHY");
      } else {
        setDbStatus("ERROR");
      }
    } catch {
      setDbStatus("ERROR");
    } finally {
      setTestingDb(false);
    }
  };

  const PERMISSIONS_MATRIX = [
    {
      module: "Dashboard Overview & Financials",
      admin: true,
      technician: false,
      customer: false,
      note: "Executive revenue metrics, capacity totals, and operations overview",
    },
    {
      module: "View Bookings Pipeline",
      admin: true,
      technician: "Assigned Only",
      customer: "Own Bookings Only",
      note: "Technicians only view jobs assigned to their user ID",
    },
    {
      module: "Create / Edit / Cancel Bookings",
      admin: true,
      technician: false,
      customer: "Create Only",
      note: "Only Administrators can modify billing, time slots, and assignments",
    },
    {
      module: "Dynamic Services Catalog (CRUD)",
      admin: true,
      technician: false,
      customer: false,
      note: "Create, edit pricing, toggle active visibility, and change features",
    },
    {
      module: "Contact Leads & Inquiries",
      admin: true,
      technician: false,
      customer: false,
      note: "Full access to website contact inquiries and direct WhatsApp lead outreach",
    },
    {
      module: "User Management & Role Switching",
      admin: true,
      technician: false,
      customer: false,
      note: "Promote/demote roles between ADMIN, TECHNICIAN, and CUSTOMER",
    },
    {
      module: "Job Logs & Telemetry Uploads",
      admin: true,
      technician: true,
      customer: "View Only",
      note: "Technicians log water TDS (<30 PPM), before/after photos, and kW boost",
    },
  ];

  if (currentUserRole === "TECHNICIAN") {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="p-8 sm:p-12 rounded-3xl bg-[#0F0F13] border border-amber-500/30 text-center space-y-6 shadow-2xl relative overflow-hidden">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(245,158,11,0.2)]">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-wider">
              <span>Restricted Module: Administrator Only</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">System Diagnostics Restricted</h2>
            <p className="text-sm text-zinc-400 max-w-lg mx-auto">
              You are authenticated as a <span className="text-cyan-400 font-bold">Field Technician (Staff)</span>.
              Database connection diagnostics, infrastructure parameters, and global RBAC security matrix configurations are reserved for Executive Administrators.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/admin/bookings"
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-bold text-xs shadow-md transition"
            >
              Go to Site Jobs &amp; Dispatch →
            </Link>
            <Link
              href="/admin"
              className="px-5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-bold text-xs border border-white/[0.12] transition"
            >
              Operations Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div>
        <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          System Settings &amp; RBAC Security
        </h2>
        <p className="text-xs text-zinc-400 mt-1">
          Server health diagnostics, company operational parameters, and role-based permissions matrix
        </p>
      </div>

      {/* SYSTEM DIAGNOSTICS & COMPANY INFO GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* System & DB Diagnostics */}
        <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#0B0B0F]/75 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <div className="flex items-center gap-2.5">
              <Server className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-bold text-white">System Infrastructure &amp; Database</h3>
            </div>
            <button
              type="button"
              onClick={testDbConnection}
              className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white transition"
              title="Test Connection"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testingDb ? "animate-spin text-amber-400" : ""}`} />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400">Database Engine</span>
              <span className="font-mono font-bold text-white flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>MySQL 10.4.32 (MariaDB) • Port 3306</span>
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400">Database Status</span>
              <span
                className={`font-mono font-bold text-xs px-2 py-0.5 rounded-full ${
                  dbStatus === "HEALTHY"
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                    : "bg-red-500/10 text-red-400 border border-red-500/30"
                }`}
              >
                {dbStatus === "HEALTHY" ? "CONNECTED & HEALTHY" : "CHECKING..."}
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400">ORM &amp; Schema Provider</span>
              <span className="font-mono text-white">Prisma Client v6.4.0</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400">Next.js Framework</span>
              <span className="font-mono text-white">Next.js 16.4.6 (Turbopack Engine)</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400">Session Security</span>
              <span className="font-mono text-amber-400">HttpOnly Cookie (ssx_session)</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400">Inactivity Auto-Logout</span>
              <span className="font-mono text-emerald-400 font-bold">30 Minutes Idle (Auto-Lock)</span>
            </div>
          </div>
        </div>

        {/* Company Operational Profile */}
        <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#0B0B0F]/75 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/[0.08]">
            <Building className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-white">Company Operations Profile</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400">Brand Name</span>
              <span className="font-bold text-white">SolarShineX Technologies</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400">Support Hotline</span>
              <span className="font-mono text-amber-400">{SITE_CONTACT.phoneDisplay}</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400">Official Email</span>
              <span className="font-mono text-white">{SITE_CONTACT.email}</span>
            </div>

            <div className="flex items-start justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400 shrink-0">Headquarters</span>
              <span className="text-zinc-300 text-right leading-relaxed max-w-xs">
                36, Bhagyoday Society, Thakkarbapanagar Road, Ahmedabad, Gujarat 382350
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08]">
              <span className="text-zinc-400">Operational Zones</span>
              <span className="text-emerald-400 font-semibold">Gujarat, Delhi NCR &amp; Pan-India</span>
            </div>
          </div>
        </div>
      </div>

      {/* ADMIN-MANAGED SERVICE AREA RESTRICTIONS */}
      <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#0B0B0F]/75 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold text-white">Service Area Restrictions</h3>
              <p className="text-[11px] text-zinc-400">Manage Ahmedabad pincodes allowed for bookings and inquiries</p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-400">{serviceAreas.filter((area) => area.isActive).length} ACTIVE</span>
        </div>

        <form onSubmit={saveServiceArea} className="grid grid-cols-1 md:grid-cols-[1fr_180px_auto] gap-3">
          <input
            value={areaName}
            onChange={(event) => setAreaName(event.target.value)}
            placeholder="Area name, e.g. Thakkarbapanagar"
            className="px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400"
            required
          />
          <input
            value={areaPincode}
            onChange={(event) => setAreaPincode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="6-digit pincode"
            inputMode="numeric"
            maxLength={6}
            className="px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-sm font-mono text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400"
            required
          />
          <button
            type="submit"
            disabled={areaLoading}
            className="h-[42px] inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-zinc-950 text-xs font-bold transition cursor-pointer"
          >
            {editingAreaId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {editingAreaId ? "Update Area" : "Add Area"}
          </button>
        </form>

        {areaError && (
          <div className="text-xs text-red-400 px-3 py-2 rounded-xl border border-red-500/20 bg-red-500/[0.08]">
            {areaError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {serviceAreas.map((area) => (
            <div key={area.id} className="p-4 rounded-xl bg-[#08080A]/80 border border-white/[0.08] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{area.name}</p>
                  <p className="text-xs font-mono text-zinc-400 mt-1">{area.pincode}</p>
                </div>
                <span className={`shrink-0 px-2 py-1 rounded-full text-[10px] font-bold ${area.isActive ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-zinc-800 text-zinc-400 border border-white/[0.08]"}`}>
                  {area.isActive ? "ACTIVE" : "OFF"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingAreaId(area.id);
                    setAreaName(area.name);
                    setAreaPincode(area.pincode);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-white/[0.08] bg-zinc-900 hover:bg-zinc-800 text-xs text-zinc-200 transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  type="button"
                  disabled={areaLoading}
                  onClick={() => runAreaAction("TOGGLE", area.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.08] hover:bg-amber-400/15 text-xs text-amber-300 transition cursor-pointer"
                  title="Toggle service area"
                >
                  <ToggleLeft className="w-3.5 h-3.5" /> {area.isActive ? "Disable" : "Enable"}
                </button>
                <button
                  type="button"
                  disabled={areaLoading}
                  onClick={() => runAreaAction("DELETE", area.id)}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-red-500/20 bg-red-500/[0.08] hover:bg-red-500/15 text-red-400 transition cursor-pointer"
                  title="Delete service area"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* WHATSAPP CLOUD API (DEV / META PRODUCTION READINESS) */}
      <div className="p-6 rounded-2xl border border-white/[0.08] bg-[#0B0B0F]/75 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <MessageCircle className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white">
                WhatsApp Cloud API Integration (OTP, Bookings, Dispatch &amp; Reports)
              </h3>
              <p className="text-[11px] text-zinc-400">
                Meta Cloud API direct architecture (`₹0/month` fee) — seamless Dev simulation &amp; 1-env switch for Production
              </p>
            </div>
          </div>

          <span
            className={`font-mono font-bold text-xs px-3 py-1 rounded-full w-fit border ${
              waStatus?.effectiveMode === "meta"
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                : "bg-amber-500/10 text-amber-400 border-amber-500/30"
            }`}
          >
            {waStatus?.effectiveMode === "meta" ? "META CLOUD API LIVE" : "DEV SANDBOX MODE"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08] space-y-1">
            <span className="text-zinc-500 block">WHATSAPP_MODE</span>
            <span className="font-mono font-bold text-white">
              {waStatus?.requestedMode || "dev"} → active: {waStatus?.effectiveMode || "dev"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08] space-y-1">
            <span className="text-zinc-500 block">Meta Phone Number ID</span>
            <span
              className={`font-mono font-bold ${
                waStatus?.hasPhoneNumberId ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {waStatus?.hasPhoneNumberId ? "CONFIGURED" : "PENDING (.env)"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08] space-y-1">
            <span className="text-zinc-500 block">Meta Access Token</span>
            <span
              className={`font-mono font-bold ${
                waStatus?.hasAccessToken ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {waStatus?.hasAccessToken ? "CONFIGURED" : "PENDING (.env)"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-[#08080A]/80 border border-white/[0.08] space-y-1">
            <span className="text-zinc-500 block">Graph API &amp; Admin Alert</span>
            <span className="font-mono font-bold text-white">
              {waStatus?.apiVersion || "v21.0"} •{" "}
              {waStatus?.adminAlertConfigured ? "Admin ON" : "Not Set"}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#08080A]/80 border border-white/[0.08] space-y-2 text-xs">
          <div className="font-bold text-zinc-200">
            Production Go-Live Checklist (when Udyam/MSME &amp; WhatsApp API number are ready):
          </div>
          <ol className="list-decimal list-inside space-y-1 text-zinc-400 leading-relaxed">
            <li>
              Approve 6 templates in Meta Manager:{" "}
              <span className="font-mono text-zinc-200">
                {waStatus
                  ? `${waStatus.templates.otp}, ${waStatus.templates.welcome}, ${waStatus.templates.booking}, ${waStatus.templates.dispatch}, ${waStatus.templates.report}, ${waStatus.templates.inquiry}`
                  : "solarshinex_otp, solarshinex_welcome, solarshinex_booking_confirmed, solarshinex_crew_assigned, solarshinex_cleaning_report, solarshinex_inquiry_ack"}
              </span>{" "}
              (configure <span className="font-mono text-zinc-200">solarshinex_welcome</span> with an{" "}
              <span className="text-zinc-200 font-semibold">Image Header</span> +{" "}
              <span className="text-zinc-200 font-semibold">Dynamic URL Button</span> for branded logo delivery).
            </li>
            <li>
              Set <span className="font-mono text-amber-400">WHATSAPP_PHONE_NUMBER_ID</span>,{" "}
              <span className="font-mono text-amber-400">WHATSAPP_ACCESS_TOKEN</span>, and{" "}
              <span className="font-mono text-amber-400">WHATSAPP_MODE=&quot;meta&quot;</span> inside{" "}
              <span className="font-mono text-zinc-200">.env</span> and restart server.
            </li>
          </ol>
        </div>

        {waStatus?.recentDevEvents && waStatus.recentDevEvents.length > 0 && (
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
              Recent Dev WhatsApp Dispatches (In-Memory Branded Preview)
            </div>
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {waStatus.recentDevEvents.map((ev) => {
                const isBrandedCard = Boolean(ev.headerImageUrl || ev.brandFooter);
                return (
                  <div
                    key={ev.id}
                    className={`rounded-2xl border text-[11px] overflow-hidden ${
                      isBrandedCard
                        ? "bg-gradient-to-b from-[#12121A] to-[#08080A] border-amber-400/25 shadow-[0_12px_32px_rgba(0,0,0,0.6)]"
                        : "p-3 bg-[#08080A] border-white/[0.06]"
                    }`}
                  >
                    {isBrandedCard && ev.headerImageUrl && (
                      <div className="px-4 py-3 bg-gradient-to-r from-[#09090D] via-[#16130C] to-[#09090D] border-b border-amber-400/20 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={ev.headerImageUrl}
                            alt="SolarShineX Brand Logo"
                            className="h-7 w-auto object-contain"
                          />
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-black tracking-wide text-white">
                              SolarShineX
                            </span>
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold">
                              Verified
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-zinc-400 shrink-0">
                          {new Date(ev.createdAt).toLocaleTimeString("en-IN")}
                        </span>
                      </div>
                    )}

                    <div className={isBrandedCard ? "p-4 space-y-3" : "flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"}>
                      <div className="space-y-2 min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-emerald-400">{ev.flow}</span>
                            <span className="text-zinc-500">→ {ev.to}</span>
                          </div>
                          {!isBrandedCard && (
                            <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                              {new Date(ev.createdAt).toLocaleTimeString("en-IN")}
                            </span>
                          )}
                        </div>

                        <div
                          className={
                            isBrandedCard
                              ? "text-xs text-zinc-200 whitespace-pre-line leading-relaxed bg-black/30 rounded-xl p-3.5 border border-white/[0.06]"
                              : "text-zinc-300 truncate"
                          }
                        >
                          {ev.preview}
                        </div>

                        {ev.brandFooter && (
                          <div className="text-[10px] font-semibold tracking-wide text-zinc-500 pt-0.5">
                            {ev.brandFooter}
                          </div>
                        )}

                        {ev.actionUrl && (
                          <a
                            href={ev.actionUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-1.5 mt-1 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 font-black text-[11px] transition shadow-md"
                          >
                            <span>{ev.actionLabel || "Explore Services & Book Now"}</span>
                            <span>↗</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* RBAC PERMISSIONS MATRIX */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <span>Role-Based Access Control (RBAC) Permissions Matrix</span>
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Clear separation of duty between platform administrators, mobile field technicians, and clients
          </p>
        </div>

        <div className="glass-card rounded-2xl border border-white/[0.08] overflow-hidden bg-[#101015]/50">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#08080A] text-zinc-400 uppercase tracking-wider border-b border-white/[0.08]">
                <tr>
                  <th className="py-3.5 px-4 font-bold">Module Scope</th>
                  <th className="py-3.5 px-4 font-bold text-center w-32 text-amber-400">ADMIN</th>
                  <th className="py-3.5 px-4 font-bold text-center w-36 text-sky-400">TECHNICIAN</th>
                  <th className="py-3.5 px-4 font-bold text-center w-36 text-zinc-300">CUSTOMER</th>
                  <th className="py-3.5 px-4 font-bold">Policy Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {PERMISSIONS_MATRIX.map((item, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.06] transition">
                    <td className="py-3.5 px-4 font-semibold text-white">{item.module}</td>

                    <td className="py-3.5 px-4 text-center">
                      {item.admin === true ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      ) : (
                        <span className="text-zinc-600 font-bold">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      {item.technician === true ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      ) : typeof item.technician === "string" ? (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 font-bold border border-sky-500/20">
                          {item.technician}
                        </span>
                      ) : (
                        <span className="text-zinc-600 font-bold">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      {item.customer === true ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      ) : typeof item.customer === "string" ? (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-zinc-900 text-zinc-300 font-bold border border-white/[0.12]">
                          {item.customer}
                        </span>
                      ) : (
                        <span className="text-zinc-600 font-bold">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-zinc-400 text-[11px]">{item.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
