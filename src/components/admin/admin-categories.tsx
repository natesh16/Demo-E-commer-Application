"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, X } from "lucide-react";
import { Badge, Button, FieldError, Input, Label, Select } from "@/components/ui/primitives";
import { ConfirmDialog, Modal } from "@/components/ui/overlays";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { CategoryIcon } from "@/components/category-icon";
import { useCategoriesStore } from "@/store/categories";
import { useProductsStore } from "@/store/products";
import { useActivityStore } from "@/store/inventory";
import { toast } from "@/store/toasts";
import type { Category } from "@/data/types";

const ICON_OPTIONS = ["Headphones", "Watch", "Laptop", "Smartphone", "CookingPot", "Shirt", "Sparkles", "Gamepad2", "Package"];

interface CategoryForm {
  name: string;
  description: string;
  icon: string;
  paletteA: string;
  paletteB: string;
  parentId: string;
  image: string;
  status: "active" | "inactive";
  metaTitle: string;
  metaDescription: string;
}

const EMPTY: CategoryForm = {
  name: "",
  description: "",
  icon: "Package",
  paletteA: "#2563eb",
  paletteB: "#1d4ed8",
  parentId: "",
  image: "",
  status: "active",
  metaTitle: "",
  metaDescription: "",
};

export function AdminCategories() {
  const categories = useCategoriesStore((state) => state.categories);
  const addCategory = useCategoriesStore((state) => state.addCategory);
  const updateCategory = useCategoriesStore((state) => state.updateCategory);
  const removeCategory = useCategoriesStore((state) => state.removeCategory);
  const moveCategory = useCategoriesStore((state) => state.moveCategory);
  const products = useProductsStore((state) => state.products);
  const logActivity = useActivityStore((state) => state.log);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [removing, setRemoving] = useState<Category | null>(null);

  function openAdd() {
    setEditing(null);
    setForm(EMPTY);
    setErrors({});
    setFormOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setForm({
      name: category.name,
      description: category.description,
      icon: category.icon,
      paletteA: category.palette[0],
      paletteB: category.palette[1],
      parentId: category.parentId ?? "",
      image: category.image ?? "",
      status: category.status ?? "active",
      metaTitle: category.seo?.metaTitle ?? "",
      metaDescription: category.seo?.metaDescription ?? "",
    });
    setErrors({});
    setFormOpen(true);
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = "Name must be at least 2 characters";
    if (form.description.trim().length < 5) next.description = "Add a short description";
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }
    const seo =
      form.metaTitle.trim() || form.metaDescription.trim()
        ? {
            metaTitle: form.metaTitle.trim() || undefined,
            metaDescription: form.metaDescription.trim() || undefined,
          }
        : undefined;
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      icon: form.icon,
      palette: [form.paletteA, form.paletteB] as [string, string],
      parentId: form.parentId || null,
      image: form.image.trim() || undefined,
      status: form.status,
      seo,
    };
    if (editing) {
      updateCategory(editing.id, payload);
      logActivity(`Updated category ${payload.name}`);
      toast({ title: "Category updated", variant: "success" });
    } else {
      addCategory(payload);
      logActivity(`Created category ${payload.name}`);
      toast({ title: "Category created", variant: "success" });
    }
    setFormOpen(false);
  }

  const parentCandidates = categories.filter((c) => !c.parentId && c.id !== editing?.id);

  return (
    <div>
      <AdminPageHeader
        title="Categories"
        description={`${categories.length} categories. Configure hierarchy, imagery, active status and SEO metadata.`}
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" aria-hidden /> New category
          </Button>
        }
      />

      <ul className="space-y-2">
        {categories.map((category, index) => {
          const count = products.filter((product) => product.categoryId === category.id).length;
          const parent = category.parentId
            ? categories.find((c) => c.id === category.parentId)
            : null;
          return (
            <li
              key={category.id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-3.5"
            >
              {category.image ? (
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-2">
                  <Image src={category.image} alt="" fill sizes="44px" className="object-cover" />
                </div>
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-2 text-foreground">
                  <CategoryIcon name={category.icon} className="h-5 w-5" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">
                    {parent ? `↳ ${category.name}` : category.name}
                  </p>
                  {parent ? (
                    <Badge variant="outline">Child of {parent.name}</Badge>
                  ) : null}
                  <Badge variant={category.status === "inactive" ? "outline" : "success"}>
                    {category.status ?? "active"}
                  </Badge>
                </div>
                <p className="truncate text-xs text-muted-foreground">{category.description}</p>
                <p className="mt-0.5 text-[10px] text-muted-foreground">
                  slug <code>{category.slug}</code> · {count} product{count === 1 ? "" : "s"}
                </p>
              </div>
              <Badge variant="outline">{count}</Badge>
              <div className="flex items-center gap-1">
                <Button size="icon-sm" variant="ghost" aria-label={`Move ${category.name} up`} disabled={index === 0} onClick={() => moveCategory(category.id, -1)}>
                  <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label={`Move ${category.name} down`} disabled={index === categories.length - 1} onClick={() => moveCategory(category.id, 1)}>
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                </Button>
                <Button size="icon-sm" variant="ghost" aria-label={`Edit ${category.name}`} onClick={() => openEdit(category)}>
                  <Pencil className="h-3.5 w-3.5" aria-hidden />
                </Button>
                <Button size="icon-sm" variant="ghost" className="text-danger" aria-label={`Delete ${category.name}`} onClick={() => setRemoving(category)}>
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Edit ${editing.name}` : "New category"} size="md">
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="cat-name">Name</Label>
              <Input id="cat-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} invalid={Boolean(errors.name)} />
              <FieldError>{errors.name}</FieldError>
            </div>
            <div>
              <Label htmlFor="cat-parent">Parent category</Label>
              <Select id="cat-parent" value={form.parentId} onChange={(event) => setForm({ ...form, parentId: event.target.value })}>
                <option value="">None (top-level)</option>
                {parentCandidates.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="cat-description">Description</Label>
            <Input id="cat-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} invalid={Boolean(errors.description)} />
            <FieldError>{errors.description}</FieldError>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="cat-image">Category image path (optional)</Label>
              <Input id="cat-image" value={form.image} onChange={(event) => setForm({ ...form, image: event.target.value })} placeholder="/products/fallback-audio-1.jpg" />
            </div>
            <div>
              <Label htmlFor="cat-status">Status</Label>
              <Select id="cat-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value as "active" | "inactive" })}>
                <option value="active">Active</option>
                <option value="inactive">Inactive (hidden)</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="cat-icon">Icon</Label>
            <div className="flex flex-wrap gap-1.5">
              {ICON_OPTIONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  aria-pressed={form.icon === icon}
                  aria-label={icon}
                  onClick={() => setForm({ ...form, icon })}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border transition ${
                    form.icon === icon ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"
                  }`}
                >
                  <CategoryIcon name={icon} />
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="cat-meta-title">SEO Meta title</Label>
              <Input id="cat-meta-title" value={form.metaTitle} onChange={(event) => setForm({ ...form, metaTitle: event.target.value })} placeholder="Optional SEO title" />
            </div>
            <div>
              <Label htmlFor="cat-meta-desc">SEO Meta description</Label>
              <Input id="cat-meta-desc" value={form.metaDescription} onChange={(event) => setForm({ ...form, metaDescription: event.target.value })} placeholder="Optional SEO description" />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Color A
              <input type="color" value={form.paletteA} onChange={(event) => setForm({ ...form, paletteA: event.target.value })} className="h-8 w-12 rounded border border-border" />
            </label>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Color B
              <input type="color" value={form.paletteB} onChange={(event) => setForm({ ...form, paletteB: event.target.value })} className="h-8 w-12 rounded border border-border" />
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}><X className="h-4 w-4" aria-hidden /> Cancel</Button>
            <Button type="submit">{editing ? "Save" : "Create"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (!removing) return;
          const result = removeCategory(removing.id);
          if (result.ok) {
            toast({ title: "Category removed", description: removing.name });
            logActivity(`Removed category ${removing.name}`);
          } else {
            toast({ title: "Could not remove", description: result.error, variant: "error" });
          }
        }}
        title="Remove category?"
        description={removing ? `Remove "${removing.name}"? Child categories will become top-level.` : ""}
        confirmLabel="Remove"
      />
    </div>
  );
}
