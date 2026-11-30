"use client";

import { useUiStore } from "@/store/ui";
import { formatCompactMoney, formatMoney } from "@/lib/format";
import type { CurrencyCode } from "@/data/types";

export function useCurrency() {
  const currency = useUiStore((state) => state.currency);
  return {
    currency,
    format: (paise: number) => formatMoney(paise, currency),
    compact: (paise: number) => formatCompactMoney(paise, currency),
  };
}

export type { CurrencyCode };
