"use client";

import { useEffect, useState } from "react";
import { useOverlayBehavior } from "@/hooks/useOverlayBehavior";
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
  Navigation,
  Camera,
  Droplets,
  Upload,
  Loader2,
} from "lucide-react";
import DataTable, { Column } from "@/components/admin/DataTable";
import { getGoogleMapsDirectionsUrl } from "@/lib/geolocation";
import { parsePhotoUrls, serializePhotoUrls } from "@/lib/cleaningPhotos";

interface CleaningLogItem {
  id: number;
  beforePhotoUrl?: string | null;
  afterPhotoUrl?: string | null;
  waterTdsPpm?: number | null;
  panelsCleaned?: number | null;
  inverterStatus?: string | null;
  generationBeforeKw?: number | null;
  generationAfterKw?: number | null;
  remarks?: string | null;
  rating?: number | null;
  review?: string | null;
}

interface BookingItem {
  id: number;
  bookingNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  serviceAddress: string;
  serviceLatitude?: number | null;
  serviceLongitude?: number | null;
  plantCapacityKw: number;
  serviceType: string;
  status: string;
  paymentStatus: string;
  scheduledDate: string;
  scheduledTimeSlot: string;
  estimatedPrice: number;
  assignedTechnicianId?: number | null;
  assignedTechnician?: { id: number; name: string; phone: string } | null;
  cleaningLogs?: CleaningLogItem[];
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
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [technicians, setTechnicians] = useState<TechnicianUser[]>([]);
  const [loading, setLoading] = useState(true);

  // Check role & user ID
  useEffect(() => {
    try {
      const stored = localStorage.getItem("ssx_user_session");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.role) setCurrentUserRole(parsed.role);
        if (parsed?.id) setCurrentUserId(Number(parsed.id));
      }
    } catch {}

    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          if (data.user.role) setCurrentUserRole(data.user.role);
          if (data.user.id) setCurrentUserId(Number(data.user.id));
        }
      })
      .catch(() => {});
  }, []);

  const isTechnician = currentUserRole === "TECHNICIAN";

  // Defense-in-depth: Technician sees only bookings explicitly assigned to them
  const visibleBookings =
    isTechnician && currentUserId
      ? bookings.filter((b) => b.assignedTechnicianId === currentUserId)
      : bookings;

  // Modal State
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"DISPATCH" | "PROOF">("DISPATCH");

  useOverlayBehavior(
    isModalOpen && Boolean(selectedBooking),
    () => setIsModalOpen(false),
    "booking-dispatch"
  );
  const [editForm, setEditForm] = useState({
    status: "PENDING",
    paymentStatus: "PENDING",
    assignedTechnicianId: "",
    scheduledDate: "",
    scheduledTimeSlot: "Morning (07:00 AM - 11:00 AM)",
    notes: "",
    estimatedPrice: 999,
  });
  const [proofForm, setProofForm] = useState({
    beforePhotos: [] as string[],
    afterPhotos: [] as string[],
    waterTdsPpm: "",
    panelsCleaned: "",
    inverterStatus: "OK",
    generationBeforeKw: "",
    generationAfterKw: "",
    remarks: "",
    markCompleted: false,
  });
  const [uploadingPhoto, setUploadingPhoto] = useState<"before" | "after" | null>(null);
  const [removingPhotoUrl, setRemovingPhotoUrl] = useState<string | null>(null);
  const [savingProof, setSavingProof] = useState(false);
  const [proofFeedback, setProofFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchBookingsAndTechs = async () => {
    setLoading(true);
    try {
      const [bookingsRes, usersRes] = await Promise.all([
        fetch("/api/bookings", { credentials: "include" }).then((r) => r.json()).catch(() => ({ bookings: [] })),
        fetch("/api/admin/users", { credentials: "include" }).then((r) => r.json()).catch(() => ({ users: [] })),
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
    if (isTechnician && currentUserId && b.assignedTechnicianId !== currentUserId) {
      alert("Access Denied: You can only view and update bookings assigned to you.");
      return;
    }
    setSelectedBooking(b);
    setModalTab("DISPATCH");
    setProofFeedback(null);
    setEditForm({
      status: b.status || "PENDING",
      paymentStatus: b.paymentStatus || "PENDING",
      assignedTechnicianId: b.assignedTechnicianId ? String(b.assignedTechnicianId) : "",
      scheduledDate: b.scheduledDate ? b.scheduledDate.split("T")[0] : "",
      scheduledTimeSlot: b.scheduledTimeSlot || "Morning (07:00 AM - 11:00 AM)",
      notes: b.notes || "",
      estimatedPrice: b.estimatedPrice || 999,
    });
    const latestLog = b.cleaningLogs?.[0];
    setProofForm({
      beforePhotos: parsePhotoUrls(latestLog?.beforePhotoUrl),
      afterPhotos: parsePhotoUrls(latestLog?.afterPhotoUrl),
      waterTdsPpm:
        latestLog?.waterTdsPpm !== undefined && latestLog?.waterTdsPpm !== null
          ? String(latestLog.waterTdsPpm)
          : "",
      panelsCleaned:
        latestLog?.panelsCleaned !== undefined && latestLog?.panelsCleaned !== null
          ? String(latestLog.panelsCleaned)
          : "",
      inverterStatus: latestLog?.inverterStatus || "OK",
      generationBeforeKw:
        latestLog?.generationBeforeKw !== undefined && latestLog?.generationBeforeKw !== null
          ? String(latestLog.generationBeforeKw)
          : "",
      generationAfterKw:
        latestLog?.generationAfterKw !== undefined && latestLog?.generationAfterKw !== null
          ? String(latestLog.generationAfterKw)
          : "",
      remarks: latestLog?.remarks || "",
      markCompleted: b.status === "COMPLETED",
    });
    setIsModalOpen(true);
  };

  const handlePhotoUpload = async (field: "before" | "after", files: FileList | File[]) => {
    const fileArr = Array.from(files);
    if (fileArr.length === 0) return;

    setUploadingPhoto(field);
    setProofFeedback(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of fileArr) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("folder", "solarshinex/cleaning-logs");

        const res = await fetch("/api/upload", {
          method: "POST",
          credentials: "include",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Photo upload failed");
        }
        uploadedUrls.push(data.url);
      }

      setProofForm((prev) => ({
        ...prev,
        [field === "before" ? "beforePhotos" : "afterPhotos"]: [
          ...(field === "before" ? prev.beforePhotos : prev.afterPhotos),
          ...uploadedUrls,
        ],
      }));
    } catch (err: any) {
      setProofFeedback({
        type: "error",
        text: err.message || "Failed to upload photo. Check connection & try again.",
      });
    } finally {
      setUploadingPhoto(null);
    }
  };

  const handleRemovePhoto = async (field: "before" | "after", url: string) => {
    if (!selectedBooking) return;
    setRemovingPhotoUrl(url);
    setProofFeedback(null);

    try {
      const res = await fetch(`/api/bookings/${selectedBooking.id}/cleaning-log`, {
        method: "DELETE",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field, url }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete photo");

      const updatedFieldList = (field === "before"
        ? proofForm.beforePhotos
        : proofForm.afterPhotos
      ).filter((u) => u !== url);

      setProofForm((prev) => ({
        ...prev,
        [field === "before" ? "beforePhotos" : "afterPhotos"]: updatedFieldList,
      }));

      // Keep table list state in sync if cleaningLog already exists
      setBookings((prev) =>
        prev.map((bk) => {
          if (bk.id !== selectedBooking.id || !bk.cleaningLogs?.[0]) return bk;
          const nextSerialized = serializePhotoUrls(updatedFieldList);
          return {
            ...bk,
            cleaningLogs: [
              {
                ...bk.cleaningLogs[0],
                ...(field === "before"
                  ? { beforePhotoUrl: nextSerialized }
                  : { afterPhotoUrl: nextSerialized }),
              },
            ],
          };
        })
      );
    } catch (err: any) {
      setProofFeedback({
        type: "error",
        text: err.message || "Could not remove photo from Cloudinary / DB.",
      });
    } finally {
      setRemovingPhotoUrl(null);
    }
  };

  const handleSaveProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;

    setSavingProof(true);
    setProofFeedback(null);
    try {
      const res = await fetch(`/api/bookings/${selectedBooking.id}/cleaning-log`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(proofForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save site proof");

      setIsModalOpen(false);
      await fetchBookingsAndTechs();
    } catch (err: any) {
      setProofFeedback({
        type: "error",
        text: err.message || "Failed to save site proof",
      });
    } finally {
      setSavingProof(false);
    }
  };

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBooking) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/bookings/${selectedBooking.id}`, {
        method: "PUT",
        credentials: "include",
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
    if (isTechnician && currentUserId && booking.assignedTechnicianId !== currentUserId) {
      alert("Access Denied: You can only update bookings assigned to you.");
      return;
    }
    if (isTechnician && booking.status === "COMPLETED") {
      alert("Completed bookings are locked. Only administrators can change a completed job's status.");
      return;
    }
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setBookings((prev) =>
          prev.map((b) => (b.id === booking.id ? { ...b, status: newStatus } : b))
        );
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to update job status");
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
          <div className="text-[10px] text-zinc-500">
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
          <div className="text-[11px] text-zinc-400 flex items-center gap-1 mt-0.5">
            <Phone className="w-3 h-3 text-zinc-500" />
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
          <a
            href={getGoogleMapsDirectionsUrl(row.serviceAddress, row.serviceLatitude, row.serviceLongitude)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-[11px] text-zinc-400 hover:text-sky-400 transition flex items-center gap-1 mt-0.5 max-w-[210px] group"
            title="Open Directions in Google Maps"
          >
            <Navigation className="w-3 h-3 text-sky-400 shrink-0 group-hover:scale-110 transition-transform" />
            <span className="truncate underline decoration-zinc-700 group-hover:decoration-sky-400">
              {row.serviceAddress}
            </span>
          </a>
        </div>
      ),
    },
    {
      key: "serviceType",
      header: "Service Scope",
      render: (row) => {
        const log = row.cleaningLogs?.[0];
        return (
          <div className="space-y-1">
            <span className="px-2 py-0.5 rounded bg-zinc-900 text-zinc-300 font-medium text-[11px] inline-block">
              {row.serviceType.replace(/_/g, " ")}
            </span>
            {log && (log.waterTdsPpm != null || log.afterPhotoUrl || log.beforePhotoUrl) && (
              <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold">
                <Droplets className="w-3 h-3" />
                <span>
                  {log.waterTdsPpm != null ? `${log.waterTdsPpm} PPM` : "Proof Ready"}
                </span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "scheduledDate",
      header: "Scheduled Slot",
      sortable: true,
      render: (row) => (
        <div>
          <div className="font-semibold text-zinc-200">
            {new Date(row.scheduledDate).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            })}
          </div>
          <div className="text-[10px] text-zinc-500">{row.scheduledTimeSlot || "Morning"}</div>
        </div>
      ),
    },
    {
      key: "assignedTechnician",
      header: "Assigned Crew",
      render: (row) => {
        const tech = row.assignedTechnician || technicians.find((t) => t.id === row.assignedTechnicianId);
        return tech ? (
          <span className="inline-flex items-center gap-1 text-zinc-200 font-semibold text-xs bg-zinc-900 px-2 py-0.5 rounded-lg border border-white/[0.12]">
            <UserCheck className="w-3 h-3 text-emerald-400" />
            <span>{tech.name}</span>
          </span>
        ) : (
          <span className="text-[10px] text-zinc-500 italic">Unassigned</span>
        );
      },
    },
    {
      key: "status",
      header: "Job Status",
      sortable: true,
      render: (row) => {
        const isLockedCompleted = isTechnician && row.status === "COMPLETED";
        return (
          <select
            disabled={isLockedCompleted}
            value={row.status}
            onChange={(e) => handleQuickStatusChange(row, e.target.value)}
            title={
              isLockedCompleted
                ? "Completed bookings are locked for technicians (Admin only)"
                : "Update Job Status"
            }
            className={`px-2 py-1 rounded-lg text-[10px] font-bold border focus:outline-none transition disabled:cursor-not-allowed disabled:opacity-80 ${
              isLockedCompleted ? "" : "cursor-pointer "
            }${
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
              <option key={st} value={st} className="bg-[#0F0F13] text-white">
                {st}
              </option>
            ))}
          </select>
        );
      },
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
              : "bg-zinc-900 text-zinc-400 border border-white/[0.12]"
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
            href={getGoogleMapsDirectionsUrl(row.serviceAddress, row.serviceLatitude, row.serviceLongitude)}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-sky-400 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/20 transition"
            title="Get Directions in Google Maps"
          >
            <Navigation className="w-3.5 h-3.5" />
          </a>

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
            className="p-1.5 rounded-lg text-zinc-300 bg-zinc-900 hover:bg-zinc-800 border border-white/[0.12] transition"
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
          <p className="text-xs text-zinc-400 mt-1">
            {isTechnician
              ? "Showing only solar cleaning jobs directly assigned to you. Update real-time job status and field observations."
              : "Assign field technicians, manage service pipeline, and verify invoice billing status"}
          </p>
        </div>
      </div>

      {/* Main DataTable */}
      <DataTable
        data={visibleBookings}
        columns={columns}
        rowKey={(b) => b.id}
        searchPlaceholder="Search customer, phone, location, or reference..."
        enableExport={true}
        exportFileName="solarshinex-bookings-manifest.csv"
        defaultPageSize={10}
        isLoading={loading}
        onRefresh={fetchBookingsAndTechs}
        filterTabs={[
          { key: "ALL", label: isTechnician ? "My Assigned Jobs" : "All Bookings", count: visibleBookings.length },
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
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overscroll-contain"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0F0F13] border border-white/[0.12] w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="p-6 border-b border-white/[0.08] flex items-center justify-between bg-[#08080A]/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Dispatch Job: {selectedBooking.bookingNumber}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    {selectedBooking.customerName} • {selectedBooking.plantCapacityKw} kW Plant
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.08] transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tab Switcher */}
            <div className="px-6 pt-3 pb-0 bg-[#08080A]/60 border-b border-white/[0.08] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalTab("DISPATCH")}
                className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
                  modalTab === "DISPATCH"
                    ? "border-amber-400 text-amber-400"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                Dispatch &amp; Status
              </button>
              <button
                type="button"
                onClick={() => setModalTab("PROOF")}
                className={`px-4 py-2 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                  modalTab === "PROOF"
                    ? "border-emerald-400 text-emerald-400"
                    : "border-transparent text-zinc-400 hover:text-white"
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Site Proof &amp; Water TDS</span>
              </button>
            </div>

            {modalTab === "DISPATCH" ? (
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

              <div className="p-3.5 rounded-xl bg-[#08080A] border border-white/[0.08] space-y-2 text-zinc-300">
                <div className="flex items-center justify-between text-zinc-400 text-[11px]">
                  <span>Site Address</span>
                  <span className="font-mono text-amber-400">{selectedBooking.customerPhone}</span>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <div className="font-semibold text-white">{selectedBooking.serviceAddress}</div>
                  <a
                    href={getGoogleMapsDirectionsUrl(
                      selectedBooking.serviceAddress,
                      selectedBooking.serviceLatitude,
                      selectedBooking.serviceLongitude
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500 hover:text-zinc-950 text-sky-400 border border-sky-500/30 text-[11px] font-bold transition inline-flex items-center gap-1.5 shrink-0"
                    title="Start Google Maps Navigation"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Directions</span>
                  </a>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Job Status */}
                <div className="space-y-1.5">
                  <label className="font-bold text-zinc-200 flex items-center justify-between">
                    <span>Job Status</span>
                    {isTechnician && selectedBooking.status === "COMPLETED" && (
                      <span className="text-[10px] text-emerald-400 italic">Locked (Completed)</span>
                    )}
                  </label>
                  <select
                    disabled={isTechnician && selectedBooking.status === "COMPLETED"}
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
                  <label className="font-bold text-zinc-200 flex items-center justify-between">
                    <span>Payment Status</span>
                    {isTechnician && <span className="text-[10px] text-zinc-500 italic">Locked</span>}
                  </label>
                  <select
                    disabled={isTechnician}
                    value={editForm.paymentStatus}
                    onChange={(e) => setEditForm({ ...editForm, paymentStatus: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
                  <label className="font-bold text-zinc-200 flex items-center justify-between">
                    <span>Assign Field Technician</span>
                    <span className="text-zinc-500 font-normal">
                      {isTechnician ? "Locked (Admin Only)" : "Registered Crew Members"}
                    </span>
                  </label>
                  <select
                    disabled={isTechnician}
                    value={editForm.assignedTechnicianId}
                    onChange={(e) => setEditForm({ ...editForm, assignedTechnicianId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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
                  <label className="font-bold text-zinc-200 flex items-center justify-between">
                    <span>Scheduled Date</span>
                    {isTechnician && <span className="text-[10px] text-zinc-500 italic">Locked</span>}
                  </label>
                  <input
                    disabled={isTechnician}
                    type="date"
                    value={editForm.scheduledDate}
                    onChange={(e) => setEditForm({ ...editForm, scheduledDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>

                {/* Scheduled Time Slot */}
                <div className="space-y-1.5">
                  <label className="font-bold text-zinc-200 flex items-center justify-between">
                    <span>Time Slot</span>
                    {isTechnician && <span className="text-[10px] text-zinc-500 italic">Locked</span>}
                  </label>
                  <select
                    disabled={isTechnician}
                    value={editForm.scheduledTimeSlot}
                    onChange={(e) => setEditForm({ ...editForm, scheduledTimeSlot: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <option value="Morning (07:00 AM - 11:00 AM)">Morning (07:00 AM - 11:00 AM)</option>
                    <option value="Mid-Day (12:00 PM - 02:00 PM)">Mid-Day (12:00 PM - 02:00 PM)</option>
                    <option value="Late Afternoon (03:00 PM - 07:00 PM)">Late Afternoon (03:00 PM - 07:00 PM)</option>
                  </select>
                </div>

                {/* Estimated Price */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-zinc-200 flex items-center justify-between">
                    <span>Estimated Billing Amount (₹)</span>
                    {isTechnician && <span className="text-[10px] text-zinc-500 italic">Locked (Admin Only)</span>}
                  </label>
                  <input
                    disabled={isTechnician}
                    type="number"
                    value={editForm.estimatedPrice}
                    onChange={(e) => setEditForm({ ...editForm, estimatedPrice: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                </div>

                {/* Notes */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-zinc-200 flex items-center justify-between">
                    <span>Field Cleaning Observations &amp; Internal Notes</span>
                    <span className="text-emerald-400 font-semibold text-[10px]">Editable by Staff</span>
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    placeholder="e.g. TDS measured at 18 PPM. West terrace wash completed. Zero scratches on AR coating."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400 resize-none font-sans"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `*SolarShineX Dispatch Brief*\nBooking: ${selectedBooking.bookingNumber}\nCustomer: ${selectedBooking.customerName} (${selectedBooking.customerPhone})\nPlant: ${selectedBooking.plantCapacityKw} kW\nAddress: ${selectedBooking.serviceAddress}\nRoute: ${getGoogleMapsDirectionsUrl(selectedBooking.serviceAddress, selectedBooking.serviceLatitude, selectedBooking.serviceLongitude)}\nSlot: ${editForm.scheduledDate} ${editForm.scheduledTimeSlot}\nPrice: ₹${editForm.estimatedPrice}\nNotes: ${editForm.notes || "None"}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs font-semibold hover:bg-emerald-500 hover:text-zinc-950 transition inline-flex items-center gap-1.5"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Dispatch via WhatsApp</span>
                </a>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-zinc-900 text-zinc-300 text-xs font-bold hover:bg-zinc-800 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-amber-400 text-zinc-950 text-xs font-bold hover:bg-amber-300 transition shadow-lg shadow-amber-400/20 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Update Dispatch"}
                  </button>
                </div>
              </div>
            </form>
            ) : (
              <form onSubmit={handleSaveProof} className="p-6 overflow-y-auto space-y-4 text-xs">
                {proofFeedback && (
                  <div
                    className={`p-3 rounded-xl border flex items-center gap-2 ${
                      proofFeedback.type === "success"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-red-500/10 border-red-500/30 text-red-300"
                    }`}
                  >
                    {proofFeedback.type === "success" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{proofFeedback.text}</span>
                  </div>
                )}

                {/* Before & After Multiple Photos */}
                <div className="space-y-4">
                  {/* Before Cleaning Photos */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-zinc-200">
                        Before Cleaning Photos ({proofForm.beforePhotos.length})
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-300 border border-white/[0.12] text-[11px] font-bold cursor-pointer transition">
                        {uploadingPhoto === "before" ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            <span>Add Photos</span>
                          </>
                        )}
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              handlePhotoUpload("before", e.target.files);
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                    </div>

                    {proofForm.beforePhotos.length > 0 ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {proofForm.beforePhotos.map((url, idx) => (
                          <div
                            key={`${url}-${idx}`}
                            className="relative h-24 rounded-xl overflow-hidden border border-white/[0.12] bg-[#08080A] group"
                          >
                            <img
                              src={url}
                              alt={`Before cleaning ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              disabled={removingPhotoUrl === url}
                              onClick={() => handleRemovePhoto("before", url)}
                              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/80 hover:bg-red-500 text-white flex items-center justify-center transition cursor-pointer shadow"
                              title="Delete photo from Cloudinary & Database"
                            >
                              {removingPhotoUrl === url ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <X className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <label className="h-24 rounded-xl border border-dashed border-white/[0.12] hover:border-amber-400/60 bg-[#08080A] flex flex-col items-center justify-center gap-1 cursor-pointer transition text-zinc-400 hover:text-amber-300">
                        {uploadingPhoto === "before" ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
                            <span>Uploading Before Photos...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4" />
                            <span>Upload Before Cleaning Photos (Multiple allowed)</span>
                          </>
                        )}
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              handlePhotoUpload("before", e.target.files);
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>

                  {/* After Cleaning Photos */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-zinc-200">
                        After Cleaning Photos ({proofForm.afterPhotos.length})
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold cursor-pointer transition">
                        {uploadingPhoto === "after" ? (
                          <>
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Uploading...</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" />
                            <span>Add Photos</span>
                          </>
                        )}
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              handlePhotoUpload("after", e.target.files);
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                    </div>

                    {proofForm.afterPhotos.length > 0 ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {proofForm.afterPhotos.map((url, idx) => (
                          <div
                            key={`${url}-${idx}`}
                            className="relative h-24 rounded-xl overflow-hidden border border-emerald-500/40 bg-[#08080A] group"
                          >
                            <img
                              src={url}
                              alt={`After cleaning ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              disabled={removingPhotoUrl === url}
                              onClick={() => handleRemovePhoto("after", url)}
                              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/80 hover:bg-red-500 text-white flex items-center justify-center transition cursor-pointer shadow"
                              title="Delete photo from Cloudinary & Database"
                            >
                              {removingPhotoUrl === url ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <X className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <label className="h-24 rounded-xl border border-dashed border-white/[0.12] hover:border-emerald-400/60 bg-[#08080A] flex flex-col items-center justify-center gap-1 cursor-pointer transition text-zinc-400 hover:text-emerald-300">
                        {uploadingPhoto === "after" ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
                            <span>Uploading After Photos...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4" />
                            <span>Upload After Cleaning Photos (Multiple allowed)</span>
                          </>
                        )}
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files?.length) {
                              handlePhotoUpload("after", e.target.files);
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Water TDS & Panels Cleaned */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-bold text-zinc-200 flex items-center justify-between">
                      <span>Water TDS (PPM)</span>
                      {proofForm.waterTdsPpm !== "" && (
                        <span
                          className={`text-[10px] font-bold ${
                            Number(proofForm.waterTdsPpm) < 100 ? "text-emerald-400" : "text-amber-400"
                          }`}
                        >
                          {Number(proofForm.waterTdsPpm) < 100 ? "Pure DM" : "High TDS"}
                        </span>
                      )}
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 18"
                      value={proofForm.waterTdsPpm}
                      onChange={(e) => setProofForm({ ...proofForm, waterTdsPpm: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-zinc-200">Panels Cleaned</label>
                    <input
                      type="number"
                      placeholder="e.g. 14"
                      value={proofForm.panelsCleaned}
                      onChange={(e) => setProofForm({ ...proofForm, panelsCleaned: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-zinc-200">Inverter Health</label>
                    <select
                      value={proofForm.inverterStatus}
                      onChange={(e) => setProofForm({ ...proofForm, inverterStatus: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400 cursor-pointer"
                    >
                      <option value="OK">OK (Normal)</option>
                      <option value="Warning">Warning (Dust/Temp)</option>
                      <option value="Fault">Fault Detected</option>
                    </select>
                  </div>
                </div>

                {/* Generation Before / After */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="font-bold text-zinc-200">Generation Before (kW)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 3.4"
                      value={proofForm.generationBeforeKw}
                      onChange={(e) => setProofForm({ ...proofForm, generationBeforeKw: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-zinc-200">Generation After (kW)</label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g. 4.6"
                      value={proofForm.generationAfterKw}
                      onChange={(e) => setProofForm({ ...proofForm, generationAfterKw: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                {/* Field Remarks */}
                <div className="space-y-1.5">
                  <label className="font-bold text-zinc-200">Technician Site Summary</label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Cleaned all 14 monocrystalline panels with 18 PPM DM water. Bird droppings cleared."
                    value={proofForm.remarks}
                    onChange={(e) => setProofForm({ ...proofForm, remarks: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-emerald-400 resize-none font-sans"
                  />
                </div>

                {/* Mark Completed Checkbox */}
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={isTechnician && selectedBooking.status === "COMPLETED"}
                    checked={proofForm.markCompleted}
                    onChange={(e) => setProofForm({ ...proofForm, markCompleted: e.target.checked })}
                    className="w-4 h-4 accent-emerald-400 rounded cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  />
                  <span className="text-xs font-semibold text-emerald-300">
                    {isTechnician && selectedBooking.status === "COMPLETED"
                      ? "Job is COMPLETED (Status locked for technicians)"
                      : "Mark job as COMPLETED and share this proof report with customer"}
                  </span>
                </label>

                <div className="pt-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-zinc-900 text-zinc-300 text-xs font-bold hover:bg-zinc-800 transition cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={savingProof || uploadingPhoto !== null || removingPhotoUrl !== null}
                    className="px-5 py-2 rounded-xl bg-emerald-400 text-zinc-950 text-xs font-bold hover:bg-emerald-300 transition shadow-lg shadow-emerald-400/20 disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                  >
                    {savingProof ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Saving Proof...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Save Site Proof</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
