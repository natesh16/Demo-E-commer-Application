export type CurrencyCode = "INR" | "USD" | "EUR";

export type ProductStatus = "active" | "draft";

export type OrderStatus =
  | "Placed"
  | "Packed"
  | "Shipped"
  | "Out for delivery"
  | "Delivered"
  | "Cancelled"
  | "Returned";

export type DeliveryMethod = "standard" | "express" | "pickup";

export type PaymentMethod = "upi" | "card" | "netbanking" | "cod";

export type CouponType = "percent" | "flat" | "freeShipping";

export type UserRole = "customer" | "admin";

export interface SeoMeta {
  metaTitle?: string;
  metaDescription?: string;
}

export interface Variant {
  id: string;
  name: string;
  color?: string;
  colorHex?: string;
  size?: string;
  price: number;
  mrp: number;
  stock: number;
  sku: string;
  image?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brandId: string;
  categoryId: string;
  description: string;
  highlights: string[];
  specs: Record<string, string>;
  images: string[];
  price: number;
  mrp: number;
  variants: Variant[];
  tags: string[];
  rating: number;
  reviewCount: number;
  stock: number;
  status: ProductStatus;
  featured: boolean;
  isNew: boolean;
  bestSeller: boolean;
  createdAt: string;
  seo?: SeoMeta;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  palette: [string, string];
  parentId?: string | null;
  image?: string;
  status?: "active" | "inactive";
  seo?: SeoMeta;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  tagline: string;
}

export interface Address {
  id: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  isDefault: boolean;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  addresses: Address[];
  createdAt: string;
  notes?: string;
}

export interface NotificationPreferences {
  orderUpdates: boolean;
  promotions: boolean;
  restockAlerts: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  createdAt: string;
  notificationPreferences?: NotificationPreferences;
  status?: "active" | "suspended";
}

export interface OrderItem {
  productId: string;
  variantId: string;
  name: string;
  variantName: string;
  image: string;
  unitPrice: number;
  mrp: number;
  qty: number;
  categoryId: string;
}

export interface StatusEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  number: string;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  items: OrderItem[];
  subtotal: number;
  savings: number;
  couponCode?: string;
  couponDiscount: number;
  shipping: number;
  tax: number;
  total: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
  address: Address;
  billingAddress?: Address;
  deliveryMethod: DeliveryMethod;
  statusHistory: StatusEvent[];
  createdAt: string;
  trackingId: string;
  returnReason?: string;
  idempotencyKey?: string;
  paymentStatus?: "paid" | "pending" | "failed" | "refunded";
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  type: CouponType;
  value: number;
  minOrder: number;
  categoryIds?: string[];
  expiresAt: string;
  usageLimit: number | null;
  usedCount: number;
  stackable: boolean;
  active: boolean;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  createdAt: string;
  helpful: number;
  verified: boolean;
}

export interface InventoryRecord {
  key: string;
  productId: string;
  variantId: string;
  threshold: number;
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  variantName: string;
  delta: number;
  reason: string;
  at: string;
  by: string;
}

export interface AnalyticsPoint {
  label: string;
  revenue: number;
  orders: number;
  customers: number;
  visitors: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "success" | "error";
  action?: { label: string; onClick: () => void };
}

export interface CartItem {
  productId: string;
  variantId: string;
  qty: number;
  savedForLater: boolean;
  addedAt: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  at: string;
}

export interface ActivityEntry {
  id: string;
  actor: string;
  action: string;
  at: string;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  productId: string;
  href: string;
  cta: string;
  active: boolean;
}

export interface PromoCollection {
  id: string;
  eyebrow: string;
  title: string;
  copy: string;
  href: string;
  image: string;
  active: boolean;
}

export interface StorefrontTestimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
}

export interface AnnouncementConfig {
  enabled: boolean;
  leftText: string;
  centerText: string;
  rightText: string;
  href: string;
}

export interface StockReservation {
  id: string;
  productId: string;
  variantId: string;
  qty: number;
  expiresAt: string;
}
