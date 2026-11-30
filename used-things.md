# Used things

> A complete inventory of the **functions and logic** in this codebase, written for interview prep.
> The app is **frontend-only** (Next.js 16 App Router · React 19 · TypeScript strict · Tailwind 4 ·
> Zustand · React Hook Form + Zod · Framer Motion · Recharts · next-themes). **No backend**, no
> `src/app/api`, no fetch, no DB, no real auth/payment. All state lives in `localStorage` /
> `sessionStorage` under `shopverse:v1:*`. **Money is integer paise** (₹499 = `49900`); no floats
> for totals. Source: `src/lib`, `src/store`, `src/components`, `src/app`, `src/data`.

See `README.md` for product overview and `PROGRESS.md` for phase log.

---

## 1. Big-picture architecture

- **Separation of concerns**
  - `src/lib/**` — **pure, testable logic** (no React, no state). `src/lib/commerce/*` = money / cart / orders / inventory.
  - `src/store/*` — **Zustand store actions** (mutation + persistence), calling pure helpers.
  - `src/components/*` — **rendering**; read stores, call actions; thin local `useState`.
  - `src/app/**` — routes, metadata, static params.
- **Immutability**: store actions return **new arrays/objects** (`map`, `filter`, spread); never mutate; `[...x].sort(...)`.
- **Cross-store coordination**: actions call `useXStore.getState()` (orders → products stock; inventory → products + activity; reviews → products rating).
- **Commerce re-exports**: `src/lib/commerce/index.ts` re-exports `pricing`, `cart`, `orders`, `inventory`. (`tracking.ts` is separate.)

---

## 2. Money & pricing engine — `src/lib/commerce/pricing.ts`

**`PricedLine`** = `{ unitPrice, qty, mrp?, categoryId? }`. **`DiscountInfo`** = `{ amount, percent }`.

| Function | Logic |
|---|---|
| `calculateProductDiscount(price, mrp)` | `{ amount: mrp-price, percent: round(...*100) }`, `{0,0}` if `mrp<=0` or `price>=mrp`. |
| `calculateCartSubtotal(lines)` | `Σ unitPrice * qty`. |
| `calculateCartSavings(lines)` | `Σ max(0, mrp-unitPrice) * qty`. |
| `calculateShipping(subtotal, method)` | `pickup→0`; `express→EXPRESS_SHIPPING` (**9900**); `standard→ subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING`. **FREE_SHIPPING_THRESHOLD=49900 (₹499), STANDARD_SHIPPING=4900.** |
| `calculateTax(lines, overrideRate?)` | `Σ unitPrice*qty*rate`, rate = `overrideRate ?? TAX_RATES[categoryId] ?? DEFAULT_TAX_RATE` (**0.18**); **`Math.round`** once; **GST on pre-coupon price**. `TAX_RATES`: audio/wearables/computers/mobile/gaming 0.18; home/fashion 0.12; beauty 0.18. |
| `calculateCouponDiscount(coupon, subtotal, lines)` | `0` if inactive or `freeShipping`. `eligibleLines` filtered by `categoryIds`. `eligibleSubtotal<=0→0`. **percent→`round(eligibleSubtotal*value/100)`**; **flat→`min(value, eligibleSubtotal)`**. |
| `calculateFinalTotal({subtotal,couponDiscount,shipping,tax})` | **`max(0, subtotal - couponDiscount + shipping + tax)`**. |
| `discountPercent(price,mrp)` (`lib/format`) | `0` if `mrp<=0 || price>=mrp`; `round((mrp-price)/mrp*100)`. |

**`lib/constants.ts`**: `FREE_SHIPPING_THRESHOLD`, `STANDARD_SHIPPING`, `EXPRESS_SHIPPING`, `LOW_STOCK_THRESHOLD=5`,
`PAGE_SIZE=12`, `MAX_COMPARE=4`, `MAX_RECENT=8`, `PRODUCTS_PER_PAGE_ADMIN=8`, `DEFAULT_TAX_RATE`, `TAX_RATES`,
`SEED_VERSION`, `STORAGE_PREFIX="shopverse:v1"`, `DEMO_USERS`, `SUPPORT_FAQ`, `ABOUT_FEATURES`, `CURRENCY_NOTE`,
`DELIVERY_METHODS`, `CURRENCIES`, `PINCODE_ETA`.
- **`DELIVERY_METHODS`**: `standard` (free >₹499, 4–6d, ₹49), `express` (₹99, 1–2d), `pickup` (free, ~4h, Shopverse Indiranagar).
- **`CURRENCIES`**: `INR`/`USD`/`EUR` with `symbol`, `label`, **static `rate`**, `locale`. Display-only; stored totals are paise.

---

## 3. Coupon engine

**`Coupon`**: `{ id, code, description, type, value, minOrder, categoryIds?, expiresAt, usageLimit|null, usedCount, stackable, active }`.
**`CouponType`** = `percent | flat | freeShipping`. **`CouponErrorCode`** = `not-found | inactive | expired | min-order | category | usage-limit | stacking`.

### `validateCoupon(coupon, subtotal, lines, { now?, otherCoupon? })`
Checks **in order**:
1. `not-found`
2. `inactive`
3. `expired` (`expiresAt < now`)
4. `usage-limit` (`usageLimit!==null && usedCount>=usageLimit`)
5. `stacking` (reject if `!coupon.stackable && !otherCoupon.stackable`)
6. `category` (category coupon but eligible subtotal = 0)
7. `min-order` (`eligibleSubtotal < minOrder`, reports **shortfall**)

→ `{ ok, code?, message, eligibleSubtotal }`, friendly localized message. **`eligibleSubtotal`** restricted to `categoryIds`.

### `calculateCouponDiscount`
`freeShipping→0` (affects shipping, not discount); percent/flat on `eligibleSubtotal`. Order creation: `shipping = coupon.type==='freeShipping' ? 0 : baseShipping`.

**`useCouponsStore`** (`store/coupons.ts`): `addCoupon`, `updateCoupon`, `removeCoupon`, `toggleCoupon`, `incrementUsage(code)`, `reset`.
Checkout **re-validates before placing** and `incrementUsage` on success. `couponSchema`.

---

## 4. Cart — `src/lib/commerce/cart.ts` + `store/cart.ts`

**`CartItem`** = `{ productId, variantId, qty, savedForLater, addedAt }`. Pure ops on `CartItem[]`:

- **`addToCart(items, product, variantId, qty=1)`** → `{ items, error? }`: validate variant; `stock<=0` out-of-stock error; **merge same `productId+variantId` (not saved-for-later)**; reject `existing+qty > variant.stock`. **Stock is per-variant**.
- **`removeFromCart`**, **`updateCartQuantity`** (clamp `1..stock`; `qty<=0` removes), **`setSavedForLater`**, **`isCartEmpty`** (ignores saved-for-later), **`makeCartItem`**, **`createBuyNowItem`**, **`newCartToken`**.
- **Wishlist**: `toggleWishlist`, `addToWishlist`, `removeFromWishlist`.
- **`CartResult`** = `{ items, error? }`.

**`useCartStore`**: `addItem→{ok,error}`, `removeItem`, `updateQty`, `toggleSaved`, `setCoupon`, `clear`. Persisted `shopverse:v1:cart`.
**`useWishlistStore`** (`store/wishlist.ts`): `toggle→boolean`, `add`, `remove`, `clear`. `shopverse:v1:wishlist`.
**`useCompareStore`** (`store/user.ts`): `toggle` (**MAX_COMPARE=4**), `remove`, `clear`. `shopverse:v1:compare`.
**`useRecentStore`**: `add` (dedupe, front, slice **8**), `clear`. `shopverse:v1:recent`.
**Line resolution** (checkout): product + variant lookup; `unitPrice=variant.price`, `mrp=variant.mrp`, `categoryId`; filter `!savedForLater`; `status==='active'`.

---

## 5. Order lifecycle — `src/lib/commerce/orders.ts` + `store/orders.ts`

**`OrderStatus`** = `Placed | Packed | Shipped | Out for delivery | Delivered | Cancelled | Returned`.
**`ORDER_FLOW`** = `[Placed, Packed, Shipped, Out for delivery, Delivered]`.
**`TRANSITIONS`**: Placed→Packed/Cancelled; Packed→Shipped/Cancelled; Shipped→Out for delivery; Out for delivery→Delivered; Delivered→Returned; Cancelled/Returned→[]. 

- **`canTransition(from,to)`**, **`nextOrderStatus(status)`** (`null` for Delivered/Cancelled/Returned).
- **`updateDemoOrderStatus(order, status, at=new Date(), note?)`**: no-op if same; throws on illegal; appends `StatusEvent{status,at,note}` to `statusHistory`.
- **`createDemoOrder(input)`** → pure `Order`, computes totals from scratch; `status:'Placed'`; `statusHistory:[{status:'Placed',at:now}]`; **`number="SV-{year}-{last6 of timestamp}"`**; `id=uid("order")`; **`trackingId="SVT{last8}"`**; `freeShipping` zeroes shipping; `now` injectable. **`CreateOrderInput`** `{ userId, customerName, email, phone, address, items, coupon?, deliveryMethod, paymentMethod, paymentLabel, now? }`.
- **`advanceDemoOrder(order, now)`**, **`orderStatusTone`** (Delivered→success; Cancelled/Returned→danger; Shipped/Out for delivery→info; else warning), **`estimatedDelivery(order)`** (+2d express / +0 pickup / +5d standard).
- **`OrderItem`** `{ productId, variantId, name, variantName, image, unitPrice, mrp, qty, categoryId }`. **`Order`** adds totals, `couponCode?`, `couponDiscount`, `shipping`, `tax`, `total`, `paymentMethod`, `paymentLabel`, `address`, `deliveryMethod`, `statusHistory`, `createdAt`, `trackingId`, `returnReason?`.
- **`PaymentMethod`** `upi|card|netbanking|cod`, **`DeliveryMethod`** `standard|express|pickup`.

**`useOrdersStore`**: `placeOrder(input)→Order` (prepend + **`decrementStock(items)`**); `updateStatus` (legal + **restock on Cancelled/Returned**); `cancelOrder` (pre-ship only + restock); `requestReturn` (only **Delivered→Returned** +`returnReason`+restock); `advanceOrder`; `autoAdvance` (most-recently-created active order); `reset`. Persisted `shopverse:v1:orders`.
**Auto-advance**: `components/layout/shell.tsx` `setInterval(90_000)` → `autoAdvance()` if `ui.autoAdvanceOrders`. Manual “Simulate next step” + admin. 

---

## 6. Order tracking — `src/lib/commerce/tracking.ts`

- **`normalizeOrderNumber`** (trim/uppercase/remove spaces); **`normalizeEmail`** (trim/lowercase).
- **`findOrderForTracking(orders, orderNumber, email)`**: both must match; **only local orders**; `null` on blank.
- **`trackingStages(order)`** → `TrackingStage{status,reached,current,at,note}`; exceptions (Cancelled/Returned) mark nothing current; `reached` from `ORDER_FLOW` index + history; timestamps from `statusHistory`.
- **`trackingProgress(order)`** = `ORDER_FLOW.indexOf(status)` or `-1`.
- UI `/track`, **`trackingSchema`**, shareable `?order=&email=`, guest (no sign-in). Integrated into checkout success + footer + command palette.

---

## 7. Inventory — `src/lib/commerce/inventory.ts` + `store/inventory.ts`

- **`updateDemoInventory(products, orderItems)`**: decrement variant stock **floor 0**, recompute `product.stock = Σ variant.stock`.
- **`restockInventory`** (add back); **`adjustVariantStock(products, productId, variantId, delta)`** (floor 0, recompute total); **`lowStockVariants(products, threshold=5)`**.
- **`useInventoryStore`**: `thresholds` map, `logs`, `setThreshold`, **`adjust(productId,variantId,delta,reason,by)`** — validates integer non-zero, **no negative result**, updates product, appends **`InventoryLog`**, logs activity; `reset`. `InventoryRecord{key,productId,variantId,threshold}`.
- **`useActivityStore.log(action, actor)`** ring buffer **200**, `ActivityEntry`. `LOW_STOCK_THRESHOLD=5`.

---

## 8. Products & categories — `store/products.ts`, `store/categories.ts`

**`Product`**: `id, slug, name, brandId, categoryId, description, highlights, specs, images, price, mrp, variants, tags, rating, reviewCount, stock, status(active/draft), featured, isNew, bestSeller, createdAt`. **`Variant`** `{ id,name,color?,colorHex?,size?,price,mrp,stock,sku }`. **`ProductStatus`**. **`Category`** `{ id,name,slug,description,icon,palette }`. **`Brand`** `{ id,name,slug,tagline }`.

**Products store**:
- **`addProduct(input)`**: `uid("p")`, **`uniqueSlug(name,...)`** (`slugify`, `-2` suffix), highlights/specs, generated **fallback SVG** `/products/fallback-<cat>-{1,2,3}.svg`, **2 variants `buildVariants`** (`Standard`/`Limited`), **`distributeStock(total,count)`** (floor split, remainder→first), `isNew`, `featured`. `ProductInput`.
- **`updateProduct(id,patch)`**: re-slug on rename; if price/mrp/stock patched, **recompute variant price/mrp + redistribute stock**.
- **`removeProduct`, `bulkRemove`, `duplicateProduct`** (draft, new ids/skus, unique slug), **`toggleStatus`**, **`adjustStock`, `decrementStock`, `restockStock`, `updateRating`, `reset`.**
**Categories store**: `addCategory` (`slugify`, `icon`, `palette`), `updateCategory`, `removeCategory` (**keep ≥1**), **`moveCategory(id,±1)`** (`splice` reorder), `reset`. `CategoryGlyph`, `CategoryIcon`.

---

## 9. Reviews & ratings — `store/reviews.ts`

**`Review`** `{ id,productId,author,rating,title,body,createdAt,helpful,verified }`. **`addReview`** prepends + **recomputes `product.rating = round(avg,1)`, `reviewCount`**; **`markHelpful` +1**; `reset`. `reviewSchema`. 200+ seed. Product detail renders rating breakdown + write-review. 

---

## 10. Auth & accounts — `store/user.ts`, `store/addresses.ts`

**`useAuthStore`**: **`login(email,password)`** (trim/lowercase email match + exact password; generic error), **`register({name,email,password,phone})`** (duplicate-email check, `role:'customer'`, lowercase email, `id=u-…`), **`logout`, `updateProfile`,** persist `users`+`user`. `User` `{ id,name,email,password,role(customer|admin),phone?,createdAt }`. **Demo**: `aarav@example.com/demo123`, `admin@shopverse.dev/admin123`. **`UserRole`**. `loginSchema`/`registerSchema`. **Note**: plaintext passwords in `localStorage`, no JWT/session — **local-only demo, not production-safe**. `role==='admin'` gates `/admin`. 
**`useAddressStore`**: `Address{id,label,line1,line2?,city,state,pincode,phone,isDefault}` keyed `byUser[email]`; **`add`** (`normaliseDefault`, first/default→isDefault, front), `update`, `remove` (**promote next to default**), `setDefault`, `reset`. `addressSchema`. `Customer` `{ id,name,email,phone,addresses,createdAt,notes? }`, `useCustomersStore` `addCustomer/updateNotes/reset`. Persisted `shopverse:v1:addresses`.

---

## 11. Checkout — `components/checkout/checkout-view.tsx` + `store/checkout.ts`

**5-step wizard** `STEPS=[Contact, Address, Delivery, Payment, Review]`. **`useCheckoutStore`** (`sessionStorage` `shopverse:v1:checkout`): `step, customer, address, deliveryMethod, paymentMethod, paymentLabel, couponCode, buyNowItem, placedOrderId` + `setStep/setCustomer/setAddress/setDeliveryMethod/setPayment/setCouponCode/setBuyNowItem/setPlacedOrderId/reset`. `CheckoutCustomer{name,email,phone}`. Buy-now vs cart. `checkoutCustomerSchema`, `cardSchema`, `addressSchema`. 

**Pricing pipeline** (`useMemo`): `Line[]` → `priced` → **`subtotal`, `savings`, `tax`, `couponValidation`, `couponDiscount`, `baseShipping`, `shipping` (freeShipping→0), `total`** via pure pricing; `activeCoupon` re-validated live; `calculateShipping` per method for display. `savedForLater` filtered; only active products. 
**`submitOrder`**: require `terms`, `customer`, `address`; **re-`validateCoupon`**; build `OrderItem[]`; **`placeOrder(...)`** (`userId` or `guest-<email>`); `incrementUsage`; optional `addAddress`; `clearCart()` or clear buy-now; `resetCheckout()`; toast; `router.push('/checkout/success?order='+id)`. `placing` guard. `isCartEmpty`. 
**Payment (simulated)**: `upi` (+UPI id check, `demo@okhdfcbank`), `card`, `netbanking`, `cod`; `paymentLabel`. 

---

## 12. Validation — `src/lib/validation.ts`, `src/lib/schemas.ts`

**Hand validators** (`validation.ts`):
- **`isValidLuhn`** (digits len≥12, doubling, mod-10; no network)
- **`cardBrand`** (Visa `4`; Mastercard `51-55`/`22-27`; Amex `34/37`; RuPay `6`; else `Card`)
- **`last4`, `formatCardNumber`** (groups of 4, ≤16), **`maskCard`, `isValidPincode`** (`\d{6}`), **`pincodeEta(pincode, table)`** (3-digit prefix in `PINCODE_ETA`, COD + ETA; `PINCODE_ETA` Bengaluru/Delhi/Mumbai/Chennai/Hyderabad/Kolkata/Pune/Ahmedabad), **`rupeesToPaise`** `round*100`, **`paiseToRupees`, `convertMoney`.**
**`cardSchema`** also validates **MM/YY not expired** + CVV 3-4. 

**Zod schemas** (`schemas.ts`, RHF-compatible `@hookform/resolvers/zod`): `emailSchema`, `phoneSchema` (Indian `+91`, 6-9…10), `pincodeSchema`, `loginSchema`, `registerSchema`, `addressSchema`, `profileSchema`, `reviewSchema`, `newsletterSchema`, `trackingSchema`, `checkoutCustomerSchema`, `cardSchema`, `productSchema`, `couponSchema`, `inventoryAdjustSchema`. **React Hook Form + `noValidate` + `FieldError`.** Some admin forms use manual validation. 

---

## 13. Catalogue — filtering, sorting, pagination — `components/product/catalog-view.tsx`

**URL state** `useSearchParams` + `router.replace(..., {scroll:false})`. **`updateParams`, `setParam`, `toggleMulti`, `clearFilters`.** 
- **Filters**: `q` (name+description+brand+category+tags lowercase `.includes`), `category` (CSV multi), `brand` (CSV multi), `min`/`max` (rupees→`*100` paise vs `product.price`), `rating`, `stock=1`, `sale|onSale=1` (`price<mrp`), only `status==='active'`. `activeCount`. 
- **`SORT_OPTIONS`** `relevance|newest|price-asc|price-desc|rating|discount`. Sort `discount→discountPercent`, `newest→createdAt desc`, `relevance→featured desc then rating`. 
- **Pagination `PAGE_SIZE=12`**: `totalPages`, `page`, `slice`, reset on change. **`Pagination`** (ellipsis). `view` grid/list. `useMemo`. `FilterChip`. Search reuses `CatalogView`. `QuickView`. `ProductCard`. 

---

## 14. Admin — `components/admin/*`, `lib/csv.ts`

- **Analytics**: `active` = orders minus Cancelled/Returned; **revenue=Σ total**, **AOV=round(revenue/active.length)**; KPIs; **`categoryRevenue`** map; **`topProducts`** sorted desc slice 8; **`funnel`** Sessions→Product views→Add to bag→Checkout started→Ordered; `seedAnalytics`; **Recharts `RevenueChart/BarSeries/DonutChart`** (`toNum`, palette, donut `total`); `formatCompactMoney`; `monthLabel`. 
- **Overview**: revenue, `LOW_STOCK_THRESHOLD`, stock by category, recent orders slice 6, low-stock, activity. 
- **Customers**: search, `filtered`, orders-by-email, **LTV** Σ total excl Cancelled/Returned, counts, `updateNotes`, `addCustomer`. 
- **Orders**: `useMemo` filter, `orderStatusTone`, **`NEXT_ACTIONS.filter(canTransition)`**, `updateStatus`, `advanceOrder`, cancel/return, **CSV export**, refund simulation. 
- **Products admin**: `useMemo` search/sort (`price-asc/desc/name/stock/newest`), variants editor, **CSV export + `importCsv`**, bulk select, `duplicateProduct`, `toggleStatus`, `distributeStock`, `uniqueSlug`, rupee↔paise. 
- **Inventory**: rows `useMemo`, thresholds, `adjust`, **CSV export**, logs. **Categories**: `addCategory/updateCategory/removeCategory/moveCategory`, counts. **Coupons admin**: CRUD + `totalUsed`. **Settings**: `resetDemoData`, `clear`, `autoAdvance`, `reset()`, `SEED_VERSION`, activity. `AdminShell/AdminPageHeader/ConfirmDialog`. `useActivityStore`. 
- **Route guard**: `/admin` requires `role==='admin'`, else redirect `/account`. 

### CSV
**`lib/csv.ts`**: `toCsv` (quote `"`→`""`, wrap `"`/`,`/newline, CRLF, header), `downloadCsv` (**Blob + `\ufeff` BOM**, object URL, anchor), `parseCsv` (state machine: quoted, `""`, commas, CRLF, strip BOM, trim, skip empty, keyed by header). 
**Admin Products local**: `csv`, `splitCsvLine`, `downloadCsv`, `exportCsv`, `importCsv` (`priceRupees/mrpRupees/stock/...`, rupee→paise, `mrp≥price`, `tags` `|`, generated art). Orders/inventory reuse `downloadCsv`. (`lib/csv.ts` helpers are standalone; not all wired into UI.) 

---

## 15. Formatting — `src/lib/format.ts`, `src/lib/utils.ts`

**Formatting**: `formatMoney(paise,currency)` (`paise/100*rate`, **`Intl`+symbol, manual fraction to match SSR**, INR 0 frac/others 2), `formatCompactMoney`, `formatNumber`, `formatDate`, `formatDateTime`, `formatTime`, `timeAgo`, `discountPercent`. `useCurrency()` → `{currency,format,compact}`. 
**Utils**: `cn` (`clsx`+`twMerge`), `clamp`, `uid`, `slugify`, `titleCase`, `sum`, `percentOf`, `toNumber`. 
**`useCurrency`**: `format`/`compact`. 

---

## 16. Deterministic seed engine — `src/data/seed/index.ts`, `src/data/catalog.json`

**`catalog.json`** 60 products · 8 categories · 12 brands; prices rupees→paise; `money()`. **`mulberry32(20261128)`** PRNG; `pick`, `randInt`, `iso`, `daysAgo`, `makeAddress`; **`SEED_DATE`**; **`SEED_VERSION`**; fixed date → identical every load. 
Exports: `seedProducts`, `seedCategories`, `seedBrands`, `seedUsers`, `seedCustomers`, `seedOrders` (`SV-2026-1001…1030`, `SVT…`), `seedCoupons`, `seedReviews`, `seedInventoryRecords`, `seedInventoryLogs`, `seedActivity`, `seedAnalytics`, `SEED_DATE`, `SEED_VERSION_VALUE`. 
**Art**: `scripts/generate-art.mjs`, `npm run art`, local SVGs (`/products/pXX-*.svg`, 24 fallbacks = 204). **`resetDemoData()`** clears `shopverse:v1:*` (+session) + reload. 

---

## 17. State management & hydration

**Zustand `create` + `persist` + `createJSONStorage`.** `skipHydration:true`, `version:SEED_VERSION`, `migrate`, `partialize`, keys `STORAGE_KEYS`, `STORAGE_PREFIX`. 
**`localStorage`** app state; **`sessionStorage` checkout.** `shopverse:v1:*`. 
- **`StoreHydrator`**: `useEffect` rehydrates **all persisted stores** on mount. 
- **`useHydrated()`**: `useSyncExternalStore(()=>()=>{},()=>true,()=>false)`. 
- **No sync `setState` in effects**, no reading storage during render, `lazy useState`, event resets → **SSR/hydration safe**. 
- **Stores**: `useCartStore`, `useWishlistStore`, `useCompareStore`, `useRecentStore`, `useAuthStore`, `useProductsStore`, `useOrdersStore`, `useCouponsStore`, `useInventoryStore`, `useActivityStore`, `useUiStore`, `useReviewsStore`, `useCheckoutStore`, `useNewsletterStore`, `useCategoriesStore`, `useAddressStore`, `useCustomersStore`, `useToastStore`. `STORAGE_KEYS`. `resetDemoData`. 

---

## 18. UI store, toasts, shell, command palette, chat, theme, PWA

**`useUiStore`**: `currency`, `autoAdvanceOrders`, `tourDone`, `newsletterDismissed`, `miniCartOpen`, `paletteOpen`, `mobileMenuOpen`, `chatOpen`, `filterOpen` + setters; `replayTour`; `completeTour`. **Currency** `INR/USD/EUR`. 
**`useToastStore`**: `push` (`uid`, cap **4**, auto-dismiss **4500/7000**), `dismiss`, `clear`, `toast()`. `ToastMessage`. 
**Shell**: navbar · mobile nav · footer · mini-cart · command palette · chat · toasts · tour · newsletter · PWA · `StoreHydrator`, **`autoAdvance` 90s**, **skip link**, `main`, `aria-live`. `AnnouncementBar`, `MobileNav`, `MiniCart`, `Footer`, `Logo`, `ThemeToggle`, `CurrencySelect`, `newsletter-popup`, `demo-tour`, `chat-widget`, `command-palette`, `pwa-register`. 
**Command palette** `⌘K`: product/category/page `.includes`, grouping, `↑↓/Enter/Esc`, recent searches, `Highlight`. 
**Chat widget**: scripted assistant; **keyword FAQ** `SUPPORT_FAQ`, **order regex `/SV-\d{4}-\d+/i`**, quick prompts, transcript (**40**), `setChatOpen`. 
**Theme**: next-themes light/dark/system. **Framer Motion** + reduced-motion. **PWA `public/sw.js`** cache-first + network-first + `/offline`; `manifest`. 
**Home**: hero carousel `setInterval 6500`; **deal countdown to end-of-day `setInterval 1000`** (`HH:MM:SS`, `discountPercent`). 
**UI primitives**: `Button`, `Badge`, `Card`, `Input`, `Textarea`, `Select`, `Checkbox`, `Switch`, `Label`, `FieldError`, `Skeleton`, `Spinner`, `EmptyState`, `ErrorState`, `Rating`, `QuantityStepper`, `Pagination`, `ProgressBar`, `PriceTag`, `SectionHeading`, `Breadcrumbs`, `Kbd`, `Tabs`, `Modal`, `Drawer`, `ConfirmDialog`. 

---

## 19. Types — `src/data/types.ts`

`CurrencyCode`, `ProductStatus`, `OrderStatus`, `DeliveryMethod`, `PaymentMethod`, `CouponType`, `UserRole`, `Variant`, `Product`, `Category`, `Brand`, `Address`, `Customer`, `User`, `OrderItem`, `StatusEvent`, `Order`, `Coupon`, `Review`, `InventoryRecord`, `InventoryLog`, `AnalyticsPoint`, `ToastMessage`, `CartItem`, `ChatMessage`, `ActivityEntry`. 

---

## 20. Quality & testing

`npm run typecheck` (`tsc --noEmit`) · `npm run lint` (ESLint + Next + React Compiler rules) · `npm test` (**Vitest + jsdom, 70 tests**, pure logic + stores) · `npm run build` (SSG, **95 routes**) · `npm run e2e` (**Playwright Chromium, 16**, `e2e/fixtures`, builds + serves `:3100`) · `npm run art` · CI `.github/workflows/ci.yml`. 
**Tested pure areas**: pricing, coupons, cart/inventory, order transitions, totals, tracking, formatting, schemas, seed, stores. Patterns: immutability, clamping, no-negative stock, illegal transitions, restock, no-op, legal vs illegal, rating recompute, integer paise, **`now` injection**, deterministic seed. 

---

## Likely interview questions → what to say

1. **Money**: integer paise, no floats, `Math.round`, `max(0,…)`, per-line GST then round, shipping threshold, **tax before coupon**, currency display-only.
2. **Order**: state machine + `canTransition`, history append, restock on cancel/return, totals recomputed, order/tracking id gen, auto-advance, `updateDemoOrderStatus`.
3. **Coupon**: validation order, category filter, min-order, usage, expiry, stacking, free-shipping, percent rounding, re-check at submit, `incrementUsage`.
4. **Stock**: per-variant, floor-0, check-before-add, decrement on order, restock on cancel/return, recompute product total, adjust guards, low-stock, saved-for-later.
5. **Immutability** + `map/filter/spread`, no in-place `sort`.
6. **Hydration**: `skipHydration` + `StoreHydrator` + `useHydrated` + `useSyncExternalStore`, no sync `setState` in effects.
7. **Persistence**: `localStorage` vs `sessionStorage`, `partialize`, `version/migrate`, `resetDemoData`, `shopverse:v1:*`.
8. **Pure vs side-effects**: `lib` pure & unit-tested; stores own mutation; components thin; cross-store via `getState()`.
9. **Forms**: Zod + RHF + resolvers + `noValidate` + `FieldError`, Luhn/phone/pincode, expiry.
10. **Performance**: `useMemo` for filtering/sorting/derived totals, selector hooks, pagination, key stability.
11. **Accessibility**: semantic elements, `aria-*`, `role`, focus trap/restore, keyboard nav, `aria-live`, `prefers-reduced-motion`, WCAG AA, skip link.
12. **Frontend-only**: no `api`, no server actions, no real payment/auth, simulated, local-only, SSG + `Suspense`, no external fetch/images.
13. **Demo shortcomings (honest)**: plaintext local passwords, static FX, no real concurrency/server, no payment processor, substring (not ranked) search, client-side only.

---

## Naming conventions / where things live

```
src/lib/commerce/   pricing.ts cart.ts orders.ts inventory.ts tracking.ts index.ts
src/lib/             schemas.ts format.ts validation.ts constants.ts storage.ts csv.ts utils.ts
src/store/           *.ts (Zustand) hydration.ts store-hydrator.tsx (latter in components)
src/components/      ui · layout · product · cart · checkout · account · admin · home · support · design · about
src/app/             (shop) · (account) · admin + sitemap.ts robots.ts manifest.ts not-found.tsx error.tsx loading.tsx offline
src/data/            types.ts catalog.json seed/
public/products/     generated SVG art   public/sw.js  service worker
tests/               Vitest   e2e/       Playwright (+fixtures)
```
