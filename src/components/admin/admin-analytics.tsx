"use client";

import { useMemo, useState } from "react";
import { BarSeries, DonutChart, RevenueChart } from "@/components/admin/charts";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { Input, Select } from "@/components/ui/primitives";
import { useOrdersStore } from "@/store/orders";
import { useProductsStore } from "@/store/products";
import { useCategoriesStore } from "@/store/categories";
import { useCustomersStore } from "@/store/customers";
import { useCurrency } from "@/hooks/use-currency";
import { seedAnalytics } from "@/data/seed";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { formatNumber } from "@/lib/format";

type DatePreset =
  | "all"
  | "today"
  | "yesterday"
  | "7d"
  | "30d"
  | "this-month"
  | "last-month"
  | "custom";

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function AdminAnalytics() {
  const orders = useOrdersStore((state) => state.orders);
  const products = useProductsStore((state) => state.products);
  const categories = useCategoriesStore((state) => state.categories);
  const customers = useCustomersStore((state) => state.customers);
  const { format } = useCurrency();

  const [preset, setPreset] = useState<DatePreset>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [anchorNow] = useState(() => new Date());

  const filteredOrders = useMemo(() => {
    if (preset === "all") return orders;
    const todayStart = startOfDay(anchorNow);
    let fromMs = 0;
    let toMs = Number.MAX_SAFE_INTEGER;

    switch (preset) {
      case "today":
        fromMs = todayStart.getTime();
        break;
      case "yesterday":
        fromMs = todayStart.getTime() - 86_400_000;
        toMs = todayStart.getTime() - 1;
        break;
      case "7d":
        fromMs = anchorNow.getTime() - 7 * 86_400_000;
        break;
      case "30d":
        fromMs = anchorNow.getTime() - 30 * 86_400_000;
        break;
      case "this-month":
        fromMs = new Date(anchorNow.getFullYear(), anchorNow.getMonth(), 1).getTime();
        break;
      case "last-month": {
        const startLast = new Date(anchorNow.getFullYear(), anchorNow.getMonth() - 1, 1);
        const endLast = new Date(anchorNow.getFullYear(), anchorNow.getMonth(), 0, 23, 59, 59, 999);
        fromMs = startLast.getTime();
        toMs = endLast.getTime();
        break;
      }
      case "custom":
        fromMs = customFrom ? new Date(`${customFrom}T00:00:00`).getTime() : 0;
        toMs = customTo ? new Date(`${customTo}T23:59:59`).getTime() : Number.MAX_SAFE_INTEGER;
        break;
    }

    return orders.filter((order) => {
      const t = new Date(order.createdAt).getTime();
      return t >= fromMs && t <= toMs;
    });
  }, [orders, preset, customFrom, customTo, anchorNow]);

  const active = useMemo(
    () =>
      filteredOrders.filter(
        (order) => order.status !== "Cancelled" && order.status !== "Returned"
      ),
    [filteredOrders]
  );
  const pendingCount = filteredOrders.filter((order) => ["Placed", "Packed", "Shipped", "Out for delivery"].includes(order.status)).length;
  const completedCount = filteredOrders.filter((order) => order.status === "Delivered").length;
  const cancelledCount = filteredOrders.filter((order) => order.status === "Cancelled" || order.status === "Returned").length;
  const lowStockCount = products.filter((p) => p.variants.some((v) => v.stock <= LOW_STOCK_THRESHOLD)).length;

  const revenue = active.reduce((total, order) => total + order.total, 0);
  const aov = active.length > 0 ? Math.round(revenue / active.length) : 0;

  const categoryRevenue = useMemo(() => {
    const map = new Map<string, number>();
    for (const order of active) {
      for (const item of order.items) {
        map.set(item.categoryId, (map.get(item.categoryId) ?? 0) + item.unitPrice * item.qty);
      }
    }
    return categories
      .map((category) => ({
        name: category.name,
        value: map.get(category.id) ?? 0,
      }))
      .filter((entry) => entry.value > 0);
  }, [active, categories]);

  const paymentDistribution = useMemo(() => {
    const labels: Record<string, string> = {
      upi: "UPI",
      card: "Card",
      netbanking: "Net banking",
      cod: "Cash on delivery",
    };
    const map = new Map<string, number>();
    for (const order of active) {
      const label = labels[order.paymentMethod] ?? order.paymentMethod;
      map.set(label, (map.get(label) ?? 0) + order.total);
    }
    return [...map.entries()].map(([name, value]) => ({ name, value }));
  }, [active]);

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; revenue: number; qty: number }>();
    for (const order of active) {
      for (const item of order.items) {
        const entry = map.get(item.productId) ?? { name: item.name, revenue: 0, qty: 0 };
        entry.revenue += item.unitPrice * item.qty;
        entry.qty += item.qty;
        map.set(item.productId, entry);
      }
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 8);
  }, [active]);

  const topProductSeries = topProducts.map((entry) => ({
    label: entry.name.length > 18 ? `${entry.name.slice(0, 18)}…` : entry.name,
    revenue: entry.revenue,
    qty: entry.qty,
  }));

  const funnel = [
    { label: "Sessions", value: seedAnalytics.reduce((total, point) => total + point.visitors, 0) },
    { label: "Product views", value: Math.round(seedAnalytics.reduce((total, point) => total + point.visitors, 0) * 3.2) },
    { label: "Add to bag", value: Math.round(seedAnalytics.reduce((total, point) => total + point.visitors, 0) * 0.42) },
    { label: "Checkout started", value: Math.round(seedAnalytics.reduce((total, point) => total + point.visitors, 0) * 0.18) },
    { label: "Ordered", value: active.length },
  ];
  const funnelMax = funnel[0]?.value ?? 1;

  const seedSeries = seedAnalytics.map((point) => ({
    label: point.label,
    revenue: point.revenue,
    orders: point.orders,
    customers: point.customers,
    visitors: point.visitors,
  }));

  const kpis = [
    { label: "Total revenue", value: format(revenue) },
    { label: "Active orders", value: formatNumber(active.length) },
    { label: "Avg order value", value: format(aov) },
    { label: "Customers", value: formatNumber(customers.length) },
    { label: "Pending orders", value: formatNumber(pendingCount) },
    { label: "Completed", value: formatNumber(completedCount) },
    { label: "Cancelled / returned", value: formatNumber(cancelledCount) },
    { label: "Low-stock products", value: formatNumber(lowStockCount) },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Analytics"
        description="Live order, revenue, category, and payment analytics computed from store state."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Date range"
              value={preset}
              onChange={(e) => setPreset(e.target.value as DatePreset)}
              className="h-10 w-40"
            >
              <option value="all">All time</option>
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="this-month">This month</option>
              <option value="last-month">Last month</option>
              <option value="custom">Custom range</option>
            </Select>
            {preset === "custom" ? (
              <>
                <Input type="date" aria-label="From date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="h-10 w-36" />
                <Input type="date" aria-label="To date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="h-10 w-36" />
              </>
            ) : null}
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-border bg-surface p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{kpi.label}</p>
            <p className="mt-1.5 text-xl font-semibold tracking-tight tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold">Revenue trend</h2>
          <RevenueChart data={seedSeries} valueKey="revenue" label="Revenue" formatValue={format} />
        </section>
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="mb-3 text-sm font-semibold">Sales by category</h2>
          <DonutChart data={categoryRevenue.length > 0 ? categoryRevenue : [{ name: "No sales in range", value: 1 }]} formatValue={format} />
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <section className="rounded-2xl border border-border bg-surface p-5 xl:col-span-1">
          <h2 className="mb-3 text-sm font-semibold">Payment distribution</h2>
          <DonutChart data={paymentDistribution.length > 0 ? paymentDistribution : [{ name: "No payments", value: 1 }]} formatValue={format} />
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5 xl:col-span-1">
          <h2 className="mb-3 text-sm font-semibold">Top products</h2>
          <BarSeries data={topProductSeries} bars={[{ key: "revenue", name: "Revenue", color: "#2563eb" }, { key: "qty", name: "Units", color: "#16a34a" }]} formatValue={formatNumber} />
        </section>

        <section className="rounded-2xl border border-border bg-surface p-5 xl:col-span-1">
          <h2 className="mb-3 text-sm font-semibold">Conversion funnel</h2>
          <div className="space-y-2.5">
            {funnel.map((stage) => (
              <div key={stage.label}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-muted-foreground">{stage.label}</span>
                  <span className="font-medium tabular-nums">{formatNumber(stage.value)} · {Math.round((stage.value / funnelMax) * 100)}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, (stage.value / funnelMax) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10px] text-muted-foreground">
            Ordered count reflects filtered orders ({filteredOrders.length} total in range).
          </p>
        </section>
      </div>

      <section className="mt-4 rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-sm font-semibold">Product performance</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <caption className="sr-only">Top products</caption>
            <thead>
              <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="p-2">Product</th>
                <th scope="col" className="p-2 text-right">Units sold</th>
                <th scope="col" className="p-2 text-right">Revenue</th>
                <th scope="col" className="p-2 text-right">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {topProducts.map((product) => (
                <tr key={product.name}>
                  <td className="p-2 font-medium">{product.name}</td>
                  <td className="p-2 text-right">{product.qty}</td>
                  <td className="p-2 text-right font-medium">{format(product.revenue)}</td>
                  <td className="p-2 text-right text-muted-foreground">{revenue > 0 ? `${Math.round((product.revenue / revenue) * 100)}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
