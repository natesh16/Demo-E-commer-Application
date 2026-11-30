"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Briefcase,
  Camera,
  Code2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Button, FieldError, Input } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { Logo } from "./logo";
import { newsletterSchema, type NewsletterValues } from "@/lib/schemas";
import { resetDemoData } from "@/lib/storage";
import { useNewsletterStore } from "@/store/newsletter";
import { useUiStore } from "@/store/ui";
import { toast } from "@/store/toasts";

const SHOP_LINKS = [
  { href: "/products", label: "All products" },
  { href: "/products?sort=newest", label: "New arrivals" },
  { href: "/products?onSale=1", label: "Deals" },
  { href: "/compare", label: "Compare" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/track", label: "Track order" },
];

const ACCOUNT_LINKS = [
  { href: "/account", label: "My account" },
  { href: "/account/orders", label: "Order history" },
  { href: "/account/addresses", label: "Addresses" },
  { href: "/login", label: "Sign in" },
  { href: "/register", label: "Create account" },
];

const EXPLORE_LINKS = [
  { href: "/help", label: "Help center" },
  { href: "/coupons", label: "Coupons" },
  { href: "/about-project", label: "About this project" },
  { href: "/admin", label: "Admin demo" },
  { href: "/design", label: "Design system" },
];

export function Footer() {
  const [confirmReset, setConfirmReset] = useState(false);
  const subscribe = useNewsletterStore((state) => state.subscribe);
  const replayTour = useUiStore((state) => state.replayTour);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewsletterValues>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "" },
  });

  function onSubmit(values: NewsletterValues) {
    const result = subscribe(values.email);
    toast({
      title: result.error ?? "You are on the list",
      description: result.error
        ? "This email is already subscribed in this browser."
        : "Demo signup saved locally. No emails are sent.",
      variant: "success",
    });
    reset();
  }

  return (
    <footer className="mt-20 border-t border-border bg-surface">
      <div className="container-page py-12">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-sm text-sm leading-6 text-muted-foreground">
              Considered goods, delivered beautifully. A frontend-only commerce demo built to show
              product thinking, accessible UI and real browser state.
            </p>
            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 max-w-sm" noValidate>
              <label htmlFor="footer-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Join the demo list
              </label>
              <div className="flex gap-2">
                <Input
                  id="footer-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  invalid={Boolean(errors.email)}
                  {...register("email")}
                />
                <Button type="submit" loading={isSubmitting} aria-label="Subscribe">
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
              <FieldError>{errors.email?.message}</FieldError>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Stored in this browser only. No network requests.
              </p>
            </form>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <FooterColumn title="Shop" links={SHOP_LINKS} />
            <FooterColumn title="Account" links={ACCOUNT_LINKS} />
            <FooterColumn title="Explore" links={EXPLORE_LINKS} />
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} EatWallet. Portfolio demo — not a real shop.</p>
          <p className="max-w-md">
            Designed and developed by{" "}
            <a
              href="https://natesh.online"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              natesh.online
            </a>
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setConfirmReset(true)}>
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            Reset demo data
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              replayTour();
              toast({ title: "Tour restarted", description: "Follow the spotlight steps." });
            }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            Replay tour
          </Button>
          <div className="ml-auto flex items-center gap-1">
            <SocialLink href="https://github.com" label="GitHub">
              <Code2 className="h-4 w-4" aria-hidden />
            </SocialLink>
            <SocialLink href="https://www.linkedin.com" label="LinkedIn">
              <Briefcase className="h-4 w-4" aria-hidden />
            </SocialLink>
            <SocialLink href="https://www.instagram.com" label="Instagram">
              <Camera className="h-4 w-4" aria-hidden />
            </SocialLink>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
        }}
        title="Reset all demo data?"
        description="This clears the cart, wishlist, session, orders and every admin change in this browser, then reloads the original seed data. It cannot be undone."
        confirmLabel="Reset everything"
      />
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
        {title}
      </p>
      <ul className="space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-sm text-muted-foreground transition hover:text-foreground">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SocialLink({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-surface-2 hover:text-foreground"
    >
      {children}
    </a>
  );
}
