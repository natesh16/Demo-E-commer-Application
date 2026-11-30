import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogView } from "@/components/product/catalog-view";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Shop all products",
  description:
    "Browse 60 considered products across audio, wearables, computers, mobile, home, fashion, beauty and gaming. Filter by category, brand, price and rating.",
  alternates: { canonical: "/products" },
};

function CatalogFallback() {
  return (
    <div className="container-page py-8">
      <Skeleton className="mb-2 h-3 w-20" />
      <Skeleton className="mb-2 h-8 w-64" />
      <Skeleton className="mb-8 h-4 w-48" />
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <Skeleton className="hidden h-[520px] w-full rounded-2xl lg:block" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<CatalogFallback />}>
      <CatalogView />
    </Suspense>
  );
}
