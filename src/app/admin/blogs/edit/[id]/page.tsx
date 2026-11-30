import { Suspense } from "react";
import EditBlogClient from "./EditBlogClient";

export default function EditBlogPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-16 text-center text-xs text-slate-400 space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin mx-auto" />
          <p>Loading Blog Details...</p>
        </div>
      }
    >
      <EditBlogIdResolver params={params} />
    </Suspense>
  );
}

async function EditBlogIdResolver({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EditBlogClient id={id} />;
}
