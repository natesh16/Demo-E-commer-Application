"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Ban, CheckCircle2, Download, Undo2 } from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { useOrdersStore } from "@/store/orders";
import { useActivityStore } from "@/store/inventory";
import { useCurrency } from "@/hooks/use-currency";
import { canTransition, orderStatusTone } from "@/lib/commerce/orders";
import { DELIVERY_METHODS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/store/toasts";
import type { OrderStatus } from "@/data/types";

const NEXT_ACTIONS: OrderStatus[] = ["Packed", "Shipped", "Out for delivery", "Delivered", "Cancelled", "Returned"];

export function AdminOrderDetail({ id }: { id: string }) {
  const router = useRouter();
  const order = useOrdersStore((state) => state.orders.find((candidate) => candidate.id === id));
  const updateStatus = useOrdersStore((state) => state.updateStatus);
  const logActivity = useActivityStore((state) => state.log);
  const { format } = useCurrency();

  if (!order) {
    return (
      <div className="py-16 text-center">
        <p className="text-lg font-semibold">Order not found</p>
        <Link href="/admin/orders" className="mt-3 inline-block">
          <Button variant="secondary">Back to orders</Button>
        </Link>
      </div>
    );
  }

  const allowed = NEXT_ACTIONS.filter((next) => canTransition(order.status, next));

  function applyStatus(next: OrderStatus) {
    const result = updateStatus(order!.id, next, `Moved to ${next} by admin`);
    if (result.ok) {
      toast({ title: `Order → ${next}`, variant: "success" });
      logActivity(`Set order status ${next}`);
    } else {
      toast({ title: "Transition not allowed", description: result.error, variant: "error" });
    }
  }

  return (
    <div>
      <Button variant="ghost" size="sm" className="mb-4" onClick={() => router.push("/admin/orders")}>
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All orders
      </Button>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-semibold">{order.number}</h1>
                <p className="text-xs text-muted-foreground">
                  {formatDateTime(order.createdAt)} · {DELIVERY_METHODS[order.deliveryMethod].label} · {order.paymentLabel}
                </p>
              </div>
              <Badge variant={orderStatusTone(order.status)}>{order.status}</Badge>
            </div>

            <p className="mt-3 text-xs text-muted-foreground">
              {order.customerName} · {order.email} · {order.phone}
              <br />
              {order.address.line1}, {order.address.city}, {order.address.state} {order.address.pincode}
              <br />
              Tracking: {order.trackingId}
            </p>

            <ul className="mt-4 divide-y divide-border">
              {order.items.map((item) => (
                <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-3 py-2.5 first:pt-0">
                  <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-md border border-border bg-surface-2">
                    <Image src={item.image} alt={item.name} fill sizes="40px" className="object-cover" />
                  </div>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 text-sm font-medium">{item.name}</span>
                    <span className="block text-[11px] text-muted-foreground">{item.variantName} · Qty {item.qty}</span>
                  </span>
                  <span className="text-sm font-semibold">{format(item.unitPrice * item.qty)}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-1.5 border-t border-border pt-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{format(order.subtotal)}</span></div>
              {order.couponDiscount > 0 ? <div className="flex justify-between text-success"><span>Coupon {order.couponCode}</span><span>−{format(order.couponDiscount)}</span></div> : null}
              <div className="flex justify-between"><span className="text-muted-foreground">Delivery</span><span>{order.shipping === 0 ? "Free" : format(order.shipping)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">GST</span><span>{format(order.tax)}</span></div>
              <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{format(order.total)}</span></div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="mb-3 text-sm font-semibold">Status history</h2>
            <ol className="space-y-2 text-xs">
              {order.statusHistory.map((event) => (
                <li key={`${event.status}-${event.at}`}>
                  <span className="font-medium">{event.status}</span>{" "}
                  <span className="text-muted-foreground">· {formatDateTime(event.at)}</span>
                  {event.note ? <span className="block text-muted-foreground">{event.note}</span> : null}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <aside className="space-y-3">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="mb-3 text-sm font-semibold">Actions</h2>
            {allowed.length === 0 ? (
              <p className="text-xs text-muted-foreground">No transitions available from {order.status}.</p>
            ) : (
              <div className="space-y-2">
                {allowed.map((next) => (
                  <Button
                    key={next}
                    className="w-full"
                    variant={next === "Cancelled" ? "danger" : next === "Returned" ? "outline" : "secondary"}
                    size="sm"
                    onClick={() => applyStatus(next)}
                  >
                    {next === "Cancelled" ? <Ban className="h-3.5 w-3.5" aria-hidden /> : next === "Returned" ? <Undo2 className="h-3.5 w-3.5" aria-hidden /> : <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}
                    {next === "Cancelled" ? "Cancel order" : `Move to ${next}`}
                  </Button>
                ))}
              </div>
            )}

            {order.status === "Cancelled" || order.status === "Returned" ? (
              <div className="mt-3 rounded-xl border border-success/30 bg-success/8 p-3 text-[11px] text-success">
                <p className="flex items-center gap-1.5 font-semibold"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Refund simulated</p>
                <p className="mt-1 text-muted-foreground">
                  {format(order.total)} would be returned to {order.paymentLabel}. Stock has been restocked.
                </p>
              </div>
            ) : null}

            <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={() => window.open(`/account/orders/${order.id}/invoice`, "_blank")}>
              <Download className="h-3.5 w-3.5" aria-hidden /> Invoice
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
