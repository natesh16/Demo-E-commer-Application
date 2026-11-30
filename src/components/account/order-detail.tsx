"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  Ban,
  Check,
  Clock3,
  Download,
  MapPin,
  Printer,
  RotateCcw,
  Sparkles,
  Truck,
} from "lucide-react";
import { Badge, Button, EmptyState, FieldError, Textarea } from "@/components/ui/primitives";
import { ConfirmDialog, Modal } from "@/components/ui/overlays";
import { Package } from "lucide-react";
import { useOrdersStore } from "@/store/orders";
import { useProductsStore } from "@/store/products";
import { useAuthStore } from "@/store/user";
import { useCurrency } from "@/hooks/use-currency";
import { useHydrated } from "@/store/hydration";
import {
  canTransition,
  estimatedDelivery,
  isReturnEligible,
  nextOrderStatus,
  ORDER_FLOW,
  orderStatusTone,
} from "@/lib/commerce/orders";
import { DELIVERY_METHODS } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import { toast } from "@/store/toasts";
import { cn } from "@/lib/utils";

export function OrderDetailView({ id }: { id: string }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const rawOrder = useOrdersStore((state) => state.orders.find((candidate) => candidate.id === id));
  const order =
    rawOrder &&
    user &&
    (user.role === "admin" ||
      rawOrder.userId === user.id ||
      rawOrder.email.toLowerCase() === user.email.toLowerCase())
      ? rawOrder
      : undefined;
  const products = useProductsStore((state) => state.products);
  const cancelOrder = useOrdersStore((state) => state.cancelOrder);
  const requestReturn = useOrdersStore((state) => state.requestReturn);
  const advanceOrder = useOrdersStore((state) => state.advanceOrder);
  const { format } = useCurrency();

  const [cancelOpen, setCancelOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnReason, setReturnReason] = useState("");

  if (!hydrated) return null;

  if (!order) {
    return (
      <EmptyState
        icon={Package}
        title="We could not find that order"
        description="It may have been removed, or demo data was reset."
        action={
          <Link href="/account/orders">
            <Button>Back to orders</Button>
          </Link>
        }
      />
    );
  }

  const eta = estimatedDelivery(order);
  const delivery = DELIVERY_METHODS[order.deliveryMethod];
  const canCancel = canTransition(order.status, "Cancelled");
  const canReturn = isReturnEligible(order).ok;
  const next = nextOrderStatus(order.status);
  const orderIndex = ORDER_FLOW.indexOf(order.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/account/orders" className="mb-2 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All orders
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{order.number}</h1>
            <Badge variant={orderStatusTone(order.status)}>{order.status}</Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Placed {formatDateTime(order.createdAt)} · {delivery.label} · {order.paymentLabel}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/account/orders/${order.id}/invoice`}>
            <Button variant="secondary" size="sm">
              <Download className="h-4 w-4" aria-hidden /> Invoice
            </Button>
          </Link>
          {next ? (
            <Button size="sm" variant="outline" onClick={() => { advanceOrder(order.id); toast({ title: `Order moved to ${next}`, variant: "success" }); }}>
              <Sparkles className="h-4 w-4" aria-hidden /> Simulate next step
            </Button>
          ) : null}
          {canCancel ? (
            <Button size="sm" variant="danger" onClick={() => setCancelOpen(true)}>
              <Ban className="h-4 w-4" aria-hidden /> Cancel order
            </Button>
          ) : null}
          {canReturn ? (
            <Button size="sm" variant="outline" onClick={() => setReturnOpen(true)}>
              <RotateCcw className="h-4 w-4" aria-hidden /> Request return
            </Button>
          ) : null}
        </div>
      </div>

      {order.status !== "Cancelled" && order.status !== "Returned" ? (
        <div className="rounded-2xl border border-border bg-surface p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold">
              <Truck className="h-4 w-4 text-primary" aria-hidden /> Tracking ID {order.trackingId}
            </p>
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Clock3 className="h-3 w-3" aria-hidden />
              {order.status === "Delivered" ? `Delivered ${formatDate(order.statusHistory[order.statusHistory.length - 1]?.at ?? order.createdAt)}` : `Estimated ${formatDate(eta)}`}
            </span>
          </div>
          <ol className="grid gap-2 sm:grid-cols-5">
            {ORDER_FLOW.map((status, index) => {
              const reached = index <= orderIndex;
              return (
                <li key={status} className="flex items-center gap-2 sm:flex-col sm:text-center">
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                      reached ? "border-success bg-success text-white" : "border-border text-muted-foreground"
                    )}
                  >
                    {reached ? <Check className="h-3.5 w-3.5" aria-hidden /> : index + 1}
                  </span>
                  <div>
                    <p className={cn("text-[11px] font-medium", index === orderIndex && "text-primary")}>{status}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <p className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          {order.status === "Cancelled" ? "This order was cancelled." : `This order was returned${order.returnReason ? `: ${order.returnReason}` : "."}`}
          {order.statusHistory.length > 1 ? ` (${formatDateTime(order.statusHistory[order.statusHistory.length - 1].at)})` : ""}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-sm font-semibold">Items</h2>
            <ul className="mt-3 divide-y divide-border">
              {order.items.map((item) => (
                <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-3 py-3 first:pt-0">
                  <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-2">
                    <Image src={item.image} alt={item.name} fill sizes="48px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${products.find((candidate) => candidate.id === item.productId)?.slug ?? item.productId}`}
                      className="line-clamp-1 text-sm font-medium hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <p className="text-[11px] text-muted-foreground">
                      {item.variantName} · Qty {item.qty} · {format(item.unitPrice)} each
                    </p>
                  </div>
                  <span className="text-sm font-semibold">{format(item.unitPrice * item.qty)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-sm font-semibold">Status history</h2>
            <ol className="mt-3 space-y-2.5">
              {order.statusHistory.map((event, index) => (
                <li key={`${event.status}-${event.at}`} className="flex items-start gap-2.5 text-xs">
                  <span className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", index === order.statusHistory.length - 1 ? "bg-primary" : "bg-muted")} aria-hidden />
                  <div>
                    <p className="font-medium">{event.status}</p>
                    <p className="text-[11px] text-muted-foreground">{formatDateTime(event.at)}</p>
                    {event.note ? <p className="text-[11px] text-muted-foreground">{event.note}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-sm font-semibold">Payment summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Subtotal</dt><dd>{format(order.subtotal)}</dd></div>
              {order.savings > 0 ? <div className="flex justify-between gap-2 text-success"><dt>MRP savings</dt><dd>−{format(order.savings)}</dd></div> : null}
              {order.couponDiscount > 0 ? (
                <div className="flex justify-between gap-2 text-success"><dt>Coupon {order.couponCode ? `(${order.couponCode})` : ""}</dt><dd>−{format(order.couponDiscount)}</dd></div>
              ) : null}
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Delivery</dt><dd>{order.shipping === 0 ? "Free" : format(order.shipping)}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">GST</dt><dd>{format(order.tax)}</dd></div>
              <div className="flex justify-between gap-2 border-t border-border pt-2 text-base font-semibold"><dt>Total</dt><dd>{format(order.total)}</dd></div>
            </dl>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <MapPin className="h-3.5 w-3.5" aria-hidden /> Shipping address
            </p>
            <p className="mt-2 text-sm font-medium">{order.address.label}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {order.address.line1}
              {order.address.line2 ? `, ${order.address.line2}` : ""}
              <br />
              {order.address.city}, {order.address.state} {order.address.pincode}
              <br />
              {order.address.phone}
            </p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={() => {
          const result = cancelOrder(order.id);
          if (result.ok) toast({ title: "Order cancelled", description: order.number, variant: "success" });
          else toast({ title: "Could not cancel", description: result.error, variant: "error" });
        }}
        title="Cancel this order?"
        description="Cancelling restores stock. You cannot cancel once an order has shipped."
        confirmLabel="Cancel order"
      />

      <Modal open={returnOpen} onClose={() => setReturnOpen(false)} title="Request a return" description={order.number} size="sm">
        <div>
          <label htmlFor="return-reason" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Reason
          </label>
          <Textarea
            id="return-reason"
            value={returnReason}
            onChange={(event) => setReturnReason(event.target.value)}
            placeholder="What went wrong with this order?"
          />
          <FieldError>{returnReason.trim().length > 0 && returnReason.trim().length < 4 ? "Add a little more detail" : null}</FieldError>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setReturnOpen(false)}>Cancel</Button>
          <Button
            onClick={() => {
              const result = requestReturn(order.id, returnReason.trim() || "Customer requested return");
              if (result.ok) {
                toast({ title: "Return requested", description: "Stock will be restocked.", variant: "success" });
                setReturnOpen(false);
              } else {
                toast({ title: "Could not request return", description: result.error, variant: "error" });
              }
            }}
            disabled={returnReason.trim().length > 0 && returnReason.trim().length < 4}
          >
            Request return
          </Button>
        </div>
      </Modal>

      <div className="flex justify-center">
        <Button variant="ghost" size="sm" onClick={() => router.push(`/account/orders/${order.id}/invoice`)}>
          <Printer className="h-4 w-4" aria-hidden /> Print invoice
        </Button>
      </div>
    </div>
  );
}
