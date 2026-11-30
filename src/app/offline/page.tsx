import Link from "next/link";
import { Button } from "@/components/ui/primitives";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
      <span className="text-4xl" aria-hidden>📡</span>
      <h1 className="text-xl font-semibold">You&apos;re offline</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        EatWallet runs entirely in your browser, but this page hasn&apos;t been cached yet. Reconnect or return
        home — your cart and data are safe in local storage.
      </p>
      <Link href="/">
        <Button>Back to home</Button>
      </Link>
    </main>
  );
}
