"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Check,
  Download,
  MapPin,
  Package,
  Printer,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { Badge, Button, EmptyState, Skeleton } from "@/components/ui/primitives";
import { useOrdersStore } from "@/store/orders";
import { useHydrated } from "@/store/hydration";
import { useCurrency } from "@/hooks/use-currency";
import { estimatedDelivery, ORDER_FLOW } from "@/lib/commerce/orders";
import { DELIVERY_METHODS } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function OrderSuccess() {
  const hydrated = useHydrated();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order") ?? "";
  const orders = useOrdersStore((state) => state.orders);
  const { format } = useCurrency();
  const order = orders.find((candidate) => candidate.id === orderId);

  if (!hydrated) {
    return (
      <div className="container-page py-10">
        <Skeleton className="mx-auto mb-4 h-14 w-14 rounded-full" />
        <Skeleton className="mx-auto mb-2 h-8 w-72" />
        <Skeleton className="mx-auto mb-8 h-4 w-56" />
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <Skeleton className="h-96 w-full rounded-2xl" />
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={Package}
          title="We could not find that order"
          description="The order may have been placed in a different browser profile, or demo data was reset."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/products">
                <Button>Shop products</Button>
              </Link>
              <Link href="/account/orders">
                <Button variant="secondary">View my orders</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  const eta = estimatedDelivery(order);
  const delivery = DELIVERY_METHODS[order.deliveryMethod];

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72" aria-hidden>
        {Array.from({ length: 22 }).map((_, index) => (
          <span
            key={index}
            className="absolute top-0 h-2 w-2 animate-confetti rounded-sm"
            style={{
              left: `${(index * 37) % 100}%`,
              background: ["var(--foreground)", "var(--primary)", "var(--muted-foreground)", "var(--border)"][index % 4],
              animationDelay: `${(index % 7) * 0.12}s`,
              ["--drift" as string]: `${(index % 5) * 18 - 36}px`,
            }}
          />
        ))}
      </div>

      <div className="container-page relative py-10">
        <div className="mx-auto max-w-2xl text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/12 text-success animate-pop">
            <Check className="h-8 w-8" aria-hidden />
          </span>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-[0.2em] text-success">Order placed</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Thank you, {order.customerName.split(" ")[0]}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Order <strong className="text-foreground">{order.number}</strong> is confirmed. A demo confirmation
            would go to {order.email}.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Badge variant="primary">{order.status}</Badge>
            <Badge variant="outline">Placed {formatDateTime(order.createdAt)}</Badge>
            <Badge variant="outline">{delivery.label}</Badge>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">Order timeline</h2>
                <span className="text-[11px] text-muted-foreground">Auto-advances while the tab is open</span>
              </div>
              <ol className="mt-4 space-y-4">
                {ORDER_FLOW.map((status, index) => {
                  const reached = order.statusHistory.some((event) => event.status === status);
                  const current = order.status === status;
                  return (
                    <li key={status} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <span
                          className={cn(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                            reached
                              ? "border-success bg-success text-white"
                              : "border-border bg-surface text-muted-foreground"
                          )}
                        >
                          {reached ? <Check className="h-3 w-3" aria-hidden /> : index + 1}
                        </span>
                        {index < ORDER_FLOW.length - 1 ? (
                          <span className={cn("mt-1 h-6 w-px", reached ? "bg-success/40" : "bg-border")} aria-hidden />
                        ) : null}
                      </div>
                      <div className="pb-1">
                        <p className={cn("text-sm font-medium", current && "text-primary")}>
                          {status}
                          {current ? <span className="ml-2 text-[10px] font-semibold uppercase tracking-wider text-primary">Now</span> : null}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {reached
                            ? formatDateTime(
                                order.statusHistory.find((event) => event.status === status)?.at ?? order.createdAt
                              )
                            : status === "Delivered"
                              ? `Estimated ${formatDate(eta)}`
                              : "Pending"}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="text-sm font-semibold">Items ({order.items.length})</h2>
              <ul className="mt-3 divide-y divide-border">
                {order.items.map((item) => (
                  <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-3 py-3 first:pt-0">
                    <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-2">
                      <Image src={item.image} alt={item.name} fill sizes="48px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-medium">{item.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.variantName} · Qty {item.qty}
                      </p>
                    </div>
                    <p className="text-sm font-semibold">{format(item.unitPrice * item.qty)}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" aria-hidden /> Shipping address
                </p>
                <p className="mt-2 text-sm font-medium">{order.address.label}</p>
                <p className="text-xs leading-5 text-muted-foreground">
                  {order.address.line1}
                  {order.address.line2 ? `, ${order.address.line2}` : ""}
                  <br />
                  {order.address.city}, {order.address.state} {order.address.pincode}
                  <br />
                  {order.address.phone}
                </p>
              </div>
              <div className="rounded-2xl border border-border bg-surface p-4">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  <Truck className="h-3.5 w-3.5" aria-hidden /> Delivery & payment
                </p>
                <p className="mt-2 text-sm font-medium">{delivery.label}</p>
                <p className="text-xs leading-5 text-muted-foreground">
                  {delivery.eta}
                  <br />
                  {order.paymentLabel}
                  <br />
                  Tracking ID: {order.trackingId}
                </p>
              </div>
            </div>
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="text-sm font-semibold">Payment summary</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd>{format(order.subtotal)}</dd>
                </div>
                {order.couponDiscount > 0 ? (
                  <div className="flex justify-between gap-2 text-success">
                    <dt>Coupon {order.couponCode ? `(${order.couponCode})` : ""}</dt>
                    <dd>−{format(order.couponDiscount)}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Delivery</dt>
                  <dd>{order.shipping === 0 ? "Free" : format(order.shipping)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">GST</dt>
                  <dd>{format(order.tax)}</dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-border pt-2 text-base font-semibold">
                  <dt>Total paid</dt>
                  <dd>{format(order.total)}</dd>
                </div>
              </dl>
              {order.savings > 0 ? (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-success">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden /> You saved {format(order.savings)} on MRP
                </p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="text-sm font-semibold">Next steps</h2>
              <div className="mt-3 space-y-2">
                <Link href="/account/orders" className="block">
                  <Button variant="secondary" className="w-full">
                    Track in my orders
                  </Button>
                </Link>
                <Link
                  href={`/track?order=${encodeURIComponent(order.number)}&email=${encodeURIComponent(order.email)}`}
                  className="block"
                >
                  <Button variant="outline" className="w-full">
                    <Truck className="h-4 w-4" aria-hidden /> Track without signing in
                  </Button>
                </Link>
                <Link href={`/account/orders/${order.id}/invoice`} className="block">
                  <Button variant="outline" className="w-full">
                    <Download className="h-4 w-4" aria-hidden /> View invoice
                  </Button>
                </Link>
                <Button variant="ghost" className="w-full" onClick={() => window.print()}>
                  <Printer className="h-4 w-4" aria-hidden /> Print this page
                </Button>
              </div>
              <p className="mt-3 text-[10px] leading-4 text-muted-foreground">
                Demo only. No payment was processed and nothing will ship. Reset demo data from the
                footer to start over.
              </p>
            </div>

            <Link href="/products" className="block">
              <Button className="w-full" size="lg">
                <ShoppingBag className="h-4 w-4" aria-hidden /> Continue shopping
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
