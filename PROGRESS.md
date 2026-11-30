# Shopverse — Progress

A running log of phase-by-phase delivery. Shopverse is a premium, **100% frontend-only** e-commerce
app: no backend, no DB, no network, no real payments. All state in `shopverse:v1:*` (localStorage /
sessionStorage).

## Status

| Phase | Scope | Status |
| --- | --- | --- |
| 0 | Scaffold, deps, strict TS, Tailwind tokens, types, constants, seed engine, art, storage | ✅ Complete |
| 1 | Persisted Zustand stores (hydration-safe) + UI primitives + overlays + toasts + hooks | ✅ Complete |
| 2 | Shop shell, navbar, mobile nav, command palette, mini-cart, chat, footer, PWA, tour | ✅ Complete |
| 3 | Home page (hero, categories, rails, countdown, marquee, testimonials, newsletter) | ✅ Complete |
| 4 | Catalogue + filters/sort/view/pagination + quick-view + product card | ✅ Complete |
| 5 | Product detail (gallery, variants, pincode, reviews, related, bought-together, recently viewed) | ✅ Complete |
| 6 | Cart + wishlist + compare + coupons | ✅ Complete |
| 7 | 5-step checkout + order placement + confirmation + printable invoice | ✅ Complete |
| 8 | Account area (auth, profile, addresses, orders, order detail, invoice) | ✅ Complete |
| 9 | Admin console (overview, products, categories, customers, orders, coupons, inventory, analytics, settings) | ✅ Complete |
| 10 | about-project, sitemap/robots/manifest/PWA, unit tests, Playwright E2E, README, CI | ✅ Complete |
| 11 | Guest order tracking, help center, design-system page, support navigation + E2E | ✅ Complete |

## Quality gates (all green)

- `npm run typecheck` — `tsc --noEmit`, strict, **0 errors**
- `npm run lint` — ESLint + React Compiler rules, **0 errors**
- `npm test` — Vitest, **70 tests** across pricing/orders/cart/inventory/tracking/format/schemas/seed/stores
- `npm run build` — Next.js production build, **95 routes** static/SSG
- `npm run e2e` — Playwright (Chromium), storefront + checkout + wishlist/compare + account/admin + support/design
- `.github/workflows/ci.yml` — typecheck · lint · unit · build · e2e

## Architecture decisions

- **Frontend-only**: no `src/app/api`, no route handlers, no server actions for data, no external
  fetch/XHR, no remote images, no backend/DB/auth/payment packages. CI-verifiable by inspection.
- **Money**: integer **paise**; display via `Intl` + symbol; GST per category (12/18%); coupon
  engine in `lib/commerce/pricing.ts` (percent/flat/free-shipping, min-order, category, usage,
  expiry, stacking); never floats for totals.
- **Hydration safety**: `skipHydration: true` + `<StoreHydrator/>` rehydrate on mount + `useHydrated()`
  gating + `useSyncExternalStore`; no sync `setState` in effects; lazy `useState`; event resets.
- **State**: Zustand `persist` → `shopverse:v1:<name>`, `version` + `migrate`, `partialize`; `resetDemoData()`.
- **Routing**: App Router, route groups `(shop)` / `(account)` / `admin`, `generateStaticParams` +
  `generateMetadata`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `offline`, `sitemap`, `robots`, `manifest`.
- **Validation**: Zod schemas in `lib/schemas.ts`, wired to React Hook Form via `@hookform/resolvers`.
- **Admin-created products**: generated local art `/products/fallback-<categoryId>-{1,2,3}.svg`.
- **Theming**: next-themes light/dark/system; design tokens; reduced-motion; WCAG AA target.
- **PWA**: `manifest.webmanifest`, `public/sw.js` app-shell cache + offline page.
- **Guest tracking**: `/track` matches order number + email against local orders only; pure helpers
  in `lib/commerce/tracking.ts`, shareable URLs (`?order=&email=`), no account required.
- **Content surfaces**: `/help` searchable FAQ + policy summary + chat entry; `/design` token and
  component catalogue wired into the footer and command palette.
- **E2E stability**: shared Playwright fixture dismisses the first-visit tour and timed newsletter
  popup so overlays cannot intercept longer flows.

## Store keys

`cart` `wishlist` `auth` `orders` `products` `coupons` `inventory` `activity` `ui` `compare`
`recent` `reviews` `categories` `newsletter` `checkout` `addresses` `customers` (+ prefix `shopverse:v1`).
Checkout uses `sessionStorage`; everything else `localStorage`.

## Seed facts

- **60** products · **8** categories · **12** brands · **24** customers · **30** orders · **10** coupons ·
  **200+** reviews · **12-month** analytics.
- Prices in JSON are rupees → converted to paise at seed. Deterministic seeded PRNG. Seed date `2026-10-01`.
- Product images `/products/p01-1.svg`…`p60-3.svg` + 24 category fallbacks = **204** local SVGs.
- Demo users `aarav@example.com/demo123`, `admin@shopverse.dev/admin123`; coupons e.g. `WELCOME10`,
  `FLAT200`, `FREESHIP`.
- Regenerate art: `npm run art`. Regenerate seed: edit `src/data/catalog.json` + bump `SEED_VERSION`.

## Known scope notes

- No server persistence by design; "real" auth/payment/shipping are simulated in-browser.
- Order timeline auto-advances every 90s in-session (+ manual "Simulate next step" / admin controls).
- Email/newsletter/"send" actions are local confirmations only.

See `README.md` for full usage.
