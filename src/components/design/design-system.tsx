"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Check,
  Layers,
  MousePointerClick,
  Palette,
  Sparkles,
  Type,
} from "lucide-react";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  Checkbox,
  FieldError,
  Input,
  Label,
  ProgressBar,
  Rating,
  SectionHeading,
  Select,
  Skeleton,
  Spinner,
  Switch,
  Tabs,
  Textarea,
} from "@/components/ui/primitives";
import { Drawer, Modal } from "@/components/ui/overlays";
import { toast } from "@/store/toasts";
import { cn } from "@/lib/utils";

const COLOR_TOKENS = [
  { name: "background", value: "var(--background)", ring: true },
  { name: "surface", value: "var(--surface)", ring: true },
  { name: "surface-2", value: "var(--surface-2)", ring: true },
  { name: "muted", value: "var(--muted)", ring: true },
  { name: "border", value: "var(--border)", ring: true },
  { name: "foreground", value: "var(--foreground)" },
  { name: "muted-foreground", value: "var(--muted-foreground)" },
  { name: "primary", value: "var(--primary)" },
  { name: "primary-hover", value: "var(--primary-hover)" },
  { name: "accent", value: "var(--accent)" },
  { name: "success", value: "var(--success)" },
  { name: "warning", value: "var(--warning)" },
  { name: "danger", value: "var(--danger)" },
  { name: "info", value: "var(--info)" },
];

const TYPE_SCALE = [
  { label: "display", className: "text-4xl font-semibold tracking-tight", sample: "Considered goods" },
  { label: "heading-1", className: "text-3xl font-semibold tracking-tight", sample: "Delivered beautifully" },
  { label: "heading-2", className: "text-2xl font-semibold tracking-tight", sample: "Built for the browser" },
  { label: "heading-3", className: "text-lg font-semibold", sample: "Section heading" },
  { label: "body", className: "text-sm leading-6 text-muted-foreground", sample: "Body copy stays readable at 14px with generous line height." },
  { label: "caption", className: "text-xs text-muted-foreground", sample: "Supporting metadata and helper text." },
  { label: "mono", className: "font-mono text-xs", sample: "SV-2026-1001 · shopverse:v1:cart" },
];

const SPACING = [1, 2, 3, 4, 6, 8, 12];
const RADII = [
  { label: "sm", className: "rounded-sm" },
  { label: "md", className: "rounded-md" },
  { label: "lg", className: "rounded-lg" },
  { label: "xl", className: "rounded-xl" },
  { label: "2xl", className: "rounded-2xl" },
  { label: "full", className: "rounded-full" },
];

function Specimen({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold">{title}</h3>
        {note ? <p className="mt-0.5 text-xs text-muted-foreground">{note}</p> : null}
      </div>
      {children}
    </Card>
  );
}

export function DesignSystem() {
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [switches, setSwitches] = useState({ notifications: true, digest: false });
  const [progress, setProgress] = useState(64);

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Design system" }]} />

      <section className="mesh-bg rounded-3xl border border-border px-5 py-10 sm:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface shadow-soft">
            <Palette className="h-6 w-6 text-primary" aria-hidden />
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Design system</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
            The tokens and components behind EatWallet. Everything is built on CSS custom properties,
            so light and dark themes share one component set.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-1.5">
            <Badge variant="primary">Tailwind CSS 4</Badge>
            <Badge variant="outline">CSS variables</Badge>
            <Badge variant="outline">Dark mode</Badge>
            <Badge variant="outline">Reduced motion aware</Badge>
            <Badge variant="outline">WCAG AA target</Badge>
          </div>
        </div>
      </section>

      <nav aria-label="Design system sections" className="mt-6 flex flex-wrap gap-1.5">
        {[
          { href: "#color", label: "Color", icon: Palette },
          { href: "#type", label: "Typography", icon: Type },
          { href: "#space", label: "Space & radius", icon: Layers },
          { href: "#components", label: "Components", icon: MousePointerClick },
          { href: "#feedback", label: "Feedback", icon: Bell },
          { href: "#overlays", label: "Overlays", icon: Sparkles },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.href}
              href={item.href}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {item.label}
            </a>
          );
        })}
      </nav>

      <section id="color" className="mt-12 scroll-mt-24">
        <SectionHeading
          eyebrow="Foundations"
          title="Color tokens"
          description="Semantic names only — components never reference raw hex values. Toggle the theme to see both palettes."
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {COLOR_TOKENS.map((token) => (
            <div key={token.name} className="overflow-hidden rounded-xl border border-border bg-surface">
              <div
                className={cn("h-14", token.ring && "border-b border-border")}
                style={{ background: token.value }}
                aria-hidden
              />
              <div className="px-3 py-2">
                <p className="truncate text-xs font-semibold">{token.name}</p>
                <p className="truncate font-mono text-[10px] text-muted-foreground">--{token.name}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="type" className="mt-12 scroll-mt-24">
        <SectionHeading
          eyebrow="Foundations"
          title="Typography"
          description="Modern sans-serif hierarchy with crisp tracking for headings, clean body copy, and monospace identifiers."
        />
        <Card className="divide-y divide-border p-0">
          {TYPE_SCALE.map((item) => (
            <div key={item.label} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-baseline sm:gap-6">
              <span className="w-24 shrink-0 font-mono text-[10px] text-muted-foreground">{item.label}</span>
              <p className={cn("min-w-0", item.className)}>{item.sample}</p>
            </div>
          ))}
        </Card>
      </section>

      <section id="space" className="mt-12 scroll-mt-24">
        <SectionHeading
          eyebrow="Foundations"
          title="Space, radius & elevation"
          description="A 4px base unit, six radius steps and two soft shadow levels."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Specimen title="Spacing scale" note="Tailwind units (1 = 4px).">
            <div className="space-y-2">
              {SPACING.map((unit) => (
                <div key={unit} className="flex items-center gap-3">
                  <span className="w-10 shrink-0 font-mono text-[10px] text-muted-foreground">{unit}</span>
                  <span className="h-2 rounded-full bg-primary/70" style={{ width: `${unit * 8}px` }} aria-hidden />
                </div>
              ))}
            </div>
          </Specimen>
          <Specimen title="Radius" note="Rounded corners applied by component size.">
            <div className="grid grid-cols-3 gap-2">
              {RADII.map((radius) => (
                <div key={radius.label} className="text-center">
                  <div className={cn("mx-auto h-14 w-full border border-border bg-surface-2", radius.className)} aria-hidden />
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">{radius.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-border bg-surface p-3 text-center shadow-soft">
                <p className="text-xs font-semibold">shadow-soft</p>
                <p className="text-[10px] text-muted-foreground">cards · tiles</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3 text-center shadow-lift">
                <p className="text-xs font-semibold">shadow-lift</p>
                <p className="text-[10px] text-muted-foreground">menus · overlays</p>
              </div>
            </div>
          </Specimen>
        </div>
      </section>

      <section id="components" className="mt-12 scroll-mt-24">
        <SectionHeading
          eyebrow="Components"
          title="Buttons, badges & fields"
          description="Every interactive element has hover, focus-visible, active and disabled states."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Specimen title="Buttons" note="7 variants · 5 sizes · loading and disabled states.">
            <div className="flex flex-wrap gap-2">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="accent">Accent</Button>
              <Button variant="success">Success</Button>
              <Button variant="danger">Danger</Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button size="sm">Small</Button>
              <Button>Medium</Button>
              <Button size="lg">Large</Button>
              <Button size="icon" aria-label="Icon button">
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Button>
              <Button loading>Loading</Button>
              <Button disabled>Disabled</Button>
            </div>
          </Specimen>

          <Specimen title="Badges & rating" note="Tone-mapped status labels and a five-star summary.">
            <div className="flex flex-wrap gap-2">
              <Badge>Default</Badge>
              <Badge variant="primary">Primary</Badge>
              <Badge variant="success">Delivered</Badge>
              <Badge variant="warning">Packed</Badge>
              <Badge variant="info">Shipped</Badge>
              <Badge variant="danger">Cancelled</Badge>
              <Badge variant="outline">Outline</Badge>
            </div>
            <div className="mt-5 space-y-2">
              <Rating value={4.6} count={128} />
              <Rating value={3} count={12} size={18} />
              <Rating value={5} showValue={false} />
            </div>
          </Specimen>

          <Specimen title="Form fields" note="Labels, helper text, validation and native selects.">
            <div className="space-y-3">
              <div>
                <Label htmlFor="ds-name">Full name</Label>
                <Input id="ds-name" defaultValue="Aarav Sharma" autoComplete="off" />
              </div>
              <div>
                <Label htmlFor="ds-email">Email</Label>
                <Input id="ds-email" type="email" defaultValue="not-an-email" invalid autoComplete="off" />
                <FieldError>Enter a valid email address</FieldError>
              </div>
              <div>
                <Label htmlFor="ds-select">Category</Label>
                <Select id="ds-select" defaultValue="audio">
                  <option value="audio">Audio</option>
                  <option value="computers">Computers</option>
                  <option value="home">Home</option>
                </Select>
              </div>
            </div>
          </Specimen>

          <Specimen title="Selection & switches" note="Checkboxes for multi-select, switches for instant preferences.">
            <div className="space-y-4">
              <Checkbox label="Email me about new arrivals" defaultChecked />
              <Checkbox label="Share anonymous demo analytics" />
              <div className="border-t border-border pt-4">
                <Switch
                  checked={switches.notifications}
                  onChange={(checked) => setSwitches((current) => ({ ...current, notifications: checked }))}
                  label="Order notifications"
                  description="Status updates in the demo assistant."
                />
                <div className="mt-4">
                  <Switch
                    checked={switches.digest}
                    onChange={(checked) => setSwitches((current) => ({ ...current, digest: checked }))}
                    label="Weekly digest"
                    description="A local-only preview of an email preference."
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="ds-textarea">Review</Label>
                <Textarea id="ds-textarea" placeholder="What did you like about this product?" />
              </div>
            </div>
          </Specimen>
        </div>
      </section>

      <section id="feedback" className="mt-12 scroll-mt-24">
        <SectionHeading
          eyebrow="Components"
          title="Feedback & states"
          description="Skeletons, progress, empty states and toast notifications."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Specimen title="Progress & loading" note="Determinate progress with an accessible role.">
            <ProgressBar value={progress} />
            <div className="mt-3 flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setProgress((value) => Math.max(0, value - 10))}>
                −10%
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setProgress((value) => Math.min(100, value + 10))}>
                +10%
              </Button>
              <span className="text-xs text-muted-foreground">{progress}%</span>
            </div>
            <div className="mt-5 flex items-center gap-3">
              <Spinner />
              <Skeleton className="h-3 flex-1" />
              <Skeleton className="h-3 w-16" />
            </div>
            <div className="mt-4 flex gap-3">
              <Skeleton className="h-16 w-14 rounded-lg" />
              <div className="flex-1 space-y-2 py-1">
                <Skeleton className="h-3 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          </Specimen>

          <Specimen title="Toasts" note="Non-blocking confirmations, queued in a live region.">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                onClick={() => toast({ title: "Saved to your wishlist", description: "Find it any time under Saved." })}
              >
                Default toast
              </Button>
              <Button
                variant="success"
                onClick={() => toast({ title: "Order placed", description: "SV-2026-1031 is confirmed.", variant: "success" })}
              >
                Success toast
              </Button>
              <Button
                variant="danger"
                onClick={() => toast({ title: "Coupon expired", description: "Try WELCOME10 instead.", variant: "error" })}
              >
                Error toast
              </Button>
            </div>
            <div className="mt-4">
              <Tabs
                tabs={[
                  { id: "details", label: "Details", content: <p className="text-sm text-muted-foreground">Tab panels keep focus order predictable and support arrow-key navigation.</p> },
                  { id: "shipping", label: "Shipping", content: <p className="text-sm text-muted-foreground">Standard delivery is free over ₹499 and arrives in 4–6 business days.</p> },
                  { id: "returns", label: "Returns", content: <p className="text-sm text-muted-foreground">Returns can be requested within 7 days of delivery from Account → Orders.</p> },
                ]}
              />
            </div>
          </Specimen>
        </div>
      </section>

      <section id="overlays" className="mt-12 scroll-mt-24">
        <SectionHeading
          eyebrow="Components"
          title="Overlays & motion"
          description="Dialogs and drawers lock scroll, trap focus and restore focus on close."
        />
        <div className="grid gap-4 lg:grid-cols-2">
          <Specimen title="Modal & drawer" note="Both close on Escape and support keyboard focus trapping.">
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setModalOpen(true)}>
                Open modal
              </Button>
              <Button variant="outline" onClick={() => setDrawerOpen(true)}>
                Open drawer
              </Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Used for quick view, command palette, mobile menu and the chat assistant.
            </p>
          </Specimen>
          <Specimen title="Motion" note="Entrances ease out; all animation respects prefers-reduced-motion.">
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { name: "fade-up", className: "animate-fade-up" },
                { name: "fade-in", className: "animate-fade-in" },
                { name: "pop", className: "animate-pop" },
              ].map((motion) => (
                <div key={motion.name} className="rounded-xl border border-border bg-surface-2 p-3">
                  <div className={cn("mx-auto h-8 w-8 rounded-lg bg-primary/80", motion.className)} aria-hidden />
                  <p className="mt-2 font-mono text-[10px] text-muted-foreground">{motion.name}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[11px] text-muted-foreground">
              <Check className="mt-0.5 h-3 w-3 shrink-0 text-success" aria-hidden />
              Static, reduced-motion fallbacks are provided globally in globals.css.
            </p>
          </Specimen>
        </div>
      </section>

      <section className="mt-12">
        <Card className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">See the tokens in use</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Browse the storefront, account and admin areas built from these primitives.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/products">
              <Button variant="secondary">Browse products</Button>
            </Link>
            <Link href="/about-project">
              <Button variant="outline">Project overview</Button>
            </Link>
          </div>
        </Card>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Modal specimen"
        description="A focus-trapped dialog with a close button."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => { setModalOpen(false); toast({ title: "Confirmed", variant: "success" }); }}>
              Confirm
            </Button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted-foreground">
          Dialogs are used for quick view, command palette and destructive confirmations. Focus moves
          into the panel on open and returns to the trigger on close.
        </p>
      </Modal>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Drawer specimen">
        <p className="text-sm leading-6 text-muted-foreground">
          Drawers slide in from the right and are used for the mini-cart, mobile menu and chat. They
          share the same focus and Escape handling as the modal.
        </p>
        <Button className="mt-4 w-full" onClick={() => setDrawerOpen(false)}>
          Close drawer
        </Button>
      </Drawer>
    </div>
  );
}
