"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, RotateCcw } from "lucide-react";
import { Button, FieldError, Input } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { Logo } from "./logo";
import { newsletterSchema, type NewsletterValues } from "@/lib/schemas";
import { resetDemoData } from "@/lib/storage";
import { useNewsletterStore } from "@/store/newsletter";
import { toast } from "@/store/toasts";

const SHOP_LINKS = [
  { href: "/products", label: "All products" },
  { href: "/products?sort=newest", label: "New arrivals" },
  { href: "/products?onSale=1", label: "Deals" },
  { href: "/track", label: "Track order" },
];

const ACCOUNT_LINKS = [
  { href: "/account", label: "My account" },
  { href: "/account/orders", label: "Order history" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/login", label: "Sign in" },
];

const EXPLORE_LINKS = [
  { href: "/help", label: "Help center" },
  { href: "/coupons", label: "Coupons" },
  { href: "/admin", label: "Admin demo" },
  { href: "/about-project", label: "About" },
];

export function Footer() {
  const [confirmReset, setConfirmReset] = useState(false);
  const subscribe = useNewsletterStore((state) => state.subscribe);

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
      title: result.error ?? "Subscribed",
      description: result.error
        ? "This email is already subscribed."
        : "Saved locally in this browser.",
      variant: "success",
    });
    reset();
  }

  return (
    <footer className="mt-14 border-t border-border bg-surface">
      <div className="container-page py-10">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_2fr]">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
              Considered everyday goods.
            </p>
            <form onSubmit={handleSubmit(onSubmit)} className="mt-4 max-w-xs" noValidate>
              <div className="flex gap-2">
                <Input
                  id="footer-email"
                  type="email"
                  placeholder="Email for updates"
                  aria-label="Email for updates"
                  autoComplete="email"
                  invalid={Boolean(errors.email)}
                  {...register("email")}
                />
                <Button type="submit" loading={isSubmitting} aria-label="Subscribe">
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
              <FieldError>{errors.email?.message}</FieldError>
            </form>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <FooterColumn title="Shop" links={SHOP_LINKS} />
            <FooterColumn title="Account" links={ACCOUNT_LINKS} />
            <FooterColumn title="Explore" links={EXPLORE_LINKS} />
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <p>© {new Date().getFullYear()} EatWallet</p>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 transition hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" aria-hidden />
              Reset demo data
            </button>
          </div>
          <p>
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
      </div>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
        }}
        title="Reset all demo data?"
        description="This clears the cart, wishlist, session, orders and admin changes in this browser, then reloads the default seed data."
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
      <p className="mb-3 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {title}
      </p>
      <ul className="space-y-2">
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
