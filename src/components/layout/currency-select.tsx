"use client";

import { CURRENCIES, CURRENCY_NOTE } from "@/lib/constants";
import type { CurrencyCode } from "@/data/types";
import { useUiStore } from "@/store/ui";

export function CurrencySelect({ className }: { className?: string }) {
  const currency = useUiStore((state) => state.currency);
  const setCurrency = useUiStore((state) => state.setCurrency);

  return (
    <label className={className} title={CURRENCY_NOTE}>
      <span className="sr-only">Display currency</span>
      <select
        value={currency}
        onChange={(event) => setCurrency(event.target.value as CurrencyCode)}
        className="h-9 cursor-pointer rounded-lg border border-border bg-surface px-2 text-xs font-semibold text-muted-foreground transition hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
          <option key={code} value={code}>
            {CURRENCIES[code].symbol} {code}
          </option>
        ))}
      </select>
    </label>
  );
}
