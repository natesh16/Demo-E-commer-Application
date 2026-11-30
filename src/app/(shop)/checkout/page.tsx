import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutView } from "@/components/checkout/checkout-view";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Shopverse demo order — address, delivery, payment and review.",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-8">
          <Skeleton className="mb-6 h-8 w-52" />
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <Skeleton className="h-[420px] w-full rounded-2xl" />
            <Skeleton className="h-80 w-full rounded-2xl" />
          </div>
        </div>
      }
    >
      <CheckoutView />
    </Suspense>
  );
}
