"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { Button, Skeleton } from "@/components/ui/primitives";
import { useAuthStore } from "@/store/user";
import { useHydrated } from "@/store/hydration";
import { toast } from "@/store/toasts";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/account", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/profile", label: "Profile", icon: User },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
  { href: "/compare", label: "Compare", icon: Sparkles },
];

export function AccountShell({ children }: { children: React.ReactNode }) {
  const hydrated = useHydrated();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [hydrated, user, pathname, router]);

  if (!hydrated || !user) {
    return (
      <div className="container-page py-8">
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          <Skeleton className="h-72 w-full rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
              </div>
            </div>
            {user.role === "admin" ? (
              <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                <ShieldCheck className="h-3 w-3" aria-hidden /> Administrator
              </p>
            ) : null}

            <nav className="mt-4 hide-scrollbar flex gap-1 overflow-x-auto lg:flex-col" aria-label="Account">
              {LINKS.map((link) => {
                const active = link.exact ? pathname === link.href : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition",
                      active
                        ? "bg-primary/10 font-semibold text-primary"
                        : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                    )}
                  >
                    <link.icon className="h-4 w-4" aria-hidden />
                    {link.label}
                  </Link>
                );
              })}
              {user.role === "admin" ? (
                <Link
                  href="/admin"
                  className="flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition hover:bg-surface-2 hover:text-foreground"
                >
                  <Settings className="h-4 w-4" aria-hidden /> Admin dashboard
                </Link>
              ) : null}
            </nav>

            <div className="mt-4 border-t border-border pt-3">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-muted-foreground"
                onClick={() => {
                  logout();
                  toast({ title: "Signed out", description: "Your data stays saved in this browser." });
                  router.push("/");
                }}
              >
                <LogOut className="h-4 w-4" aria-hidden /> Sign out
              </Button>
            </div>
          </div>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
