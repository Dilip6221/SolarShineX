"use client";

import { useEffect, useState } from "react";
import {
  MessageSquare,
  Phone,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  ExternalLink,
  Share2,
  Navigation,
} from "lucide-react";
import DataTable, { Column } from "@/components/admin/DataTable";
import { getGoogleMapsDirectionsUrl } from "@/lib/geolocation";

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

const INQUIRY_STATUSES = ["PENDING", "CONTACTED", "CONVERTED", "ARCHIVED"];

export default function InquiriesManagementPage() {
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchInquiries = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/contact", { credentials: "include" });
      const data = await res.json();
      if (data?.inquiries) {
        setInquiries(data.inquiries);
      }
    } catch (err) {
      console.error("Error fetching inquiries:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInquiries();
  }, []);

  const handleStatusChange = async (inquiry: InquiryItem, newStatus: string) => {
    try {
      const res = await fetch(`/api/contact/${inquiry.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setInquiries((prev) =>
          prev.map((inq) => (inq.id === inquiry.id ? { ...inq, status: newStatus } : inq))
        );
      }
    } catch (err) {
      console.error("Failed to update inquiry status:", err);
    }
  };

  const handleDeleteInquiry = async (inq: InquiryItem) => {
    if (!confirm(`Are you sure you want to delete inquiry #${inq.id} from ${inq.fullName}?`)) return;

    try {
      const res = await fetch(`/api/contact/${inq.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setInquiries((prev) => prev.filter((item) => item.id !== inq.id));
      } else {
        alert("Failed to delete inquiry");
      }
    } catch (err) {
      alert("Error deleting inquiry");
    }
  };

  const columns: Column<InquiryItem>[] = [
    {
      key: "id",
      header: "# Lead ID",
      sortable: true,
      render: (row) => <span className="font-mono font-bold text-amber-400">#{row.id}</span>,
    },
    {
      key: "fullName",
      header: "Customer",
      sortable: true,
      render: (row) => (
        <div>
          <div className="font-bold text-white">{row.fullName}</div>
          <div className="text-[11px] text-zinc-400 flex items-center gap-1 mt-0.5">
            <Phone className="w-3 h-3 text-zinc-500" />
            <span>{row.phoneNumber}</span>
          </div>
        </div>
      ),
    },
    {
      key: "address",
      header: "Site Location",
      sortable: true,
      render: (row) => (
        <a
          href={getGoogleMapsDirectionsUrl(row.address)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-zinc-300 hover:text-sky-400 transition flex items-start gap-1.5 max-w-xs group"
          title="Open Directions in Google Maps"
        >
          <Navigation className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
          <span className="truncate underline decoration-zinc-700 group-hover:decoration-sky-400">
            {row.address}
          </span>
        </a>
      ),
    },
    {
      key: "solarPanelSize",
      header: "Capacity",
      sortable: true,
      render: (row) => (
        <span className="px-2.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold text-[11px]">
          {row.solarPanelSize || "General Inquiry"}
        </span>
      ),
    },
    {
      key: "message",
      header: "Message / Scope",
      render: (row) => (
        <p className="text-zinc-400 line-clamp-2 max-w-xs text-[11px]" title={row.message || "No notes"}>
          {row.message || <span className="italic text-zinc-600">None</span>}
        </p>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      render: (row) => (
        <select
          value={row.status}
          onChange={(e) => handleStatusChange(row, e.target.value)}
          className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer focus:outline-none transition ${
            row.status === "CONVERTED"
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              : row.status === "CONTACTED"
              ? "bg-sky-500/10 text-sky-400 border-sky-500/30"
              : row.status === "ARCHIVED"
              ? "bg-zinc-900 text-zinc-400 border-white/[0.12]"
              : "bg-yellow-500/10 text-yellow-400 border-yellow-500/30"
          }`}
        >
          {INQUIRY_STATUSES.map((st) => (
            <option key={st} value={st} className="bg-[#0F0F13] text-white">
              {st}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: "createdAt",
      header: "Received On",
      sortable: true,
      render: (row) => (
        <div className="text-[11px] text-zinc-400 whitespace-nowrap">
          {new Date(row.createdAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "center",
      render: (row) => (
        <div className="flex items-center justify-center gap-1.5">
          <a
            href={`https://wa.me/${row.phoneNumber.replace(/\D/g, "")}?text=Hello%20${encodeURIComponent(
              row.fullName
            )},%20thank%20you%20for%20contacting%20SolarShineX%20regarding%20your%20solar%20cleaning%20request.`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 hover:bg-emerald-500 hover:text-zinc-950 transition inline-flex items-center gap-1"
          >
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => handleDeleteInquiry(row)}
            className="p-1.5 rounded-lg text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition"
            title="Delete Inquiry"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Contact Inquiries &amp; Leads
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Website contact submissions, feasibility audits, and cleaning inquiries
          </p>
        </div>
      </div>

      <DataTable
        data={inquiries}
        columns={columns}
        rowKey={(inq) => inq.id}
        searchPlaceholder="Search leads by name, phone, address, or capacity..."
        enableExport={true}
        exportFileName="solarshinex-inquiries-leads.csv"
        defaultPageSize={10}
        isLoading={loading}
        onRefresh={fetchInquiries}
        filterTabs={[
          { key: "ALL", label: "All Inquiries", count: inquiries.length },
          {
            key: "PENDING",
            label: "Pending",
            predicate: (inq) => inq.status === "PENDING",
          },
          {
            key: "CONTACTED",
            label: "Contacted",
            predicate: (inq) => inq.status === "CONTACTED",
          },
          {
            key: "CONVERTED",
            label: "Converted",
            predicate: (inq) => inq.status === "CONVERTED",
          },
        ]}
      />
    </div>
  );
}
