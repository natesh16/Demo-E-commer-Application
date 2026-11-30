import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterView } from "@/components/account/register-view";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a free Shopverse account stored in your browser.",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-12">
          <div className="mx-auto max-w-md space-y-4">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      }
    >
      <RegisterView />
    </Suspense>
  );
}
