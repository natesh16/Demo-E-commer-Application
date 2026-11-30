"use client";

import { useState } from "react";
import { Moon, Sun, Trash2, RotateCcw } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Button, Label, Select, Switch } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { useUiStore } from "@/store/ui";
import { useCurrency } from "@/hooks/use-currency";
import { useOrdersStore } from "@/store/orders";
import { APP_NAME, CURRENCIES, CURRENCY_NOTE } from "@/lib/constants";
import { resetDemoData } from "@/lib/storage";
import type { CurrencyCode } from "@/data/types";

const subscribe = () => () => {};

export function AdminSettings() {
  const currency = useUiStore((state) => state.currency);
  const setCurrency = useUiStore((state) => state.setCurrency);
  const autoAdvance = useUiStore((state) => state.autoAdvanceOrders);
  const setAutoAdvance = useUiStore((state) => state.setAutoAdvance);
  const { format } = useCurrency();
  const advanceOrder = useOrdersStore((state) => state.advanceOrder);

  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const isDark = mounted && resolvedTheme === "dark";

  const [resetOpen, setResetOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Settings" description="Store information, currency, appearance and local data. Everything persists in this browser." />

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-4 text-sm font-semibold">Store information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Store name</Label>
            <div className="flex h-11 items-center rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-muted-foreground">{APP_NAME}</div>
          </div>
          <div>
            <Label>Support email</Label>
            <div className="flex h-11 items-center rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-muted-foreground">support@shopverse.dev</div>
          </div>
          <div>
            <Label>Address</Label>
            <div className="flex h-11 items-center rounded-xl border border-border bg-surface-2 px-3.5 text-sm text-muted-foreground">Shopverse Indiranagar, Bengaluru 560038</div>
          </div>
          <div>
            <Label>GSTIN (demo)</Label>
            <div className="flex h-11 items-center rounded-xl border border-border bg-surface-2 px-3.5 font-mono text-sm text-muted-foreground">29AAAAA0000A1Z5</div>
          </div>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">Demo store — no real payments, no shipments.</p>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-4 text-sm font-semibold">Currency</h2>
        <div className="max-w-xs">
          <Label htmlFor="admin-currency">Display currency</Label>
          <Select id="admin-currency" value={currency} onChange={(event) => setCurrency(event.target.value as CurrencyCode)}>
            {Object.values(CURRENCIES).map((option) => (
              <option key={option.code} value={option.code}>{option.symbol} {option.code} — {option.label}</option>
            ))}
          </Select>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          {CURRENCY_NOTE} Sample: {format(99900)}. Prices are stored in integer paise; conversion happens only for display.
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-4 text-sm font-semibold">Appearance</h2>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Theme</p>
            <p className="text-xs text-muted-foreground">Follows your system setting by default.</p>
          </div>
          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
            className="flex items-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-medium hover:bg-surface-2"
          >
            {mounted ? (isDark ? <><Sun className="h-4 w-4" aria-hidden /> Light</> : <><Moon className="h-4 w-4" aria-hidden /> Dark</>) : "Toggle"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-4 text-sm font-semibold">Order simulation</h2>
        <Switch
          checked={autoAdvance}
          onChange={setAutoAdvance}
          label="Auto-advance orders"
          description="Demo orders progress one status every 90 seconds while the storefront is open."
        />
        <p className="mt-3 text-[11px] text-muted-foreground">
          Trigger a manual step:{" "}
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const first = useOrdersStore.getState().orders.find((order) => ["Placed", "Packed", "Shipped", "Out for delivery"].includes(order.status));
              if (first) advanceOrder(first.id);
            }}
          >
            Advance next order
          </Button>
        </p>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-2 text-sm font-semibold">Local data</h2>
        <p className="mb-4 text-xs text-muted-foreground">
          Everything is stored under <code>shopverse:v1:*</code> keys in this browser. No backend.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setResetOpen(true)}>
            <RotateCcw className="h-4 w-4" aria-hidden /> Reset demo data
          </Button>
          <Button variant="danger" onClick={() => setClearOpen(true)}>
            <Trash2 className="h-4 w-4" aria-hidden /> Clear local data
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={() => resetDemoData()}
        title="Reset demo data?"
        description="Every change (products, orders, coupons, cart, accounts) is wiped and restored to the original seed, then the page reloads."
        confirmLabel="Reset everything"
      />

      <ConfirmDialog
        open={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={() => resetDemoData()}
        title="Clear local data?"
        description="Removes all Shopverse keys from localStorage and sessionStorage, then reloads. Identical to resetting the demo."
        confirmLabel="Clear & reload"
      />
    </div>
  );
}
