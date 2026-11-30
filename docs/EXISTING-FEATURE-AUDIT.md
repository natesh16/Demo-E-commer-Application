# Existing Feature Audit — Shopverse

> Audited: 2026-11-30  
> Basis: Direct source inspection of `src/`, `tests/`, `e2e/`, and config files.

---

## 1. Working Features (Preserve & Enhance)

| Module | Current Capabilities |
| --- | --- |
| **Storefront Home** | 3-slide hero carousel, trust strip, 8 category tiles, 4 product rails (`Featured`, `Highest rated`, `Best sellers`, `New arrivals`), 2 promo cards, Deal of the Day countdown, Brand Marquee, Testimonials, Newsletter form |
| **Navigation & Shell** | Announcement bar, sticky glass header, category mega-dropdown, mobile drawer, `⌘K` command palette with keyboard nav + recent searches, mini-cart drawer, scripted support chat widget, spotlight demo tour, light/dark/system theme, INR/USD/EUR display currency switcher |
| **Catalog & Filters** | URL-synced multi-category, multi-brand, min/max price + range slider, rating, in-stock, on-sale, text search, 6 sort options, grid/list layout toggle, mobile filter drawer, pagination (`12/page`), Quick View modal, Compare (up to 4) |
| **Product Detail** | Multi-image thumbnail gallery, variant selection (color/size), quantity stepper, Add to bag, Buy now, Wishlist, Compare, Pincode ETA checker, copyable coupons, Highlights, Description / Specs / Reviews / Shipping tabs, write-a-review + rating breakdown, related / frequently bought together / recently viewed |
| **Cart & Wishlist** | Quantity steppers, Save for Later, Move to Wishlist, undoable remove toast, coupon apply/remove with itemized errors, free-shipping progress meter, cross-sell rail |
| **Checkout & Orders** | 5-step wizard (`Contact -> Address -> Delivery -> Payment -> Review`), saved address autofill, UPI/Card/Netbanking/COD selection, order creation with GST + shipping + coupon recomputation, stock decrement, printable GST invoice, guest `/track` lookup, auto-advancing status timeline (90s) |
| **Account Dashboard** | Login/register with demo credentials, account overview KPIs, profile editing (name/phone), address CRUD + default promotion, order list/search/status filter, order detail timeline + cancel/return |
| **Admin Console** | Overview KPIs + Recharts, Product CRUD + bulk delete + duplicate + status toggle + CSV export/import, Category CRUD + reorder, Customer LTV + notes + order history, Order list + status transition buttons + CSV export + refund simulation, Coupon CRUD, Inventory thresholds + ±1/modal stock adjustments + movement logs + CSV export, Analytics funnel/charts, Settings (currency/theme/auto-advance/reset) |

---

## 2. Incomplete Features, Bugs & Inconsistencies

### Critical Functional Bugs
1. **`useProductsStore.updateProduct` overwrites per-variant edits** (`src/store/products.ts:129-157`):
   - Whenever `patch.price`, `patch.mrp`, or `patch.stock` is passed, `updateProduct` resets `next.variants` from `product.variants`, overwrites every variant's `price`/`mrp`, and redistributes `stock` evenly. Because `AdminProducts.saveProduct` calls `updateProduct(id, payload)` and then `updateProduct(id, { variants, stock })`, the second call hits `patch.stock !== undefined` and silently erases all manual variant edits.
2. **`updateCartQuantity` allows `qty: 1` for 0-stock variants** (`src/lib/commerce/cart.ts`):
   - `Math.min(qty, Math.max(1, stock))` clamps `0`-stock items to `1` instead of removing/rejecting them.
3. **`SpecsTab` shows wrong SKU on variant change** (`src/components/product/product-detail.tsx:718`):
   - Hardcodes `product.variants[0]?.sku` instead of the currently selected variant's SKU.
4. **Catalog category filter mismatch (`id` vs `slug`)** (`src/components/product/catalog-view.tsx`):
   - Links pass `?category=${category.slug}`, while filtering checks `selectedCategories.includes(product.categoryId)`. This works today only because all 8 seeded categories happen to have `id === slug`, and breaks for any admin-created category where `id` (`cat-...`) differs from `slug`.
5. **Account order/invoice missing ownership check** (`src/components/account/order-detail.tsx`, `invoice-view.tsx`):
   - Looks up order by `id` only without verifying `order.userId === user.id` or `order.email === user.email` (unless admin).
6. **Stale `paymentLabel` & ignored COD/Luhn rules in Checkout**:
   - `cardSchema` (`src/lib/schemas.ts`) only matches `/^\d{16}$/` (rejects 15-digit Amex and never invokes `isValidLuhn` in `src/lib/validation.ts`).
   - COD limit (₹20,000 stated in UI) is not enforced before order placement.
   - Switching payment tabs without re-confirming payment details can leave stale `paymentLabel` in `useCheckoutStore`.
7. **Missing duplicate-order / stock-recheck guard at Checkout**:
   - `submitOrder` does not verify live `variant.stock >= item.qty` or `product.status === "active"` at submission time, and `useCheckoutStore.placedOrderId` is never set/checked to prevent double submissions.

### Missing Features (Against Upgrade Requirements)
- **Theme / Design System**: Currently uses indigo/violet/fuchsia gradients (`#4f46e5`, `#db2777`, `mesh-bg`, gradient promo/category tiles) instead of the Apple-minimal `#FFFFFF` / `#F5F5F7` / `#171717` / `#737373` / `#E5E5E5` / `#2563EB` token system and Geist/Inter typography.
- **Homepage CMS**: `HERO_SLIDES`, promo banners, featured categories/collections, announcement bar, and testimonials are hardcoded in `home-page.tsx` and `navbar.tsx`; no admin CMS controls exist.
- **Search Experience**: `CatalogView` search input lacks autocomplete, suggestions, product previews, category suggestions, recent/popular searches, debouncing, and no-result recommendations; `searchTerm` doesn't sync on URL `?q=` navigation.
- **PDP Enhancements**: No interactive image zoom/lightbox; `Variant` has no optional per-variant `image`; `SpecsTab` SKU is static.
- **Cart & Checkout**: No guest-to-user cart merge on login/register, no billing address (+ "same as shipping" toggle), no stock re-check on "Move to bag" (`toggleSaved`), no payment failure simulation/recovery flow, no checkout-to-customers store sync.
- **Customer Account**: Missing password change UI/logic, security/session section, notification preferences, and recently viewed products panel inside `/account`.
- **Admin Dashboard**:
  - Missing date range filters (`Today`, `Yesterday`, `7d`, `30d`, `This month`, `Last month`, `Custom`) across Overview, Analytics, and Orders.
  - `AdminProducts` lacks multi-image URL/upload management, image reordering, and SEO fields (`metaTitle`, `metaDescription`, `slug` editor).
  - `AdminCategories` lacks parent/child hierarchy, category image, active/inactive status, and SEO metadata; `removeCategory` leaves orphaned `categoryId` values.
  - `AdminOrders` lacks pagination and has dead `cancelId` state.
  - Missing Stock Reservation tracking and CMS management UI.
- **Code Duplication & Hygiene**:
  - `src/lib/csv.ts` is unused while `admin-products.tsx` and `admin-inventory.tsx` duplicate CSV parsing/export code.
  - `ChatWidget`, `CommandPalette`, and `NewsletterPopup` use `localStorage`/`sessionStorage` keys outside `STORAGE_KEYS` / `resetDemoData()`.
  - Zustand `migrate` functions discard user data on `SEED_VERSION` bump instead of merging/preserving user changes where safe.

### Security & Business Logic Weaknesses (Local Demo Scope)
- Plaintext passwords stored in `seedUsers` and persisted in `localStorage` (`shopverse:v1:auth`).
- Client-side-only role gating (inherent to frontend-only architecture; documented honestly).
- `calculateTax` taxes pre-coupon line prices rather than post-discount amounts (intentional existing design; must preserve compatibility or document carefully).
- `createDemoOrder` accepts caller-supplied prices/items without cross-checking catalog prices/active status/stock.
- `updateDemoInventory` / `adjustVariantStock` silently clamp to `0` instead of rejecting oversells.
- `requestReturn` immediately restocks inventory without checking the 7-day post-delivery policy window.
