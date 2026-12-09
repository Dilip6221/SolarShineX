import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { serializeServiceRecord } from "@/lib/serviceContent";
import ServiceDetailClient from "./ServiceDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  try {
    const { slug } = await params;
    const normalizedSlug = decodeURIComponent(slug || "").trim();
    if (!normalizedSlug) return { title: "Service | SolarShineX" };

    const numericId = /^\d+$/.test(normalizedSlug) ? Number(normalizedSlug) : null;
    const record = await prisma.service.findFirst({
      where:
        numericId !== null
          ? { id: numericId, isActive: true }
          : { slug: normalizedSlug, isActive: true },
      select: { title: true, tagline: true, shortDesc: true, coverImageUrl: true },
    });

    if (!record) return { title: "Service Not Found | SolarShineX" };

    const description =
      record.tagline ||
      record.shortDesc ||
      `${record.title} by SolarShineX using <30 PPM pure demineralized soft water.`;

    return {
      title: `${record.title} | SolarShineX`,
      description,
      openGraph: {
        title: `${record.title} | SolarShineX`,
        description,
        images: record.coverImageUrl ? [{ url: record.coverImageUrl }] : undefined,
      },
    };
  } catch {
    return { title: "Solar Cleaning Service | SolarShineX" };
  }
}

async function ServiceSlugResolver({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const normalizedSlug = decodeURIComponent(slug || "").trim();
  if (!normalizedSlug) {
    notFound();
  }

  const numericId = /^\d+$/.test(normalizedSlug) ? Number(normalizedSlug) : null;

  const record = await prisma.service.findFirst({
    where: numericId !== null ? { id: numericId, isActive: true } : { slug: normalizedSlug, isActive: true },
  });

  if (!record) {
    notFound();
  }

  const relatedRecords = await prisma.service.findMany({
    where: { isActive: true, id: { not: record.id } },
    orderBy: [{ order: "asc" }, { id: "asc" }],
    take: 4,
  });

  return (
    <ServiceDetailClient
      service={serializeServiceRecord(record)}
      relatedServices={relatedRecords.map(serializeServiceRecord)}
    />
  );
}

export default function ServiceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08080a] flex items-center justify-center">
          <div className="w-10 h-10 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
        </div>
      }
    >
      <ServiceSlugResolver params={params} />
    </Suspense>
  );
}
