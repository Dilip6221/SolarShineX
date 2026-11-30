"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  MessageSquare,
  TrendingUp,
  Sparkles,
  Wrench,
  Users,
  ShieldCheck,
  Phone,
  MapPin,
  ArrowRight,
  Plus,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import DataTable, { Column } from "@/components/admin/DataTable";

interface BookingItem {
  id: string | number;
  bookingNumber: string;
  customerName: string;
  customerPhone: string;
  serviceAddress: string;
  plantCapacityKw: number;
  serviceType: string;
  status: string;
  paymentStatus: string;
  scheduledDate: string;
  scheduledTimeSlot: string;
  estimatedPrice: number;
  createdAt: string;
}

interface InquiryItem {
  id: number;
  fullName: string;
  phoneNumber: string;
  address: string;
  solarPanelSize: string;
  message: string;
  status: string;
  createdAt: string;
}

interface ServiceItem {
  id: number;
  title: string;
  badge?: string;
  price?: number | null;
  isActive: boolean;
}

export default function AdminOverviewDashboard() {
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [usersCount, setUsersCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  // Check role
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

  const isTechnician = currentUserRole === "TECHNICIAN";

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [bookingsRes, inquiriesRes, servicesRes, usersRes] = await Promise.all([
        fetch("/api/bookings").then((r) => r.json()).catch(() => ({ bookings: [] })),
        fetch("/api/contact").then((r) => r.json()).catch(() => ({ inquiries: [] })),
        fetch("/api/services?all=true").then((r) => r.json()).catch(() => ({ services: [] })),
        fetch("/api/admin/users").then((r) => r.json()).catch(() => ({ users: [] })),
      ]);

      if (bookingsRes?.bookings) setBookings(bookingsRes.bookings);
      if (inquiriesRes?.inquiries) setInquiries(inquiriesRes.inquiries);
      if (servicesRes?.services) setServices(servicesRes.services);
      if (usersRes?.users) setUsersCount(usersRes.users.length);
    } catch (err) {
      console.error("Dashboard data fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Aggregated Metrics
  const totalCapacityManaged = bookings.reduce((acc, curr) => acc + (curr.plantCapacityKw || 0), 0);
  const totalRevenue = bookings.reduce((acc, curr) => acc + (curr.estimatedPrice || 0), 0);
  const pendingJobs = bookings.filter((b) => b.status === "PENDING").length;
  const inProgressJobs = bookings.filter((b) => b.status === "IN_PROGRESS" || b.status === "ASSIGNED").length;
  const completedJobs = bookings.filter((b) => b.status === "COMPLETED").length;
  const activeServicesCount = services.filter((s) => s.isActive).length;

  // Recent Bookings DataTable Columns
  const bookingColumns: Column<BookingItem>[] = [
    {
      key: "bookingNumber",
      header: "Booking Ref",
      sortable: true,
      render: (row) => (
        <span className="font-mono font-bold text-amber-400">{row.bookingNumber}</span>
      ),
    },
    {
      key: "customerName",
      header: "Customer",
      sortable: true,
      render: (row) => (
        <div>
          <div className="font-bold text-white">{row.customerName}</div>
          <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
            <Phone className="w-3 h-3 text-slate-500" />
            <span>{row.customerPhone}</span>
          </div>
        </div>
      ),
    },
    {
      key: "plantCapacityKw",
      header: "Plant Size",
      sortable: true,
      render: (row) => (
        <div>
          <span className="font-semibold text-white">{row.plantCapacityKw} kW</span>
          <div className="text-[11px] text-slate-400 truncate max-w-[180px]">{row.serviceAddress}</div>
        </div>
      ),
    },
    {
      key: "serviceType",
      header: "Service",
      render: (row) => (
        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium text-[11px]">
          {row.serviceType.replace(/_/g, " ")}
        </span>
      ),
    },
    {
      key: "scheduledDate",
      header: "Scheduled Slot",
      sortable: true,
      render: (row) => (
        <div>
          <div className="font-semibold text-slate-200">
            {new Date(row.scheduledDate).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            })}
          </div>
          <div className="text-[10px] text-slate-500">{row.scheduledTimeSlot || "Morning"}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => {
        const isCompleted = row.status === "COMPLETED";
        const isInProgress = row.status === "IN_PROGRESS" || row.status === "ASSIGNED";
        return (
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
              isCompleted
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                : isInProgress
                ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                : "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
            }`}
          >
            {row.status}
          </span>
        );
      },
    },
    {
      key: "estimatedPrice",
      header: "Est. Billing",
      align: "right",
      sortable: true,
      render: (row) => (
        <span className="font-black text-white">
          ₹{row.estimatedPrice ? row.estimatedPrice.toLocaleString("en-IN") : "0"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Action",
      align: "center",
      render: (row) => (
        <a
          href={`https://wa.me/${row.customerPhone.replace(/\D/g, "")}?text=Hello%20${encodeURIComponent(
            row.customerName
          )},%20regarding%20your%20SolarShineX%20service%20booking%20${row.bookingNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500 hover:text-slate-950 transition"
        >
          WhatsApp
        </a>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Welcome & Quick Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {isTechnician ? "Field Operations & Site Dispatch" : "Operations & Dispatch Overview"}
            </h2>
            {isTechnician && (
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-bold text-[10px] uppercase">
                Staff Portal
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {isTechnician
              ? "Welcome back! View active client sites, update cleaning progress, and record pure water TDS logs"
              : "Real-time telemetry, active crew schedules, and client asset portfolio"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/bookings"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition shadow-lg shadow-amber-400/20"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{isTechnician ? "Assigned Site Cleanings" : "Manage All Bookings"}</span>
          </Link>

          <Link
            href="/admin/services"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold transition"
          >
            <Wrench className="w-3.5 h-3.5 text-amber-400" />
            <span>Catalog ({services.length})</span>
          </Link>

          <button
            onClick={fetchDashboardData}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition"
            title="Refresh Dashboard"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin text-amber-400" : ""}`} />
          </button>
        </div>
      </div>

      {/* KPI METRICS ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-2 relative overflow-hidden bg-gradient-to-br from-slate-900/90 to-slate-950/70">
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>Total Bookings</span>
            <Calendar className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white">{bookings.length}</div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <span className="text-amber-400 font-bold">{pendingJobs} Pending</span>
            <span>•</span>
            <span className="text-emerald-400 font-bold">{completedJobs} Completed</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-2 relative overflow-hidden bg-gradient-to-br from-slate-900/90 to-slate-950/70">
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>Website Inquiries</span>
            <MessageSquare className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-400">{inquiries.length}</div>
          <div className="text-[11px] text-slate-500">
            <Link href="/admin/inquiries" className="text-amber-400/80 hover:underline">
              View customer leads →
            </Link>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-2 relative overflow-hidden bg-gradient-to-br from-slate-900/90 to-slate-950/70">
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>Solar Capacity Handled</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-emerald-400">{totalCapacityManaged} kW</div>
          <div className="text-[11px] text-slate-500">Total client plant capacity</div>
        </div>

        {/* Metric 4 */}
        <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-2 relative overflow-hidden bg-gradient-to-br from-slate-900/90 to-slate-950/70">
          <div className="flex justify-between items-center text-xs text-slate-400">
            <span>{isTechnician ? "Active Site Jobs" : "Pipeline Revenue"}</span>
            <Sparkles className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-white">
            {isTechnician ? `${pendingJobs + inProgressJobs} Sites` : `₹${totalRevenue.toLocaleString("en-IN")}`}
          </div>
          <div className="text-[11px] text-slate-500">
            {isTechnician ? `${completedJobs} cleanings completed` : "Estimated job revenue"}
          </div>
        </div>
      </div>

      {/* SECONDARY INSIGHTS ROW (Services, RBAC & Quick Dispatch) */}
      <div className={`grid grid-cols-1 ${isTechnician ? "md:grid-cols-2" : "md:grid-cols-3"} gap-4`}>
        {/* Card 1: Dynamic Services */}
        <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 flex items-center justify-between">
          <div className="space-y-1">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Dynamic Services
            </div>
            <div className="text-2xl font-black text-white">
              {activeServicesCount}{" "}
              <span className="text-xs font-normal text-slate-500">/ {services.length} Active</span>
            </div>
            <Link
              href="/admin/services"
              className="text-xs font-semibold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 pt-1"
            >
              <span>{isTechnician ? "View Service Specs" : "Manage Services Catalog"}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Wrench className="w-6 h-6" />
          </div>
        </div>

        {/* Card 2: RBAC & Users (Admins only) */}
        {!isTechnician && (
          <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Team &amp; RBAC Roles
              </div>
              <div className="text-2xl font-black text-white">{usersCount} Registered</div>
              <Link
                href="/admin/users"
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 pt-1"
              >
                <span>Manage Roles &amp; Staff</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
              <Users className="w-6 h-6" />
            </div>
          </div>
        )}

        {/* Card 3: Security & DB Health (Admins only) or Crew Telemetry (Technicians) */}
        {!isTechnician ? (
          <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                System Health
              </div>
              <div className="text-2xl font-black text-emerald-400 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Optimal</span>
              </div>
              <Link
                href="/admin/settings"
                className="text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 pt-1"
              >
                <span>View System Settings</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
          </div>
        ) : (
          <div className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 flex items-center justify-between">
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Site Dispatches
              </div>
              <div className="text-2xl font-black text-cyan-400 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
                <span>{inProgressJobs} Active Jobs</span>
              </div>
              <Link
                href="/admin/bookings"
                className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 pt-1"
              >
                <span>Open Dispatch List</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Calendar className="w-6 h-6" />
            </div>
          </div>
        )}
      </div>

      {/* RECENT BOOKINGS PIPELINE (USING COMMON DATATABLE) */}
      <div className="space-y-4">
        <DataTable
          title="Recent Service Pipeline & Site Visits"
          subtitle="Real-time jobs logged from website booking modal and customer phone verification"
          data={bookings}
          columns={bookingColumns}
          rowKey={(b) => b.id}
          searchPlaceholder="Search by customer, booking ref, or city..."
          enableExport={true}
          exportFileName="solarshinex-recent-bookings.csv"
          defaultPageSize={10}
          isLoading={loading}
          onRefresh={fetchDashboardData}
          filterTabs={[
            { key: "ALL", label: "All Bookings" },
            { key: "PENDING", label: "Pending", predicate: (b) => b.status === "PENDING" },
            {
              key: "ACTIVE",
              label: "In Progress / Assigned",
              predicate: (b) => b.status === "IN_PROGRESS" || b.status === "ASSIGNED",
            },
            { key: "COMPLETED", label: "Completed", predicate: (b) => b.status === "COMPLETED" },
          ]}
        />
      </div>
    </div>
  );
}
