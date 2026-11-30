"use client";

import { useState } from "react";
import { MapPin, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { Badge, Button, Checkbox, EmptyState, FieldError, Input, Label } from "@/components/ui/primitives";
import { ConfirmDialog } from "@/components/ui/overlays";
import { useAddressStore } from "@/store/addresses";
import { useAuthStore } from "@/store/user";
import { addressSchema, type AddressValues } from "@/lib/schemas";
import { toast } from "@/store/toasts";
import type { Address } from "@/data/types";

const EMPTY: AddressValues = {
  label: "Home",
  line1: "",
  line2: "",
  city: "",
  state: "",
  pincode: "",
  phone: "",
  isDefault: false,
};

export function AddressesView() {
  const user = useAuthStore((state) => state.user);
  const byUser = useAddressStore((state) => state.byUser);
  const addAddress = useAddressStore((state) => state.add);
  const updateAddress = useAddressStore((state) => state.update);
  const removeAddress = useAddressStore((state) => state.remove);
  const setDefault = useAddressStore((state) => state.setDefault);

  const email = user?.email ?? "";
  const addresses = byUser[email] ?? [];

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [values, setValues] = useState<AddressValues>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [removing, setRemoving] = useState<Address | null>(null);

  function openAdd() {
    setEditingId(null);
    setValues({ ...EMPTY, phone: user?.phone ?? "", isDefault: addresses.length === 0 });
    setErrors({});
    setFormOpen(true);
  }

  function openEdit(address: Address) {
    setEditingId(address.id);
    setValues({
      label: address.label,
      line1: address.line1,
      line2: address.line2 ?? "",
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      phone: address.phone,
      isDefault: address.isDefault,
    });
    setErrors({});
    setFormOpen(true);
  }

  function setField<K extends keyof AddressValues>(key: K, value: AddressValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = addressSchema.safeParse(values);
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
    if (editingId) {
      updateAddress(email, editingId, {
        label: data.label,
        line1: data.line1,
        line2: data.line2,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        phone: data.phone,
        isDefault: data.isDefault ?? false,
      });
      toast({ title: "Address updated", variant: "success" });
    } else {
      addAddress(email, {
        label: data.label,
        line1: data.line1,
        line2: data.line2,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        phone: data.phone,
        isDefault: data.isDefault ?? false,
      });
      toast({ title: "Address added", variant: "success" });
    }
    setFormOpen(false);
  }

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Addresses</p>
          <h1 className="text-2xl font-semibold tracking-tight">Saved addresses</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Choose your default shipping address for faster checkout.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" aria-hidden /> Add address
        </Button>
      </div>

      {formOpen ? (
        <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-border bg-surface p-5" noValidate>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">{editingId ? "Edit address" : "New address"}</h2>
            <button type="button" onClick={() => setFormOpen(false)} aria-label="Close form" className="rounded-lg p-1 text-muted-foreground hover:bg-surface-2">
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="addr-label">Label</Label>
              <Input id="addr-label" value={values.label} onChange={(event) => setField("label", event.target.value)} placeholder="Home, Work…" invalid={Boolean(errors.label)} />
              <FieldError>{errors.label}</FieldError>
            </div>
            <div>
              <Label htmlFor="addr-phone">Phone</Label>
              <Input id="addr-phone" type="tel" value={values.phone} onChange={(event) => setField("phone", event.target.value)} placeholder="98765 43210" invalid={Boolean(errors.phone)} />
              <FieldError>{errors.phone}</FieldError>
            </div>
          </div>
          <div>
            <Label htmlFor="addr-line1">Address line 1</Label>
            <Input id="addr-line1" value={values.line1} onChange={(event) => setField("line1", event.target.value)} placeholder="Flat, house no., building, street" invalid={Boolean(errors.line1)} />
            <FieldError>{errors.line1}</FieldError>
          </div>
          <div>
            <Label htmlFor="addr-line2">Address line 2 (optional)</Label>
            <Input id="addr-line2" value={values.line2} onChange={(event) => setField("line2", event.target.value)} placeholder="Area, landmark" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="addr-city">City</Label>
              <Input id="addr-city" value={values.city} onChange={(event) => setField("city", event.target.value)} placeholder="Bengaluru" invalid={Boolean(errors.city)} />
              <FieldError>{errors.city}</FieldError>
            </div>
            <div>
              <Label htmlFor="addr-state">State</Label>
              <Input id="addr-state" value={values.state} onChange={(event) => setField("state", event.target.value)} placeholder="Karnataka" invalid={Boolean(errors.state)} />
              <FieldError>{errors.state}</FieldError>
            </div>
            <div>
              <Label htmlFor="addr-pin">PIN code</Label>
              <Input id="addr-pin" inputMode="numeric" value={values.pincode} onChange={(event) => setField("pincode", event.target.value)} placeholder="560001" invalid={Boolean(errors.pincode)} />
              <FieldError>{errors.pincode}</FieldError>
            </div>
          </div>

          <Checkbox label="Make this my default address" checked={Boolean(values.isDefault)} onChange={(event) => setField("isDefault", event.target.checked)} />

          <div className="flex gap-2">
            <Button type="submit">{editingId ? "Save address" : "Add address"}</Button>
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
          </div>
        </form>
      ) : null}

      {addresses.length === 0 && !formOpen ? (
        <EmptyState
          icon={MapPin}
          title="No saved addresses"
          description="Add an address once and reuse it for every checkout."
          action={<Button onClick={openAdd}>Add address</Button>}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {addresses.map((address) => (
            <li key={address.id} className="rounded-2xl border border-border bg-surface p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold">
                    {address.label}
                    {address.isDefault ? <Badge variant="primary">Default</Badge> : null}
                  </p>
                  <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                    {address.line1}
                    {address.line2 ? `, ${address.line2}` : ""}
                    <br />
                    {address.city}, {address.state} {address.pincode}
                    <br />
                    {address.phone}
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => openEdit(address)}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                </Button>
                {!address.isDefault ? (
                  <Button size="sm" variant="outline" onClick={() => { setDefault(email, address.id); toast({ title: "Default address updated" }); }}>
                    <Star className="h-3.5 w-3.5" aria-hidden /> Set default
                  </Button>
                ) : null}
                <Button size="sm" variant="ghost" className="text-danger" onClick={() => setRemoving(address)}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) {
            removeAddress(email, removing.id);
            toast({ title: "Address removed" });
          }
        }}
        title="Remove address?"
        description={removing ? `Remove "${removing.label}" from your address book? Past orders are not affected.` : ""}
        confirmLabel="Remove"
      />
    </div>
  );
}
