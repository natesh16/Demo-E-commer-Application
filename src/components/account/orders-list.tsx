"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Download, Package, Search } from "lucide-react";
import { Badge, Button, EmptyState, Input } from "@/components/ui/primitives";
import { useOrdersStore } from "@/store/orders";
import { useAuthStore } from "@/store/user";
import { useCurrency } from "@/hooks/use-currency";
import { orderStatusTone } from "@/lib/commerce/orders";
import { formatDate } from "@/lib/format";
import type { OrderStatus } from "@/data/types";

const STATUSES: OrderStatus[] = ["Placed", "Packed", "Shipped", "Out for delivery", "Delivered", "Cancelled", "Returned"];

export function OrdersListView() {
  const user = useAuthStore((state) => state.user);
  const orders = useOrdersStore((state) => state.orders);
  const { format } = useCurrency();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<OrderStatus | "all">("all");

  const myOrders = orders
    .filter((order) => order.userId === user?.id || order.email.toLowerCase() === user?.email.toLowerCase())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const filtered = myOrders.filter((order) => {
    const matchStatus = status === "all" || order.status === status;
    const haystack = `${order.number} ${order.items.map((item) => item.name).join(" ")}`.toLowerCase();
    return matchStatus && haystack.includes(query.trim().toLowerCase());
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Orders</p>
        <h1 className="text-2xl font-semibold tracking-tight">Order history</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {myOrders.length} order{myOrders.length === 1 ? "" : "s"} · tracking, invoices and returns.
        </p>
      </div>

      {myOrders.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search order number or item…"
              aria-label="Search orders"
              className="h-10 pl-9"
            />
          </div>
          <div className="hide-scrollbar flex gap-1.5 overflow-x-auto">
            {(["all", ...STATUSES] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setStatus(option)}
                aria-pressed={status === option}
                className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                  status === option
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                {option === "all" ? "All" : option}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title={myOrders.length === 0 ? "No orders yet" : "No matching orders"}
          description={
            myOrders.length === 0
              ? "Place your first demo order and it will appear here with a live timeline."
              : "Try a different search or status filter."
          }
          action={
            myOrders.length === 0 ? (
              <Link href="/products">
                <Button>Start shopping</Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((order) => (
            <li key={order.id} className="rounded-2xl border border-border bg-surface p-4 transition hover:border-primary/40">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Link href={`/account/orders/${order.id}`} className="text-sm font-semibold hover:text-primary">
                      {order.number}
                    </Link>
                    <Badge variant={orderStatusTone(order.status)}>{order.status}</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {formatDate(order.createdAt)} · {order.items.reduce((count, item) => count + item.qty, 0)} item
                    {order.items.reduce((count, item) => count + item.qty, 0) === 1 ? "" : "s"} · {order.paymentLabel}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">{format(order.total)}</span>
                  <Link href={`/account/orders/${order.id}`}>
                    <Button size="sm" variant="secondary">
                      Details <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </Button>
                  </Link>
                  <Link href={`/account/orders/${order.id}/invoice`}>
                    <Button size="sm" variant="ghost" aria-label={`Invoice for ${order.number}`}>
                      <Download className="h-3.5 w-3.5" aria-hidden />
                    </Button>
                  </Link>
                </div>
              </div>

              <ul className="mt-3 flex gap-2 border-t border-border pt-3">
                {order.items.slice(0, 4).map((item) => (
                  <li key={`${item.productId}-${item.variantId}`} className="relative h-12 w-10 overflow-hidden rounded-md border border-border bg-surface-2">
                    <Image src={item.image} alt={item.name} fill sizes="40px" className="object-cover" />
                  </li>
                ))}
                {order.items.length > 4 ? (
                  <span className="self-center text-[10px] text-muted-foreground">+{order.items.length - 4} more</span>
                ) : null}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
