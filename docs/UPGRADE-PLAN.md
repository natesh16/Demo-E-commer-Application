# Upgrade Plan — Shopverse

> Target: Apple-inspired Premium Minimal UI/UX + Complete Commerce, Account, Admin & Business Logic Upgrade  
> Constraint: Upgrade existing Next.js 16 + React 19 + TypeScript + Tailwind 4 + Zustand architecture in place without breaking existing routes, storage compatibility, or frontend-only SSG invariants.

---

## Architectural Guardrails

1. **Preserve Existing Architecture**: Keep Next.js 16 App Router (`(shop)`, `(account)`, `admin`), Zustand persisted stores, integer **paise** money engine, `useHydrated()` SSR safety, and local `/products/*` assets.
2. **Maintain Storage Compatibility**: Upgrade Zustand `migrate` hooks so existing valid user state (cart, orders, addresses, auth) upgrades gracefully across `SEED_VERSION` bumps instead of wiping user data unnecessarily.
3. **Pure Logic First**: Keep all pricing, validation, cart, order, inventory, reservation, and analytics date-filtering helpers pure and unit-tested under `src/lib/commerce/`.

---

## Phased Execution Roadmap

### Phase 1: Existing Application Audit *(Complete)*
- Inspect entire codebase, stores, pure engines, UI, routes, tests, and CI.
- Deliver `docs/CURRENT-ARCHITECTURE.md`, `docs/EXISTING-FEATURE-AUDIT.md`, `docs/UPGRADE-PLAN.md`, `docs/UPGRADE-PROGRESS.md`.

### Phase 2: Global Design System & Theme Upgrade
- **Tokens (`src/app/globals.css`)**:
  - Primary bg `#FFFFFF`, secondary bg `#F5F5F7`, primary text `#171717`, secondary text `#737373`, border `#E5E5E5`, primary/accent `#2563EB`, success `#16A34A`, warning `#D97706`, error `#DC2626` (plus refined high-contrast `.dark` palette).
  - Load `Inter` via `next/font/google` (fallback to system sans) in `src/app/layout.tsx` with clean typographic scale and tracking.
  - Remove loud decorative gradients (`mesh-bg`, pink/purple announcement bar, gradient-heavy cards) in favor of Apple-minimal whitespace, `1px` crisp borders, subtle elevation, and restrained `200ms` transitions.
- **Primitives & Overlays (`src/components/ui/primitives.tsx`, `overlays.tsx`, `toast.tsx`)**:
  - Modernize `Button`, `Badge`, `Card`, `Input`, `Textarea`, `Select`, `Tabs`, `Skeleton`, `EmptyState`, `ErrorState`, `Pagination`, `Modal`, `Drawer`, `ConfirmDialog`, `ToastViewport`.
  - Update `/design` specimen page (`src/components/design/design-system.tsx`) to reflect the new design tokens.

### Phase 3: Customer Storefront & Homepage CMS
- **CMS Store (`src/store/cms.ts`)**:
  - Manage announcement bar text/link/visibility, hero slides, featured category IDs, promotional collections/banners, and curated testimonials/brand showcase dynamically (seeded cleanly, editable from Admin, persisted in `shopverse:v1:cms`).
- **Storefront Layout (`src/components/layout/navbar.tsx`, `footer.tsx`, `mini-cart.tsx`)**:
  - Minimal announcement bar, Apple-inspired crisp header with category navigation (including nested subcategories), inline debounced search trigger, clean footer.
- **Homepage (`src/components/home/home-page.tsx`)**:
  - Editorial hero banner/carousel driven by CMS, featured categories (with category imagery support), Trending, New Arrivals, Best Sellers, Promotional Collections, Featured Brands, Customer Testimonials, Newsletter.

### Phase 4: Product Catalog, PDP & Search Upgrade
- **Data Model (`src/data/types.ts`, `src/store/categories.ts`)**:
  - Support optional `parentId`, `image`, `status` (`active` | `inactive`), `seo` on `Category`.
  - Support optional `image` on `Variant`, `seo` (`metaTitle`, `metaDescription`) on `Product`.
- **Catalog (`src/components/product/catalog-view.tsx`)**:
  - Resolve both category `slug` and `id` cleanly, support nested parent -> child category filtering, add debounced search input with live autocomplete dropdown (product previews, category suggestions, recent & popular searches, no-result recommendations), sync `?q=` across navigation.
- **Search (`src/components/layout/command-palette.tsx` + shared search helper)**:
  - Consolidate search ranking/suggestions/history into a shared pure helper + unified storage key (`STORAGE_KEYS.recentSearches`).
- **Product Detail (`src/components/product/product-detail.tsx`)**:
  - Interactive image zoom/lightbox modal, variant-specific image switching (falls back to gallery when unset), dynamic selected-variant SKU in header & Specs tab, clear shipping & 7-day return details.

### Phase 5: Shopping Cart & Checkout Workflow Upgrade
- **Cart (`src/lib/commerce/cart.ts`, `src/store/cart.ts`, `src/components/cart/cart-view.tsx`)**:
  - Fix `updateCartQuantity` when `stock === 0`; re-validate stock on `toggleSaved(..., false)`; support variant switching inside cart; implement guest-to-authenticated user cart merge on login/register.
- **Checkout (`src/store/checkout.ts`, `src/components/checkout/checkout-view.tsx`)**:
  - Steps: Customer details -> Shipping address -> Billing address (with "Same as shipping" toggle) -> Delivery method -> Order summary -> Payment -> Confirmation.
  - Enforce `isValidLuhn` on cards (supporting 15-digit Amex + 16-digit cards), enforce COD limit (≤ ₹20,000), refresh `paymentLabel` on tab changes, add simulated payment failure + retry recovery flow, add idempotent `placedOrderId` / submission token to prevent duplicate orders, sync new/guest customers into `useCustomersStore`, and reserve/re-validate live stock at submission.

### Phase 6: Customer Account Redesign
- **Account Shell & Views (`src/components/account/*`)**:
  - Clean minimal sidebar + mobile navigation.
  - Add **Password & Security** (hashed password change, active session info), **Notification Preferences** (order updates, promotions, restock alerts), and **Recently Viewed** section inside Account.
  - Enforce order/invoice ownership checks (`order.userId === user.id || order.email === user.email || user.role === "admin"`).

### Phase 7: Admin Dashboard & CMS Upgrade
- **Analytics & Overview (`src/components/admin/admin-analytics.tsx`, `admin-overview.tsx`)**:
  - Add date range presets (`Today`, `Yesterday`, `7d`, `30d`, `This month`, `Last month`, `Custom`) wired to real `orders` & `customers` state; display total revenue, orders, customers, AOV, pending/completed/cancelled orders, low stock, best-selling products, category performance, and payment distribution.
- **Products (`src/components/admin/admin-products.tsx`, `src/store/products.ts`)**:
  - Fix `updateProduct` variant overwrite bug; add structured form sections (Basic, Pricing & Inventory, Multiple Images + Reordering, Variants & SKUs, Status/Featured, SEO metadata).
- **Categories (`src/components/admin/admin-categories.tsx`, `src/store/categories.ts`)**:
  - Parent/child hierarchy, category image, active/inactive toggle, display order, SEO metadata, safe deletion guard/reassignment.
- **Orders & Inventory (`src/components/admin/admin-orders.tsx`, `admin-order-detail.tsx`, `admin-inventory.tsx`)**:
  - Add order pagination, remove dead state, show billing address & refund status, enforce legal transitions, track stock reservations (`reservedStock`), reuse `src/lib/csv.ts` (eliminating duplicate CSV code).
- **CMS / Marketing (`src/components/admin/admin-cms.tsx` or Marketing tab)**:
  - Manage homepage banners, hero slides, featured categories, collections, and newsletter subscribers alongside Coupons.

### Phase 8: Backend/Domain Business Logic & Security Hardening
- **Pure Commerce Engine (`src/lib/commerce/*`)**:
  - Authoritative catalog price/active-status/stock verification inside `placeOrder` & `createVerifiedOrder` so caller-supplied prices are never trusted.
  - Atomic-style stock reservation + non-negative stock rejection (`throw` / error result instead of silent `Math.max(0, ...)`).
  - Duplicate order / idempotency key protection.
  - 7-day return eligibility enforcement in `requestReturn`.
  - Consistent password hashing utility (`src/lib/crypto.ts` using deterministic salted SHA-256 / Web Crypto subtle fallback for demo auth — eliminating raw plaintext passwords in `localStorage` while keeping existing demo logins working).
  - Unify all storage keys into `STORAGE_KEYS` so `resetDemoData()` clears 100% of app state.

### Phase 9: Performance, Responsiveness & Accessibility
- Audit responsive breakpoints (`375px` mobile -> `768px` tablet -> `1280px+` desktop) for zero horizontal overflow.
- Memoize analytics aggregations and catalog search/filtering; ensure debounced search and zero layout shift skeletons.
- Verify WCAG AA contrast on `#FFFFFF` / `#F5F5F7` / `#171717` / `#2563EB` and keyboard/screen-reader accessibility.

### Phase 10: Complete Testing & Verification
- Expand Vitest unit/integration tests for every new/fixed helper (`updateProduct` variants, cart merge, `isValidLuhn`, order ownership, idempotent checkout, stock reservation, date-range analytics, password hashing, CMS store).
- Update & expand Playwright E2E tests covering customer & admin flows, mobile responsiveness, console/hydration error checks.
- Run full quality gates: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and `npm run e2e`.
