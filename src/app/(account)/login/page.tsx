import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginView } from "@/components/account/login-view";
import { Skeleton } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to your Shopverse account.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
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
      <LoginView />
    </Suspense>
  );
}
