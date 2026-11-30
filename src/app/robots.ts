import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/account", "/checkout", "/cart", "/wishlist", "/api"],
      },
    ],
    sitemap: "https://eatwallet-demo.example.com/sitemap.xml",
  };
}
