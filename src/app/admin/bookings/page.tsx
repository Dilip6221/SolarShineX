"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Clock,
  UserCheck,
  Edit2,
  Trash2,
  X,
  Share2,
  FileText,
  DollarSign,
  Plus,
} from "lucide-react";
import DataTable, { Column } from "@/components/admin/DataTable";

interface BookingItem {
  id: number;
  bookingNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  serviceAddress: string;
  plantCapacityKw: number;
  serviceType: string;
  status: string;
  paymentStatus: string;
  scheduledDate: string;
  scheduledTimeSlot: string;
  estimatedPrice: number;
  assignedTechnicianId?: number | null;
  assignedTechnician?: { id: number; name: string; phone: string } | null;
  notes?: string | null;
  createdAt: string;
}

interface TechnicianUser {
  id: number;
  name: string;
  phone: string;
  role: string;
}

const STATUS_OPTIONS = [
  "PENDING",
  "CONFIRMED",
  "ASSIGNED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

const PAYMENT_OPTIONS = ["PENDING", "PAID", "PARTIAL", "REFUNDED"];

export default function BookingsManagementPage() {
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianUser[]>([]);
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

  // Modal State
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    status: "PENDING",
    paymentStatus: "PENDING",
    assignedTechnicianId: "",
    scheduledDate: "",
    scheduledTimeSlot: "08:00 AM - 11:00 AM",
    notes: "",
    estimatedPrice: 999,
  });
  const [saving, setSaving] = useState(false);

  const fetchBookingsAndTechs = async () => {
    setLoading(true);
    try {
      const [bookingsRes, usersRes] = await Promise.all([
        fetch("/api/bookings").then((r) => r.json()).catch(() => ({ bookings: [] })),
        fetch("/api/admin/users").then((r) => r.json()).catch(() => ({ users: [] })),
      ]);

      if (bookingsRes?.bookings) setBookings(bookingsRes.bookings);
      if (usersRes?.users) {
        // Filter technicians and admins who can be assigned
        const techs = usersRes.users.filter(
          (u: any) => u.role === "TECHNICIAN" || u.role === "ADMIN"
        );
        setTechnicians(techs);
      }
    } catch (err) {
      console.error("Error fetching bookings:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookingsAndTechs();
  }, []);

  const handleOpenEdit = (b: BookingItem) => {
    setSelectedBooking(b);
    setEditForm({
      status: b.status || "PENDING",
      paymentStatus: b.paymentStatus || "PENDING",
      assignedTechnicianId: b.assignedTechnicianId ? String(b.assignedTechnicianId) : "",
      scheduledDate: b.scheduledDate ? b.scheduledDate.split("T")[0] : "",
      scheduledTimeSlot: b.scheduledTimeSlot || "08:00 AM - 11:00 AM",
      notes: b.notes || "",
      estimatedPrice: b.estimatedPrice || 999,
    });
    setIsModalOpen(true);
  };

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/bookings/${selectedBooking.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: editForm.status,
          paymentStatus: editForm.paymentStatus,
          assignedTechnicianId: editForm.assignedTechnicianId ? Number(editForm.assignedTechnicianId) : null,
          scheduledDate: editForm.scheduledDate,
          scheduledTimeSlot: editForm.scheduledTimeSlot,
          notes: editForm.notes,
          estimatedPrice: Number(editForm.estimatedPrice),
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        await fetchBookingsAndTechs();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to update booking");
      }
    } catch (err) {
      alert("Error saving booking");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatusChange = async (booking: BookingItem, newStatus: string) => {
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setBookings((prev) =>
          prev.map((b) => (b.id === booking.id ? { ...b, status: newStatus } : b))
        );
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const handleDeleteBooking = async (b: BookingItem) => {
    if (isTechnician) {
      alert("Access Denied: Deleting client bookings is restricted to Executive Administrators.");
      return;
    }
    if (!confirm(`Are you sure you want to delete booking "${b.bookingNumber}"?`)) return;

    try {
      const res = await fetch(`/api/bookings/${b.id}`, { method: "DELETE" });
      if (res.ok) {
        setBookings((prev) => prev.filter((item) => item.id !== b.id));
      } else {
        alert("Failed to delete booking");
      }
    } catch (err) {
      alert("Error deleting booking");
    }
  };

  // DataTable Column Definitions
  const columns: Column<BookingItem>[] = [
    {
      key: "bookingNumber",
      header: "Booking Ref",
      sortable: true,
      render: (row) => (
        <div>
          <span className="font-mono font-bold text-amber-400">{row.bookingNumber}</span>
          <div className="text-[10px] text-slate-500">
            {new Date(row.createdAt).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </div>
        </div>
      ),
    },
    {
      key: "customerName",
      header: "Customer Name & Phone",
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
      header: "Plant Size & Site",
      sortable: true,
      render: (row) => (
        <div>
          <span className="font-semibold text-white">{row.plantCapacityKw} kW Plant</span>
          <div className="text-[11px] text-slate-400 truncate max-w-[200px]" title={row.serviceAddress}>
            {row.serviceAddress}
          </div>
        </div>
      ),
    },
    {
      key: "serviceType",
      header: "Service Scope",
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
      key: "assignedTechnician",
      header: "Assigned Crew",
      render: (row) => {
        const tech = technicians.find((t) => t.id === row.assignedTechnicianId);
        return tech ? (
          <span className="inline-flex items-center gap-1 text-slate-200 font-semibold text-xs bg-slate-800 px-2 py-0.5 rounded-lg border border-slate-700">
            <UserCheck className="w-3 h-3 text-emerald-400" />
            <span>{tech.name}</span>
          </span>
        ) : (
          <span className="text-[10px] text-slate-500 italic">Unassigned</span>
        );
      },
    },
    {
      key: "status",
      header: "Job Status",
      sortable: true,
      render: (row) => (
        <select
          value={row.status}
          onChange={(e) => handleQuickStatusChange(row, e.target.value)}
          className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer focus:outline-none transition ${
            row.status === "COMPLETED"
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              : row.status === "IN_PROGRESS"
              ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
              : row.status === "ASSIGNED"
              ? "bg-purple-500/10 text-purple-400 border-purple-500/30"
              : row.status === "CONFIRMED"
              ? "bg-sky-500/10 text-sky-400 border-sky-500/30"
              : row.status === "CANCELLED"
              ? "bg-red-500/10 text-red-400 border-red-500/30"
              : "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
          }`}
        >
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st} className="bg-slate-900 text-white">
              {st}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: "paymentStatus",
      header: "Payment",
      sortable: true,
      render: (row) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            row.paymentStatus === "PAID"
              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
              : "bg-slate-800 text-slate-400 border border-slate-700"
          }`}
        >
          {row.paymentStatus}
        </span>
      ),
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
      header: "Actions",
      align: "center",
      render: (row) => (
        <div className="flex items-center justify-center gap-1.5">
          <a
            href={`https://wa.me/${row.customerPhone.replace(/\D/g, "")}?text=Hello%20${encodeURIComponent(
              row.customerName
            )},%20regarding%20your%20SolarShineX%20service%20booking%20${row.bookingNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition"
            title="Chat on WhatsApp"
          >
            <Phone className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 rounded-lg text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
            title={isTechnician ? "Update Site Job Progress & Notes" : "Edit Booking & Assign Crew"}
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>

          {!isTechnician && (
            <button
              type="button"
              onClick={() => handleDeleteBooking(row)}
              className="p-1.5 rounded-lg text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition"
              title="Delete Booking"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header & Metrics Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {isTechnician ? "Site Dispatch & Cleanings" : "Bookings & Site Dispatch"}
            </h2>
            {isTechnician && (
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 font-bold text-[10px] uppercase">
                Staff Operations
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {isTechnician
              ? "Track assigned solar cleaning jobs, update real-time progress, and record field observations"
              : "Assign field technicians, manage service pipeline, and verify invoice billing status"}
          </p>
        </div>
      </div>

      {/* Main DataTable */}
      <DataTable
        data={bookings}
        columns={columns}
        rowKey={(b) => b.id}
        searchPlaceholder="Search customer, phone, location, or reference..."
        enableExport={true}
        exportFileName="solarshinex-bookings-manifest.csv"
        defaultPageSize={10}
        isLoading={loading}
        onRefresh={fetchBookingsAndTechs}
        filterTabs={[
          { key: "ALL", label: "All Bookings", count: bookings.length },
          {
            key: "PENDING",
            label: "Pending",
            predicate: (b) => b.status === "PENDING",
          },
          {
            key: "ASSIGNED",
            label: "Assigned / Crew Out",
            predicate: (b) => b.status === "ASSIGNED" || b.status === "IN_PROGRESS",
          },
          {
            key: "COMPLETED",
            label: "Completed",
            predicate: (b) => b.status === "COMPLETED",
          },
          {
            key: "CANCELLED",
            label: "Cancelled",
            predicate: (b) => b.status === "CANCELLED",
          },
        ]}
      />

      {/* EDIT / ASSIGN CREW MODAL */}
      {isModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Dispatch Job: {selectedBooking.bookingNumber}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {selectedBooking.customerName} • {selectedBooking.plantCapacityKw} kW Plant
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBooking} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Technician RBAC Mode Banner */}
              {isTechnician && (
                <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
                  <span>
                    <strong>Technician Dispatch Mode:</strong> Update job status (e.g. In Progress, Completed) and record site inspection/cleaning notes. Financial rates and assignments are locked.
                  </span>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/80 space-y-1.5 text-slate-300">
                <div className="flex items-center justify-between text-slate-400 text-[11px]">
                  <span>Site Address</span>
                  <span className="font-mono text-amber-400">{selectedBooking.customerPhone}</span>
                </div>
                <div className="font-semibold text-white">{selectedBooking.serviceAddress}</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Job Status */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200">Job Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Payment Status */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200 flex items-center justify-between">
                    <span>Payment Status</span>
                    {isTechnician && <span className="text-[10px] text-slate-500 italic">Locked</span>}
                  </label>
                  <select
                    disabled={isTechnician}
                    value={editForm.paymentStatus}
                    onChange={(e) => setEditForm({ ...editForm, paymentStatus: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {PAYMENT_OPTIONS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Assign Technician */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-slate-200 flex items-center justify-between">
                    <span>Assign Field Technician</span>
                    <span className="text-slate-500 font-normal">
                      {isTechnician ? "Locked (Admin Only)" : "Registered Crew Members"}
                    </span>
                  </label>
                  <select
                    disabled={isTechnician}
                    value={editForm.assignedTechnicianId}
                    onChange={(e) => setEditForm({ ...editForm, assignedTechnicianId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="">-- No Technician Assigned --</option>
                    {technicians.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.phone}) — {t.role}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Scheduled Date */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200 flex items-center justify-between">
                    <span>Scheduled Date</span>
                    {isTechnician && <span className="text-[10px] text-slate-500 italic">Locked</span>}
                  </label>
                  <input
                    disabled={isTechnician}
                    type="date"
                    value={editForm.scheduledDate}
                    onChange={(e) => setEditForm({ ...editForm, scheduledDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>

                {/* Scheduled Time Slot */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200 flex items-center justify-between">
                    <span>Time Slot</span>
                    {isTechnician && <span className="text-[10px] text-slate-500 italic">Locked</span>}
                  </label>
                  <select
                    disabled={isTechnician}
                    value={editForm.scheduledTimeSlot}
                    onChange={(e) => setEditForm({ ...editForm, scheduledTimeSlot: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="08:00 AM - 11:00 AM">08:00 AM - 11:00 AM (Early Morning)</option>
                    <option value="11:00 AM - 02:00 PM">11:00 AM - 02:00 PM (Mid-day)</option>
                    <option value="02:00 PM - 05:00 PM">02:00 PM - 05:00 PM (Afternoon)</option>
                    <option value="05:00 PM - 07:00 PM">05:00 PM - 07:00 PM (Sunset Wash)</option>
                  </select>
                </div>

                {/* Estimated Price */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-slate-200 flex items-center justify-between">
                    <span>Estimated Billing Amount (₹)</span>
                    {isTechnician && <span className="text-[10px] text-slate-500 italic">Locked (Admin Only)</span>}
                  </label>
                  <input
                    disabled={isTechnician}
                    type="number"
                    value={editForm.estimatedPrice}
                    onChange={(e) => setEditForm({ ...editForm, estimatedPrice: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>

                {/* Notes */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-slate-200 flex items-center justify-between">
                    <span>Field Cleaning Observations &amp; Internal Notes</span>
                    <span className="text-emerald-400 font-semibold text-[10px]">Editable by Staff</span>
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    placeholder="e.g. TDS measured at 18 PPM. West terrace wash completed. Zero scratches on AR coating."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400 resize-none font-sans"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `*SolarShineX Dispatch Brief*\nBooking: ${selectedBooking.bookingNumber}\nCustomer: ${selectedBooking.customerName} (${selectedBooking.customerPhone})\nPlant: ${selectedBooking.plantCapacityKw} kW\nAddress: ${selectedBooking.serviceAddress}\nSlot: ${editForm.scheduledDate} ${editForm.scheduledTimeSlot}\nPrice: ₹${editForm.estimatedPrice}\nNotes: ${editForm.notes || "None"}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-semibold hover:bg-emerald-500 hover:text-slate-950 transition inline-flex items-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Dispatch via WhatsApp</span>
                </a>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold hover:bg-amber-300 transition shadow-lg shadow-amber-400/20 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Update Dispatch"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
