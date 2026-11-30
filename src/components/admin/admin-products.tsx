"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Download, Package, Pencil, Plus, Search, Trash2, Upload, X } from "lucide-react";
import { Badge, Button, Checkbox, EmptyState, FieldError, Input, Label, Pagination, Select, Textarea } from "@/components/ui/primitives";
import { ConfirmDialog, Modal } from "@/components/ui/overlays";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { useProductsStore } from "@/store/products";
import { useCategoriesStore } from "@/store/categories";
import { useActivityStore } from "@/store/inventory";
import { useCurrency } from "@/hooks/use-currency";
import { productSchema } from "@/lib/schemas";
import { seedBrands } from "@/data/seed";
import { PRODUCTS_PER_PAGE_ADMIN } from "@/lib/constants";
import { toast } from "@/store/toasts";
import type { Product, ProductStatus, Variant } from "@/data/types";

interface ProductFormValues {
  name: string;
  slug: string;
  categoryId: string;
  brandId: string;
  priceRupees: string;
  mrpRupees: string;
  stock: string;
  description: string;
  tags: string;
  status: ProductStatus;
  featured: boolean;
  metaTitle: string;
  metaDescription: string;
}

const EMPTY_FORM: ProductFormValues = {
  name: "",
  slug: "",
  categoryId: "",
  brandId: "",
  priceRupees: "",
  mrpRupees: "",
  stock: "0",
  description: "",
  tags: "",
  status: "active",
  featured: false,
  metaTitle: "",
  metaDescription: "",
};

export function AdminProducts() {
  const products = useProductsStore((state) => state.products);
  const addProduct = useProductsStore((state) => state.addProduct);
  const updateProduct = useProductsStore((state) => state.updateProduct);
  const removeProduct = useProductsStore((state) => state.removeProduct);
  const bulkRemove = useProductsStore((state) => state.bulkRemove);
  const duplicateProduct = useProductsStore((state) => state.duplicateProduct);
  const toggleStatus = useProductsStore((state) => state.toggleStatus);
  const categories = useCategoriesStore((state) => state.categories);
  const logActivity = useActivityStore((state) => state.log);
  const { format } = useCurrency();

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState<"all" | ProductStatus>("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormValues>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [editVariants, setEditVariants] = useState<Variant[] | null>(null);
  const [editImages, setEditImages] = useState<string[]>([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [removing, setRemoving] = useState<Product | null>(null);
  const [bulkConfirm, setBulkConfirm] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((product) => {
      if (category !== "all" && product.categoryId !== category) return false;
      if (status !== "all" && product.status !== status) return false;
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.slug.includes(q) ||
        product.tags.some((tag) => tag.includes(q))
      );
    });
    const sorted = [...list];
    switch (sort) {
      case "price-asc": sorted.sort((a, b) => a.price - b.price); break;
      case "price-desc": sorted.sort((a, b) => b.price - a.price); break;
      case "name": sorted.sort((a, b) => a.name.localeCompare(b.name)); break;
      case "stock": sorted.sort((a, b) => a.stock - b.stock); break;
      default: sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return sorted;
  }, [products, query, category, status, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PRODUCTS_PER_PAGE_ADMIN));
  const pageSafe = Math.min(page, totalPages);
  const visible = filtered.slice((pageSafe - 1) * PRODUCTS_PER_PAGE_ADMIN, pageSafe * PRODUCTS_PER_PAGE_ADMIN);

  function openAdd() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id ?? "", brandId: seedBrands[0]?.id ?? "" });
    setFormErrors({});
    setEditVariants(null);
    setEditImages([]);
    setNewImageUrl("");
    setFormOpen(true);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      name: product.name,
      slug: product.slug,
      categoryId: product.categoryId,
      brandId: product.brandId,
      priceRupees: String(product.price / 100),
      mrpRupees: String(product.mrp / 100),
      stock: String(product.stock),
      description: product.description,
      tags: product.tags.join(", "),
      status: product.status,
      featured: product.featured,
      metaTitle: product.seo?.metaTitle ?? "",
      metaDescription: product.seo?.metaDescription ?? "",
    });
    setFormErrors({});
    setEditVariants(product.variants.map((variant) => ({ ...variant })));
    setEditImages([...product.images]);
    setNewImageUrl("");
    setFormOpen(true);
  }

  function saveProduct(event: React.FormEvent) {
    event.preventDefault();
    const parsed = productSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !next[key]) next[key] = issue.message;
      }
      setFormErrors(next);
      return;
    }
    const data = parsed.data;
    const seo =
      form.metaTitle.trim() || form.metaDescription.trim()
        ? {
            metaTitle: form.metaTitle.trim() || undefined,
            metaDescription: form.metaDescription.trim() || undefined,
          }
        : undefined;
    const cleanedImages = editImages.map((u) => u.trim()).filter(Boolean);
    const payload = {
      name: data.name,
      categoryId: data.categoryId,
      brandId: data.brandId,
      price: Math.round(data.priceRupees * 100),
      mrp: Math.round(data.mrpRupees * 100),
      stock: Math.round(data.stock),
      description: data.description,
      tags: (data.tags ?? "").split(",").map((tag) => tag.trim()).filter(Boolean),
      status: data.status,
      featured: Boolean(data.featured),
      ...(cleanedImages.length > 0 ? { images: cleanedImages } : {}),
      seo,
    };

    if (editing) {
      const variants = editVariants
        ? editVariants.map((variant) => ({
            ...variant,
            price: Math.max(0, Math.round(variant.price)),
            mrp: Math.max(0, Math.round(variant.mrp)),
            stock: Math.max(0, Math.round(variant.stock)),
          }))
        : undefined;
      const totalStock = variants
        ? variants.reduce((total, variant) => total + variant.stock, 0)
        : payload.stock;
      updateProduct(editing.id, {
        ...payload,
        ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
        ...(variants ? { variants, stock: totalStock } : {}),
      });
      toast({ title: "Product updated", description: data.name, variant: "success" });
      logActivity(`Updated product ${data.name}`);
    } else {
      const created = addProduct(payload);
      toast({ title: "Product created", description: created.name, variant: "success" });
      logActivity(`Created product ${created.name}`);
    }
    setFormOpen(false);
  }

  function setField<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function exportCsv() {
    const rows = [
      ["id", "name", "slug", "category", "brand", "priceRupees", "mrpRupees", "stock", "status", "tags"],
      ...filtered.map((product) => [
        product.id,
        csv(product.name),
        product.slug,
        product.categoryId,
        product.brandId,
        String(product.price / 100),
        String(product.mrp / 100),
        String(product.stock),
        product.status,
        csv(product.tags.join("|")),
      ]),
    ];
    downloadCsv("eatwallet-products.csv", rows);
    toast({ title: "CSV exported", description: `${filtered.length} products` });
  }

  async function importCsv(file: File) {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((line) => line.trim());
    if (lines.length < 2) {
      toast({ title: "Empty CSV", variant: "error" });
      return;
    }
    const header = lines[0].split(",").map((cell) => cell.trim().toLowerCase());
    const col = (name: string) => header.indexOf(name);
    let created = 0;
    for (const line of lines.slice(1)) {
      const cells = splitCsvLine(line);
      const name = cells[col("name")] ?? "";
      if (!name) continue;
      const priceRupees = Number(cells[col("pricerupees")] ?? cells[col("price")] ?? 0);
      const mrpRupees = Number(cells[col("mrprupees")] ?? cells[col("mrp")] ?? priceRupees);
      addProduct({
        name,
        categoryId: cells[col("category")] ?? cells[col("categoryid")] ?? categories[0]?.id ?? "",
        brandId: cells[col("brand")] ?? cells[col("brandid")] ?? seedBrands[0]?.id ?? "",
        price: Math.max(0, Math.round(priceRupees * 100)),
        mrp: Math.max(Math.round(priceRupees * 100), Math.round(mrpRupees * 100)),
        stock: Math.max(0, Math.round(Number(cells[col("stock")] ?? 0))),
        description: cells[col("description")] ?? `${name} imported from CSV. This product uses generated local artwork.`,
        tags: (cells[col("tags")] ?? "").split("|").map((tag) => tag.trim()).filter(Boolean),
        status: cells[col("status")] === "draft" ? "draft" : "active",
        featured: false,
      });
      created += 1;
    }
    logActivity(`CSV import added ${created} products`);
    toast({ title: `Imported ${created} products`, variant: created > 0 ? "success" : "error" });
  }

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description={`${products.length} total · ${products.filter((product) => product.status === "active").length} active. Prices are stored in paise.`}
        actions={
          <>
            <label className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-transparent px-4 text-sm font-medium hover:bg-surface-2">
              <Upload className="h-4 w-4" aria-hidden /> Import CSV
              <input
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void importCsv(file);
                  event.target.value = "";
                }}
              />
            </label>
            <Button variant="secondary" onClick={exportCsv}>
              <Download className="h-4 w-4" aria-hidden /> Export CSV
            </Button>
            <Button onClick={openAdd}>
              <Plus className="h-4 w-4" aria-hidden /> New product
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search products…" aria-label="Search products" className="h-10 pl-9" />
        </div>
        <Select value={category} onChange={(event) => { setCategory(event.target.value); setPage(1); }} aria-label="Category filter" className="h-10 w-44">
          <option value="all">All categories</option>
          {categories.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </Select>
        <Select value={status} onChange={(event) => { setStatus(event.target.value as "all" | ProductStatus); setPage(1); }} aria-label="Status filter" className="h-10 w-36">
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
        </Select>
        <Select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort" className="h-10 w-40">
          <option value="newest">Newest</option>
          <option value="name">Name A–Z</option>
          <option value="price-asc">Price ↑</option>
          <option value="price-desc">Price ↓</option>
          <option value="stock">Stock low→high</option>
        </Select>
      </div>

      {selected.length > 0 ? (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/8 px-3.5 py-2 text-xs">
          <span className="font-medium">{selected.length} selected</span>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setSelected([])}>Clear</Button>
            <Button size="sm" variant="danger" onClick={() => setBulkConfirm(true)}>Delete selected</Button>
          </div>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState icon={Package} title="No products match" description="Try a different search, category or status." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[860px] text-sm">
            <caption className="sr-only">Products</caption>
            <thead>
              <tr className="border-b border-border text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                <th scope="col" className="w-10 p-3">
                  <input
                    type="checkbox"
                    aria-label="Select all on page"
                    checked={visible.length > 0 && visible.every((product) => selected.includes(product.id))}
                    onChange={(event) => {
                      const pageIds = visible.map((product) => product.id);
                      setSelected(event.target.checked
                        ? [...new Set([...selected, ...pageIds])]
                        : selected.filter((id) => !pageIds.includes(id)));
                    }}
                    className="h-4 w-4 rounded accent-[var(--primary)]"
                  />
                </th>
                <th scope="col" className="p-3">Product</th>
                <th scope="col" className="p-3">Category</th>
                <th scope="col" className="p-3 text-right">Price</th>
                <th scope="col" className="p-3 text-right">Stock</th>
                <th scope="col" className="p-3">Status</th>
                <th scope="col" className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map((product) => (
                <tr key={product.id} className="hover:bg-surface-2/50">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      aria-label={`Select ${product.name}`}
                      checked={selected.includes(product.id)}
                      onChange={(event) => {
                        setSelected(event.target.checked
                          ? [...selected, product.id]
                          : selected.filter((id) => id !== product.id));
                      }}
                      className="h-4 w-4 rounded accent-[var(--primary)]"
                    />
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-11 w-9 shrink-0 overflow-hidden rounded-md border border-border bg-surface-2">
                        <Image src={product.images[0]} alt={product.name} fill sizes="36px" className="object-cover" />
                      </div>
                      <div className="min-w-0">
                        <p className="max-w-56 truncate font-medium">{product.name}</p>
                        <p className="truncate font-mono text-[10px] text-muted-foreground">{product.slug}</p>
                        <p className="text-[10px] text-muted-foreground">{seedBrands.find((brand) => brand.id === product.brandId)?.name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3 text-muted-foreground">{categories.find((item) => item.id === product.categoryId)?.name}</td>
                  <td className="p-3 text-right">
                    <p className="font-medium">{format(product.price)}</p>
                    {product.mrp > product.price ? <p className="text-[10px] text-muted-foreground line-through">{format(product.mrp)}</p> : null}
                  </td>
                  <td className="p-3 text-right">
                    <span className={product.stock === 0 ? "font-semibold text-danger" : product.stock <= 5 ? "font-semibold text-warning" : ""}>{product.stock}</span>
                  </td>
                  <td className="p-3">
                    <Badge variant={product.status === "active" ? "success" : "outline"}>{product.status}</Badge>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <Button size="icon-sm" variant="ghost" aria-label={`Edit ${product.name}`} onClick={() => openEdit(product)}><Pencil className="h-3.5 w-3.5" aria-hidden /></Button>
                      <Button size="icon-sm" variant="ghost" aria-label={`Duplicate ${product.name}`} onClick={() => { duplicateProduct(product.id); toast({ title: "Duplicated as draft" }); }}><Copy className="h-3.5 w-3.5" aria-hidden /></Button>
                      <Button size="icon-sm" variant="ghost" aria-label={`Toggle status ${product.name}`} onClick={() => toggleStatus(product.id)}>{product.status === "active" ? "◐" : "◑"}</Button>
                      <Button size="icon-sm" variant="ghost" className="text-danger" aria-label={`Delete ${product.name}`} onClick={() => setRemoving(product)}><Trash2 className="h-3.5 w-3.5" aria-hidden /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4">
        <Pagination page={pageSafe} totalPages={totalPages} onChange={setPage} />
      </div>

      {/* ------------------------------ product form ----------------------------- */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? `Edit ${editing.name}` : "New product"} size="lg">
        <form onSubmit={saveProduct} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="prod-name">Name</Label>
            <Input id="prod-name" value={form.name} onChange={(event) => setField("name", event.target.value)} placeholder="Product name" invalid={Boolean(formErrors.name)} />
            <FieldError>{formErrors.name}</FieldError>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="prod-category">Category</Label>
              <Select id="prod-category" value={form.categoryId} onChange={(event) => setField("categoryId", event.target.value)} invalid={Boolean(formErrors.categoryId)}>
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>{item.name}</option>
                ))}
              </Select>
              <FieldError>{formErrors.categoryId}</FieldError>
            </div>
            <div>
              <Label htmlFor="prod-brand">Brand</Label>
              <Select id="prod-brand" value={form.brandId} onChange={(event) => setField("brandId", event.target.value)} invalid={Boolean(formErrors.brandId)}>
                {seedBrands.map((brand) => (
                  <option key={brand.id} value={brand.id}>{brand.name}</option>
                ))}
              </Select>
              <FieldError>{formErrors.brandId}</FieldError>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="prod-price">Price (₹)</Label>
              <Input id="prod-price" type="number" min={1} step="0.01" value={form.priceRupees} onChange={(event) => setField("priceRupees", event.target.value)} invalid={Boolean(formErrors.priceRupees)} />
              <FieldError>{formErrors.priceRupees}</FieldError>
            </div>
            <div>
              <Label htmlFor="prod-mrp">MRP (₹)</Label>
              <Input id="prod-mrp" type="number" min={1} step="0.01" value={form.mrpRupees} onChange={(event) => setField("mrpRupees", event.target.value)} invalid={Boolean(formErrors.mrpRupees)} />
              <FieldError>{formErrors.mrpRupees}</FieldError>
            </div>
            <div>
              <Label htmlFor="prod-stock">Stock</Label>
              <Input id="prod-stock" type="number" min={0} value={form.stock} onChange={(event) => setField("stock", event.target.value)} invalid={Boolean(formErrors.stock)} />
              <FieldError>{formErrors.stock}</FieldError>
            </div>
          </div>

          <div>
            <Label htmlFor="prod-description">Description</Label>
            <Textarea id="prod-description" value={form.description} onChange={(event) => setField("description", event.target.value)} placeholder="At least 20 characters" invalid={Boolean(formErrors.description)} />
            <FieldError>{formErrors.description}</FieldError>
          </div>

          <div>
            <Label htmlFor="prod-tags">Tags (comma separated)</Label>
            <Input id="prod-tags" value={form.tags} onChange={(event) => setField("tags", event.target.value)} placeholder="wireless, premium, gift" />
          </div>

          <div className="flex flex-wrap gap-4">
            <div>
              <Label htmlFor="prod-status">Status</Label>
              <Select id="prod-status" value={form.status} onChange={(event) => setField("status", event.target.value as ProductStatus)} className="w-36">
                <option value="active">Active</option>
                <option value="draft">Draft</option>
              </Select>
            </div>
            <div className="pt-6">
              <Checkbox label="Featured on home page" checked={form.featured} onChange={(event) => setField("featured", event.target.checked)} />
            </div>
          </div>

          <p className="rounded-lg bg-surface-2 px-3 py-2 text-[11px] text-muted-foreground">
            New products default to <code>/products/fallback-&lt;category&gt;-1.*</code> if no custom image URLs are added below.
          </p>

          <fieldset className="space-y-2 rounded-xl border border-border p-3">
            <legend className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Images & Ordering
            </legend>
            {editImages.length > 0 ? (
              <ul className="space-y-1.5">
                {editImages.map((imgUrl, index) => (
                  <li key={`${imgUrl}-${index}`} className="flex items-center gap-2 rounded-lg border border-border bg-surface-2/60 p-2 text-xs">
                    <span className="w-5 text-center font-mono text-[10px] text-muted-foreground">{index + 1}</span>
                    <span className="min-w-0 flex-1 truncate font-mono text-[11px]">{imgUrl}</span>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={index === 0}
                      aria-label="Move image up"
                      onClick={() => {
                        const next = [...editImages];
                        [next[index - 1], next[index]] = [next[index], next[index - 1]];
                        setEditImages(next);
                      }}
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      disabled={index === editImages.length - 1}
                      aria-label="Move image down"
                      onClick={() => {
                        const next = [...editImages];
                        [next[index + 1], next[index]] = [next[index], next[index + 1]];
                        setEditImages(next);
                      }}
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      className="text-danger"
                      aria-label="Remove image"
                      onClick={() => setEditImages(editImages.filter((_, i) => i !== index))}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="flex gap-2">
              <Input
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder="/products/p01-1.jpg"
                aria-label="Add image path"
                className="h-9 text-xs"
              />
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => {
                  const clean = newImageUrl.trim();
                  if (!clean) return;
                  setEditImages([...editImages, clean]);
                  setNewImageUrl("");
                }}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden /> Add image
              </Button>
            </div>
          </fieldset>

          <fieldset className="space-y-3 rounded-xl border border-border p-3">
            <legend className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              SEO Metadata
            </legend>
            {editing ? (
              <div>
                <Label htmlFor="prod-slug">URL Slug</Label>
                <Input
                  id="prod-slug"
                  value={form.slug}
                  onChange={(e) => setField("slug", e.target.value)}
                  className="h-9 font-mono text-xs"
                />
              </div>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="prod-meta-title">Meta title</Label>
                <Input
                  id="prod-meta-title"
                  value={form.metaTitle}
                  onChange={(e) => setField("metaTitle", e.target.value)}
                  placeholder="Optional SEO title"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <Label htmlFor="prod-meta-desc">Meta description</Label>
                <Input
                  id="prod-meta-desc"
                  value={form.metaDescription}
                  onChange={(e) => setField("metaDescription", e.target.value)}
                  placeholder="Optional SEO summary"
                  className="h-9 text-xs"
                />
              </div>
            </div>
          </fieldset>

          {editing && editVariants ? (
            <fieldset className="space-y-2 rounded-xl border border-border p-3">
              <legend className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Variants & SKUs</legend>
              {editVariants.map((variant, index) => (
                <div key={variant.id} className="grid gap-2 sm:grid-cols-[1fr_110px_80px_80px_70px_auto]">
                  <Input
                    value={variant.name}
                    aria-label={`Variant ${index + 1} name`}
                    onChange={(event) => setEditVariants(editVariants.map((v, i) => (i === index ? { ...v, name: event.target.value } : v)))}
                    className="h-9 text-xs"
                  />
                  <Input
                    value={variant.sku}
                    aria-label={`Variant ${index + 1} SKU`}
                    placeholder="SKU"
                    onChange={(event) => setEditVariants(editVariants.map((v, i) => (i === index ? { ...v, sku: event.target.value } : v)))}
                    className="h-9 font-mono text-xs"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={variant.price / 100}
                    aria-label={`Variant ${index + 1} price in rupees`}
                    onChange={(event) => setEditVariants(editVariants.map((v, i) => (i === index ? { ...v, price: Math.round(Number(event.target.value) * 100) } : v)))}
                    className="h-9 text-xs"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={variant.mrp / 100}
                    aria-label={`Variant ${index + 1} MRP in rupees`}
                    onChange={(event) => setEditVariants(editVariants.map((v, i) => (i === index ? { ...v, mrp: Math.round(Number(event.target.value) * 100) } : v)))}
                    className="h-9 text-xs"
                  />
                  <Input
                    type="number"
                    min={0}
                    value={variant.stock}
                    aria-label={`Variant ${index + 1} stock`}
                    onChange={(event) => setEditVariants(editVariants.map((v, i) => (i === index ? { ...v, stock: Math.round(Number(event.target.value)) } : v)))}
                    className="h-9 text-xs"
                  />
                  <button
                    type="button"
                    aria-label={`Remove variant ${variant.name}`}
                    disabled={editVariants.length <= 1}
                    onClick={() => setEditVariants(editVariants.filter((_, i) => i !== index))}
                    className="rounded-lg p-2 text-muted-foreground hover:bg-danger/10 hover:text-danger disabled:opacity-30"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              ))}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setEditVariants([
                    ...editVariants,
                    {
                      id: `${editing.id}-v${editVariants.length + 1}`,
                      name: `Option ${editVariants.length + 1}`,
                      price: editing.price,
                      mrp: editing.mrp,
                      stock: 0,
                      sku: `${editing.id.toUpperCase()}-V${editVariants.length + 1}`,
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" aria-hidden /> Add variant
              </Button>
            </fieldset>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? "Save changes" : "Create product"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) {
            removeProduct(removing.id);
            logActivity(`Deleted product ${removing.name}`);
            toast({ title: "Product deleted", description: removing.name });
          }
        }}
        title="Delete product?"
        description={removing ? `Permanently remove "${removing.name}" from the catalogue?` : ""}
        confirmLabel="Delete"
      />

      <ConfirmDialog
        open={bulkConfirm}
        onClose={() => setBulkConfirm(false)}
        onConfirm={() => {
          bulkRemove(selected);
          toast({ title: `Deleted ${selected.length} products` });
          setSelected([]);
        }}
        title={`Delete ${selected.length} products?`}
        description="This cannot be undone. Reset demo data from Settings to restore."
        confirmLabel="Delete all selected"
      />
    </div>
  );
}

function csv(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === "," && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function downloadCsv(filename: string, rows: string[][]) {
  const blob = new Blob([rows.map((row) => row.join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export { downloadCsv };
