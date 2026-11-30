"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Check,
  Circle,
  Clock3,
  LifeBuoy,
  Mail,
  MapPin,
  PackageSearch,
  ReceiptText,
  Truck,
} from "lucide-react";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  FieldError,
  Input,
  Label,
  Skeleton,
} from "@/components/ui/primitives";
import { useOrdersStore } from "@/store/orders";
import { useHydrated } from "@/store/hydration";
import { useCurrency } from "@/hooks/use-currency";
import { trackingSchema, type TrackingValues } from "@/lib/schemas";
import { estimatedDelivery, orderStatusTone } from "@/lib/commerce/orders";
import { findOrderForTracking, trackingProgress, trackingStages } from "@/lib/commerce/tracking";
import { DELIVERY_METHODS } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function TrackOrder() {
  const hydrated = useHydrated();
  const router = useRouter();
  const params = useSearchParams();
  const orders = useOrdersStore((state) => state.orders);
  const { format } = useCurrency();

  const orderNumber = params.get("order") ?? "";
  const email = params.get("email") ?? "";
  const hasQuery = Boolean(orderNumber && email);
  const order = hasQuery ? findOrderForTracking(orders, orderNumber, email) : null;

  const demoOrder = orders[0];
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TrackingValues>({
    resolver: zodResolver(trackingSchema),
    defaultValues: { orderNumber, email },
  });

  function onSubmit(values: TrackingValues) {
    const search = new URLSearchParams({
      order: values.orderNumber.trim().toUpperCase(),
      email: values.email.trim().toLowerCase(),
    });
    router.replace(`/track?${search.toString()}`, { scroll: false });
  }

  function fillDemo() {
    if (!demoOrder) return;
    setValue("orderNumber", demoOrder.number, { shouldValidate: true });
    setValue("email", demoOrder.email, { shouldValidate: true });
  }

  const progress = order ? trackingProgress(order) : -1;
  const stages = order ? trackingStages(order) : [];

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Track order" }]} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="mesh-bg rounded-3xl border border-border px-5 py-8 sm:px-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface shadow-soft">
              <PackageSearch className="h-6 w-6 text-primary" aria-hidden />
            </span>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">Track your order</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Enter the order number from your confirmation and the email used at checkout. Everything
              is looked up locally in this browser — no account required.
            </p>
          </section>

          <Card className="p-5 sm:p-6">
            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end" noValidate>
              <div>
                <Label htmlFor="track-order">Order number</Label>
                <Input
                  id="track-order"
                  placeholder="SV-2026-1001"
                  autoComplete="off"
                  spellCheck={false}
                  invalid={Boolean(errors.orderNumber)}
                  {...register("orderNumber")}
                />
                <FieldError>{errors.orderNumber?.message}</FieldError>
              </div>
              <div>
                <Label htmlFor="track-email">Email</Label>
                <Input
                  id="track-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  invalid={Boolean(errors.email)}
                  {...register("email")}
                />
                <FieldError>{errors.email?.message}</FieldError>
              </div>
              <Button type="submit" loading={isSubmitting} className="sm:mb-0.5">
                Track
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
            </form>
          </Card>

          {!hydrated ? (
            <Card className="space-y-3">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-28 w-full" />
            </Card>
          ) : null}

          {hydrated && hasQuery && !order ? (
            <EmptyState
              icon={PackageSearch}
              title="No matching order in this browser"
              description="Double-check the order number and email. Demo data lives only on this device, so orders placed in another browser cannot be found."
              action={
                demoOrder ? (
                  <Button variant="secondary" onClick={fillDemo}>
                    Use the demo order
                  </Button>
                ) : null
              }
            />
          ) : null}

          {order ? (
            <div className="space-y-5">
              <Card className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold tracking-tight">{order.number}</h2>
                      <Badge variant={orderStatusTone(order.status)}>{order.status}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Placed {formatDateTime(order.createdAt)} · {DELIVERY_METHODS[order.deliveryMethod].label}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="flex items-center gap-1 text-xs font-medium sm:justify-end">
                      <Truck className="h-3.5 w-3.5 text-primary" aria-hidden />
                      {order.trackingId}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground sm:justify-end">
                      <Clock3 className="h-3 w-3" aria-hidden />
                      {order.status === "Delivered"
                        ? `Delivered ${formatDate(order.statusHistory[order.statusHistory.length - 1]?.at ?? order.createdAt)}`
                        : order.status === "Cancelled"
                          ? "Cancelled"
                          : order.status === "Returned"
                            ? "Returned"
                            : `Estimated ${formatDate(estimatedDelivery(order))}`}
                    </p>
                  </div>
                </div>

                {order.status === "Cancelled" || order.status === "Returned" ? (
                  <p className="mt-4 rounded-xl border border-dashed border-border bg-surface-2/60 p-3 text-sm text-muted-foreground">
                    {order.status === "Cancelled"
                      ? "This order was cancelled before delivery."
                      : `This order was returned${order.returnReason ? `: ${order.returnReason}` : "."}`}{" "}
                    <Link href="/help" className="font-medium text-primary hover:underline">
                      Need help?
                    </Link>
                  </p>
                ) : (
                  <ol className="mt-5 grid gap-3 sm:grid-cols-5">
                    {stages.map((stage, index) => (
                      <li key={stage.status} className="relative flex items-start gap-2.5 sm:flex-col sm:gap-2">
                        <span
                          className={cn(
                            "z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                            stage.reached
                              ? "border-success bg-success text-white"
                              : "border-border bg-surface text-muted-foreground",
                            stage.current && "ring-4 ring-primary/15"
                          )}
                        >
                          {stage.reached ? <Check className="h-4 w-4" aria-hidden /> : <Circle className="h-2 w-2 fill-current" aria-hidden />}
                        </span>
                        {index < stages.length - 1 ? (
                          <span
                            aria-hidden
                            className={cn(
                              "absolute left-4 top-8 h-[calc(100%+0.75rem)] w-px sm:left-8 sm:top-4 sm:h-px sm:w-[calc(100%-2rem)]",
                              index < progress ? "bg-success" : "bg-border"
                            )}
                          />
                        ) : null}
                        <div className="min-w-0">
                          <p className={cn("text-[11px] font-semibold", stage.current ? "text-primary" : "text-foreground")}>
                            {stage.status}
                          </p>
                          {stage.at ? (
                            <p className="text-[10px] text-muted-foreground">{formatDate(stage.at)}</p>
                          ) : (
                            <p className="text-[10px] text-muted-foreground">Pending</p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>

              <Card className="p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <ReceiptText className="h-4 w-4 text-primary" aria-hidden />
                  Items in this order
                </h2>
                <ul className="mt-3 divide-y divide-border">
                  {order.items.map((item) => (
                    <li key={`${item.productId}-${item.variantId}`} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-2">
                        <Image src={item.image} alt={item.name} fill sizes="48px" className="object-cover" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-medium">{item.name}</p>
                        <p className="text-[11px] text-muted-foreground">
                          {item.variantName} · Qty {item.qty}
                        </p>
                      </div>
                      <span className="text-sm font-semibold">{format(item.unitPrice * item.qty)}</span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-4 space-y-1.5 border-t border-border pt-3 text-xs">
                  <div className="flex justify-between gap-3 text-muted-foreground">
                    <dt>Subtotal</dt>
                    <dd>{format(order.subtotal)}</dd>
                  </div>
                  {order.couponDiscount > 0 ? (
                    <div className="flex justify-between gap-3 text-success">
                      <dt>Coupon {order.couponCode}</dt>
                      <dd>−{format(order.couponDiscount)}</dd>
                    </div>
                  ) : null}
                  <div className="flex justify-between gap-3 text-muted-foreground">
                    <dt>Shipping</dt>
                    <dd>{order.shipping === 0 ? "Free" : format(order.shipping)}</dd>
                  </div>
                  <div className="flex justify-between gap-3 text-muted-foreground">
                    <dt>GST</dt>
                    <dd>{format(order.tax)}</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-border pt-2 text-sm font-semibold">
                    <dt>Total</dt>
                    <dd>{format(order.total)}</dd>
                  </div>
                </dl>
              </Card>

              <Card className="p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <MapPin className="h-4 w-4 text-primary" aria-hidden />
                  Delivering to
                </h2>
                <address className="mt-2 text-sm not-italic leading-6 text-muted-foreground">
                  <span className="block font-medium text-foreground">{order.customerName}</span>
                  {order.address.line1}
                  {order.address.line2 ? `, ${order.address.line2}` : ""}
                  <br />
                  {order.address.city}, {order.address.state} {order.address.pincode}
                  <br />
                  {order.address.phone}
                </address>
                <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Mail className="h-3 w-3" aria-hidden />
                  Updates go to {order.email}
                </p>
              </Card>
            </div>
          ) : null}
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold">Where to find your order number</h2>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              It starts with <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[11px]">SV-</code>{" "}
              and appears on the confirmation screen, in your confirmation email and on the invoice.
            </p>
            {demoOrder ? (
              <div className="mt-4 rounded-xl border border-dashed border-border bg-surface-2/60 p-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Demo order</p>
                <p className="mt-1 font-mono text-xs">{demoOrder.number}</p>
                <p className="text-[11px] text-muted-foreground">{demoOrder.email}</p>
                <Button variant="secondary" size="sm" className="mt-2.5" onClick={fillDemo}>
                  Fill these details
                </Button>
              </div>
            ) : null}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold">Need a hand?</h2>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              Read delivery and return answers, or start the demo assistant.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <Link href="/help">
                <Button variant="outline" size="sm" className="w-full justify-start">
                  <LifeBuoy className="h-3.5 w-3.5" aria-hidden />
                  Help center
                </Button>
              </Link>
              <Link href="/account/orders">
                <Button variant="ghost" size="sm" className="w-full justify-start">
                  <ReceiptText className="h-3.5 w-3.5" aria-hidden />
                  My orders &amp; invoices
                </Button>
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
