"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { useHydrated } from "@/store/hydration";
import { useUiStore } from "@/store/ui";
import { cn } from "@/lib/utils";

interface TourStep {
  title: string;
  description: string;
  target?: string;
  hint?: string;
}

const STEPS: TourStep[] = [
  {
    title: "Welcome to EatWallet",
    description:
      "A complete storefront that runs entirely in your browser. The cart, orders, admin edits and theme all survive a reload. This 30-second tour shows where things live.",
  },
  {
    title: "Search anything, instantly",
    description:
      "Press Ctrl/Cmd+K or use the search field to jump to any product, category or page. Results are keyboard navigable and include recent searches.",
    target: '[data-tour="search"]',
    hint: "The command palette also works from any page.",
  },
  {
    title: "A bag that remembers",
    description:
      "Add to bag opens a mini-cart without leaving the page. Quantities respect live stock, and the free-delivery bar updates as you shop.",
    target: '[data-tour="cart"]',
    hint: "Your bag is saved locally, not on a server.",
  },
  {
    title: "Depth on every product",
    description:
      "Product pages include variant stock, a pincode checker, reviews you can add to, compare, recently viewed and frequently-bought-together bundles.",
    target: '[data-tour="product-card"]',
    hint: "Hover a card for a quick view.",
  },
  {
    title: "Then try the admin",
    description:
      "Sign in with the demo admin button on the login page, or open /admin directly. Manage products, orders, coupons, inventory and analytics — every change is saved in this browser.",
    hint: "Footer → Reset demo data restores the seed at any time.",
  },
];

export function DemoTour() {
  const hydrated = useHydrated();
  const tourDone = useUiStore((state) => state.tourDone);
  const completeTour = useUiStore((state) => state.completeTour);
  const [active, setActive] = useState(false);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!hydrated || tourDone) return;
    const timer = window.setTimeout(() => setActive(true), 1400);
    return () => window.clearTimeout(timer);
  }, [hydrated, tourDone]);

  useEffect(() => {
    if (!active) return;
    const step = STEPS[index];
    const target = step?.target ? document.querySelector(step.target) : null;
    target?.scrollIntoView({ behavior: "smooth", block: "center" });

    const measure = () => {
      const node = step?.target ? document.querySelector(step.target) : null;
      setRect(node ? node.getBoundingClientRect() : null);
    };
    const timer = window.setTimeout(measure, 380);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure);
    };
  }, [active, index]);

  if (!active) return null;

  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;

  function finish() {
    completeTour();
    setActive(false);
    setIndex(0);
  }

  return (
    <div className="fixed inset-0 z-[95]">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px]" onClick={finish} aria-hidden />
      {rect ? (
        <div
          className="pointer-events-none absolute rounded-2xl border-2 border-primary shadow-[0_0_0_4px_rgba(99,102,241,0.25)] transition-all"
          style={{
            top: Math.max(8, rect.top - 6),
            left: Math.max(8, rect.left - 6),
            width: Math.min(window.innerWidth - 16, rect.width + 12),
            height: rect.height + 12,
          }}
        />
      ) : null}

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Guided demo tour"
        className="absolute bottom-5 left-1/2 w-[min(94vw,440px)] -translate-x-1/2 rounded-2xl border border-border bg-surface p-5 shadow-lift sm:bottom-8"
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> Demo tour · {index + 1}/{STEPS.length}
          </span>
          <button
            type="button"
            onClick={finish}
            aria-label="Skip tour"
            className="rounded-lg p-1 text-muted-foreground transition hover:bg-surface-2 hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <h3 className="text-lg font-semibold">{step.title}</h3>
        <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{step.description}</p>
        {step.hint ? (
          <p className="mt-2 rounded-lg bg-primary/8 px-2.5 py-1.5 text-[11px] text-primary">{step.hint}</p>
        ) : null}

        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-1" aria-hidden>
            {STEPS.map((_, dot) => (
              <span
                key={dot}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  dot === index ? "w-5 bg-primary" : "w-1.5 bg-muted"
                )}
              />
            ))}
          </div>
          <div className="flex gap-2">
            {index > 0 ? (
              <Button variant="ghost" size="sm" onClick={() => setIndex((current) => current - 1)}>
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back
              </Button>
            ) : null}
            <Button size="sm" onClick={() => (isLast ? finish() : setIndex((current) => current + 1))}>
              {isLast ? "Finish" : "Next"}
              {!isLast ? <ArrowRight className="h-3.5 w-3.5" aria-hidden /> : null}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
