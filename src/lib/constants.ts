import type { CurrencyCode, DeliveryMethod } from "@/data/types";

/** Bump when seed data changes so persisted stores are migrated. */
export const SEED_VERSION = 2;

export const APP_NAME = "EatWallet";
export const APP_TAGLINE = "Considered goods, delivered beautifully.";
export const STORAGE_PREFIX = "shopverse:v1";

/** All money values are integer paise. ₹499 = 49900 paise. */
export const FREE_SHIPPING_THRESHOLD = 49900;
export const STANDARD_SHIPPING = 4900;
export const EXPRESS_SHIPPING = 9900;
export const LOW_STOCK_THRESHOLD = 5;
export const PAGE_SIZE = 12;
export const MAX_COMPARE = 4;
export const MAX_RECENT = 8;
export const PRODUCTS_PER_PAGE_ADMIN = 8;

export const DELIVERY_METHODS: Record<
  DeliveryMethod,
  { id: DeliveryMethod; label: string; description: string; price: number; eta: string }
> = {
  standard: {
    id: "standard",
    label: "Standard delivery",
    description: "Free on orders over ₹499",
    price: STANDARD_SHIPPING,
    eta: "4–6 business days",
  },
  express: {
    id: "express",
    label: "Express delivery",
    description: "Priority handling, tracked",
    price: EXPRESS_SHIPPING,
    eta: "1–2 business days",
  },
  pickup: {
    id: "pickup",
    label: "Store pickup",
    description: "Collect from EatWallet Indiranagar",
    price: 0,
    eta: "Ready in 4 hours",
  },
};

export const CURRENCIES: Record<
  CurrencyCode,
  { code: CurrencyCode; symbol: string; label: string; rate: number; locale: string }
> = {
  INR: { code: "INR", symbol: "₹", label: "Indian Rupee", rate: 1, locale: "en-IN" },
  USD: { code: "USD", symbol: "$", label: "US Dollar", rate: 0.012, locale: "en-US" },
  EUR: { code: "EUR", symbol: "€", label: "Euro", rate: 0.011, locale: "de-DE" },
};

/** Static demo conversion rates — clearly not live FX. */
export const CURRENCY_NOTE = "Demo FX rates, not live market rates.";

export const TAX_RATES: Record<string, number> = {
  audio: 0.18,
  wearables: 0.18,
  computers: 0.18,
  mobile: 0.18,
  gaming: 0.18,
  home: 0.12,
  fashion: 0.12,
  beauty: 0.18,
};

export const DEFAULT_TAX_RATE = 0.18;

/** Static serviceability + ETA table for the pincode checker. */
export const PINCODE_ETA: Record<string, string> = {
  "560": "1–2 days (Bengaluru hub)",
  "110": "2–3 days (Delhi NCR)",
  "400": "2–3 days (Mumbai)",
  "600": "2–4 days (Chennai)",
  "500": "3–4 days (Hyderabad)",
  "700": "4–5 days (Kolkata)",
  "411": "2–3 days (Pune)",
  "380": "3–4 days (Ahmedabad)",
};

export const DEMO_USERS = {
  customer: { email: "aarav@example.com", password: "demo123" },
  admin: { email: "admin@shopverse.dev", password: "admin123" },
} as const;

export const SUPPORT_FAQ = [
  {
    id: "shipping",
    keywords: ["ship", "delivery", "when", "arrive", "eta"],
    question: "How long does delivery take?",
    answer:
      "Standard delivery takes 4–6 business days and is free over ₹499. Express delivery arrives in 1–2 business days for ₹99. Store pickup is ready in about 4 hours.",
  },
  {
    id: "returns",
    keywords: ["return", "refund", "exchange", "money back"],
    question: "What is the return policy?",
    answer:
      "You can request a return within 7 days of delivery from Account → Orders. Refunds are simulated to the original payment method within 3–5 business days. Items must be unused and in original packaging.",
  },
  {
    id: "coupons",
    keywords: ["coupon", "discount", "promo", "code", "offer"],
    question: "Which coupons can I use?",
    answer:
      "Try WELCOME10 (10% off over ₹999), FLAT200 (₹200 off over ₹1,499), or FREESHIP (free shipping over ₹499). Some coupons do not stack and may expire.",
  },
  {
    id: "tracking",
    keywords: ["track", "order status", "where", "order"],
    question: "How do I track my order?",
    answer:
      "Open Account → Orders and pick an order to see its live timeline: Placed → Packed → Shipped → Out for delivery → Delivered. Demo orders auto-advance while the tab is open.",
  },
  {
    id: "payment",
    keywords: ["payment", "card", "upi", "cod", "pay"],
    question: "Is payment real?",
    answer:
      "No. This is a portfolio demo. Payments are simulated in the browser and no card details ever leave your device. Only the card brand and last 4 digits are stored.",
  },
  {
    id: "account",
    keywords: ["account", "login", "password", "register", "sign in"],
    question: "How do I sign in?",
    answer:
      "Use the demo buttons on the login page: aarav@example.com / demo123 for a customer, or admin@shopverse.dev / admin123 for the admin dashboard.",
  },
];

export const ABOUT_FEATURES = [
  "60 seeded products, 8 categories, 12 brands, 24 customers, 30 orders",
  "Hydration-safe persisted cart, wishlist, auth, orders and admin data",
  "Coupon engine with percent, flat, free-shipping and category rules",
  "6-step checkout with Luhn card validation and simulated payments",
  "Admin dashboard with CRUD, CSV import/export, charts and inventory logs",
  "Command palette, compare, reviews, chat widget, demo tour and PWA shell",
];
