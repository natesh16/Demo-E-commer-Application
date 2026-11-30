"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Gift, Mail, Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/overlays";
import { Button, FieldError, Input } from "@/components/ui/primitives";
import { useHydrated } from "@/store/hydration";
import { useNewsletterStore } from "@/store/newsletter";
import { newsletterSchema, type NewsletterValues } from "@/lib/schemas";
import { STORAGE_KEYS } from "@/lib/storage";
import { toast } from "@/store/toasts";

const SESSION_KEY = STORAGE_KEYS.newsletterShown;
const LEGACY_SESSION_KEY = "shopverse:newsletter-shown";

export function NewsletterPopup() {
  const hydrated = useHydrated();
  const subscribe = useNewsletterStore((state) => state.subscribe);
  const [open, setOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewsletterValues>({
    resolver: zodResolver(newsletterSchema),
    defaultValues: { email: "" },
  });

  useEffect(() => {
    if (!hydrated) return;
    try {
      if (window.sessionStorage.getItem(SESSION_KEY) || window.sessionStorage.getItem(LEGACY_SESSION_KEY)) return;
    } catch {
      return;
    }

    let shown = false;
    let armed = false;
    const show = () => {
      if (shown) return;
      shown = true;
      setOpen(true);
      try {
        window.sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        // Ignore storage failures.
      }
    };

    const timer = window.setTimeout(show, 18_000);
    const armTimer = window.setTimeout(() => {
      armed = true;
    }, 6_000);
    const onLeave = (event: MouseEvent) => {
      if (armed && event.clientY <= 0) show();
    };
    document.addEventListener("mouseout", onLeave);

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(armTimer);
      document.removeEventListener("mouseout", onLeave);
    };
  }, [hydrated]);

  function onSubmit(values: NewsletterValues) {
    const result = subscribe(values.email);
    toast({
      title: result.error ?? "Welcome to the list",
      description: result.error
        ? "This email is already saved in this browser."
        : "Demo signup stored locally. Use WELCOME10 at checkout.",
      variant: "success",
    });
    reset();
    setOpen(false);
  }

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="A little something for your first order"
      description="Demo newsletter — stored in this browser, never sent anywhere."
      size="sm"
    >
      <div className="text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface-2 text-foreground">
          <Gift className="h-5 w-5" aria-hidden />
        </span>
        <h3 className="text-lg font-semibold">Get 10% off with WELCOME10</h3>
        <p className="mx-auto mt-1.5 max-w-xs text-sm text-muted-foreground">
          Join the demo list for early access to drops, and use the code on any order over ₹999.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 text-left" noValidate>
          <label htmlFor="popup-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              id="popup-email"
              type="email"
              placeholder="you@example.com"
              className="pl-10"
              autoComplete="email"
              invalid={Boolean(errors.email)}
              {...register("email")}
            />
          </div>
          <FieldError>{errors.email?.message}</FieldError>
          <Button type="submit" className="mt-3 w-full">
            <Sparkles className="h-4 w-4" aria-hidden />
            Join the list
          </Button>
        </form>

        <button
          type="button"
          onClick={() => setOpen(false)}
          className="mt-3 text-xs text-muted-foreground underline-offset-2 hover:underline"
        >
          No thanks, I will pay full price
        </button>
      </div>
    </Modal>
  );
}
