"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, DollarSign, Package, Users } from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { BarSeries, DonutChart, RevenueChart } from "@/components/admin/charts";
import { useOrdersStore } from "@/store/orders";
import { useProductsStore } from "@/store/products";
import { useCustomersStore } from "@/store/customers";
import { useActivityStore } from "@/store/inventory";
import { useCategoriesStore } from "@/store/categories";
import { useCurrency } from "@/hooks/use-currency";
import { seedAnalytics } from "@/data/seed";
import { orderStatusTone } from "@/lib/commerce/orders";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { Order } from "@/data/types";

function monthLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
}

export function AdminOverview() {
  const orders = useOrdersStore((state) => state.orders);
  const products = useProductsStore((state) => state.products);
  const customers = useCustomersStore((state) => state.customers);
  const categories = useCategoriesStore((state) => state.categories);
  const activity = useActivityStore((state) => state.entries);
  const { format, compact } = useCurrency();

  const totalRevenue = orders
    .filter((order) => order.status !== "Cancelled" && order.status !== "Returned")
    .reduce((total, order) => total + order.total, 0);
  const orderCount = orders.length;
  const activeCustomers = new Set(orders.map((order) => order.email)).size;
  const lowStock = products.filter(
    (product) => product.variants.some((variant) => variant.stock <= LOW_STOCK_THRESHOLD)
  ).length;

  // Revenue per month from actual orders, falling back to seed analytics shape.
  const monthly = new Map<string, { label: string; revenue: number; orders: number }>();
  for (const order of orders) {
    if (order.status === "Cancelled" || order.status === "Returned") continue;
    const label = monthLabel(order.createdAt);
    const entry = monthly.get(label) ?? { label, revenue: 0, orders: 0 };
    entry.revenue += order.total;
    entry.orders += 1;
    monthly.set(label, entry);
  }
  const revenueSeries = monthly.size > 1
    ? [...monthly.values()].slice(-12)
    : seedAnalytics.map((point) => ({ label: point.label, revenue: point.revenue, orders: point.orders }));

  const categoryBreakdown = categories.map((category) => ({
    name: category.name,
    value: products.filter((product) => product.categoryId === category.id).reduce((total, product) => total + product.stock, 0),
  }));

  const recentOrders = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 6);

  const kpis = [
    { label: "Total revenue", value: compact(totalRevenue), hint: `${format(totalRevenue)} incl. tax`, icon: DollarSign },
    { label: "Orders", value: formatNumber(orderCount), hint: `${activeCustomers} unique buyers`, icon: ClipboardList },
    { label: "Customers", value: formatNumber(customers.length), hint: `${customers.length + 2} incl. demo`, icon: Users },
    { label: "Low stock", value: formatNumber(lowStock), hint: `≤ ${LOW_STOCK_THRESHOLD} per variant`, icon: Package },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Overview"
        description="A live snapshot of your storefront activity. Everything here is computed in your browser."
        actions={
          <Link href="/admin/orders">
            <Button variant="secondary">View orders <ArrowRight className="h-4 w-4" aria-hidden /></Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{kpi.label}</span>
              <kpi.icon className="h-4 w-4 text-primary" aria-hidden />
            </div>
            <p className="mt-2 text-xl font-semibold tracking-tight">{kpi.value}</p>
            <p className="mt-0.5 text-[10px] text-muted-foreground">{kpi.hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Revenue</h2>
            <span className="text-[11px] text-muted-foreground">Last 12 months</span>
          </div>
          <RevenueChart data={revenueSeries} valueKey="revenue" label="Revenue" formatValue={format} />
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold">Stock by category</h2>
          <DonutChart data={categoryBreakdown} formatValue={(value) => `${value} units`} />
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold">Orders &amp; revenue</h2>
          <BarSeries
            data={revenueSeries.map((point) => ({ label: point.label, orders: point.orders }))}
            bars={[{ key: "orders", name: "Orders", color: "#2563eb" }]}
            formatValue={formatNumber}
          />
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent orders</h2>
            <Link href="/admin/orders" className="text-xs font-semibold text-primary hover:underline">All orders</Link>
          </div>
          <ul className="divide-y divide-border text-sm">
            {recentOrders.map((order: Order) => (
              <li key={order.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-0">
                <div className="min-w-0">
                  <Link href={`/admin/orders/${order.id}`} className="font-medium hover:text-primary">{order.number}</Link>
                  <p className="truncate text-[11px] text-muted-foreground">{order.customerName} · {formatDateTime(order.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={orderStatusTone(order.status)}>{order.status}</Badge>
                  <span className="text-xs font-semibold">{format(order.total)}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Activity</h2>
            <span className="text-[11px] text-muted-foreground">Latest admin actions</span>
          </div>
          <ul className="space-y-2.5 text-xs">
            {activity.slice(0, 8).map((entry) => (
              <li key={entry.id} className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="font-medium">{entry.actor}</span>
                  <span className="text-muted-foreground"> {entry.action}</span>
                </span>
                <span className="shrink-0 text-muted-foreground">{formatDateTime(entry.at)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Low stock</h2>
            <Link href="/admin/inventory" className="text-xs font-semibold text-primary hover:underline">Manage</Link>
          </div>
          <ul className="space-y-2 text-xs">
            {products
              .flatMap((product) =>
                product.variants
                  .filter((variant) => variant.stock <= LOW_STOCK_THRESHOLD)
                  .map((variant) => ({ product, variant }))
              )
              .slice(0, 6)
              .map(({ product, variant }) => (
                <li key={`${product.id}-${variant.id}`} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate">{product.name} · {variant.name}</span>
                  <Badge variant={variant.stock === 0 ? "danger" : "warning"}>{variant.stock} left</Badge>
                </li>
              ))}
            {!products.some((product) => product.variants.some((variant) => variant.stock <= LOW_STOCK_THRESHOLD)) ? (
              <li className="text-muted-foreground">All variants are comfortably stocked.</li>
            ) : null}
          </ul>
        </section>
      </div>
    </div>
  );
}
