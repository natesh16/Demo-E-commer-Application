import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Home, Search, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <p className="text-7xl font-semibold tracking-tight text-gradient">404</p>
        <h1 className="mt-3 text-xl font-semibold">This page went out of stock</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          The link may be broken, or the product may have been removed from the demo catalogue.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Link href="/">
            <Button variant="secondary">
              <Home className="h-4 w-4" aria-hidden /> Home
            </Button>
          </Link>
          <Link href="/products">
            <Button>
              <ShoppingBag className="h-4 w-4" aria-hidden /> Shop all
            </Button>
          </Link>
        </div>
        <Link href="/search" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          <Search className="h-3.5 w-3.5" aria-hidden /> Try a search instead
          <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </div>
  );
}
