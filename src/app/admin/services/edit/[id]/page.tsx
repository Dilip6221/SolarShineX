"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2, ArrowLeft, AlertTriangle } from "lucide-react";
import ServiceBuilderForm from "@/components/admin/ServiceBuilderForm";
import type { RichServicePayload } from "@/lib/serviceContent";

export default function EditServicePage() {
  const params = useParams();
  const id = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : "";

  const [service, setService] = useState<RichServicePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/services/${encodeURIComponent(id)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !data.service) {
          throw new Error(data.error || "Service not found");
        }
        if (!cancelled) {
          setService(data.service);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load service");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-zinc-400">
        <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
        <span className="text-xs font-semibold uppercase tracking-widest">
          Loading Service Blueprint...
        </span>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="max-w-xl mx-auto mt-16 p-6 rounded-2xl border border-red-500/30 bg-red-500/10 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-red-400 mx-auto" />
        <h2 className="text-lg font-bold text-white">Unable to Load Service</h2>
        <p className="text-xs text-red-300">{error || "Service record missing."}</p>
        <Link
          href="/admin/services"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F0F13] border border-white/[0.12] text-xs font-bold text-white hover:border-amber-400/50 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Services
        </Link>
      </div>
    );
  }

  return <ServiceBuilderForm mode="edit" initialService={service} />;
}
