"use client";

import Link from "next/link";
import { Check, Copy, Database, Layers, Package, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { Badge, Button, SectionHeading } from "@/components/ui/primitives";
import { Logo } from "@/components/layout/logo";
import { APP_NAME, ABOUT_FEATURES, DEMO_USERS } from "@/lib/constants";
import { toast } from "@/store/toasts";

const STACK = [
  { name: "Next.js 16", detail: "App Router, React Server Components", icon: Layers },
  { name: "TypeScript", detail: "strict mode, no any", icon: ShieldCheck },
  { name: "Tailwind CSS 4", detail: "design tokens, dark mode", icon: Sparkles },
  { name: "Zustand", detail: "persisted, hydration-safe stores", icon: Database },
  { name: "React Hook Form + Zod", detail: "every form validated", icon: Check },
  { name: "Recharts", detail: "admin analytics", icon: Zap },
  { name: "Framer Motion", detail: "reduced-motion aware", icon: Sparkles },
  { name: "next-themes", detail: "light / dark / system", icon: Sparkles },
];

const SEED_COUNTS = [
  { label: "Products", value: "60", note: "8 categories · 12 brands · generated SVG art" },
  { label: "Customers", value: "24", note: "+ demo & admin users" },
  { label: "Orders", value: "30", note: "every status represented" },
  { label: "Coupons", value: "10", note: "percent · flat · free shipping" },
  { label: "Reviews", value: "200+", note: "verified + community" },
  { label: "Images", value: "204", note: "local SVG, no remote media" },
];

const ARCHITECTURE = `src/
  app/                 App Router routes (shop · account · admin)
  components/          layout · product · cart · checkout · account · admin · ui
  store/               Zustand persisted stores (shopverse:v1:*)
  lib/
    commerce/          pricing · orders · cart · inventory
    schemas.ts         Zod contracts
    format.ts          Intl money/dates (integer paise)
  data/
    catalog.json       60 products · 8 categories · 12 brands
    seed/              deterministic seed (seeded PRNG, fixed date)
public/
  products/            generated local SVG art
  sw.js                offline app-shell service worker`;

export function AboutProject() {
  return (
    <div className="container-page py-8">
      <section className="mesh-bg -mx-4 rounded-3xl border border-border px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface shadow-soft">
            <Logo className="h-8 w-8" />
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">About this project</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
            {APP_NAME} is a premium, <strong className="text-foreground">100% frontend-only</strong> e-commerce
            demo. No backend, no database, no network calls, no real payments. Every byte of state lives in your
            browser under <code className="rounded bg-surface-2 px-1.5 py-0.5 text-xs">shopverse:v1:*</code>.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-1.5">
            <Badge variant="primary">Frontend-only</Badge>
            <Badge variant="outline">TypeScript strict</Badge>
            <Badge variant="outline">WCAG AA target</Badge>
            <Badge variant="outline">Reduced-motion aware</Badge>
            <Badge variant="outline">Integer paise</Badge>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <SectionHeading eyebrow="Scale" title="Everything is seeded locally" description="Deterministic seed data — the same catalogue on every load, regenerable at any time." />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {SEED_COUNTS.map((item) => (
            <div key={item.label} className="rounded-2xl border border-border bg-surface p-4 text-center">
              <p className="text-2xl font-semibold tracking-tight">{item.value}</p>
              <p className="mt-1 text-xs font-medium">{item.label}</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">{item.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <SectionHeading eyebrow="Technology" title="Stack" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STACK.map((item) => (
            <div key={item.name} className="rounded-2xl border border-border bg-surface p-4">
              <item.icon className="h-4.5 w-4.5 text-primary" aria-hidden />
              <p className="mt-2 text-sm font-semibold">{item.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <SectionHeading eyebrow="Highlights" title="What's inside" />
        <ul className="grid gap-2 sm:grid-cols-2">
          {ABOUT_FEATURES.map((feature) => (
            <li key={feature} className="flex items-start gap-2 rounded-xl border border-border bg-surface p-3 text-sm text-muted-foreground">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
              {feature}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold">Try the demo</h2>
          <p className="mt-1.5 text-xs text-muted-foreground">One click from the login page, or type the credentials yourself.</p>
          <div className="mt-4 space-y-2 text-xs">
            <CredentialRow label="Customer" email={DEMO_USERS.customer.email} password={DEMO_USERS.customer.password} />
            <CredentialRow label="Admin" email={DEMO_USERS.admin.email} password={DEMO_USERS.admin.password} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/login"><Button size="sm">Sign in</Button></Link>
            <Link href="/admin"><Button size="sm" variant="secondary">Admin console</Button></Link>
            <Link href="/products"><Button size="sm" variant="ghost"><Package className="h-4 w-4" aria-hidden /> Browse</Button></Link>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold">Suggested tour</h2>
          <ol className="mt-3 space-y-2 text-xs text-muted-foreground">
            <li><span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">1</span>Browse <Link href="/products" className="font-medium text-primary hover:underline">products</Link>, filter, sort, quick-view</li>
            <li><span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">2</span>Add to bag, apply <code className="rounded bg-surface-2 px-1">WELCOME10</code>, checkout</li>
            <li><span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">3</span>Watch the order timeline advance · print the invoice</li>
            <li><span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">4</span>Sign in as admin · CRUD products, coupons, orders, inventory</li>
            <li><span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">5</span>Reset everything from Admin → Settings or the footer</li>
          </ol>
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-border bg-surface p-5">
        <h2 className="mb-3 text-sm font-semibold">Architecture</h2>
        <pre className="hide-scrollbar overflow-x-auto rounded-xl border border-border bg-surface-2 p-4 font-mono text-[11px] leading-5 text-muted-foreground">{ARCHITECTURE}</pre>
        <p className="mt-3 text-xs text-muted-foreground">
          Money is stored as integer paise and rendered with Intl. Server HTML and first client render always
          match (<code className="rounded bg-surface-2 px-1">skipHydration</code> + rehydrate + hydrated
          gating). Reduced motion, keyboard navigation, focus management and screen-reader labels throughout.
        </p>
      </section>
    </div>
  );
}

function CredentialRow({ label, email, password }: { label: string; email: string; password: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-2 p-2.5">
      <span>
        <span className="block font-semibold text-foreground">{label}</span>
        <span className="font-mono text-muted-foreground">{email} / {password}</span>
      </span>
      <button
        type="button"
        aria-label={`Copy ${label} credentials`}
        onClick={() => { void navigator.clipboard.writeText(`${email} / ${password}`); toast({ title: "Copied" }); }}
        className="rounded p-1.5 text-muted-foreground hover:bg-surface hover:text-foreground"
      >
        <Copy className="h-3.5 w-3.5" aria-hidden />
      </button>
    </div>
  );
}
