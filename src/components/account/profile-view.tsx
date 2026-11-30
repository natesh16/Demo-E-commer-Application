"use client";

import { useState } from "react";
import { Bell, Check, KeyRound, Mail, Phone, Save, ShieldCheck, User } from "lucide-react";
import { Badge, Button, FieldError, Input, Label, Switch } from "@/components/ui/primitives";
import { useAuthStore } from "@/store/user";
import { passwordChangeSchema, profileSchema } from "@/lib/schemas";
import { toast } from "@/store/toasts";
import { formatDate } from "@/lib/format";

export function ProfileView() {
  const user = useAuthStore((state) => state.user);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const changePassword = useAuthStore((state) => state.changePassword);
  const updateNotifications = useAuthStore((state) => state.updateNotifications);

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});

  if (!user) return null;

  const prefs = user.notificationPreferences ?? {
    orderUpdates: true,
    promotions: true,
    restockAlerts: true,
  };

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = profileSchema.safeParse({ name, phone });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setErrors(next);
      return;
    }
    setSaving(true);
    updateProfile({ name: parsed.data.name, phone: parsed.data.phone });
    setSaving(false);
    setErrors({});
    toast({ title: "Profile saved", variant: "success" });
  }

  function onPasswordSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = passwordChangeSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        next[String(issue.path[0])] = issue.message;
      }
      setPwErrors(next);
      return;
    }
    const res = changePassword(parsed.data.currentPassword, parsed.data.newPassword);
    if (!res.ok) {
      setPwErrors({ currentPassword: res.error ?? "Failed to update password" });
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPwErrors({});
    toast({ title: "Password updated", description: "Stored with salted hash.", variant: "success" });
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Profile & Security</p>
        <h1 className="text-2xl font-semibold tracking-tight">Your details</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Manage personal details, password security, and notification preferences.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-border bg-surface p-5" noValidate>
            <h2 className="text-sm font-semibold">Personal information</h2>
            <div>
              <Label htmlFor="profile-name">Full name</Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="profile-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  className="pl-10"
                  invalid={Boolean(errors.name)}
                />
              </div>
              <FieldError>{errors.name}</FieldError>
            </div>

            <div>
              <Label htmlFor="profile-email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input id="profile-email" value={user.email} disabled readOnly className="pl-10" />
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground">Email is your account identifier.</p>
            </div>

            <div>
              <Label htmlFor="profile-phone">Phone</Label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  autoComplete="tel"
                  placeholder="98765 43210"
                  className="pl-10"
                  invalid={Boolean(errors.phone)}
                />
              </div>
              <FieldError>{errors.phone}</FieldError>
            </div>

            <Button type="submit" loading={saving} disabled={saving}>
              <Save className="h-4 w-4" aria-hidden /> Save changes
            </Button>
          </form>

          <form onSubmit={onPasswordSubmit} className="space-y-4 rounded-2xl border border-border bg-surface p-5" noValidate>
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <KeyRound className="h-4 w-4 text-primary" aria-hidden /> Password & security
            </h2>
            <div>
              <Label htmlFor="current-password">Current password</Label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                invalid={Boolean(pwErrors.currentPassword)}
              />
              <FieldError>{pwErrors.currentPassword}</FieldError>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  invalid={Boolean(pwErrors.newPassword)}
                />
                <FieldError>{pwErrors.newPassword}</FieldError>
              </div>
              <div>
                <Label htmlFor="confirm-password">Confirm new password</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  invalid={Boolean(pwErrors.confirmPassword)}
                />
                <FieldError>{pwErrors.confirmPassword}</FieldError>
              </div>
            </div>
            <Button type="submit" variant="secondary">
              Update password
            </Button>
          </form>

          <div className="space-y-4 rounded-2xl border border-border bg-surface p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <Bell className="h-4 w-4 text-primary" aria-hidden /> Notification preferences
            </h2>
            <Switch
              label="Order & shipping updates"
              description="Status changes, dispatch alerts and delivery confirmation."
              checked={prefs.orderUpdates}
              onChange={(checked) => {
                updateNotifications({ ...prefs, orderUpdates: checked });
                toast({ title: "Notification preferences saved", variant: "success" });
              }}
            />
            <Switch
              label="Promotions & seasonal edits"
              description="Curated collections and exclusive coupon offers."
              checked={prefs.promotions}
              onChange={(checked) => {
                updateNotifications({ ...prefs, promotions: checked });
                toast({ title: "Notification preferences saved", variant: "success" });
              }}
            />
            <Switch
              label="Wishlist restock alerts"
              description="Get notified when saved items return to stock."
              checked={prefs.restockAlerts}
              onChange={(checked) => {
                updateNotifications({ ...prefs, restockAlerts: checked });
                toast({ title: "Notification preferences saved", variant: "success" });
              }}
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Badge variant={user.role === "admin" ? "primary" : "outline"}>
                {user.role === "admin" ? <Check className="h-3 w-3" aria-hidden /> : null}
                {user.role}
              </Badge>
              <Badge variant="outline">Member since {formatDate(user.createdAt)}</Badge>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5 text-xs leading-5 text-muted-foreground">
            <p className="flex items-center gap-1.5 font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" aria-hidden /> Browser session security
            </p>
            <p className="mt-1.5">
              Credentials are stored as salted hashes in local browser storage. Nothing is transmitted externally.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
