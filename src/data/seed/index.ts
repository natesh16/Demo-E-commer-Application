import catalog from "@/data/catalog.json";
import type {
  ActivityEntry,
  AnalyticsPoint,
  Address,
  Brand,
  Category,
  Coupon,
  Customer,
  InventoryLog,
  InventoryRecord,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  Review,
  User,
  Variant,
} from "@/data/types";
import { slugify } from "@/lib/utils";
import { hashDemoPassword } from "@/lib/crypto";
import {
  FREE_SHIPPING_THRESHOLD,
  SEED_VERSION,
  STANDARD_SHIPPING,
  TAX_RATES,
} from "@/lib/constants";

/** Bump alongside SEED_VERSION when this file changes meaningfully. */
export const SEED_VERSION_VALUE = SEED_VERSION;
export const SEED_DATE = new Date(catalog.seedDate);

type RawCategory = {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description: string;
  palette: string[];
  fallbackImage?: string;
};

type RawProduct = {
  id: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  mrp: number;
  tags: string[];
  blurb: string;
  image?: string;
};

/** Mulberry32 — tiny, fast, deterministic PRNG. */
function mulberry32(seed: number) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20261128);

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function randInt(min: number, max: number) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function iso(date: Date) {
  return date.toISOString();
}

function daysAgo(days: number) {
  return new Date(SEED_DATE.getTime() - days * 86_400_000);
}

function money(rupees: number) {
  return Math.round(rupees * 100);
}

export const CATEGORY_FALLBACK_IMAGES: Record<string, string> = Object.fromEntries(
  (catalog.categories as RawCategory[]).map((c) => [
    c.id,
    c.fallbackImage ?? `/products/fallback-${c.id}-1.jpg`,
  ])
);

export const seedCategories: Category[] = (catalog.categories as RawCategory[]).map((c) => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  description: c.description,
  icon: c.icon,
  palette: [c.palette[0], c.palette[1]] as [string, string],
}));

export const seedBrands: Brand[] = catalog.brands.map((b) => ({ ...b }));

const COLOR_SETS: Record<string, { name: string; hex: string }[]> = {
  audio: [
    { name: "Midnight", hex: "#1f2937" },
    { name: "Sand", hex: "#d6c7a1" },
    { name: "Sage", hex: "#8aa399" },
  ],
  wearables: [
    { name: "Midnight", hex: "#1f2937" },
    { name: "Silver", hex: "#cbd5e1" },
    { name: "Rose", hex: "#e8b4b8" },
  ],
  computers: [
    { name: "Space Grey", hex: "#4b5563" },
    { name: "Silver", hex: "#d1d5db" },
  ],
  mobile: [
    { name: "Midnight", hex: "#111827" },
    { name: "Titanium", hex: "#8e8e93" },
    { name: "Cobalt", hex: "#2563eb" },
  ],
  home: [
    { name: "Charcoal", hex: "#374151" },
    { name: "Cream", hex: "#efe6d5" },
    { name: "Terracotta", hex: "#b45309" },
  ],
  fashion: [
    { name: "Charcoal", hex: "#374151" },
    { name: "Sand", hex: "#d6c7a1" },
    { name: "Olive", hex: "#6b7f4e" },
  ],
  beauty: [
    { name: "30 ml", hex: "#f3e8ff" },
    { name: "50 ml", hex: "#fce7f3" },
  ],
  gaming: [
    { name: "Black", hex: "#111827" },
    { name: "White", hex: "#f3f4f6" },
    { name: "Cyan", hex: "#22d3ee" },
  ],
};

const APPAREL_SIZES = ["S", "M", "L", "XL"];
const SHOE_SIZES = ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10"];

function makeVariants(raw: RawProduct, productId: string): Variant[] {
  const isShoe = /shoes|sneakers/i.test(raw.name);
  const isApparel =
    raw.category === "fashion" &&
    !isShoe &&
    !/sunglasses|backpack|socks/i.test(raw.name);
  const isSocks = /socks/i.test(raw.name);
  const colors = COLOR_SETS[raw.category] ?? COLOR_SETS.audio;

  let variants: Variant[] = [];
  if (isShoe) {
    variants = SHOE_SIZES.slice(0, 4).map((size, i) => ({
      id: `${productId}-v${i + 1}`,
      name: size,
      size,
      color: "Core",
      colorHex: colors[i % colors.length].hex,
      price: money(raw.price),
      mrp: money(raw.mrp),
      stock: rng() < 0.08 ? 0 : randInt(2, 16),
      sku: `${raw.id.toUpperCase()}-${size.replace(/\s/g, "")}`,
    }));
  } else if (isApparel) {
    variants = APPAREL_SIZES.map((size, i) => ({
      id: `${productId}-v${i + 1}`,
      name: size,
      size,
      color: pick(colors).name,
      colorHex: colors[i % colors.length].hex,
      price: money(raw.price) + (size === "XL" ? 20000 : 0),
      mrp: money(raw.mrp) + (size === "XL" ? 20000 : 0),
      stock: rng() < 0.1 ? 0 : randInt(1, 14),
      sku: `${raw.id.toUpperCase()}-${size}`,
    }));
  } else if (isSocks) {
    variants = ["S", "M", "L"].map((size, i) => ({
      id: `${productId}-v${i + 1}`,
      name: size,
      size,
      color: colors[i % colors.length].name,
      colorHex: colors[i % colors.length].hex,
      price: money(raw.price),
      mrp: money(raw.mrp),
      stock: randInt(6, 30),
      sku: `${raw.id.toUpperCase()}-${size}`,
    }));
  } else {
    variants = colors.map((color, i) => ({
      id: `${productId}-v${i + 1}`,
      name: color.name,
      color: color.name,
      colorHex: color.hex,
      price: money(raw.price),
      mrp: money(raw.mrp),
      stock: rng() < 0.09 ? 0 : randInt(1, 18),
      sku: `${raw.id.toUpperCase()}-${slugify(color.name).toUpperCase()}`,
    }));
  }
  return variants;
}

function makeSpecs(raw: RawProduct, brandName: string, categoryName: string) {
  const common: Record<string, string> = {
    Brand: brandName,
    Category: categoryName,
    "In the box": "Product, quick-start guide, warranty card",
    Warranty: "1 year limited warranty",
  };
  const perCategory: Record<string, Record<string, string>> = {
    audio: {
      Driver: `${randInt(10, 50)} mm dynamic`,
      Connectivity: "Bluetooth 5.3 / USB-C",
      Battery: `${randInt(8, 50)} hours playback`,
      "Noise control": "Hybrid ANC with transparency mode",
    },
    wearables: {
      Display: `${randInt(38, 46)} mm AMOLED`,
      Battery: `${randInt(5, 14)} days typical use`,
      "Water resistance": "5 ATM",
      Sensors: "Heart rate, SpO2, accelerometer",
    },
    computers: {
      Memory: `${pick([8, 16, 32])} GB LPDDR5`,
      Storage: `${pick([256, 512, 1024])} GB SSD`,
      Display: pick(["14-inch 2.8K 120Hz", "27-inch 4K IPS", "13-inch 2.5K"]),
      Connectivity: "Wi-Fi 6E, Bluetooth 5.3, USB-C",
    },
    mobile: {
      Display: `${pick([6.1, 6.5, 6.7])}-inch OLED 120Hz`,
      Camera: `${randInt(12, 50)} MP main + ultra-wide`,
      Battery: `${randInt(4500, 5500)} mAh`,
      Charging: `${pick([33, 65, 120])}W fast charging`,
    },
    home: {
      Capacity: pick(["1.7 L", "5 L", "16 pieces", "Queen"]),
      Material: pick(["Stainless steel", "Stoneware", "Cast iron", "Linen"]),
      Power: `${randInt(600, 1500)} W`,
      Care: "Dishwasher safe where applicable",
    },
    fashion: {
      Material: pick(["Full-grain leather", "Organic cotton", "Merino wool", "Ripstop nylon"]),
      Fit: pick(["Relaxed", "Regular", "True to size"]),
      Care: "Cold wash, line dry",
      Origin: "Made in India",
    },
    beauty: {
      Volume: pick(["30 ml", "50 ml", "100 ml"]),
      "Skin type": "All skin types",
      Ingredients: pick(["Vitamin C, ferulic acid", "Ceramides, squalane", "Argan oil"]),
      "Shelf life": "24 months unopened",
    },
    gaming: {
      Platform: "PC, console and cloud",
      Connectivity: "2.4 GHz, Bluetooth, USB-C",
      Battery: `${randInt(10, 60)} hours`,
      "In the box": "Device, cable, quick-start guide",
    },
  };
  return { ...common, ...(perCategory[raw.category] ?? {}) };
}

function makeDescription(raw: RawProduct, brandName: string) {
  return `${raw.blurb} The ${raw.name} is part of ${brandName}'s ${new Date(
    catalog.seedDate
  ).getFullYear()} collection, built around materials that age well and details you notice on the second look.\n\nEvery unit is checked before dispatch and backed by a one-year limited warranty. If it is not right for you, returns are accepted within 7 days of delivery.`;
}

export const seedProducts: Product[] = (catalog.products as RawProduct[]).map((raw, index) => {
  const brand = seedBrands.find((b) => b.id === raw.brand) ?? seedBrands[0];
  const category = seedCategories.find((c) => c.id === raw.category) ?? seedCategories[0];
  const variants = makeVariants(raw, raw.id);
  const rating = Number((3.9 + rng() * 1.0).toFixed(1));
  return {
    id: raw.id,
    slug: slugify(raw.name),
    name: raw.name,
    brandId: brand.id,
    categoryId: category.id,
    description: makeDescription(raw, brand.name),
    highlights: [
      ...raw.tags,
      "Free delivery over ₹499",
      "7-day easy returns",
    ],
    specs: makeSpecs(raw, brand.name, category.name),
    images: [raw.image ?? `/products/${raw.id}-1.jpg`],
    price: money(raw.price),
    mrp: money(raw.mrp),
    variants,
    tags: raw.tags,
    rating: Math.min(4.9, rating),
    reviewCount: randInt(14, 240),
    stock: variants.reduce((total, v) => total + v.stock, 0),
    status: "active",
    featured: index % 9 === 0,
    isNew: index % 11 === 0,
    bestSeller: index % 7 === 0,
    createdAt: iso(daysAgo(randInt(0, 220))),
  };
});

const PEOPLE = [
  "Aarav Sharma",
  "Diya Patel",
  "Vivaan Reddy",
  "Ananya Iyer",
  "Aditya Nair",
  "Ishita Bose",
  "Kabir Singh",
  "Meera Joshi",
  "Rohan Gupta",
  "Saanvi Menon",
  "Arjun Rao",
  "Nisha Verma",
  "Dev Malhotra",
  "Tara Kapoor",
  "Siddharth Das",
  "Priya Kulkarni",
  "Neil Chawla",
  "Riya Shah",
  "Manav Bhatia",
  "Kavya Pillai",
  "Yash Thakur",
  "Aisha Khan",
  "Om Prakash",
  "Sneha Desai",
];

const CITIES = [
  { city: "Bengaluru", state: "Karnataka", pincode: "560034" },
  { city: "New Delhi", state: "Delhi", pincode: "110016" },
  { city: "Mumbai", state: "Maharashtra", pincode: "400050" },
  { city: "Chennai", state: "Tamil Nadu", pincode: "600042" },
  { city: "Hyderabad", state: "Telangana", pincode: "500081" },
  { city: "Kolkata", state: "West Bengal", pincode: "700091" },
  { city: "Pune", state: "Maharashtra", pincode: "411045" },
  { city: "Ahmedabad", state: "Gujarat", pincode: "380015" },
];

const STREETS = [
  "12 Indiranagar 2nd Stage",
  "48 Hauz Khas Village",
  "7 Bandra West, Linking Road",
  "23 Anna Nagar East",
  "91 Jubilee Hills Road No. 5",
  "15 Salt Lake Sector 2",
  "66 Koregaon Park Lane 4",
  "32 Satellite Road",
];

function makeAddress(personIndex: number, idSuffix: string): Address {
  const place = CITIES[personIndex % CITIES.length];
  return {
    id: `addr-${idSuffix}`,
    label: personIndex % 3 === 0 ? "Home" : personIndex % 3 === 1 ? "Work" : "Parents",
    line1: STREETS[personIndex % STREETS.length],
    line2: personIndex % 2 === 0 ? "Near Metro Station" : undefined,
    city: place.city,
    state: place.state,
    pincode: place.pincode,
    phone: `+91 9${(800000000 + personIndex * 1234567).toString().slice(0, 9)}`,
    isDefault: true,
  };
}

export const seedCustomers: Customer[] = PEOPLE.map((name, index) => {
  const email = `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`;
  return {
    id: `c${String(index + 1).padStart(2, "0")}`,
    name,
    email,
    phone: `+91 9${(800000000 + index * 1234567).toString().slice(0, 9)}`,
    addresses: [makeAddress(index, `c${index + 1}`)],
    createdAt: iso(daysAgo(randInt(10, 500))),
    notes: index % 6 === 0 ? "VIP — repeat buyer" : undefined,
  };
});

export const seedUsers: User[] = [
  {
    id: "u-demo",
    name: "Aarav Sharma",
    email: "aarav@example.com",
    password: hashDemoPassword("demo123"),
    role: "customer",
    phone: "+91 98765 43210",
    createdAt: iso(daysAgo(420)),
    notificationPreferences: { orderUpdates: true, promotions: true, restockAlerts: true },
    status: "active",
  },
  {
    id: "u-admin",
    name: "Shopverse Admin",
    email: "admin@shopverse.dev",
    password: hashDemoPassword("admin123"),
    role: "admin",
    phone: "+91 90000 00000",
    createdAt: iso(daysAgo(500)),
    notificationPreferences: { orderUpdates: true, promotions: false, restockAlerts: true },
    status: "active",
  },
];

export const seedCoupons: Coupon[] = [
  {
    id: "cp-welcome",
    code: "WELCOME10",
    description: "10% off your first order over ₹999",
    type: "percent",
    value: 10,
    minOrder: 99900,
    expiresAt: "2027-03-31T23:59:59.000Z",
    usageLimit: null,
    usedCount: 42,
    stackable: false,
    active: true,
  },
  {
    id: "cp-flat200",
    code: "FLAT200",
    description: "₹200 off orders over ₹1,499",
    type: "flat",
    value: 20000,
    minOrder: 149900,
    expiresAt: "2027-01-31T23:59:59.000Z",
    usageLimit: 500,
    usedCount: 118,
    stackable: false,
    active: true,
  },
  {
    id: "cp-freeship",
    code: "FREESHIP",
    description: "Free standard shipping over ₹499",
    type: "freeShipping",
    value: 0,
    minOrder: 49900,
    expiresAt: "2027-06-30T23:59:59.000Z",
    usageLimit: null,
    usedCount: 230,
    stackable: true,
    active: true,
  },
  {
    id: "cp-tech15",
    code: "TECH15",
    description: "15% off audio, computers and mobile over ₹4,999",
    type: "percent",
    value: 15,
    minOrder: 499900,
    categoryIds: ["audio", "computers", "mobile"],
    expiresAt: "2026-12-31T23:59:59.000Z",
    usageLimit: 200,
    usedCount: 37,
    stackable: false,
    active: true,
  },
  {
    id: "cp-beauty20",
    code: "BEAUTY20",
    description: "20% off beauty over ₹999",
    type: "percent",
    value: 20,
    minOrder: 99900,
    categoryIds: ["beauty"],
    expiresAt: "2027-02-28T23:59:59.000Z",
    usageLimit: null,
    usedCount: 64,
    stackable: false,
    active: true,
  },
  {
    id: "cp-festive",
    code: "FESTIVE25",
    description: "25% off orders over ₹2,999",
    type: "percent",
    value: 25,
    minOrder: 299900,
    expiresAt: "2027-01-15T23:59:59.000Z",
    usageLimit: 300,
    usedCount: 12,
    stackable: false,
    active: true,
  },
  {
    id: "cp-stack5",
    code: "STACK5",
    description: "Extra 5% off — stacks with other offers",
    type: "percent",
    value: 5,
    minOrder: 199900,
    expiresAt: "2027-05-31T23:59:59.000Z",
    usageLimit: null,
    usedCount: 9,
    stackable: true,
    active: true,
  },
  {
    id: "cp-expired",
    code: "EXPIRED10",
    description: "Expired demo coupon — 10% off",
    type: "percent",
    value: 10,
    minOrder: 0,
    expiresAt: "2026-01-01T23:59:59.000Z",
    usageLimit: null,
    usedCount: 999,
    stackable: false,
    active: true,
  },
  {
    id: "cp-once",
    code: "ONCE100",
    description: "One-time ₹100 off — already redeemed",
    type: "flat",
    value: 10000,
    minOrder: 99900,
    expiresAt: "2027-03-31T23:59:59.000Z",
    usageLimit: 1,
    usedCount: 1,
    stackable: false,
    active: true,
  },
  {
    id: "cp-paused",
    code: "PAUSED15",
    description: "Paused campaign — 15% off",
    type: "percent",
    value: 15,
    minOrder: 99900,
    expiresAt: "2027-04-30T23:59:59.000Z",
    usageLimit: null,
    usedCount: 0,
    stackable: false,
    active: false,
  },
];

const STATUS_PLAN: OrderStatus[] = [
  ...Array<OrderStatus>(4).fill("Placed"),
  ...Array<OrderStatus>(4).fill("Packed"),
  ...Array<OrderStatus>(5).fill("Shipped"),
  ...Array<OrderStatus>(3).fill("Out for delivery"),
  ...Array<OrderStatus>(10).fill("Delivered"),
  ...Array<OrderStatus>(2).fill("Cancelled"),
  ...Array<OrderStatus>(2).fill("Returned"),
];

const PAYMENTS: { method: PaymentMethod; label: string }[] = [
  { method: "upi", label: "UPI · demo@okhdfcbank" },
  { method: "card", label: "Visa •••• 4242" },
  { method: "netbanking", label: "HDFC Net Banking" },
  { method: "cod", label: "Cash on delivery" },
];

function statusHistoryFor(status: OrderStatus, createdAt: Date): Order["statusHistory"] {
  const flow: OrderStatus[] = ["Placed", "Packed", "Shipped", "Out for delivery", "Delivered"];
  if (status === "Cancelled") {
    return [
      { status: "Placed", at: iso(createdAt) },
      { status: "Cancelled", at: iso(new Date(createdAt.getTime() + 6 * 3600_000)), note: "Cancelled by customer" },
    ];
  }
  if (status === "Returned") {
    return [
      ...flow.map((s, i) => ({
        status: s,
        at: iso(new Date(createdAt.getTime() + i * 36 * 3600_000)),
      })),
      { status: "Returned", at: iso(new Date(createdAt.getTime() + 8 * 86_400_000)), note: "Return requested" },
    ];
  }
  const upto = flow.indexOf(status);
  return flow.slice(0, upto + 1).map((s, i) => ({
    status: s,
    at: iso(new Date(createdAt.getTime() + i * 36 * 3600_000)),
  }));
}

export const seedOrders: Order[] = STATUS_PLAN.map((status, index) => {
  const customer = seedCustomers[index % seedCustomers.length];
  const itemCount = randInt(1, 3);
  const items: OrderItem[] = [];
  const used = new Set<string>();
  for (let i = 0; i < itemCount; i += 1) {
    let product = seedProducts[randInt(0, seedProducts.length - 1)];
    let guard = 0;
    while (used.has(product.id) && guard < 10) {
      product = seedProducts[randInt(0, seedProducts.length - 1)];
      guard += 1;
    }
    used.add(product.id);
    const variant = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
    items.push({
      productId: product.id,
      variantId: variant.id,
      name: product.name,
      variantName: variant.name,
      image: product.images[0],
      unitPrice: variant.price,
      mrp: variant.mrp,
      qty: randInt(1, 2),
      categoryId: product.categoryId,
    });
  }
  const subtotal = items.reduce((total, item) => total + item.unitPrice * item.qty, 0);
  const savings = items.reduce((total, item) => total + (item.mrp - item.unitPrice) * item.qty, 0);
  const coupon = index % 4 === 0 ? seedCoupons[0] : undefined;
  const couponDiscount = coupon ? Math.round(subtotal * 0.1) : 0;
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
  const tax = Math.round(
    items.reduce((total, item) => {
      const rate = TAX_RATES[item.categoryId] ?? 0.18;
      return total + item.unitPrice * item.qty * rate;
    }, 0)
  );
  const payment = PAYMENTS[index % PAYMENTS.length];
  const days = status === "Delivered" ? randInt(12, 90) : randInt(1, 18);
  const createdAt = daysAgo(days);
  const number = `SV-${SEED_DATE.getFullYear()}-${1001 + index}`;
  return {
    id: `o${String(index + 1).padStart(3, "0")}`,
    number,
    userId: index === 0 ? "u-demo" : customer.id,
    customerName: index === 0 ? "Aarav Sharma" : customer.name,
    email: index === 0 ? "aarav@example.com" : customer.email,
    phone: customer.phone,
    items,
    subtotal,
    savings,
    couponCode: coupon?.code,
    couponDiscount,
    shipping,
    tax,
    total: subtotal - couponDiscount + shipping + tax,
    status,
    paymentMethod: payment.method,
    paymentLabel: payment.label,
    address: index === 0 ? makeAddress(0, "demo") : customer.addresses[0],
    deliveryMethod: index % 5 === 0 ? "express" : "standard",
    statusHistory: statusHistoryFor(status, createdAt),
    createdAt: iso(createdAt),
    trackingId: `SVT${(73000000 + index * 137).toString()}`,
  };
});

const REVIEW_TITLES = [
  "Exactly what I hoped for",
  "Great value for the price",
  "Beautifully made",
  "Works flawlessly",
  "Solid, with one small caveat",
  "Would buy again",
  "Impressive build quality",
  "A daily favourite now",
  "Better than expected",
  "Good, not perfect",
];

const REVIEW_BODIES = [
  "Packaging was thoughtful and the product feels more premium than the price suggests. Two weeks in and no complaints.",
  "I compared three options before buying and this was the right call. The details are genuinely well considered.",
  "Delivery was quick and the finish is excellent. It does exactly what the listing says without any fuss.",
  "Really happy with this purchase. It has replaced an older product I paid twice as much for.",
  "Good quality overall. I would have liked a slightly longer cable, but that is a minor thing.",
  "Bought this as a gift and ended up ordering a second one for myself. That says it all.",
  "The material feels durable and the design is understated in the best way. Recommended.",
  "Works well for daily use. Setup took under five minutes and it has been reliable since.",
  "Lovely product, though the colour is a touch warmer than the photos. Still very pleased.",
  "Does the job well. Shipping took a day longer than estimated but support kept me updated.",
];

export const seedReviews: Review[] = [];
let reviewIndex = 0;
for (const product of seedProducts) {
  const count = randInt(3, 5);
  for (let i = 0; i < count; i += 1) {
    reviewIndex += 1;
    const rating = pick([5, 5, 5, 4, 4, 3, 2]);
    const reviewer = pick(PEOPLE);
    seedReviews.push({
      id: `rv-${reviewIndex}`,
      productId: product.id,
      author: reviewer,
      rating,
      title: pick(REVIEW_TITLES),
      body: pick(REVIEW_BODIES),
      createdAt: iso(daysAgo(randInt(2, 200))),
      helpful: randInt(0, 46),
      verified: rng() > 0.18,
    });
  }
}

export const seedAnalytics: AnalyticsPoint[] = Array.from({ length: 12 }, (_, i) => {
  const date = new Date(SEED_DATE.getFullYear(), SEED_DATE.getMonth() - 11 + i, 1);
  const label = date.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
  const base = 420000 + i * 68000 + randInt(-30000, 40000);
  return {
    label,
    revenue: base,
    orders: Math.round(base / 5200),
    customers: 120 + i * 14 + randInt(-12, 20),
    visitors: 4200 + i * 320 + randInt(-300, 500),
  };
});

export const seedInventoryRecords: InventoryRecord[] = seedProducts.flatMap((product) =>
  product.variants.map((variant) => ({
    key: `${product.id}:${variant.id}`,
    productId: product.id,
    variantId: variant.id,
    threshold: 5,
  }))
);

export const seedInventoryLogs: InventoryLog[] = seedProducts.slice(0, 6).flatMap((product, i) => {
  const variant = product.variants[0];
  return [
    {
      id: `log-seed-${i}-a`,
      productId: product.id,
      productName: product.name,
      variantName: variant.name,
      delta: 12,
      reason: "Stock received from supplier",
      at: iso(daysAgo(14 - i)),
      by: "admin@shopverse.dev",
    },
    {
      id: `log-seed-${i}-b`,
      productId: product.id,
      productName: product.name,
      variantName: variant.name,
      delta: -2,
      reason: "Manual correction after cycle count",
      at: iso(daysAgo(7 - Math.min(i, 5))),
      by: "admin@shopverse.dev",
    },
  ];
});

export const seedActivity: ActivityEntry[] = [
  {
    id: "act-1",
    actor: "admin@shopverse.dev",
    action: "Seeded demo catalogue with 60 products",
    at: iso(daysAgo(30)),
  },
  {
    id: "act-2",
    actor: "admin@shopverse.dev",
    action: "Published coupon FESTIVE25",
    at: iso(daysAgo(12)),
  },
  {
    id: "act-3",
    actor: "admin@shopverse.dev",
    action: "Restocked 6 low-stock variants",
    at: iso(daysAgo(5)),
  },
];
