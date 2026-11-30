import type { MetadataRoute } from "next";
import { seedProducts, seedCategories } from "@/data/seed";

const BASE = "https://eatwallet-demo.example.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/products",
    "/search",
    "/track",
    "/help",
    "/coupons",
    "/compare",
    "/design",
    "/about-project",
    "/login",
    "/register",
  ].map((path) => ({
    url: `${BASE}${path || "/"}`,
    lastModified: new Date("2026-10-01"),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  const categoryRoutes = seedCategories.map((category) => ({
    url: `${BASE}/products?category=${category.slug}`,
    lastModified: new Date("2026-10-01"),
    changeFrequency: "weekly" as const,
    priority: 0.6,
  }));

  const productRoutes = seedProducts.map((product) => ({
    url: `${BASE}/products/${product.slug}`,
    lastModified: new Date(product.createdAt),
    changeFrequency: "weekly" as const,
    priority: product.featured ? 0.8 : 0.6,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
