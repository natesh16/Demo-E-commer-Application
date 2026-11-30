"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-md text-center">
        <p className="text-5xl font-semibold tracking-tight text-gradient">Oops</p>
        <h1 className="mt-3 text-xl font-semibold">This section could not load</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Your cart, wishlist and orders are safe in this browser. Retry the section, or return to
          the home page.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden /> Try again
          </Button>
          <Link href="/">
            <Button variant="secondary">Go home</Button>
          </Link>
        </div>
        {error.digest ? (
          <p className="mt-4 font-mono text-[10px] text-muted-foreground">Reference: {error.digest}</p>
        ) : null}
      </div>
    </div>
  );
}
