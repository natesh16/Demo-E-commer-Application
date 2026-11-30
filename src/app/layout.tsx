import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  metadataBase: new URL("https://shopverse-demo.example.com"),
  title: {
    default: "Shopverse — Considered goods, delivered beautifully",
    template: "%s · Shopverse",
  },
  description:
    "Shopverse is a premium frontend-only e-commerce demo: 60 products, a full cart and checkout, customer accounts and a working admin dashboard. Everything runs in your browser.",
  keywords: [
    "e-commerce demo",
    "Next.js storefront",
    "frontend portfolio",
    "Zustand",
    "React",
    "Shopverse",
  ],
  authors: [{ name: "Shopverse" }],
  openGraph: {
    title: "Shopverse — Considered goods, delivered beautifully",
    description:
      "A fully interactive, frontend-only commerce demo with cart, checkout, accounts and admin.",
    type: "website",
    siteName: "Shopverse",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Shopverse — Considered goods, delivered beautifully",
    description:
      "A fully interactive, frontend-only commerce demo with cart, checkout, accounts and admin.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0c" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
