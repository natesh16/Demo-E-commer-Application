# Current Architecture — Shopverse

> Audited: 2026-11-30  
> Workspace: `d:\E-commers\shopverse`

## 1. Stack & Runtime Model

Shopverse is a **100% client-side, frontend-only** e-commerce platform built with Next.js App Router:

- **Framework**: Next.js `16.4.6` (Turbopack) + React `19.3.0` + TypeScript `^5` (`strict` mode)
- **Styling & UI**: Tailwind CSS `4.3.3`, custom semantic CSS tokens in `src/app/globals.css`, `lucide-react` icons, `next-themes` (light/dark/system), `framer-motion` (home page transitions), `recharts` (admin charts)
- **Forms & Validation**: `react-hook-form` + `@hookform/resolvers` + `zod` (`^4.6.7`)
- **State & Persistence**: `zustand` (`^5.1.0`) with `persist` middleware backed by `localStorage` and `sessionStorage` under prefix `shopverse:v1`
- **Testing & CI**: Vitest `4.1.12` + Testing Library + `jsdom` (unit/integration), Playwright `1.65.1` (E2E Chromium), ESLint `9` (`eslint-config-next`), GitHub Actions (`.github/workflows/ci.yml`)
- **Backend / Database / Network**: None by design. No `src/app/api/`, no Server Actions for mutations, no external database, no Redis, no remote `fetch`/XHR, no Docker configuration, and no `.env` secrets required.

---

## 2. Folder Structure

```text
src/
  app/                     Next.js App Router pages, layouts, metadata, PWA/SEO routes
    (shop)/                Storefront routes wrapped by ShopShell
    (account)/             Auth & customer dashboard routes (ShopShell + AccountShell)
    admin/                 Admin console routes wrapped by AdminShell
  components/
    about/                 Portfolio/project architecture overview page
    account/               Login, register, overview, profile, addresses, orders, invoice
    admin/                 Overview, analytics, products, categories, orders, inventory, customers, coupons, settings, Recharts
    cart/                  Cart, wishlist, compare, coupons views
    checkout/              5-step checkout wizard + order success
    design/                Design system showcase (/design)
    home/                  Homepage hero, categories, rails, promo cards, deal, marquee, testimonials, newsletter
    layout/                AnnouncementBar, Navbar, MobileNav, MiniCart, CommandPalette, ChatWidget, DemoTour, Footer, PWA
    product/               ProductCard, QuickView, CatalogView, ProductDetail
    support/               HelpCenter (/help), TrackOrder (/track)
    ui/                    Reusable primitives (Button, Badge, Card, Input, Select, Tabs, etc.), overlays (Modal, Drawer, ConfirmDialog), toast
  data/
    catalog.json           60 products, 8 categories, 12 brands + local image paths
    seed/index.ts          Deterministic seeded PRNG (mulberry32) generator
    types.ts               Domain TypeScript interfaces
  hooks/
    use-currency.ts        Currency display formatter hook
  lib/
    commerce/              Pure domain engines: pricing, cart, orders, inventory, tracking
    constants.ts           App constants, delivery methods, FX display rates, GST rates, PIN ETA table, FAQs
    csv.ts                 Pure CSV serialize/download/parse utilities
    format.ts              Intl currency/date formatting, discountPercent
    schemas.ts             Zod schemas & inferred form types
    storage.ts             Storage keys registry & resetDemoData()
    utils.ts               cn, clamp, uid, slugify, titleCase, sum, percentOf, toNumber
    validation.ts          Luhn, card brand/formatting, pincode ETA, money conversions
  store/                   17 Zustand stores + hydration helper (useHydrated)
public/
  products/                60 product photos (p01-1.* .. p60-1.*) + 8 category fallbacks + legacy SVGs
  sw.js                    Offline app-shell service worker
tests/                     7 Vitest suites (70 tests)
e2e/                       6 Playwright specs + shared fixture
```

---

## 3. Routing Architecture (`src/app/`)

| Route Group / File | Routes | Rendering & Protection |
| --- | --- | --- |
| Root (`src/app/`) | `layout.tsx`, `globals.css`, `error.tsx`, `loading.tsx`, `not-found.tsx`, `offline/page.tsx`, `manifest.ts`, `robots.ts`, `sitemap.ts` | Static/metadata routes; `Providers` wraps `ThemeProvider`, `StoreHydrator`, `ToastViewport` |
| `(shop)/` | `/`, `/products`, `/products/[slug]`, `/search`, `/cart`, `/checkout`, `/checkout/success`, `/compare`, `/coupons`, `/wishlist`, `/track`, `/help`, `/about-project`, `/design` | Public; `/products/[slug]` pre-rendered via `generateStaticParams` (60 seed slugs); `/search`, `/checkout`, `/checkout/success`, `/track` use `Suspense` for `useSearchParams` |
| `(account)/` | `/login`, `/register`, `/account`, `/account/profile`, `/account/addresses`, `/account/orders`, `/account/orders/[id]`, `/account/orders/[id]/invoice` | `/account/*` wrapped in `AccountShell` (client auth redirect to `/login`) + `robots: { index: false, follow: false }` |
| `admin/` | `/admin`, `/admin/products`, `/admin/categories`, `/admin/orders`, `/admin/orders/[id]`, `/admin/customers`, `/admin/coupons`, `/admin/inventory`, `/admin/analytics`, `/admin/settings` | Wrapped in `AdminShell` (client role check `user.role === "admin"`; non-admins redirected to `/account` or `/login`) |

---

## 4. State, Persistence & Hydration

- **Pattern**: Every persisted Zustand store uses `skipHydration: true`, `version: SEED_VERSION`, `migrate`, and `partialize`.
- **Rehydration**: `StoreHydrator` (`src/components/store-hydrator.tsx`) rehydrates all persisted stores inside a mount `useEffect`. UI components read `useHydrated()` (`useSyncExternalStore`) to prevent SSR/client hydration mismatches.
- **Storage Partitioning**:
  - `localStorage` (`shopverse:v1:*`): `cart`, `wishlist`, `auth`, `orders`, `products`, `coupons`, `inventory`, `ui`, `compare`, `recent`, `reviews`, `categories`, `newsletter`, `activity`, `addresses`, `customers`.
  - `sessionStorage` (`shopverse:v1:checkout`): checkout wizard state (`step`, `customer`, `address`, `deliveryMethod`, `paymentMethod`, `paymentLabel`, `couponCode`, `buyNowItem`, `placedOrderId`).
  - **Out-of-prefix keys** (inconsistent): `ChatWidget` (`shopverse:support-chat`), `CommandPalette` (`shopverse:recent-searches`), `NewsletterPopup` (`shopverse:newsletter-shown`).

---

## 5. Pure Business Logic (`src/lib/commerce/`)

- **`pricing.ts`**: Integer **paise** arithmetic (`₹499 = 49900`). Handles product discounts, subtotals, MRP savings, shipping (`standard` free ≥ ₹499 else ₹49, `express` ₹99, `pickup` ₹0), category GST (`12%` home/fashion, `18%` others), coupon validation (7 ordered checks), coupon discount (`percent` / `flat` / `freeShipping`), and final total.
- **`cart.ts`**: Immutable cart item operations (`addToCart`, `removeFromCart`, `updateCartQuantity`, `setSavedForLater`, `createBuyNowItem`, wishlist helpers).
- **`orders.ts`**: Finite state machine (`Placed -> Packed -> Shipped -> Out for delivery -> Delivered -> Returned`, plus `Cancelled` from `Placed`/`Packed`), `createDemoOrder`, `updateDemoOrderStatus`, `advanceDemoOrder`, `estimatedDelivery`.
- **`inventory.ts`**: Variant-level stock decrement/restock/adjustment (`updateDemoInventory`, `restockInventory`, `adjustVariantStock`, `lowStockVariants`).
- **`tracking.ts`**: Guest order lookup by normalized order number + email, stage timeline generation (`trackingStages`, `trackingProgress`).

---

## 6. Configuration & Integrations

- **`next.config.ts`**: Configures `images` (`dangerouslyAllowSVG: true`, CSP sandbox) and `turbopack.rules` for `*.css`.
- **PWA (`public/sw.js` & `src/app/manifest.ts`)**: Cache-first for `/products/*` and `/_next/static/*`, network-first with `/offline` fallback for navigation.
- **CI (`.github/workflows/ci.yml`)**: `verify` (`typecheck`, `lint`, `test`, `build`) + `e2e` (`playwright test` against production server on `:3100`).
