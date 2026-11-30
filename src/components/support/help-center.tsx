"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgePercent,
  Check,
  Copy,
  CreditCard,
  Headset,
  HelpCircle,
  LifeBuoy,
  MessageCircle,
  PackageSearch,
  RotateCcw,
  Search,
  Truck,
} from "lucide-react";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  Input,
  SectionHeading,
} from "@/components/ui/primitives";
import { useUiStore } from "@/store/ui";
import { SUPPORT_FAQ } from "@/lib/constants";
import { toast } from "@/store/toasts";

const QUICK_ACTIONS = [
  {
    title: "Track an order",
    description: "See the live status timeline without signing in.",
    href: "/track",
    icon: PackageSearch,
  },
  {
    title: "Returns & refunds",
    description: "Start a return from a delivered order.",
    href: "/account/orders",
    icon: RotateCcw,
  },
  {
    title: "Coupons & offers",
    description: "Browse demo codes and their rules.",
    href: "/coupons",
    icon: BadgePercent,
  },
  {
    title: "My account",
    description: "Addresses, profile and order history.",
    href: "/account",
    icon: HelpCircle,
  },
];

const POLICIES = [
  {
    icon: Truck,
    title: "Delivery",
    points: [
      "Standard delivery: 4–6 business days, free over ₹499.",
      "Express delivery: 1–2 business days for ₹99.",
      "Store pickup: ready in about 4 hours.",
    ],
  },
  {
    icon: RotateCcw,
    title: "Returns",
    points: [
      "Request a return within 7 days of delivery.",
      "Items must be unused and in original packaging.",
      "Refunds are simulated to the original method in 3–5 days.",
    ],
  },
  {
    icon: CreditCard,
    title: "Payments",
    points: [
      "UPI, card, netbanking and cash on delivery are simulated.",
      "No card details ever leave this browser.",
      "Only the card brand and last four digits are stored.",
    ],
  },
];

export function HelpCenter() {
  const [query, setQuery] = useState("");
  const setChatOpen = useUiStore((state) => state.setChatOpen);
  const normalised = query.trim().toLowerCase();

  const faqs = useMemo(() => {
    if (!normalised) return SUPPORT_FAQ;
    return SUPPORT_FAQ.filter((faq) => {
      const haystack = [faq.question, faq.answer, ...faq.keywords].join(" ").toLowerCase();
      return haystack.includes(normalised);
    });
  }, [normalised]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText("support@shopverse.dev");
      toast({ title: "Email copied", description: "support@shopverse.dev", variant: "success" });
    } catch {
      toast({ title: "Copy failed", description: "Select the address and copy it manually.", variant: "error" });
    }
  }

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Help center" }]} />

      <section className="mesh-bg rounded-3xl border border-border px-5 py-10 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface shadow-soft">
            <LifeBuoy className="h-6 w-6 text-primary" aria-hidden />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">How can we help?</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Search delivery, returns, coupons and account answers — or jump straight to your order.
          </p>
          <div className="relative mx-auto mt-5 max-w-lg">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Try “refund”, “delivery”, “coupon”…"
              aria-label="Search help topics"
              className="h-12 pl-10 text-sm"
              autoComplete="off"
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground" aria-live="polite">
            {normalised
              ? `${faqs.length} ${faqs.length === 1 ? "answer" : "answers"} for “${query.trim()}”`
              : `${SUPPORT_FAQ.length} answers, all stored locally`}
          </p>
        </div>
      </section>

      <section className="mt-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group rounded-2xl border border-border bg-surface p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-soft"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <p className="mt-3 text-sm font-semibold">{action.title}</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">{action.description}</p>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                  Open <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section>
          <SectionHeading
            eyebrow="FAQ"
            title={normalised ? "Matching answers" : "Popular questions"}
            description="Short, honest answers about how this frontend-only demo behaves."
          />
          {faqs.length > 0 ? (
            <div className="space-y-2.5">
              {faqs.map((faq) => (
                <details key={faq.id} className="group rounded-2xl border border-border bg-surface px-4 py-3 open:shadow-soft">
                  <summary className="flex cursor-pointer list-none items-center gap-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <HelpCircle className="h-3.5 w-3.5" aria-hidden />
                    </span>
                    <span className="flex-1">{faq.question}</span>
                    <span className="text-muted-foreground transition group-open:rotate-45" aria-hidden>
                      +
                    </span>
                  </summary>
                  <p className="mt-2 pl-10 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
                </details>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={MessageCircle}
              title="No answers matched"
              description="Try a broader word, browse every question, or ask the demo assistant."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button variant="secondary" onClick={() => setQuery("")}>
                    Clear search
                  </Button>
                  <Button variant="outline" onClick={() => setChatOpen(true)}>
                    Open chat
                  </Button>
                </div>
              }
            />
          )}

          <div className="mt-10">
            <SectionHeading eyebrow="Policies" title="The short version" description="Demo rules, applied consistently at checkout and in your account." />
            <div className="grid gap-3 sm:grid-cols-3">
              {POLICIES.map((policy) => {
                const Icon = policy.icon;
                return (
                  <Card key={policy.title} className="p-4">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-2 text-primary">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <h3 className="mt-2.5 text-sm font-semibold">{policy.title}</h3>
                    <ul className="mt-2 space-y-1.5">
                      {policy.points.map((point) => (
                        <li key={point} className="flex gap-1.5 text-[11px] leading-5 text-muted-foreground">
                          <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" aria-hidden />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Headset className="h-4 w-4 text-primary" aria-hidden />
              Still stuck?
            </h2>
            <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
              The assistant can look up an order number and answer the same FAQ instantly.
            </p>
            <Button className="mt-3 w-full" onClick={() => setChatOpen(true)}>
              <MessageCircle className="h-4 w-4" aria-hidden />
              Start chat
            </Button>
            <Button variant="outline" className="mt-2 w-full" onClick={copyEmail}>
              <Copy className="h-4 w-4" aria-hidden />
              Copy support email
            </Button>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">support@shopverse.dev</p>
          </Card>

          <Card className="p-5">
            <Badge variant="outline">Demo note</Badge>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              This shop is 100% frontend-only. Chat, email and refunds are scripted in your browser and
              nothing is sent anywhere.
            </p>
            <Link href="/about-project" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
              How this demo works <ArrowRight className="h-3 w-3" aria-hidden />
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
