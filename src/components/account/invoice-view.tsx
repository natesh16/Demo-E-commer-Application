"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { useOrdersStore } from "@/store/orders";
import { useAuthStore } from "@/store/user";
import { useCurrency } from "@/hooks/use-currency";
import { useHydrated } from "@/store/hydration";
import { APP_NAME } from "@/lib/constants";
import { formatDate, formatDateTime } from "@/lib/format";

export function InvoiceView({ id }: { id: string }) {
  const hydrated = useHydrated();
  const rawOrder = useOrdersStore((state) => state.orders.find((candidate) => candidate.id === id));
  const user = useAuthStore((state) => state.user);
  const order =
    rawOrder &&
    user &&
    (user.role === "admin" ||
      rawOrder.userId === user.id ||
      rawOrder.email.toLowerCase() === user.email.toLowerCase())
      ? rawOrder
      : undefined;
  const { currency, format } = useCurrency();

  if (!hydrated) return null;

  if (!order) {
    return (
      <div className="container-page py-16 text-center">
        <p className="text-lg font-semibold">Invoice not found</p>
        <p className="mt-1.5 text-sm text-muted-foreground">We could not find order &quot;{id}&quot; in this browser.</p>
        <Link href="/account/orders" className="mt-4 inline-block">
          <Button variant="secondary">Back to orders</Button>
        </Link>
      </div>
    );
  }

  const itemQty = order.items.reduce((count, item) => count + item.qty, 0);

  return (
    <div className="container-page py-8 print:py-0">
      <div className="mb-6 flex items-center justify-between print:hidden">
        <Link href={`/account/orders/${order.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Order {order.number}
        </Link>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" aria-hidden /> Print invoice
        </Button>
      </div>

      <article className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface p-8 shadow-soft print:rounded-none print:border-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-gradient">{APP_NAME}</h1>
            <p className="mt-1 text-xs text-muted-foreground">Considered goods, delivered beautifully</p>
            <p className="mt-1 text-xs text-muted-foreground">EatWallet Indiranagar · Bengaluru, Karnataka 560038 · GSTIN 29AAAAA0000A1Z5</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Invoice</p>
            <p className="mt-1 text-lg font-semibold">{order.number}</p>
            <p className="text-xs text-muted-foreground">Issued {formatDate(order.createdAt)}</p>
            <Badge variant="outline" className="mt-1.5">{order.status}</Badge>
          </div>
        </header>

        <section className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Billed to</p>
            <p className="mt-1 text-sm font-medium">{order.customerName}</p>
            <p className="text-xs text-muted-foreground">{order.email}</p>
            <p className="text-xs text-muted-foreground">{order.phone}</p>
            {order.billingAddress ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {order.billingAddress.line1}, {order.billingAddress.city} {order.billingAddress.pincode}
              </p>
            ) : null}
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Shipped to</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              {order.address.line1}
              {order.address.line2 ? `, ${order.address.line2}` : ""}
              <br />
              {order.address.city}, {order.address.state} {order.address.pincode}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Order info</p>
            <p className="mt-1 text-xs text-muted-foreground">Tracking: {order.trackingId}</p>
            <p className="text-xs text-muted-foreground">Payment: {order.paymentLabel}</p>
            <p className="text-xs text-muted-foreground">Currency: {currency}</p>
          </div>
        </section>

        <table className="mt-6 w-full text-sm">
          <caption className="sr-only">Invoice line items</caption>
          <thead>
            <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="py-2 pr-2">#</th>
              <th scope="col" className="py-2 pr-2">Item</th>
              <th scope="col" className="py-2 pr-2 text-right">Unit price</th>
              <th scope="col" className="py-2 pr-2 text-right">Qty</th>
              <th scope="col" className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {order.items.map((item, index) => (
              <tr key={`${item.productId}-${item.variantId}`}>
                <td className="py-2.5 pr-2 text-muted-foreground">{index + 1}</td>
                <td className="py-2.5 pr-2">
                  <span className="font-medium">{item.name}</span>
                  <span className="block text-[11px] text-muted-foreground">{item.variantName}</span>
                </td>
                <td className="py-2.5 pr-2 text-right tabular-nums">{format(item.unitPrice)}</td>
                <td className="py-2.5 pr-2 text-right tabular-nums">{item.qty}</td>
                <td className="py-2.5 text-right font-medium tabular-nums">{format(item.unitPrice * item.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <section className="mt-6 ml-auto max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Subtotal</span><span className="tabular-nums">{format(order.subtotal)}</span></div>
          {order.savings > 0 ? <div className="flex justify-between gap-4 text-success"><span>MRP savings</span><span>−{format(order.savings)}</span></div> : null}
          {order.couponDiscount > 0 ? (
            <div className="flex justify-between gap-4 text-success"><span>Coupon {order.couponCode ? `(${order.couponCode})` : ""}</span><span>−{format(order.couponDiscount)}</span></div>
          ) : null}
          <div className="flex justify-between gap-4"><span className="text-muted-foreground">Delivery</span><span className="tabular-nums">{order.shipping === 0 ? "Free" : format(order.shipping)}</span></div>
          <div className="flex justify-between gap-4"><span className="text-muted-foreground">GST</span><span className="tabular-nums">{format(order.tax)}</span></div>
          <div className="flex justify-between gap-4 border-t border-border pt-2 text-base font-semibold"><span>Total</span><span className="tabular-nums">{format(order.total)}</span></div>
        </section>

        <footer className="mt-8 border-t border-border pt-4 text-[11px] leading-5 text-muted-foreground">
          <p>{itemQty} item{itemQty === 1 ? "" : "s"} · placed {formatDateTime(order.createdAt)} · invoice generated {formatDate(new Date().toISOString())}</p>
          <p className="mt-1">This is a demo invoice. No payment was processed and no goods will ship. Signed in as {user?.email ?? order.email}.</p>
        </footer>
      </article>
    </div>
  );
}
