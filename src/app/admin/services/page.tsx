"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Wrench,
  Sparkles,
  Droplets,
  ThermometerSun,
  Activity,
  ShieldCheck,
  MessageCircle,
  Zap,
  Sun,
  Award,
  CheckCircle2,
  LayoutGrid,
  Table as TableIcon,
  ExternalLink,
  Star,
  Layers,
  Package,
  Video,
} from "lucide-react";
import DataTable, { Column } from "@/components/admin/DataTable";
import type { RichServicePayload } from "@/lib/serviceContent";

function resolveServiceIcon(iconName: string) {
  switch (iconName) {
    case "Droplets":
      return Droplets;
    case "ThermometerSun":
      return ThermometerSun;
    case "Activity":
      return Activity;
    case "ShieldCheck":
      return ShieldCheck;
    case "MessageCircle":
      return MessageCircle;
    case "Sparkles":
      return Sparkles;
    case "Zap":
      return Zap;
    case "Wrench":
      return Wrench;
    case "Sun":
      return Sun;
    case "Award":
      return Award;
    default:
      return Sparkles;
  }
}

export default function AdminServicesPage() {
  const router = useRouter();
  const [services, setServices] = useState<RichServicePayload[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"GRID" | "TABLE">("GRID");
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);

  const isTechnician = currentUserRole === "TECHNICIAN";

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user?.role) {
          setCurrentUserRole(data.user.role);
        }
      })
      .catch(() => {});
  }, []);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/services?all=true");
      if (res.ok) {
        const data = await res.json();
        setServices(data.services || []);
      }
    } catch (err) {
      console.error("Failed to fetch services:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const handleToggleActive = async (s: RichServicePayload) => {
    if (isTechnician) {
      alert("Access Restricted: Only Administrators can toggle active visibility of services.");
      return;
    }
    try {
      const res = await fetch(`/api/services/${s.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !s.isActive }),
      });
      if (res.ok) {
        setServices((prev) =>
          prev.map((item) => (item.id === s.id ? { ...item, isActive: !item.isActive } : item))
        );
      }
    } catch (err) {
      console.error("Failed to toggle service:", err);
    }
  };

  const handleToggleFeatured = async (s: RichServicePayload) => {
    if (isTechnician) return;
    try {
      const res = await fetch(`/api/services/${s.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isFeatured: !s.isFeatured }),
      });
      if (res.ok) {
        setServices((prev) =>
          prev.map((item) => (item.id === s.id ? { ...item, isFeatured: !item.isFeatured } : item))
        );
      }
    } catch (err) {
      console.error("Failed to toggle featured:", err);
    }
  };

  const handleDeleteService = async (s: RichServicePayload) => {
    if (isTechnician) {
      alert("Access Restricted: Only Administrators can delete services from the catalog.");
      return;
    }
    if (
      !confirm(
        `Delete service "${s.title}"?\nThis deletes its dynamic /services/${s.slug} page, Homepage card, Navbar entry, and uploaded Cloudinary assets.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/services/${s.id}`, { method: "DELETE" });
      if (res.ok) {
        setServices((prev) => prev.filter((item) => item.id !== s.id));
      } else {
        alert("Failed to delete service");
      }
    } catch {
      alert("Error deleting service");
    }
  };

  const columns: Column<RichServicePayload>[] = [
    {
      key: "title",
      header: "Service & Cover",
      sortable: true,
      render: (row) => {
        const Icon = resolveServiceIcon(row.icon);
        return (
          <div className="flex items-center gap-3">
            {row.coverImageUrl ? (
              <img
                src={row.coverImageUrl}
                alt={row.title}
                className="w-12 h-9 rounded-lg object-cover border border-white/[0.12] shrink-0"
              />
            ) : (
              <div className="w-10 h-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <div className="font-bold text-white flex items-center gap-1.5">
                <span className="truncate">{row.title}</span>
                {row.isFeatured && <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />}
              </div>
              <div className="text-[11px] text-zinc-400 font-mono truncate">
                /services/{row.slug}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "badge",
      header: "Badge",
      sortable: true,
      render: (row) => (
        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20">
          {row.badge || "Standard"}
        </span>
      ),
    },
    {
      key: "price",
      header: "Starting Rate",
      align: "right",
      sortable: true,
      render: (row) => (
        <span className="font-black text-white">
          {row.price ? `₹${row.price.toLocaleString("en-IN")}` : "Custom Scope"}
        </span>
      ),
    },
    {
      key: "interactiveSections",
      header: "CMS Content",
      align: "center",
      render: (row) => (
        <div className="text-[11px] text-zinc-300 flex items-center justify-center gap-2">
          <span>{row.interactiveSections?.length || 0} sec</span>
          <span className="text-zinc-600">•</span>
          <span>{row.packages?.length || 0} pkg</span>
        </div>
      ),
    },
    {
      key: "isActive",
      header: "Status",
      align: "center",
      sortable: true,
      render: (row) =>
        isTechnician ? (
          <span
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
              row.isActive
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                : "bg-zinc-900 text-zinc-500 border-white/[0.12]"
            }`}
          >
            {row.isActive ? "Active" : "Draft"}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => handleToggleActive(row)}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition ${
              row.isActive
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                : "bg-zinc-900 text-zinc-500 border-white/[0.12] hover:text-zinc-300"
            }`}
          >
            {row.isActive ? "Live" : "Hidden"}
          </button>
        ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "center",
      render: (row) => (
        <div className="flex items-center justify-center gap-1.5">
          <Link
            href={`/services/${row.slug}`}
            target="_blank"
            className="p-1.5 rounded-lg text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 transition"
            title="View Live Page"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => router.push(`/admin/services/edit/${row.id}`)}
            className="p-1.5 rounded-lg text-zinc-200 bg-zinc-900 hover:bg-zinc-800 border border-white/[0.12] transition"
            title={isTechnician ? "View Blueprint" : "Edit Service Builder"}
          >
            {isTechnician ? <Eye className="w-3.5 h-3.5 text-cyan-400" /> : <Edit2 className="w-3.5 h-3.5" />}
          </button>
          {!isTechnician && (
            <button
              type="button"
              onClick={() => handleDeleteService(row)}
              className="p-1.5 rounded-lg text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition"
              title="Delete Service"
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
      {isTechnician && (
        <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-between gap-3 text-cyan-300 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
            <span>
              <strong>Staff View Only:</strong> Inspect active service engineering blueprints and packages. Editing is restricted to Administrators.
            </span>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-400 font-bold uppercase text-[10px] shrink-0 border border-cyan-500/30">
            Read-Only
          </span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Dynamic Services CMS
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            {isTechnician
              ? "View service specifications, video showcases, and package pricing"
              : "Full CMS builder with Cloudinary video/photo assets — powers /services/[slug], Navbar & Homepage automatically."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center p-1 rounded-xl bg-[#0F0F13] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setViewMode("GRID")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "GRID"
                  ? "bg-amber-400 text-zinc-950 shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("TABLE")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "TABLE"
                  ? "bg-amber-400 text-zinc-950 shadow-sm"
                  : "text-zinc-400 hover:text-white"
              }`}
              title="Data Table View"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>

          {!isTechnician && (
            <Link
              href="/admin/services/create"
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-black transition shadow-lg shadow-amber-400/20"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Service</span>
            </Link>
          )}
        </div>
      </div>

      {/* VIEW MODE 1: CARD GRID */}
      {viewMode === "GRID" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((service) => {
            const Icon = resolveServiceIcon(service.icon);
            const iconColor = service.iconColor || "text-amber-400";
            const bgColor = service.bgColor || "bg-amber-500/10";
            const borderColor = service.borderColor || "border-amber-500/20";

            return (
              <div
                key={service.id}
                className={`glass-card rounded-2xl border overflow-hidden flex flex-col justify-between transition-all duration-300 relative ${
                  service.isActive
                    ? "border-white/[0.08] hover:border-amber-400/40 bg-[#0B0B0F]/75"
                    : "border-white/[0.05] bg-[#08080A]/40 opacity-60"
                }`}
              >
                {/* Cover Banner */}
                <div className="relative h-36 bg-[#08080A] border-b border-white/[0.08] overflow-hidden">
                  {service.coverImageUrl ? (
                    <img
                      src={service.coverImageUrl}
                      alt={service.title}
                      className="w-full h-full object-cover opacity-85"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#141419] to-[#08080A]">
                      <Icon className={`w-10 h-10 opacity-30 ${iconColor}`} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#08080A] via-[#08080A]/30 to-transparent" />

                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <div
                      className={`w-8 h-8 rounded-lg ${bgColor} border ${borderColor} backdrop-blur-md flex items-center justify-center ${iconColor}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    {service.badge && (
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#08080A]/85 text-amber-400 border border-amber-400/30 backdrop-blur-md">
                        {service.badge}
                      </span>
                    )}
                  </div>

                  <div className="absolute top-3 right-3 flex items-center gap-1.5">
                    {!isTechnician && (
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(service)}
                        title={service.isFeatured ? "Featured Service" : "Mark Featured"}
                        className={`p-1.5 rounded-lg border backdrop-blur-md transition ${
                          service.isFeatured
                            ? "bg-amber-400/20 text-amber-300 border-amber-400/40"
                            : "bg-[#08080A]/75 text-zinc-500 border-white/[0.08] hover:text-amber-300"
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${service.isFeatured ? "fill-amber-400" : ""}`} />
                      </button>
                    )}
                    {isTechnician ? (
                      <span
                        className={`p-1.5 rounded-lg border text-xs font-bold backdrop-blur-md ${
                          service.isActive
                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                            : "bg-[#08080A]/80 text-zinc-500 border-white/[0.08]"
                        }`}
                      >
                        {service.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleActive(service)}
                        title={service.isActive ? "Active (Click to hide)" : "Hidden (Click to publish)"}
                        className={`p-1.5 rounded-lg border backdrop-blur-md transition ${
                          service.isActive
                            ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30"
                            : "bg-[#08080A]/80 text-zinc-500 border-white/[0.08] hover:text-zinc-200"
                        }`}
                      >
                        {service.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>

                  <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-zinc-300">
                    <span className="px-2 py-0.5 rounded bg-[#08080A]/80 border border-white/[0.08]">
                      /services/{service.slug}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#08080A]/80 border border-white/[0.08]">
                      #{service.order}
                    </span>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h4 className="text-base font-bold text-white mb-1">{service.title}</h4>
                    {service.tagline && (
                      <p className="text-xs text-amber-400/90 font-medium line-clamp-1 mb-2">
                        {service.tagline}
                      </p>
                    )}
                    <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {service.shortDesc || service.description}
                    </p>

                    {/* Rich CMS Metrics Pills */}
                    <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-white/[0.08] text-[10px] text-zinc-300 font-semibold">
                      <span className="px-2 py-1 rounded-md bg-[#08080A] border border-white/[0.08] flex items-center gap-1">
                        <Layers className="w-3 h-3 text-amber-400" />
                        {service.interactiveSections?.length || 0} Sections
                      </span>
                      <span className="px-2 py-1 rounded-md bg-[#08080A] border border-white/[0.08] flex items-center gap-1">
                        <Package className="w-3 h-3 text-emerald-400" />
                        {service.packages?.length || 0} Packages
                      </span>
                      {service.heroVideoUrl && (
                        <span className="px-2 py-1 rounded-md bg-[#08080A] border border-white/[0.08] flex items-center gap-1 text-cyan-300">
                          <Video className="w-3 h-3" /> Video
                        </span>
                      )}
                      {service.features?.length > 0 && (
                        <span className="px-2 py-1 rounded-md bg-[#08080A] border border-white/[0.08] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          {service.procedures?.length || service.features.length} Steps
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">
                        Starting Rate
                      </div>
                      <div className="text-base font-black text-white">
                        {service.price ? `₹${service.price.toLocaleString("en-IN")}` : "Custom"}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/services/${service.slug}`}
                        target="_blank"
                        className="px-2.5 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/20 text-[11px] font-bold flex items-center gap-1 transition"
                        title="Open Live Service Page"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>View</span>
                      </Link>
                      <Link
                        href={`/admin/services/edit/${service.id}`}
                        className="px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-white/[0.12] text-[11px] font-bold flex items-center gap-1 transition"
                        title={isTechnician ? "View Blueprint" : "Open Service Builder"}
                      >
                        {isTechnician ? (
                          <>
                            <Eye className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Specs</span>
                          </>
                        ) : (
                          <>
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </>
                        )}
                      </Link>
                      {!isTechnician && (
                        <button
                          type="button"
                          onClick={() => handleDeleteService(service)}
                          className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition"
                          title="Delete Service"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <DataTable
          data={services}
          columns={columns}
          rowKey={(s) => s.id}
          searchPlaceholder="Search services by title, slug, badge..."
          enableExport={true}
          exportFileName="solarshinex-services-catalog.csv"
          defaultPageSize={10}
          isLoading={loading}
          onRefresh={fetchServices}
          filterTabs={[
            { key: "ALL", label: "All Services", count: services.length },
            { key: "ACTIVE", label: "Live Only", predicate: (s) => s.isActive },
            { key: "HIDDEN", label: "Hidden / Drafts", predicate: (s) => !s.isActive },
          ]}
        />
      )}
    </div>
  );
}
