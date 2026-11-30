"use client";

import { useMemo, useState } from "react";
import { Download, Minus, Package, Plus, Search } from "lucide-react";
import { Badge, Button, EmptyState, Input, Select } from "@/components/ui/primitives";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { downloadCsv } from "@/components/admin/admin-products";
import { useInventoryStore } from "@/store/inventory";
import { useProductsStore } from "@/store/products";
import { useCategoriesStore } from "@/store/categories";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import { toast } from "@/store/toasts";

export function AdminInventory() {
  const products = useProductsStore((state) => state.products);
  const categories = useCategoriesStore((state) => state.categories);
  const thresholds = useInventoryStore((state) => state.thresholds);
  const logs = useInventoryStore((state) => state.logs);
  const setThreshold = useInventoryStore((state) => state.setThreshold);
  const adjust = useInventoryStore((state) => state.adjust);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [onlyLow, setOnlyLow] = useState(false);
  const [adjusting, setAdjusting] = useState<{ key: string; productId: string; variantId: string; delta: string; reason: string } | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((product) => category === "all" || product.categoryId === category)
      .filter((product) => !q || product.name.toLowerCase().includes(q))
      .flatMap((product) =>
        product.variants.map((variant) => {
          const key = `${product.id}:${variant.id}`;
          return { product, variant, key, threshold: thresholds[key] ?? LOW_STOCK_THRESHOLD };
        })
      )
      .filter((row) => !onlyLow || row.variant.stock <= row.threshold);
  }, [products, category, query, onlyLow, thresholds]);

  const lowCount = products.flatMap((product) => product.variants).filter((variant) => variant.stock <= LOW_STOCK_THRESHOLD).length;
  const outOfStock = products.flatMap((product) => product.variants).filter((variant) => variant.stock === 0).length;
  const totalUnits = products.reduce((total, product) => total + product.stock, 0);

  function exportCsv() {
    const data = [
      ["product", "variant", "sku", "stock", "threshold", "category"],
      ...rows.map((row) => [
        `"${row.product.name.replace(/"/g, '""')}"`,
        row.variant.name,
        row.variant.sku,
        String(row.variant.stock),
        String(row.threshold),
        row.product.categoryId,
      ]),
    ];
    downloadCsv("eatwallet-inventory.csv", data);
  }

  function exportLogs() {
    const data = [
      ["at", "product", "variant", "delta", "reason", "by"],
      ...logs.map((log) => [log.at, `"${log.productName.replace(/"/g, '""')}"`, log.variantName, String(log.delta), `"${log.reason.replace(/"/g, '""')}"`, log.by]),
    ];
    downloadCsv("eatwallet-inventory-log.csv", data);
  }

  return (
    <div>
      <AdminPageHeader
        title="Inventory"
        description="Every variant, its stock, and its reorder threshold. Adjustments are logged."
        actions={
          <>
            <Button variant="secondary" onClick={exportCsv}><Download className="h-4 w-4" aria-hidden /> Export stock</Button>
            <Button variant="secondary" onClick={exportLogs}><Download className="h-4 w-4" aria-hidden /> Export log</Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-surface p-3.5"><p className="text-lg font-semibold">{totalUnits}</p><p className="text-[11px] text-muted-foreground">Total units</p></div>
        <div className="rounded-2xl border border-border bg-surface p-3.5"><p className="text-lg font-semibold text-warning">{lowCount}</p><p className="text-[11px] text-muted-foreground">Low stock</p></div>
        <div className="rounded-2xl border border-border bg-surface p-3.5"><p className="text-lg font-semibold text-danger">{outOfStock}</p><p className="text-[11px] text-muted-foreground">Out of stock</p></div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search product…" aria-label="Search inventory" className="h-10 pl-9" />
        </div>
        <Select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Category" className="h-10 w-44">
          <option value="all">All categories</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </Select>
        <label className="flex h-10 items-center gap-2 rounded-xl border border-border px-3 text-xs">
          <input type="checkbox" checked={onlyLow} onChange={(event) => setOnlyLow(event.target.checked)} className="h-4 w-4 rounded accent-[var(--primary)]" />
          Low stock only
        </label>
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={Package} title="No inventory rows" description="Try clearing filters." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[760px] text-sm">
            <caption className="sr-only">Inventory</caption>
            <thead>
              <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="p-3">Product</th>
                <th scope="col" className="p-3">Variant</th>
                <th scope="col" className="p-3">SKU</th>
                <th scope="col" className="p-3 text-right">Stock</th>
                <th scope="col" className="p-3 text-right">Threshold</th>
                <th scope="col" className="p-3 text-right">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => {
                const low = row.variant.stock <= row.threshold;
                return (
                  <tr key={row.key} className="hover:bg-surface-2/50">
                    <td className="p-3"><span className="font-medium">{row.product.name}</span><span className="block text-[10px] text-muted-foreground">{row.product.categoryId}</span></td>
                    <td className="p-3 text-muted-foreground">{row.variant.name}</td>
                    <td className="p-3 font-mono text-[11px] text-muted-foreground">{row.variant.sku}</td>
                    <td className="p-3 text-right">
                      <span className={row.variant.stock === 0 ? "font-semibold text-danger" : low ? "font-semibold text-warning" : "font-medium"}>{row.variant.stock}</span>
                      {low ? <Badge variant={row.variant.stock === 0 ? "danger" : "warning"} className="ml-1.5">Low</Badge> : null}
                    </td>
                    <td className="p-3 text-right">
                      <Input
                        type="number"
                        min={0}
                        value={row.threshold}
                        aria-label={`Reorder threshold for ${row.product.name} ${row.variant.name}`}
                        onChange={(event) => setThreshold(row.key, Math.max(0, Math.round(Number(event.target.value))))}
                        className="ml-auto h-8 w-20 text-right text-xs"
                      />
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon-sm" variant="secondary" aria-label={`Remove one ${row.variant.name}`} onClick={() => quickAdjust(row.product.id, row.variant.id, -1)} disabled={row.variant.stock <= 0}>
                          <Minus className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                        <Button size="icon-sm" variant="secondary" aria-label={`Add one ${row.variant.name}`} onClick={() => quickAdjust(row.product.id, row.variant.id, 1)}>
                          <Plus className="h-3.5 w-3.5" aria-hidden />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setAdjusting({ key: row.key, productId: row.product.id, variantId: row.variant.id, delta: "", reason: "" })}>
                          Adjust…
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {adjusting ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm" onClick={() => setAdjusting(null)} aria-hidden />
          <div role="dialog" aria-modal="true" aria-label="Adjust stock" className="relative w-full max-w-sm space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-lift">
            <h2 className="text-base font-semibold">Adjust stock</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="adjust-delta" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Change (±)</label>
                <Input id="adjust-delta" type="number" value={adjusting.delta} onChange={(event) => setAdjusting({ ...adjusting, delta: event.target.value })} placeholder="e.g. +10 or -3" />
              </div>
              <div>
                <label htmlFor="adjust-reason" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Reason</label>
                <Input id="adjust-reason" value={adjusting.reason} onChange={(event) => setAdjusting({ ...adjusting, reason: event.target.value })} placeholder="Restock, damage…" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setAdjusting(null)}>Cancel</Button>
              <Button
                onClick={() => {
                  const delta = Math.round(Number(adjusting.delta));
                  if (!Number.isInteger(delta) || delta === 0) { toast({ title: "Enter a non-zero whole number", variant: "error" }); return; }
                  if (adjusting.reason.trim().length < 3) { toast({ title: "Add a reason", variant: "error" }); return; }
                  const result = adjust(adjusting.productId, adjusting.variantId, delta, adjusting.reason.trim());
                  if (result.ok) { toast({ title: "Stock adjusted", variant: "success" }); setAdjusting(null); }
                  else toast({ title: "Could not adjust", description: result.error, variant: "error" });
                }}
              >
                Apply
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <section className="mt-8 rounded-2xl border border-border bg-surface p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Recent adjustments</h2>
          <span className="text-[11px] text-muted-foreground">{logs.length} entries</span>
        </div>
        {logs.length === 0 ? (
          <p className="text-xs text-muted-foreground">No adjustments yet.</p>
        ) : (
          <ul className="space-y-2 text-xs">
            {logs.slice(0, 10).map((log) => (
              <li key={log.id} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate">
                  <span className={log.delta > 0 ? "font-semibold text-success" : "font-semibold text-danger"}>{log.delta > 0 ? `+${log.delta}` : log.delta}</span>{" "}
                  {log.productName} · {log.variantName} <span className="text-muted-foreground">— {log.reason}</span>
                </span>
                <span className="shrink-0 text-muted-foreground">{formatDateTime(log.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );

  function quickAdjust(productId: string, variantId: string, delta: number) {
    const result = adjust(productId, variantId, delta, delta > 0 ? "Quick restock" : "Quick removal");
    if (result.ok) toast({ title: `Stock ${delta > 0 ? "+" : ""}${delta}` });
    else toast({ title: "Could not adjust", description: result.error, variant: "error" });
  }
}
