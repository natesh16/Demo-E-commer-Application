"use client";

import { useState } from "react";
import Link from "next/link";
import { Copy, Gift, Tag, Ticket } from "lucide-react";
import { Badge, Breadcrumbs, Button, EmptyState, SectionHeading } from "@/components/ui/primitives";
import { useCouponsStore } from "@/store/coupons";
import { useCartStore } from "@/store/cart";
import { useCurrency } from "@/hooks/use-currency";
import { formatDate } from "@/lib/format";
import { toast } from "@/store/toasts";
import type { Coupon } from "@/data/types";

export function CouponsView() {
  const coupons = useCouponsStore((state) => state.coupons);
  const setCoupon = useCartStore((state) => state.setCoupon);
  const { format } = useCurrency();
  const [applied, setApplied] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const active = coupons.filter((coupon) => coupon.active && new Date(coupon.expiresAt).getTime() > now);
  const expired = coupons.filter((coupon) => !coupon.active || new Date(coupon.expiresAt).getTime() <= now);

  function describe(coupon: Coupon) {
    if (coupon.type === "percent") return `${coupon.value}% off`;
    if (coupon.type === "flat") return `${format(coupon.value)} off`;
    return "Free shipping";
  }

  function copy(code: string) {
    void navigator.clipboard.writeText(code).then(() => toast({ title: "Code copied", description: code, variant: "success" })).catch(() => toast({ title: "Copy this code", description: code }));
  }

  function apply(code: string) {
    setCoupon(code);
    setApplied(code);
    toast({ title: `${code} saved`, description: "It will be applied at checkout when eligible.", variant: "success" });
  }

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Coupons" }]} />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Offers</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Coupons &amp; deals</h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
            Copy a code, then paste it at checkout or apply it below. Rules like minimum order and category limits are checked automatically.
          </p>
        </div>
        <Link href="/cart">
          <Button variant="secondary"><Tag className="h-4 w-4" aria-hidden /> Open bag</Button>
        </Link>
      </div>

      {active.length === 0 ? (
        <EmptyState icon={Ticket} title="No active coupons right now" description="Check back later — new offers land here first." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {active.map((coupon) => (
            <article key={coupon.id} className="flex flex-col rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Gift className="h-5 w-5" aria-hidden />
                </span>
                <Badge variant="success">{describe(coupon)}</Badge>
              </div>
              <h2 className="mt-3 text-sm font-semibold">{coupon.description}</h2>

              <button
                type="button"
                onClick={() => copy(coupon.code)}
                className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-dashed border-primary/40 bg-primary/5 px-3 py-2.5 font-mono text-sm font-bold text-primary transition hover:bg-primary/10"
              >
                {coupon.code}
                <Copy className="h-3.5 w-3.5" aria-hidden />
              </button>

              <ul className="mt-3 space-y-1 text-[11px] text-muted-foreground">
                <li>{coupon.minOrder > 0 ? `Minimum order ${format(coupon.minOrder)}` : "No minimum order"}</li>
                <li>Expires {formatDate(coupon.expiresAt)}</li>
                <li>
                  {coupon.usageLimit === null
                    ? `${coupon.usedCount} used so far`
                    : `${coupon.usedCount}/${coupon.usageLimit} used`}
                </li>
                {coupon.categoryIds?.length ? <li>Applies to selected categories only</li> : <li>Applies to all categories</li>}
                {coupon.stackable ? <li>Can stack with other offers</li> : null}
              </ul>

              <div className="mt-4 flex gap-2">
                <Button size="sm" className="flex-1" onClick={() => apply(coupon.code)}>
                  {applied === coupon.code ? "Saved ✓" : "Save to my bag"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => copy(coupon.code)}>Copy</Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {expired.length > 0 ? (
        <section className="mt-10">
          <SectionHeading eyebrow="Not currently usable" title="Inactive or expired" />
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {expired.map((coupon) => (
              <li key={coupon.id} className="rounded-xl border border-border bg-surface-2/50 p-3 text-xs opacity-70">
                <p className="font-mono font-bold">{coupon.code}</p>
                <p className="mt-0.5 text-muted-foreground">{coupon.description}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  {!coupon.active ? "Paused" : `Expired ${formatDate(coupon.expiresAt)}`}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mt-8 rounded-2xl border border-border bg-surface p-4 text-center text-xs text-muted-foreground">
        One coupon per order unless marked stackable · minimum order checked on merchandise total before tax · demo store only.
      </p>
    </div>
  );
}
