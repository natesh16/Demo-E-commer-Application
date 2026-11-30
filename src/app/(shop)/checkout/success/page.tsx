import type { Metadata } from "next";
import { Suspense } from "react";
import { OrderSuccess } from "@/components/checkout/order-success";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Order confirmed",
  description: "Your EatWallet demo order is confirmed.",
  robots: { index: false, follow: false },
};

export default function CheckoutSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-10">
          <Skeleton className="mx-auto mb-4 h-14 w-14 rounded-full" />
          <Skeleton className="mx-auto mb-8 h-8 w-72" />
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      }
    >
      <OrderSuccess />
    </Suspense>
  );
}
