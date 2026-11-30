import { Suspense } from "react";
import BlogDetailClient from "./BlogDetailClient";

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
          <p className="text-xs text-slate-400">Loading Solar Engineering Publication...</p>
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
