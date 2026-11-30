"use client";

import { useState } from "react";
import { Download, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Badge, Button, Checkbox, Input, Label, Select, Switch } from "@/components/ui/primitives";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { downloadCsv } from "@/components/admin/admin-products";
import { useCmsStore } from "@/store/cms";
import { useCategoriesStore } from "@/store/categories";
import { useProductsStore } from "@/store/products";
import { useNewsletterStore } from "@/store/newsletter";
import { useActivityStore } from "@/store/inventory";
import { toast } from "@/store/toasts";

export function AdminCms() {
  const announcement = useCmsStore((s) => s.announcement);
  const updateAnnouncement = useCmsStore((s) => s.updateAnnouncement);
  const heroSlides = useCmsStore((s) => s.heroSlides);
  const addHeroSlide = useCmsStore((s) => s.addHeroSlide);
  const updateHeroSlide = useCmsStore((s) => s.updateHeroSlide);
  const removeHeroSlide = useCmsStore((s) => s.removeHeroSlide);
  const featuredCategoryIds = useCmsStore((s) => s.featuredCategoryIds);
  const setFeaturedCategoryIds = useCmsStore((s) => s.setFeaturedCategoryIds);
  const promoCollections = useCmsStore((s) => s.promoCollections);
  const addPromoCollection = useCmsStore((s) => s.addPromoCollection);
  const updatePromoCollection = useCmsStore((s) => s.updatePromoCollection);
  const removePromoCollection = useCmsStore((s) => s.removePromoCollection);
  const dealProductId = useCmsStore((s) => s.dealProductId);
  const setDealProductId = useCmsStore((s) => s.setDealProductId);
  const resetCms = useCmsStore((s) => s.reset);

  const categories = useCategoriesStore((s) => s.categories);
  const products = useProductsStore((s) => s.products);
  const subscribers = useNewsletterStore((s) => s.subscribers);
  const logActivity = useActivityStore((s) => s.log);

  const [newPromoTitle, setNewPromoTitle] = useState("");
  const [newPromoHref, setNewPromoHref] = useState("/products");

  function exportSubscribers() {
    downloadCsv("shopverse-subscribers.csv", [
      ["email"],
      ...subscribers.map((email: string) => [email]),
    ]);
    toast({ title: "Subscribers exported", description: `${subscribers.length} emails` });
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Storefront CMS & Marketing"
        description="Manage announcement bar, homepage hero slides, featured categories, promo collections, Deal of the Day, and newsletter subscribers."
        actions={
          <Button
            variant="outline"
            onClick={() => {
              resetCms();
              logActivity("Reset storefront CMS to defaults");
              toast({ title: "CMS reset to defaults" });
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden /> Reset CMS
          </Button>
        }
      />

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Announcement bar</h2>
          <Switch
            label="Show announcement bar"
            checked={announcement.enabled}
            onChange={(enabled) => updateAnnouncement({ enabled })}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="ann-left">Left message</Label>
            <Input
              id="ann-left"
              value={announcement.leftText}
              onChange={(e) => updateAnnouncement({ leftText: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="ann-center">Center message</Label>
            <Input
              id="ann-center"
              value={announcement.centerText}
              onChange={(e) => updateAnnouncement({ centerText: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="ann-right">Right CTA text</Label>
            <Input
              id="ann-right"
              value={announcement.rightText}
              onChange={(e) => updateAnnouncement({ rightText: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="ann-href">CTA link</Label>
            <Input
              id="ann-href"
              value={announcement.href}
              onChange={(e) => updateAnnouncement({ href: e.target.value })}
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Hero slides ({heroSlides.length})</h2>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              addHeroSlide({
                eyebrow: "Featured · Collection",
                title: "Designed for every day.",
                description: "Explore curated hardware and essentials built to last.",
                productId: products[0]?.id ?? "p01",
                href: "/products",
                cta: "Explore collection",
                active: true,
              });
              toast({ title: "Added hero slide", variant: "success" });
            }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden /> Add slide
          </Button>
        </div>

        <div className="space-y-3">
          {heroSlides.map((slide) => (
            <div key={slide.id} className="space-y-3 rounded-xl border border-border bg-surface-2/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant={slide.active ? "success" : "outline"}>
                  {slide.active ? "Active" : "Hidden"}
                </Badge>
                <div className="flex items-center gap-2">
                  <Checkbox
                    label="Visible"
                    checked={slide.active}
                    onChange={(e) => updateHeroSlide(slide.id, { active: e.target.checked })}
                  />
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="text-danger"
                    disabled={heroSlides.length <= 1}
                    aria-label="Remove hero slide"
                    onClick={() => removeHeroSlide(slide.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Eyebrow</Label>
                  <Input
                    value={slide.eyebrow}
                    onChange={(e) => updateHeroSlide(slide.id, { eyebrow: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Headline</Label>
                  <Input
                    value={slide.title}
                    onChange={(e) => updateHeroSlide(slide.id, { title: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Spotlight product</Label>
                  <Select
                    value={slide.productId}
                    onChange={(e) => updateHeroSlide(slide.id, { productId: e.target.value })}
                  >
                    {products.slice(0, 30).map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Button CTA / Link</Label>
                  <div className="flex gap-2">
                    <Input
                      value={slide.cta}
                      onChange={(e) => updateHeroSlide(slide.id, { cta: e.target.value })}
                    />
                    <Input
                      value={slide.href}
                      onChange={(e) => updateHeroSlide(slide.id, { href: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-3 rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold">Featured homepage categories</h2>
          <p className="text-xs text-muted-foreground">Choose which active categories appear on the homepage grid.</p>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((cat) => {
              const checked = featuredCategoryIds.includes(cat.id);
              return (
                <Checkbox
                  key={cat.id}
                  label={cat.name}
                  checked={checked}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...featuredCategoryIds, cat.id]
                      : featuredCategoryIds.filter((id) => id !== cat.id);
                    setFeaturedCategoryIds(next);
                  }}
                />
              );
            })}
          </div>
        </section>

        <section className="space-y-3 rounded-2xl border border-border bg-surface p-5">
          <h2 className="text-sm font-semibold">Deal of the Day spotlight</h2>
          <p className="text-xs text-muted-foreground">
            Pick a specific product to feature or leave automatic (highest discount).
          </p>
          <Select
            aria-label="Deal of the day product"
            value={dealProductId ?? ""}
            onChange={(e) => setDealProductId(e.target.value || null)}
          >
            <option value="">Automatic (highest discount)</option>
            {products
              .filter((p) => p.status === "active")
              .map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
          </Select>
        </section>
      </div>

      <section className="space-y-4 rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-sm font-semibold">Promotional collections ({promoCollections.length})</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {promoCollections.map((promo) => (
            <div key={promo.id} className="space-y-2.5 rounded-xl border border-border bg-surface-2/50 p-4">
              <div className="flex items-center justify-between">
                <Checkbox
                  label="Active"
                  checked={promo.active}
                  onChange={(e) => updatePromoCollection(promo.id, { active: e.target.checked })}
                />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  className="text-danger"
                  aria-label="Delete collection"
                  onClick={() => removePromoCollection(promo.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </Button>
              </div>
              <Input
                value={promo.title}
                onChange={(e) => updatePromoCollection(promo.id, { title: e.target.value })}
                aria-label="Collection title"
              />
              <Input
                value={promo.copy}
                onChange={(e) => updatePromoCollection(promo.id, { copy: e.target.value })}
                aria-label="Collection description"
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  value={promo.href}
                  onChange={(e) => updatePromoCollection(promo.id, { href: e.target.value })}
                  aria-label="Collection link"
                />
                <Input
                  value={promo.image}
                  onChange={(e) => updatePromoCollection(promo.id, { image: e.target.value })}
                  aria-label="Collection image"
                />
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 border-t border-border pt-3">
          <Input
            value={newPromoTitle}
            onChange={(e) => setNewPromoTitle(e.target.value)}
            placeholder="New collection title…"
            className="max-w-xs"
          />
          <Input
            value={newPromoHref}
            onChange={(e) => setNewPromoHref(e.target.value)}
            placeholder="/products?sale=1"
            className="max-w-xs"
          />
          <Button
            variant="secondary"
            onClick={() => {
              if (!newPromoTitle.trim()) return;
              addPromoCollection({
                eyebrow: "Collection",
                title: newPromoTitle.trim(),
                copy: "Curated picks from across the store.",
                href: newPromoHref.trim() || "/products",
                image: "/products/p01-1.jpg",
                active: true,
              });
              setNewPromoTitle("");
              toast({ title: "Collection added", variant: "success" });
            }}
          >
            <Plus className="h-4 w-4" aria-hidden /> Add collection
          </Button>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Newsletter subscribers ({subscribers.length})</h2>
            <p className="text-xs text-muted-foreground">Collected from storefront newsletter forms.</p>
          </div>
          <Button variant="secondary" size="sm" onClick={exportSubscribers} disabled={subscribers.length === 0}>
            <Download className="h-4 w-4" aria-hidden /> Export CSV
          </Button>
        </div>
        {subscribers.length === 0 ? (
          <p className="text-xs text-muted-foreground">No subscribers yet in this browser session.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {subscribers.map((email) => (
              <Badge key={email} variant="outline">{email}</Badge>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
