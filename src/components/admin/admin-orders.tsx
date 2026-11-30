"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { ArrowLeft, Ban, CheckCircle2, Download, Search, Undo2 } from "lucide-react";
import { Badge, Button, Input, Pagination, Select } from "@/components/ui/primitives";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { downloadCsv } from "@/components/admin/admin-products";
import { useOrdersStore } from "@/store/orders";
import { useActivityStore } from "@/store/inventory";
import { useCurrency } from "@/hooks/use-currency";
import { canTransition, orderStatusTone } from "@/lib/commerce/orders";
import { DELIVERY_METHODS } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/store/toasts";
import type { OrderStatus } from "@/data/types";

const ALL_STATUSES: OrderStatus[] = ["Placed", "Packed", "Shipped", "Out for delivery", "Delivered", "Cancelled", "Returned"];
const NEXT_ACTIONS: OrderStatus[] = ["Packed", "Shipped", "Out for delivery", "Delivered", "Cancelled", "Returned"];
const ORDERS_PER_PAGE = 10;

export function AdminOrders() {
  const orders = useOrdersStore((state) => state.orders);
  const updateStatus = useOrdersStore((state) => state.updateStatus);
  const logActivity = useActivityStore((state) => state.log);
  const { format } = useCurrency();

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<OrderStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (status !== "all" && order.status !== status) return false;
      if (!q) return true;
      return (
        order.number.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.email.toLowerCase().includes(q)
      );
    });
  }, [orders, query, status]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ORDERS_PER_PAGE));
  const pageSafe = Math.min(page, totalPages);
  const visible = filtered.slice((pageSafe - 1) * ORDERS_PER_PAGE, pageSafe * ORDERS_PER_PAGE);

  const order = orders.find((candidate) => candidate.id === selectedId) ?? null;

  function applyStatus(id: string, next: OrderStatus) {
    const result = updateStatus(id, next, `Moved to ${next} by admin`);
    if (result.ok) {
      toast({ title: `Order → ${next}`, variant: "success" });
      logActivity(`Set order status ${next}`);
    } else {
      toast({ title: "Transition not allowed", description: result.error, variant: "error" });
    }
  }

  function exportCsv() {
    const rows = [
      ["number", "customer", "email", "status", "paymentStatus", "totalPaise", "currency", "items", "createdAt"],
      ...filtered.map((item) => [
        item.number,
        `"${item.customerName.replace(/"/g, '""')}"`,
        item.email,
        item.status,
        item.paymentStatus ?? "paid",
        String(item.total),
        "INR",
        String(item.items.reduce((count, entry) => count + entry.qty, 0)),
        item.createdAt,
      ]),
    ];
    downloadCsv("eatwallet-orders.csv", rows);
  }

  if (order) {
    const allowed = NEXT_ACTIONS.filter((next) => canTransition(order.status, next));
    return (
      <div>
        <Button variant="ghost" size="sm" className="mb-4" onClick={() => setSelectedId(null)}>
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
                <div className="flex items-center gap-1.5">
                  <Badge variant="outline">{order.paymentStatus ?? (order.paymentMethod === "cod" ? "pending" : "paid")}</Badge>
                  <Badge variant={orderStatusTone(order.status)}>{order.status}</Badge>
                </div>
              </div>

              <div className="mt-3 grid gap-3 text-xs text-muted-foreground sm:grid-cols-2">
                <div>
                  <p className="font-semibold text-foreground">Shipping</p>
                  <p>{order.customerName} · {order.email} · {order.phone}</p>
                  <p>{order.address.line1}, {order.address.city}, {order.address.state} {order.address.pincode}</p>
                  <p>Tracking: {order.trackingId}</p>
                </div>
                <div>
                  <p className="font-semibold text-foreground">Billing</p>
                  <p>
                    {(order.billingAddress ?? order.address).line1}, {(order.billingAddress ?? order.address).city},{" "}
                    {(order.billingAddress ?? order.address).state} {(order.billingAddress ?? order.address).pincode}
                  </p>
                </div>
              </div>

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
                      onClick={() => applyStatus(order.id, next)}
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

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        description={`${orders.length} orders · filter, inspect, advance status. Cancellations and returns restock inventory.`}
        actions={
          <Button variant="secondary" onClick={exportCsv}>
            <Download className="h-4 w-4" aria-hidden /> Export CSV
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Order #, customer, email…"
            aria-label="Search orders"
            className="h-10 pl-9"
          />
        </div>
        <Select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as OrderStatus | "all");
            setPage(1);
          }}
          aria-label="Status"
          className="h-10 w-44"
        >
          <option value="all">All statuses</option>
          {ALL_STATUSES.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </Select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full min-w-[720px] text-sm">
          <caption className="sr-only">Orders</caption>
          <thead>
            <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
              <th scope="col" className="p-3">Order</th>
              <th scope="col" className="p-3">Customer</th>
              <th scope="col" className="p-3">Items</th>
              <th scope="col" className="p-3 text-right">Total</th>
              <th scope="col" className="p-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.map((item) => (
              <tr key={item.id} onClick={() => setSelectedId(item.id)} className="cursor-pointer hover:bg-surface-2/50">
                <td className="p-3">
                  <span className="font-medium">{item.number}</span>
                  <span className="block text-[10px] text-muted-foreground">{formatDateTime(item.createdAt)}</span>
                </td>
                <td className="p-3">
                  <span className="font-medium">{item.customerName}</span>
                  <span className="block text-[10px] text-muted-foreground">{item.email}</span>
                </td>
                <td className="p-3">{item.items.reduce((count, entry) => count + entry.qty, 0)}</td>
                <td className="p-3 text-right font-medium">{format(item.total)}</td>
                <td className="p-3"><Badge variant={orderStatusTone(item.status)}>{item.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <Pagination page={pageSafe} totalPages={totalPages} onChange={setPage} />
      </div>
    </div>
  );
}
