"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { ArrowRight, Lock, Mail, Phone, ShieldCheck, User } from "lucide-react";
import { Button, Checkbox, FieldError, Input, Label } from "@/components/ui/primitives";
import { useAuthStore } from "@/store/user";
import { registerSchema } from "@/lib/schemas";
import { toast } from "@/store/toasts";

interface RegisterFormValues {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  terms: boolean;
}

export function RegisterView() {
  const registerUser = useAuthStore((state) => state.register);
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");

  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm<RegisterFormValues>({
    defaultValues: { name: "", email: "", phone: "", password: "", confirmPassword: "", terms: false },
  });

  function onSubmit(values: RegisterFormValues) {
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = String(issue.path[0]) as keyof RegisterFormValues;
        setError(field, { type: "zod", message: issue.message });
      }
      return;
    }
    const result = registerUser({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      phone: parsed.data.phone,
    });
    if (!result.ok) {
      toast({ title: "Could not create account", description: result.error, variant: "error" });
      return;
    }
    toast({ title: "Account created", description: `Welcome, ${parsed.data.name.split(" ")[0]}`, variant: "success" });
    router.replace(next || "/account");
  }

  return (
    <div className="container-page py-12 lg:py-16">
      <div className="mx-auto max-w-md rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">Join Shopverse</p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Free, instant, and everything stays in this browser. Already have an account?{" "}
          <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div>
            <Label htmlFor="register-name">Full name</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                id="register-name"
                autoComplete="name"
                placeholder="Aarav Sharma"
                className="pl-10"
                invalid={Boolean(errors.name)}
                {...register("name")}
              />
            </div>
            <FieldError>{errors.name?.message}</FieldError>
          </div>

          <div>
            <Label htmlFor="register-email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                id="register-email"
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
            <Label htmlFor="register-phone">Phone</Label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                id="register-phone"
                type="tel"
                autoComplete="tel"
                placeholder="98765 43210"
                className="pl-10"
                invalid={Boolean(errors.phone)}
                {...register("phone")}
              />
            </div>
            <FieldError>{errors.phone?.message}</FieldError>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="register-password">Password</Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className="pl-10"
                  invalid={Boolean(errors.password)}
                  {...register("password")}
                />
              </div>
              <FieldError>{errors.password?.message}</FieldError>
            </div>
            <div>
              <Label htmlFor="register-confirm">Confirm</Label>
              <Input
                id="register-confirm"
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                invalid={Boolean(errors.confirmPassword)}
                {...register("confirmPassword")}
              />
              <FieldError>{errors.confirmPassword?.message}</FieldError>
            </div>
          </div>

          <div>
            <Checkbox
              label={
                <span>
                  I accept the{" "}
                  <Link href="/about-project" className="font-semibold text-primary hover:underline">
                    demo terms
                  </Link>{" "}
                  and understand no real data or payment is used.
                </span>
              }
              {...register("terms")}
            />
            <FieldError>{errors.terms?.message}</FieldError>
          </div>

          <Button type="submit" size="lg" className="w-full">
            Create account <ArrowRight className="h-4 w-4" aria-hidden />
          </Button>
        </form>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[10px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          Passwords stay in this browser and are never sent anywhere.
        </p>
      </div>
    </div>
  );
}
