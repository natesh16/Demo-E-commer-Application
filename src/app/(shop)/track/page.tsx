import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackOrder } from "@/components/support/track-order";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Track your order",
  description:
    "Look up an EatWallet order with your order number and email. See the live status timeline, items, delivery address and totals — no account needed.",
};

function TrackFallback() {
  return (
    <div className="container-page py-8">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="mt-4 h-40 w-full rounded-3xl" />
      <div className="mt-6 grid gap-4 lg:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<TrackFallback />}>
      <TrackOrder />
    </Suspense>
  );
}
