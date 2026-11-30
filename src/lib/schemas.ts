import { z } from "zod";
import { isValidLuhn } from "@/lib/validation";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .email("Enter a valid email address");

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number");

export const pincodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Enter a valid 6-digit PIN code");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(6, "Password must be at least 6 characters"),
  remember: z.boolean().optional(),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name"),
    email: emailSchema,
    phone: phoneSchema,
    password: z.string().min(6, "Use at least 6 characters"),
    confirmPassword: z.string().min(6, "Confirm your password"),
    terms: z.literal(true, { message: "Please accept the demo terms" }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
export type RegisterValues = z.infer<typeof registerSchema>;

export const addressSchema = z.object({
  label: z.string().trim().min(1, "Label is required"),
  line1: z.string().trim().min(5, "Enter a street address"),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, "Enter a city"),
  state: z.string().trim().min(2, "Enter a state"),
  pincode: pincodeSchema,
  phone: phoneSchema,
  isDefault: z.boolean().optional(),
});
export type AddressValues = z.infer<typeof addressSchema>;

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  phone: phoneSchema,
});
export type ProfileValues = z.infer<typeof profileSchema>;

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "Choose a rating").max(5),
  title: z.string().trim().min(3, "Add a short title").max(70, "Keep it under 70 characters"),
  body: z.string().trim().min(10, "Tell us a little more").max(700, "Keep it under 700 characters"),
});
export type ReviewValues = z.infer<typeof reviewSchema>;

export const newsletterSchema = z.object({
  email: emailSchema,
});
export type NewsletterValues = z.infer<typeof newsletterSchema>;

export const trackingSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .min(1, "Order number is required")
    .regex(/^SV-\d{4}-\d{3,}$/i, "Use the format SV-2026-1001"),
  email: emailSchema,
});
export type TrackingValues = z.infer<typeof trackingSchema>;

export const checkoutCustomerSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  email: emailSchema,
  phone: phoneSchema,
});
export type CheckoutCustomerValues = z.infer<typeof checkoutCustomerSchema>;

export const cardSchema = z.object({
  number: z
    .string()
    .trim()
    .transform((value) => value.replace(/\s+/g, ""))
    .refine((value) => /^\d{13,19}$/.test(value), "Enter a valid 13–19 digit card number")
    .refine((value) => isValidLuhn(value), "Card number failed Luhn checksum verification"),
  name: z.string().trim().min(3, "Enter the name on the card"),
  expiry: z
    .string()
    .trim()
    .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, "Use MM/YY format")
    .refine((value) => {
      const [month, year] = value.split("/").map(Number);
      const expiry = new Date(2000 + year, month, 1);
      return expiry.getTime() > Date.now();
    }, "This card has expired"),
  cvv: z.string().trim().regex(/^\d{3,4}$/, "CVV must be 3 or 4 digits"),
});
export type CardValues = z.infer<typeof cardSchema>;

export const productSchema = z
  .object({
    name: z.string().trim().min(3, "Product name is required"),
    categoryId: z.string().min(1, "Choose a category"),
    brandId: z.string().min(1, "Choose a brand"),
    priceRupees: z.coerce.number().min(1, "Price must be greater than zero"),
    mrpRupees: z.coerce.number().min(1, "MRP must be greater than zero"),
    stock: z.coerce.number().min(0, "Stock cannot be negative"),
    description: z.string().trim().min(20, "Write at least 20 characters"),
    tags: z.string().trim().optional(),
    status: z.enum(["active", "draft"]),
    featured: z.boolean().optional(),
  })
  .refine((data) => data.mrpRupees >= data.priceRupees, {
    path: ["mrpRupees"],
    message: "MRP should be at least the selling price",
  });
export type ProductValues = z.infer<typeof productSchema>;

export const couponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, "Code is required")
    .max(20, "Keep it under 20 characters")
    .transform((value) => value.toUpperCase()),
  description: z.string().trim().min(5, "Add a short description"),
  type: z.enum(["percent", "flat", "freeShipping"]),
  value: z.coerce.number().min(0, "Value cannot be negative"),
  minOrderRupees: z.coerce.number().min(0, "Minimum order cannot be negative"),
  expiresAt: z.string().min(1, "Choose an expiry date"),
  usageLimit: z.coerce.number().min(0).optional(),
  categoryIds: z.array(z.string()).optional(),
  stackable: z.boolean().optional(),
  active: z.boolean().optional(),
});
export type CouponValues = z.infer<typeof couponSchema>;

export const inventoryAdjustSchema = z.object({
  delta: z.coerce.number().int().refine((value) => value !== 0, "Enter a non-zero adjustment"),
  reason: z.string().trim().min(3, "Add a reason for the adjustment"),
});
export type InventoryAdjustValues = z.infer<typeof inventoryAdjustSchema>;

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: z.string().min(6, "New password must be at least 6 characters"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });
export type PasswordChangeValues = z.infer<typeof passwordChangeSchema>;
