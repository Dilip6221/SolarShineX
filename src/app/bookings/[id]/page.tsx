import { Suspense } from "react";
import BookingReportClient from "./BookingReportClient";

export default function BookingReportDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08080A] flex flex-col items-center justify-center p-6 space-y-4">
          <div className="w-10 h-10 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
          <p className="text-xs text-zinc-400">Loading Solar Site Inspection Report...</p>
        </div>
      }
    >
      <BookingIdResolver params={params} />
    </Suspense>
  );
}

async function BookingIdResolver({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BookingReportClient id={id} />;
}
