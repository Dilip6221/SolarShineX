"use client";

import { useEffect, useState } from "react";
import {
  Wrench,
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  LayoutGrid,
  Table as TableIcon,
  Tag,
} from "lucide-react";
import DataTable, { Column } from "@/components/admin/DataTable";
import { resolveServiceIcon, DynamicService } from "@/components/ServicesSection";

const AVAILABLE_ICONS = [
  { name: "Droplets", label: "Water / Soft Jet Wash", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  { name: "Flame", label: "Thermal / Radiometric Drone", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  { name: "Activity", label: "Telemetry / Inverter Check", color: "text-sky-400", bg: "bg-sky-500/10", border: "border-sky-500/20" },
  { name: "ShieldCheck", label: "Insured Asset AMC", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
  { name: "FileCheck", label: "WhatsApp Report / Audit", color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20" },
  { name: "Zap", label: "Electrical / High Power", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" },
  { name: "Sparkles", label: "Nano Coating & Seal", color: "text-amber-300", bg: "bg-amber-400/10", border: "border-amber-400/20" },
  { name: "Sun", label: "Solar Photovoltaic Array", color: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/20" },
  { name: "Wrench", label: "Mechanical Fasteners", color: "text-zinc-300", bg: "bg-zinc-500/10", border: "border-zinc-500/20" },
  { name: "Cpu", label: "Sensors & Diagnostics", color: "text-cyan-400", bg: "bg-cyan-500/10", border: "border-cyan-500/20" },
];

export default function ServicesManagementPage() {
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [services, setServices] = useState<DynamicService[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"GRID" | "TABLE">("GRID");

  // Fetch current role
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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<DynamicService | null>(null);
  const [serviceForm, setServiceForm] = useState({
    title: "",
    slug: "",
    badge: "Core Engineering",
    shortDesc: "",
    description: "",
    icon: "Droplets",
    price: 999,
    order: 1,
    isActive: true,
    features: "",
  });
  const [saving, setSaving] = useState(false);

  const fetchServices = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/services?all=true");
      const data = await res.json();
      if (data?.services) {
        setServices(data.services);
      }
    } catch (err) {
      console.error("Error fetching services:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const handleOpenAdd = () => {
    setEditingService(null);
    setServiceForm({
      title: "",
      slug: "",
      badge: "Core Engineering",
      shortDesc: "",
      description: "",
      icon: "Droplets",
      price: 999,
      order: services.length + 1,
      isActive: true,
      features: "TDS < 30 PPM Pure Demineralized Water\nNano-Coating & AR Seal Safe\nZero Calcium Lime Residue",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (s: DynamicService) => {
    setEditingService(s);
    setServiceForm({
      title: s.title,
      slug: s.slug,
      badge: s.badge || "Core Engineering",
      shortDesc: s.shortDesc || "",
      description: s.description || "",
      icon: s.icon || "Droplets",
      price: s.price ?? 0,
      order: s.order || 1,
      isActive: s.isActive,
      features: Array.isArray(s.features) ? s.features.join("\n") : "",
    });
    setIsModalOpen(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isTechnician) {
      alert("Access Restricted: Creating or modifying services requires Administrator clearance.");
      return;
    }
    if (!serviceForm.title.trim() || !serviceForm.description.trim()) {
      alert("Please provide both Title and Technical Description.");
      return;
    }

    setSaving(true);
    try {
      const selectedIcon = AVAILABLE_ICONS.find((i) => i.name === serviceForm.icon) || AVAILABLE_ICONS[0];
      const payload = {
        title: serviceForm.title,
        slug: serviceForm.slug,
        badge: serviceForm.badge,
        shortDesc: serviceForm.shortDesc,
        description: serviceForm.description,
        icon: serviceForm.icon,
        iconColor: selectedIcon.color,
        bgColor: selectedIcon.bg,
        borderColor: selectedIcon.border,
        price: Number(serviceForm.price) || null,
        order: Number(serviceForm.order) || 1,
        isActive: serviceForm.isActive,
        features: serviceForm.features.split("\n").map((f) => f.trim()).filter(Boolean),
      };

      const url = editingService ? `/api/services/${editingService.id}` : "/api/services";
      const method = editingService ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsModalOpen(false);
        await fetchServices();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to save service");
      }
    } catch (err: any) {
      alert("Error saving service: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (s: DynamicService) => {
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

  const handleDeleteService = async (s: DynamicService) => {
    if (isTechnician) {
      alert("Access Restricted: Only Administrators can delete services from the catalog.");
      return;
    }
    if (!confirm(`Are you sure you want to delete service "${s.title}"?\nThis will remove it from the Navbar and Homepage.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/services/${s.id}`, { method: "DELETE" });
      if (res.ok) {
        setServices((prev) => prev.filter((item) => item.id !== s.id));
      } else {
        alert("Failed to delete service");
      }
    } catch (err) {
      alert("Error deleting service");
    }
  };

  // DataTable Columns for Table View
  const columns: Column<DynamicService>[] = [
    {
      key: "title",
      header: "Service Title & Icon",
      sortable: true,
      render: (row) => {
        const Icon = resolveServiceIcon(row.icon);
        return (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white">{row.title}</div>
              <div className="text-[11px] text-slate-400 font-mono">/{row.slug}</div>
            </div>
          </div>
        );
      },
    },
    {
      key: "badge",
      header: "Badge Category",
      sortable: true,
      render: (row) => (
        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20">
          {row.badge || "Standard"}
        </span>
      ),
    },
    {
      key: "price",
      header: "Starting Price",
      align: "right",
      sortable: true,
      render: (row) => (
        <span className="font-black text-white">
          {row.price ? `₹${row.price.toLocaleString("en-IN")}` : "Custom Scope"}
        </span>
      ),
    },
    {
      key: "order",
      header: "Order",
      align: "center",
      sortable: true,
      render: (row) => <span className="font-mono text-slate-400">#{row.order}</span>,
    },
    {
      key: "features",
      header: "Specs Count",
      align: "center",
      render: (row) => (
        <span className="text-[11px] text-slate-300">
          {row.features ? row.features.length : 0} deliverables
        </span>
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
                : "bg-slate-800 text-slate-500 border-slate-700"
            }`}
          >
            {row.isActive ? "Active (Live)" : "Disabled"}
          </span>
        ) : (
          <button
            type="button"
            onClick={() => handleToggleActive(row)}
            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition ${
              row.isActive
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                : "bg-slate-800 text-slate-500 border-slate-700 hover:text-slate-300"
            }`}
          >
            {row.isActive ? "Active (Live)" : "Disabled (Hidden)"}
          </button>
        ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "center",
      render: (row) =>
        isTechnician ? (
          <button
            type="button"
            onClick={() => handleOpenEdit(row)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs transition"
            title="View Specifications"
          >
            <Eye className="w-3.5 h-3.5 text-cyan-400" />
            <span>Specs</span>
          </button>
        ) : (
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              onClick={() => handleOpenEdit(row)}
              className="p-1.5 rounded-lg text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition"
              title="Edit Service"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => handleDeleteService(row)}
              className="p-1.5 rounded-lg text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition"
              title="Delete Service"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* RBAC Technician Read-Only Banner */}
      {isTechnician && (
        <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-between gap-3 text-cyan-300 text-xs">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
            <span>
              <strong>Staff View Only:</strong> You can inspect active service engineering specifications and pricing.
              Creating, editing, or deleting services is restricted to Administrators.
            </span>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-400 font-bold uppercase text-[10px] shrink-0 border border-cyan-500/30">
            Read-Only Mode
          </span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Dynamic Services Catalog
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {isTechnician
              ? "View specifications and client deliverables for all company solar cleaning services"
              : "Create, modify, and re-order engineering services. Updates appear live on Navbar & Homepage."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode("GRID")}
              className={`p-1.5 rounded-lg transition ${
                viewMode === "GRID"
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-white"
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
                  ? "bg-amber-400 text-slate-950 shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
              title="Data Table View"
            >
              <TableIcon className="w-4 h-4" />
            </button>
          </div>

          {!isTechnician && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition shadow-lg shadow-amber-400/20"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Service</span>
            </button>
          )}
        </div>
      </div>

      {/* VIEW MODE 1: CARD GRID VIEW */}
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
                className={`glass-card rounded-2xl border p-5 flex flex-col justify-between transition-all duration-300 relative ${
                  service.isActive
                    ? "border-slate-800 hover:border-amber-400/40 bg-slate-900/60"
                    : "border-slate-800/40 bg-slate-950/40 opacity-60"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div
                      className={`w-11 h-11 rounded-xl ${bgColor} border ${borderColor} flex items-center justify-center ${iconColor} shrink-0`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="flex items-center gap-2">
                      {service.badge && (
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20">
                          {service.badge}
                        </span>
                      )}
                      {isTechnician ? (
                        <span
                          className={`p-1.5 rounded-lg border text-xs font-bold ${
                            service.isActive
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                              : "bg-slate-800 text-slate-500 border-slate-700"
                          }`}
                          title={service.isActive ? "Active (Live)" : "Hidden"}
                        >
                          {service.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(service)}
                          title={service.isActive ? "Active (Click to hide)" : "Hidden (Click to publish)"}
                          className={`p-1.5 rounded-lg border transition ${
                            service.isActive
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                              : "bg-slate-800 text-slate-500 border-slate-700 hover:text-slate-300"
                          }`}
                        >
                          {service.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1 mb-3">
                    <h4 className="text-base font-bold text-white flex items-center justify-between">
                      <span>{service.title}</span>
                      <span className="text-[10px] text-slate-500 font-mono">#{service.order}</span>
                    </h4>
                    {service.shortDesc && (
                      <p className="text-xs text-amber-400/90 font-medium line-clamp-1">
                        {service.shortDesc}
                      </p>
                    )}
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-3 mb-4 leading-relaxed">
                    {service.description}
                  </p>

                  {service.features && service.features.length > 0 && (
                    <div className="space-y-1.5 mb-4 pt-3 border-t border-slate-800/80">
                      {service.features.slice(0, 3).map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-2 text-[11px] text-slate-300">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span className="truncate">{feat}</span>
                        </div>
                      ))}
                      {service.features.length > 3 && (
                        <div className="text-[10px] text-slate-500 pl-5">
                          +{service.features.length - 3} more specs
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between mt-auto">
                  <div>
                    <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                      Starting Rate
                    </div>
                    <div className="text-base font-black text-white">
                      {service.price ? `₹${service.price.toLocaleString("en-IN")}` : "Custom Scope"}
                    </div>
                  </div>

                  {isTechnician ? (
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(service)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold transition"
                      title="View Specifications"
                    >
                      <Eye className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Specifications</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(service)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
                        title="Edit Service"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(service)}
                        className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition"
                        title="Delete Service"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* VIEW MODE 2: COMMON DATATABLE VIEW */
        <DataTable
          data={services}
          columns={columns}
          rowKey={(s) => s.id}
          searchPlaceholder="Search services by title, badge, or description..."
          enableExport={true}
          exportFileName="solarshinex-services-catalog.csv"
          defaultPageSize={10}
          isLoading={loading}
          onRefresh={fetchServices}
          filterTabs={[
            { key: "ALL", label: "All Services", count: services.length },
            {
              key: "ACTIVE",
              label: "Active Only",
              predicate: (s) => s.isActive,
            },
            {
              key: "HIDDEN",
              label: "Hidden / Inactive",
              predicate: (s) => !s.isActive,
            },
          ]}
        />
      )}

      {/* ADD / EDIT SERVICE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {isTechnician
                      ? "Service Specifications (Staff Read-Only)"
                      : editingService
                      ? "Edit Dynamic Service"
                      : "Create New Dynamic Service"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {isTechnician
                      ? "Technical scope and field deliverables for operational reference"
                      : "Saves directly to MySQL database and updates Navbar & Homepage"}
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

            <form onSubmit={handleSaveService} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-slate-200">Service Title *</label>
                  <input
                    type="text"
                    required
                    disabled={isTechnician}
                    value={serviceForm.title}
                    onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                    placeholder="e.g. Ultra-Pure Deionized Jet Wash"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-amber-400 disabled:opacity-70 disabled:cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200">Badge / Category</label>
                  <input
                    type="text"
                    disabled={isTechnician}
                    value={serviceForm.badge}
                    onChange={(e) => setServiceForm({ ...serviceForm, badge: e.target.value })}
                    placeholder="e.g. Core Engineering, Thermal AI"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-amber-400 disabled:opacity-70 disabled:cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200">Icon Theme</label>
                  <select
                    disabled={isTechnician}
                    value={serviceForm.icon}
                    onChange={(e) => setServiceForm({ ...serviceForm, icon: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-amber-400 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {AVAILABLE_ICONS.map((i) => (
                      <option key={i.name} value={i.name}>
                        {i.name} — {i.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200">Starting Price (₹)</label>
                  <input
                    type="number"
                    disabled={isTechnician}
                    value={serviceForm.price}
                    onChange={(e) => setServiceForm({ ...serviceForm, price: Number(e.target.value) })}
                    placeholder="e.g. 999"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-amber-400 disabled:opacity-70 disabled:cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-200">Display Order</label>
                  <input
                    type="number"
                    disabled={isTechnician}
                    value={serviceForm.order}
                    onChange={(e) => setServiceForm({ ...serviceForm, order: Number(e.target.value) })}
                    placeholder="1, 2, 3..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-amber-400 disabled:opacity-70 disabled:cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-slate-200">Short Summary (For Navbar Dropdown)</label>
                  <input
                    type="text"
                    disabled={isTechnician}
                    value={serviceForm.shortDesc}
                    onChange={(e) => setServiceForm({ ...serviceForm, shortDesc: e.target.value })}
                    placeholder="e.g. TDS < 30 PPM pure demineralized wash leaving zero scaling"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-amber-400 disabled:opacity-70 disabled:cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-slate-200">Technical Breakdown (Homepage Card) *</label>
                  <textarea
                    required
                    rows={3}
                    disabled={isTechnician}
                    value={serviceForm.description}
                    onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                    placeholder="Detailed engineering methodology and performance benefits..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-amber-400 resize-none disabled:opacity-70 disabled:cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label className="font-bold text-slate-200">Key Deliverables &amp; Specs (One per line)</label>
                  <textarea
                    rows={3}
                    disabled={isTechnician}
                    value={serviceForm.features}
                    onChange={(e) => setServiceForm({ ...serviceForm, features: e.target.value })}
                    placeholder={"TDS < 30 PPM Pure Water\nFactory AR Coating Protection\nZero Scaling Burn Guarantee"}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-amber-400 font-mono text-[11px] disabled:opacity-70 disabled:cursor-not-allowed"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-3 pt-2">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isTechnician}
                      checked={serviceForm.isActive}
                      onChange={(e) => setServiceForm({ ...serviceForm, isActive: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-400 peer-disabled:opacity-50"></div>
                  </label>
                  <span className="text-xs font-semibold text-slate-200">
                    Active &amp; Visible to Public in Navbar and Homepage
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                {isTechnician ? (
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition border border-slate-700"
                  >
                    Close Specifications
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition shadow-lg shadow-amber-400/20 disabled:opacity-50"
                    >
                      {saving ? "Saving to Database..." : editingService ? "Update Service" : "Create Service"}
                    </button>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
