import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogView } from "@/components/product/catalog-view";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Search",
  description: "Search the Shopverse catalogue by product, brand, category or tag.",
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-8">
          <Skeleton className="mb-3 h-8 w-64" />
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="aspect-[4/5] w-full rounded-2xl" />
            ))}
          </div>
        </div>
      }
    >
      <CatalogView />
    </Suspense>
  );
}
