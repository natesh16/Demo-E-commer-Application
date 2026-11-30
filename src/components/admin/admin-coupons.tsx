"use client";

import { useState } from "react";
import { Copy, Pencil, Plus, Ticket, Trash2 } from "lucide-react";
import { Badge, Button, Checkbox, EmptyState, FieldError, Input, Label, Select } from "@/components/ui/primitives";
import { ConfirmDialog, Modal } from "@/components/ui/overlays";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { useCouponsStore } from "@/store/coupons";
import { useCategoriesStore } from "@/store/categories";
import { useCurrency } from "@/hooks/use-currency";
import { couponSchema } from "@/lib/schemas";
import { formatDate } from "@/lib/format";
import { toast } from "@/store/toasts";
import type { Coupon, CouponType } from "@/data/types";

interface CouponForm {
  code: string;
  description: string;
  type: CouponType;
  value: string;
  minOrderRupees: string;
  expiresAt: string;
  usageLimit: string;
  categoryIds: string[];
  stackable: boolean;
  active: boolean;
}

const EMPTY: CouponForm = {
  code: "",
  description: "",
  type: "percent",
  value: "10",
  minOrderRupees: "0",
  expiresAt: new Date(Date.now() + 90 * 86_400_000).toISOString().slice(0, 10),
  usageLimit: "",
  categoryIds: [],
  stackable: false,
  active: true,
};

export function AdminCoupons() {
  const coupons = useCouponsStore((state) => state.coupons);
  const addCoupon = useCouponsStore((state) => state.addCoupon);
  const updateCoupon = useCouponsStore((state) => state.updateCoupon);
  const removeCoupon = useCouponsStore((state) => state.removeCoupon);
  const toggleCoupon = useCouponsStore((state) => state.toggleCoupon);
  const categories = useCategoriesStore((state) => state.categories);
  const { format } = useCurrency();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [form, setForm] = useState<CouponForm>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [removing, setRemoving] = useState<Coupon | null>(null);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY);
    setErrors({});
    setFormOpen(true);
  }

  function openEdit(coupon: Coupon) {
    setEditing(coupon);
    setForm({
      code: coupon.code,
      description: coupon.description,
      type: coupon.type,
      value: String(coupon.value),
      minOrderRupees: String(coupon.minOrder / 100),
      expiresAt: coupon.expiresAt.slice(0, 10),
      usageLimit: coupon.usageLimit ? String(coupon.usageLimit) : "",
      categoryIds: coupon.categoryIds ?? [],
      stackable: coupon.stackable,
      active: coupon.active,
    });
    setErrors({});
    setFormOpen(true);
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = couponSchema.safeParse({
      code: form.code,
      description: form.description,
      type: form.type,
      value: form.value,
      minOrderRupees: form.minOrderRupees,
      expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : "",
      usageLimit: form.usageLimit.trim() ? form.usageLimit : undefined,
      categoryIds: form.categoryIds,
      stackable: form.stackable,
      active: form.active,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    const data = parsed.data;
    const payload = {
      code: data.code,
      description: data.description,
      type: data.type,
      value: data.type === "flat" ? Math.round(data.value * 100) : Math.round(data.value),
      minOrder: Math.round(data.minOrderRupees * 100),
      expiresAt: data.expiresAt,
      usageLimit: data.usageLimit ? Math.round(data.usageLimit) : null,
      categoryIds: data.categoryIds?.length ? data.categoryIds : undefined,
      stackable: Boolean(data.stackable),
      active: data.active ?? true,
    };
    if (editing) {
      updateCoupon(editing.id, payload);
      toast({ title: "Coupon updated", variant: "success" });
    } else {
      addCoupon(payload);
      toast({ title: `Coupon ${payload.code} created`, variant: "success" });
    }
    setFormOpen(false);
  }

  const totalUsed = coupons.reduce((total, coupon) => total + coupon.usedCount, 0);
  const [now] = useState(() => Date.now());

  return (
    <div>
      <AdminPageHeader
        title="Coupons"
        description={`${coupons.length} coupons · ${totalUsed} redemptions total. Percent, flat-₹ and free-shipping with category and usage rules.`}
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" aria-hidden /> New coupon
          </Button>
        }
      />

      {coupons.length === 0 ? (
        <EmptyState icon={Ticket} title="No coupons" description="Create your first promotion." action={<Button onClick={openAdd}>New coupon</Button>} />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {coupons.map((coupon) => {
            const expired = new Date(coupon.expiresAt).getTime() < now;
            const limitReached = coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit;
            return (
              <div key={coupon.id} className="rounded-2xl border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 font-mono text-sm font-bold">
                      {coupon.code}
                      <button
                        type="button"
                        aria-label={`Copy ${coupon.code}`}
                        onClick={() => { void navigator.clipboard.writeText(coupon.code); toast({ title: "Code copied" }); }}
                        className="text-muted-foreground hover:text-primary"
                      >
                        <Copy className="h-3 w-3" aria-hidden />
                      </button>
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{coupon.description}</p>
                  </div>
                  <Badge variant={coupon.active && !expired && !limitReached ? "success" : "outline"}>
                    {!coupon.active ? "Paused" : expired ? "Expired" : limitReached ? "Limit reached" : "Active"}
                  </Badge>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                  <Badge variant="primary">
                    {coupon.type === "percent" ? `${coupon.value}% off` : coupon.type === "flat" ? `${format(coupon.value)} off` : "Free shipping"}
                  </Badge>
                  {coupon.minOrder > 0 ? <Badge variant="outline">Min {format(coupon.minOrder)}</Badge> : null}
                  <Badge variant="outline">{coupon.usedCount}{coupon.usageLimit ? `/${coupon.usageLimit}` : ""} used</Badge>
                  {coupon.stackable ? <Badge variant="outline">Stackable</Badge> : null}
                  {coupon.categoryIds?.length ? <Badge variant="outline">{coupon.categoryIds.length} categories</Badge> : null}
                </div>

                <p className="mt-2 text-[10px] text-muted-foreground">Expires {formatDate(coupon.expiresAt)}</p>

                <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={coupon.active}
                    aria-label={`${coupon.active ? "Pause" : "Activate"} ${coupon.code}`}
                    onClick={() => toggleCoupon(coupon.id)}
                    className={`relative h-5.5 w-10 rounded-full transition ${coupon.active ? "bg-primary" : "bg-muted"}`}
                  >
                    <span className={`absolute top-0.5 h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${coupon.active ? "translate-x-5" : "translate-x-0.5"}`} />
                  </button>
                  <div className="flex gap-1">
                    <Button size="icon-sm" variant="ghost" aria-label={`Edit ${coupon.code}`} onClick={() => openEdit(coupon)}><Pencil className="h-3.5 w-3.5" aria-hidden /></Button>
                    <Button size="icon-sm" variant="ghost" className="text-danger" aria-label={`Delete ${coupon.code}`} onClick={() => setRemoving(coupon)}><Trash2 className="h-3.5 w-3.5" aria-hidden /></Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Edit ${editing.code}` : "New coupon"} size="md">
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="coupon-code">Code</Label>
              <Input id="coupon-code" value={form.code} onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })} placeholder="SAVE20" invalid={Boolean(errors.code)} />
              <FieldError>{errors.code}</FieldError>
            </div>
            <div>
              <Label htmlFor="coupon-type">Type</Label>
              <Select id="coupon-type" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as CouponType })}>
                <option value="percent">Percent off</option>
                <option value="flat">Flat ₹ off</option>
                <option value="freeShipping">Free shipping</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="coupon-description">Description</Label>
            <Input id="coupon-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="10% off your order" invalid={Boolean(errors.description)} />
            <FieldError>{errors.description}</FieldError>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {form.type !== "freeShipping" ? (
              <div>
                <Label htmlFor="coupon-value">{form.type === "percent" ? "Percent" : "Amount (₹)"}</Label>
                <Input id="coupon-value" type="number" min={0} value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} invalid={Boolean(errors.value)} />
                <FieldError>{errors.value}</FieldError>
              </div>
            ) : null}
            <div>
              <Label htmlFor="coupon-min">Min order (₹)</Label>
              <Input id="coupon-min" type="number" min={0} value={form.minOrderRupees} onChange={(event) => setForm({ ...form, minOrderRupees: event.target.value })} invalid={Boolean(errors.minOrderRupees)} />
              <FieldError>{errors.minOrderRupees}</FieldError>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="coupon-expires">Expires</Label>
              <Input id="coupon-expires" type="date" value={form.expiresAt} onChange={(event) => setForm({ ...form, expiresAt: event.target.value })} invalid={Boolean(errors.expiresAt)} />
              <FieldError>{errors.expiresAt}</FieldError>
            </div>
            <div>
              <Label htmlFor="coupon-limit">Usage limit (optional)</Label>
              <Input id="coupon-limit" type="number" min={0} value={form.usageLimit} onChange={(event) => setForm({ ...form, usageLimit: event.target.value })} placeholder="Unlimited" />
            </div>
          </div>

          <fieldset className="rounded-xl border border-border p-3">
            <legend className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Applies to categories (optional)</legend>
            <div className="flex flex-wrap gap-3">
              {categories.map((category) => (
                <Checkbox
                  key={category.id}
                  label={category.name}
                  checked={form.categoryIds.includes(category.id)}
                  onChange={(event) => {
                    setForm({
                      ...form,
                      categoryIds: event.target.checked
                        ? [...form.categoryIds, category.id]
                        : form.categoryIds.filter((id) => id !== category.id),
                    });
                  }}
                />
              ))}
            </div>
          </fieldset>

          <div className="space-y-2">
            <Checkbox label="Stackable with other coupons" checked={form.stackable} onChange={(event) => setForm({ ...form, stackable: event.target.checked })} />
            <Checkbox label="Active" checked={form.active} onChange={(event) => setForm({ ...form, active: event.target.checked })} />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Save" : "Create"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => { if (removing) { removeCoupon(removing.id); toast({ title: "Coupon deleted" }); } }}
        title="Delete coupon?"
        description={removing ? `Remove "${removing.code}"? Existing orders keep their record.` : ""}
        confirmLabel="Delete"
      />
    </div>
  );
}
