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
} from "lucide-react";

export default function AdminSettingsPage() {
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [testingDb, setTestingDb] = useState(false);
  const [dbStatus, setDbStatus] = useState<"HEALTHY" | "CHECKING" | "ERROR">("HEALTHY");

  useEffect(() => {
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
        <div className="p-8 sm:p-12 rounded-3xl bg-slate-900 border border-amber-500/30 text-center space-y-6 shadow-2xl relative overflow-hidden">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(245,158,11,0.2)]">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-wider">
              <span>Restricted Module: Administrator Only</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">System Diagnostics Restricted</h2>
            <p className="text-sm text-slate-400 max-w-lg mx-auto">
              You are authenticated as a <span className="text-cyan-400 font-bold">Field Technician (Staff)</span>.
              Database connection diagnostics, infrastructure parameters, and global RBAC security matrix configurations are reserved for Executive Administrators.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/admin/bookings"
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-md transition"
            >
              Go to Site Jobs &amp; Dispatch →
            </Link>
            <Link
              href="/admin"
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition"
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
        <p className="text-xs text-slate-400 mt-1">
          Server health diagnostics, company operational parameters, and role-based permissions matrix
        </p>
      </div>

      {/* SYSTEM DIAGNOSTICS & COMPANY INFO GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* System & DB Diagnostics */}
        <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <Server className="w-5 h-5 text-amber-400" />
              <h3 className="text-sm font-bold text-white">System Infrastructure &amp; Database</h3>
            </div>
            <button
              type="button"
              onClick={testDbConnection}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              title="Test Connection"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${testingDb ? "animate-spin text-amber-400" : ""}`} />
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400">Database Engine</span>
              <span className="font-mono font-bold text-white flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>MySQL 10.4.32 (MariaDB) • Port 3306</span>
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400">Database Status</span>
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

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400">ORM &amp; Schema Provider</span>
              <span className="font-mono text-white">Prisma Client v6.4.0</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400">Next.js Framework</span>
              <span className="font-mono text-white">Next.js 16.4.6 (Turbopack Engine)</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400">Session Security</span>
              <span className="font-mono text-amber-400">HttpOnly Cookie (ssx_session)</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400">Inactivity Auto-Logout</span>
              <span className="font-mono text-emerald-400 font-bold">30 Minutes Idle (Auto-Lock)</span>
            </div>
          </div>
        </div>

        {/* Company Operational Profile */}
        <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-800">
            <Building className="w-5 h-5 text-amber-400" />
            <h3 className="text-sm font-bold text-white">Company Operations Profile</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400">Brand Name</span>
              <span className="font-bold text-white">SolarShineX Technologies</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400">Support Hotline</span>
              <span className="font-mono text-amber-400">+91 93130 15917 / +91 92743 71058</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400">Official Email</span>
              <span className="font-mono text-white">yavixenergy@gmail.com</span>
            </div>

            <div className="flex items-start justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400 shrink-0">Headquarters</span>
              <span className="text-slate-300 text-right leading-relaxed max-w-xs">
                36, Bhagyoday Society, Thakkarbapanagar Road, Ahmedabad, Gujarat 382350
              </span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <span className="text-slate-400">Operational Zones</span>
              <span className="text-emerald-400 font-semibold">Gujarat, Delhi NCR &amp; Pan-India</span>
            </div>
          </div>
        </div>
      </div>

      {/* RBAC PERMISSIONS MATRIX */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-amber-400" />
            <span>Role-Based Access Control (RBAC) Permissions Matrix</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Clear separation of duty between platform administrators, mobile field technicians, and clients
          </p>
        </div>

        <div className="glass-card rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/50">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3.5 px-4 font-bold">Module Scope</th>
                  <th className="py-3.5 px-4 font-bold text-center w-32 text-amber-400">ADMIN</th>
                  <th className="py-3.5 px-4 font-bold text-center w-36 text-sky-400">TECHNICIAN</th>
                  <th className="py-3.5 px-4 font-bold text-center w-36 text-slate-300">CUSTOMER</th>
                  <th className="py-3.5 px-4 font-bold">Policy Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {PERMISSIONS_MATRIX.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4 font-semibold text-white">{item.module}</td>

                    <td className="py-3.5 px-4 text-center">
                      {item.admin === true ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      ) : (
                        <span className="text-slate-600 font-bold">—</span>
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
                        <span className="text-slate-600 font-bold">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      {item.customer === true ? (
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" />
                        </span>
                      ) : typeof item.customer === "string" ? (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold border border-slate-700">
                          {item.customer}
                        </span>
                      ) : (
                        <span className="text-slate-600 font-bold">—</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-slate-400 text-[11px]">{item.note}</td>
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
