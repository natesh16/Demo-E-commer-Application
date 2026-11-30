"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { Button, Checkbox, FieldError, Input, Label, Skeleton } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/overlays";
import { useAuthStore } from "@/store/user";
import { useHydrated } from "@/store/hydration";
import { DEMO_USERS } from "@/lib/constants";
import { loginSchema, type LoginValues } from "@/lib/schemas";
import { toast } from "@/store/toasts";

export function LoginView() {
  const hydrated = useHydrated();
  const user = useAuthStore((state) => state.user);
  const login = useAuthStore((state) => state.login);
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: true },
  });

  useEffect(() => {
    if (!hydrated || !user) return;
    router.replace(next || (user.role === "admin" ? "/admin" : "/account"));
  }, [hydrated, user, next, router]);

  if (!hydrated) {
    return (
      <div className="container-page py-12">
        <div className="mx-auto max-w-md space-y-4">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    );
  }

  function signIn(email: string, password: string) {
    const result = login(email, password);
    if (!result.ok) {
      toast({ title: "Sign in failed", description: result.error, variant: "error" });
      return;
    }
    toast({ title: `Welcome back, ${result.user?.name.split(" ")[0]}`, variant: "success" });
    router.replace(next || (result.user?.role === "admin" ? "/admin" : "/account"));
  }

  return (
    <div className="container-page py-12 lg:py-16">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-border bg-surface lg:grid-cols-2">
        <div className="hidden flex-col justify-between border-r border-border bg-surface-2 p-8 text-foreground lg:flex">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">EatWallet account</p>
            <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">
              Your bag, orders and wishlist — all in one place.
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Everything is stored in this browser. Sign in to keep your orders organised and unlock the
              admin dashboard.
            </p>
          </div>
          <ul className="space-y-2.5 text-sm text-muted-foreground">
            <li className="flex items-center gap-2.5"><Sparkles className="h-4 w-4 text-foreground" aria-hidden /> Persistent cart and wishlist</li>
            <li className="flex items-center gap-2.5"><ShieldCheck className="h-4 w-4 text-foreground" aria-hidden /> Local-only demo accounts</li>
            <li className="flex items-center gap-2.5"><Lock className="h-4 w-4 text-foreground" aria-hidden /> No real credentials needed</li>
          </ul>
        </div>

        <div className="p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Welcome back</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Sign in to EatWallet</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            New here?{" "}
            <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-semibold text-primary hover:underline">
              Create an account
            </Link>
          </p>

          <form onSubmit={handleSubmit((values) => signIn(values.email, values.password))} className="mt-6 space-y-4" noValidate>
            <div>
              <Label htmlFor="login-email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="pl-10"
                  invalid={Boolean(errors.email)}
                  {...register("email")}
                />
              </div>
              <FieldError>{errors.email?.message}</FieldError>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="mb-1.5 text-[11px] font-medium text-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-10 pr-10"
                  invalid={Boolean(errors.password)}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
                </button>
              </div>
              <FieldError>{errors.password?.message}</FieldError>
            </div>

            <Checkbox label="Keep me signed in on this browser" {...register("remember")} />

            <Button type="submit" size="lg" className="w-full">
              Sign in <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-border" aria-hidden />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Demo accounts</span>
            <span className="h-px flex-1 bg-border" aria-hidden />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                reset({ email: DEMO_USERS.customer.email, password: DEMO_USERS.customer.password, remember: true });
                signIn(DEMO_USERS.customer.email, DEMO_USERS.customer.password);
              }}
            >
              Customer demo
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset({ email: DEMO_USERS.admin.email, password: DEMO_USERS.admin.password, remember: true });
                signIn(DEMO_USERS.admin.email, DEMO_USERS.admin.password);
              }}
            >
              Admin demo
            </Button>
          </div>
          <p className="mt-2 text-center text-[10px] text-muted-foreground">
            Customer: {DEMO_USERS.customer.email} / {DEMO_USERS.customer.password} · Admin: {DEMO_USERS.admin.email} /{" "}
            {DEMO_USERS.admin.password}
          </p>
        </div>
      </div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password reset"
        description="This is a local demo, so passwords are not emailed."
        size="sm"
      >
        <p className="text-sm leading-6 text-muted-foreground">
          Use one of the demo accounts below, or create a new account. Resetting demo data from the footer
          restores the seeded users.
        </p>
        <div className="mt-4 space-y-2 text-xs">
          <p className="rounded-lg bg-surface-2 px-3 py-2 font-mono">{DEMO_USERS.customer.email} / {DEMO_USERS.customer.password}</p>
          <p className="rounded-lg bg-surface-2 px-3 py-2 font-mono">{DEMO_USERS.admin.email} / {DEMO_USERS.admin.password}</p>
        </div>
        <div className="mt-4 flex gap-2">
          <Button
            className="flex-1"
            onClick={() => {
              setForgotOpen(false);
              signIn(DEMO_USERS.customer.email, DEMO_USERS.customer.password);
            }}
          >
            Sign in as customer
          </Button>
          <Button variant="secondary" onClick={() => setForgotOpen(false)}>
            Close
          </Button>
        </div>
      </Modal>
    </div>
  );
}
