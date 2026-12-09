import { Suspense } from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import BlogDetailClient from "./BlogDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  try {
    const { slug } = await params;
    const blog = await prisma.blogPost.findUnique({
      where: { slug },
      select: {
        title: true,
        seoTitle: true,
        seoDescription: true,
        summary: true,
        thumbnailUrl: true,
      },
    });
    if (!blog) return { title: "Article | SolarShineX" };
    const title = blog.seoTitle || `${blog.title} | SolarShineX`;
    const description = blog.seoDescription || blog.summary || blog.title;
    return {
      title,
      description,
      openGraph: {
        title,
        description,
        images: blog.thumbnailUrl ? [{ url: blog.thumbnailUrl }] : undefined,
      },
    };
  } catch {
    return { title: "Solar Maintenance Guide | SolarShineX" };
  }
}

export default function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08080A] flex flex-col items-center justify-center p-6 space-y-4">
          <div className="w-10 h-10 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
          <p className="text-xs text-zinc-400">Loading Solar Engineering Publication...</p>
        </div>
      }
    >
      <BlogSlugResolver params={params} />
    </Suspense>
  );
}

async function BlogSlugResolver({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <BlogDetailClient slug={slug} />;
}
