"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useOverlayBehavior } from "@/hooks/useOverlayBehavior";
import {
  Users,
  ShieldCheck,
  UserCheck,
  User,
  Plus,
  Edit2,
  Trash2,
  X,
  Phone,
  Mail,
  CheckCircle2,
  Lock,
  Shield,
  Key,
} from "lucide-react";
import DataTable, { Column } from "@/components/admin/DataTable";

interface UserItem {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  role: "ADMIN" | "TECHNICIAN" | "CUSTOMER";
  bookingsCount: number;
  plantsCount: number;
  assignedJobsCount: number;
  createdAt: string;
}

const ROLES = ["ADMIN", "TECHNICIAN", "CUSTOMER"];

export default function UsersRbacManagementPage() {
  const [currentUserRole, setCurrentUserRole] = useState<string>("ADMIN");
  const [users, setUsers] = useState<UserItem[]>([]);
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

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [userForm, setUserForm] = useState({
    name: "",
    phone: "",
    email: "",
    role: "TECHNICIAN",
  });
  const [saving, setSaving] = useState(false);

  useOverlayBehavior(isModalOpen, () => setIsModalOpen(false), "user-editor");

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (data?.users) {
        setUsers(data.users);
      }
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleOpenAdd = () => {
    setEditingUser(null);
    setUserForm({
      name: "",
      phone: "",
      email: "",
      role: "TECHNICIAN",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (u: UserItem) => {
    setEditingUser(u);
    setUserForm({
      name: u.name,
      phone: u.phone.replace("+91 ", ""),
      email: u.email || "",
      role: u.role,
    });
    setIsModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userForm.name.trim() || !userForm.phone.trim()) {
      alert("Name and phone number are required.");
      return;
    }

    setSaving(true);
    try {
      const url = "/api/admin/users";
      const method = editingUser ? "PUT" : "POST";
      const payload = editingUser
        ? { id: editingUser.id, ...userForm }
        : userForm;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsModalOpen(false);
        await fetchUsers();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to save user");
      }
    } catch (err: any) {
      alert("Error saving user: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (user: UserItem, newRole: string) => {
    try {
      const res = await fetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id, role: newRole }),
      });
      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, role: newRole as any } : u))
        );
      }
    } catch (err) {
      console.error("Failed to change user role:", err);
    }
  };

  const handleDeleteUser = async (u: UserItem) => {
    if (!confirm(`Are you sure you want to delete user "${u.name}" (${u.phone})?`)) return;

    try {
      const res = await fetch(`/api/admin/users?id=${u.id}`, { method: "DELETE" });
      if (res.ok) {
        setUsers((prev) => prev.filter((item) => item.id !== u.id));
      } else {
        alert("Failed to delete user");
      }
    } catch (err) {
      alert("Error deleting user");
    }
  };

  const columns: Column<UserItem>[] = [
    {
      key: "id",
      header: "# ID",
      sortable: true,
      render: (row) => <span className="font-mono font-bold text-zinc-500">#{row.id}</span>,
    },
    {
      key: "name",
      header: "Member / User",
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-3">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
              row.role === "ADMIN"
                ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                : row.role === "TECHNICIAN"
                ? "bg-sky-500/10 text-sky-400 border border-sky-500/20"
                : "bg-zinc-900 text-zinc-300 border border-white/[0.12]"
            }`}
          >
            {row.name ? row.name.slice(0, 2).toUpperCase() : "U"}
          </div>
          <div>
            <div className="font-bold text-white">{row.name}</div>
            <div className="text-[11px] text-zinc-400 flex items-center gap-1 mt-0.5">
              <Phone className="w-3 h-3 text-zinc-500" />
              <span>{row.phone}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "email",
      header: "Email Address",
      render: (row) => (
        <span className="text-zinc-400 text-xs">
          {row.email ? (
            <span className="flex items-center gap-1">
              <Mail className="w-3 h-3 text-zinc-500" />
              <span>{row.email}</span>
            </span>
          ) : (
            <span className="italic text-zinc-600">Unspecified</span>
          )}
        </span>
      ),
    },
    {
      key: "role",
      header: "RBAC Access Role",
      sortable: true,
      render: (row) => (
        <select
          value={row.role}
          onChange={(e) => handleRoleChange(row, e.target.value)}
          className={`px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer focus:outline-none transition ${
            row.role === "ADMIN"
              ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
              : row.role === "TECHNICIAN"
              ? "bg-sky-500/10 text-sky-400 border-sky-500/30"
              : "bg-zinc-900 text-zinc-300 border-white/[0.12]"
          }`}
        >
          {ROLES.map((r) => (
            <option key={r} value={r} className="bg-[#0F0F13] text-white">
              {r}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: "activity",
      header: "Platform Activity",
      render: (row) => (
        <div className="text-[11px] text-zinc-400 space-y-0.5">
          {row.role === "TECHNICIAN" && (
            <div>
              <strong className="text-white">{row.assignedJobsCount}</strong> assigned jobs
            </div>
          )}
          <div>
            <strong className="text-white">{row.bookingsCount}</strong> bookings •{" "}
            <strong className="text-white">{row.plantsCount}</strong> solar plants
          </div>
        </div>
      ),
    },
    {
      key: "createdAt",
      header: "Registered",
      sortable: true,
      render: (row) => (
        <span className="text-[11px] text-zinc-400">
          {new Date(row.createdAt).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "center",
      render: (row) => (
        <div className="flex items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenEdit(row)}
            className="p-1.5 rounded-lg text-zinc-300 bg-zinc-900 hover:bg-zinc-800 border border-white/[0.12] transition"
            title="Edit User"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleDeleteUser(row)}
            className="p-1.5 rounded-lg text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 transition"
            title="Delete User"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  if (currentUserRole === "TECHNICIAN") {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4">
        <div className="p-8 sm:p-12 rounded-3xl bg-[#0F0F13] border border-red-500/30 text-center space-y-6 shadow-2xl relative overflow-hidden">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto shadow-[0_0_30px_rgba(239,68,68,0.2)]">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-400 border border-red-500/20 uppercase tracking-wider">
              <span>Restricted Module: 403 Forbidden</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white">Administrator Access Required</h2>
            <p className="text-sm text-zinc-400 max-w-lg mx-auto">
              Your account is signed in as a <span className="text-cyan-400 font-bold">Field Technician (Staff)</span>.
              User directory administration, role assignments, and privilege controls are strictly restricted to Executive Administrators.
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
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            User Directory &amp; RBAC Roles
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Manage administrative personnel, field technicians, and customer accounts
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold transition shadow-lg shadow-amber-400/20"
        >
          <Plus className="w-4 h-4" />
          <span>Add Team Member</span>
        </button>
      </div>

      {/* RBAC ROLE CARDS SUMMARY */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Role: ADMIN */}
        <div className="p-5 rounded-2xl border border-amber-500/30 bg-[#0B0B0F]/75 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase tracking-wider">
              ADMIN
            </span>
            <Shield className="w-4 h-4 text-amber-400" />
          </div>
          <div>
            <div className="text-xl font-black text-white">Full Platform Authority</div>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Full read/write permissions over bookings, dynamic services, staff assignments, inquiries, and RBAC policies.
            </p>
          </div>
          <div className="text-[11px] text-amber-400/90 font-semibold pt-1 border-t border-white/[0.08]">
            {users.filter((u) => u.role === "ADMIN").length} Active Administrators
          </div>
        </div>

        {/* Role: TECHNICIAN */}
        <div className="p-5 rounded-2xl border border-sky-500/30 bg-[#0B0B0F]/75 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20 uppercase tracking-wider">
              TECHNICIAN
            </span>
            <UserCheck className="w-4 h-4 text-sky-400" />
          </div>
          <div>
            <div className="text-xl font-black text-white">Field Operations Crew</div>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Assigned to specific plant site bookings. Can update job execution status, log water TDS readings, and upload photos.
            </p>
          </div>
          <div className="text-[11px] text-sky-400/90 font-semibold pt-1 border-t border-white/[0.08]">
            {users.filter((u) => u.role === "TECHNICIAN").length} Field Specialists
          </div>
        </div>

        {/* Role: CUSTOMER */}
        <div className="p-5 rounded-2xl border border-white/[0.08] bg-[#0B0B0F]/75 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-2 py-0.5 rounded bg-zinc-900 text-zinc-300 border border-white/[0.12] uppercase tracking-wider">
              CUSTOMER
            </span>
            <User className="w-4 h-4 text-zinc-400" />
          </div>
          <div>
            <div className="text-xl font-black text-white">Plant Owner / Client</div>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Access to personal solar plant profiles, service booking history, and WhatsApp generation boost telemetry.
            </p>
          </div>
          <div className="text-[11px] text-zinc-400 font-semibold pt-1 border-t border-white/[0.08]">
            {users.filter((u) => u.role === "CUSTOMER").length} Registered Clients
          </div>
        </div>
      </div>

      {/* Main DataTable */}
      <DataTable
        data={users}
        columns={columns}
        rowKey={(u) => u.id}
        searchPlaceholder="Search users by name, phone, or email..."
        enableExport={true}
        exportFileName="solarshinex-rbac-users.csv"
        defaultPageSize={10}
        isLoading={loading}
        onRefresh={fetchUsers}
        filterTabs={[
          { key: "ALL", label: "All Users", count: users.length },
          {
            key: "ADMIN",
            label: "Admins",
            predicate: (u) => u.role === "ADMIN",
          },
          {
            key: "TECHNICIAN",
            label: "Technicians",
            predicate: (u) => u.role === "TECHNICIAN",
          },
          {
            key: "CUSTOMER",
            label: "Customers",
            predicate: (u) => u.role === "CUSTOMER",
          },
        ]}
      />

      {/* ADD / EDIT USER MODAL */}
      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overscroll-contain"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#0F0F13] border border-white/[0.12] w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="p-6 border-b border-white/[0.08] flex items-center justify-between bg-[#08080A]/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {editingUser ? "Edit User & Role" : "Add Team Member / Staff"}
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Assign role privileges and credentials in MySQL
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

            <form onSubmit={handleSaveUser} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-zinc-200">Full Name *</label>
                <input
                  type="text"
                  required
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  placeholder="e.g. Ramesh Patel"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-zinc-200">Phone Number (10 Digits) *</label>
                <input
                  type="tel"
                  required
                  value={userForm.phone}
                  onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400 font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-zinc-200">Email Address (Optional)</label>
                <input
                  type="email"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  placeholder="e.g. ramesh@solarshinex.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white placeholder-zinc-600 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-zinc-200">RBAC Role Assignment *</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#08080A] border border-white/[0.08] text-white focus:outline-none focus:border-amber-400 cursor-pointer font-bold"
                >
                  <option value="ADMIN">ADMIN — Full System Access &amp; Dispatch</option>
                  <option value="TECHNICIAN">TECHNICIAN — Assigned Jobs &amp; Cleaning Logs</option>
                  <option value="CUSTOMER">CUSTOMER — Client Portal Access</option>
                </select>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-bold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 text-xs font-bold transition shadow-lg shadow-amber-400/20 disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingUser ? "Update User" : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
