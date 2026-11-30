import { describe, expect, it } from "vitest";
import { seedProducts } from "@/data/seed";
import {
  addToCart,
  mergeGuestCart,
  switchCartVariant,
  updateCartQuantity,
} from "@/lib/commerce/cart";
import {
  createDemoOrder,
  isReturnEligible,
  resolveVerifiedOrderItems,
} from "@/lib/commerce/orders";
import { hashDemoPassword, verifyDemoPassword } from "@/lib/crypto";
import { cardSchema, passwordChangeSchema } from "@/lib/schemas";
import { useProductsStore } from "@/store/products";
import { useOrdersStore } from "@/store/orders";
import { useAuthStore } from "@/store/user";
import { useCategoriesStore } from "@/store/categories";
import { useCmsStore } from "@/store/cms";

const product = seedProducts[0];
const v1 = product.variants[0];
const v2 = product.variants[1] ?? product.variants[0];

describe("cart & variant upgrades", () => {
  it("removes line when stock is 0 in updateCartQuantity", () => {
    const items = addToCart([], product, v1.id, 1).items;
    const next = updateCartQuantity(items, product.id, v1.id, 1, 0);
    expect(next).toHaveLength(0);
  });

  it("switches cart variant and merges guest cart respecting stock", () => {
    const start = addToCart([], product, v1.id, 1).items;
    const switched = switchCartVariant(start, product, v1.id, v2.id);
    expect(switched.error).toBeUndefined();
    expect(switched.items[0].variantId).toBe(v2.id);

    const guest = addToCart([], product, v1.id, 1).items;
    const user = addToCart([], product, v1.id, 1).items;
    const merged = mergeGuestCart(guest, user, seedProducts);
    expect(merged[0].qty).toBe(Math.min(2, v1.stock));
  });
});

describe("order security & idempotency upgrades", () => {
  it("overwrites tampered item price with catalog price", () => {
    const tampered = [
      {
        productId: product.id,
        variantId: v1.id,
        name: product.name,
        variantName: v1.name,
        image: product.images[0],
        unitPrice: 1, // tampered 1 paisa
        mrp: v1.mrp,
        qty: 1,
        categoryId: product.categoryId,
      },
    ];
    const verified = resolveVerifiedOrderItems(tampered, seedProducts);
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.items[0].unitPrice).toBe(v1.price);
    }
  });

  it("prevents duplicate order creation with same idempotencyKey", () => {
    const store = useOrdersStore.getState();
    const beforeCount = store.orders.length;
    const key = `idem-test-${Date.now()}`;
    const order1 = store.placeOrder({
      userId: "u-demo",
      customerName: "Aarav Sharma",
      email: "aarav@example.com",
      phone: "9876543210",
      address: {
        id: "a1",
        label: "Home",
        line1: "1 MG Road",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560001",
        phone: "9876543210",
        isDefault: true,
      },
      items: [
        {
          productId: product.id,
          variantId: v1.id,
          name: product.name,
          variantName: v1.name,
          image: product.images[0],
          unitPrice: v1.price,
          mrp: v1.mrp,
          qty: 1,
          categoryId: product.categoryId,
        },
      ],
      deliveryMethod: "standard",
      paymentMethod: "upi",
      paymentLabel: "UPI · demo@okhdfcbank",
      idempotencyKey: key,
    });
    const order2 = useOrdersStore.getState().placeOrder({
      userId: "u-demo",
      customerName: "Aarav Sharma",
      email: "aarav@example.com",
      phone: "9876543210",
      address: order1.address,
      items: order1.items,
      deliveryMethod: "standard",
      paymentMethod: "upi",
      paymentLabel: "UPI · demo@okhdfcbank",
      idempotencyKey: key,
    });
    expect(order2.id).toBe(order1.id);
    expect(useOrdersStore.getState().orders.length).toBe(beforeCount + 1);
  });

  it("enforces 7-day return eligibility window", () => {
    const oldDate = new Date("2026-01-01T00:00:00.000Z");
    const order = {
      ...createDemoOrder({
        userId: "u-demo",
        customerName: "Aarav",
        email: "aarav@example.com",
        phone: "9876543210",
        address: {
          id: "a1",
          label: "Home",
          line1: "1 Road",
          city: "Bengaluru",
          state: "KA",
          pincode: "560001",
          phone: "9876543210",
          isDefault: true,
        },
        items: [
          {
            productId: product.id,
            variantId: v1.id,
            name: product.name,
            variantName: v1.name,
            image: product.images[0],
            unitPrice: v1.price,
            mrp: v1.mrp,
            qty: 1,
            categoryId: product.categoryId,
          },
        ],
        deliveryMethod: "standard",
        paymentMethod: "upi",
        paymentLabel: "UPI",
        now: oldDate,
      }),
      status: "Delivered" as const,
      statusHistory: [{ status: "Delivered" as const, at: oldDate.toISOString() }],
    };
    const expired = isReturnEligible(order, new Date("2026-01-20T00:00:00.000Z"));
    expect(expired.ok).toBe(false);
    const valid = isReturnEligible(order, new Date("2026-01-05T00:00:00.000Z"));
    expect(valid.ok).toBe(true);
  });
});

describe("product variant preservation & category hierarchy", () => {
  it("preserves individual variant edits in updateProduct", () => {
    const customVariants = product.variants.map((v, idx) => ({
      ...v,
      name: `Custom-${idx}`,
      price: v.price + 5000,
      stock: idx + 3,
    }));
    const expectedTotal = customVariants.reduce((sum, v) => sum + v.stock, 0);
    useProductsStore.getState().updateProduct(product.id, {
      variants: customVariants,
      stock: expectedTotal,
    });
    const updated = useProductsStore.getState().products.find((p) => p.id === product.id)!;
    expect(updated.variants[0].name).toBe("Custom-0");
    expect(updated.variants[0].stock).toBe(3);
    expect(updated.stock).toBe(expectedTotal);
    useProductsStore.getState().reset();
  });

  it("clears parentId on child categories when parent is removed", () => {
    const cats = useCategoriesStore.getState();
    const parent = cats.addCategory({ name: "Parent Test", description: "Parent category", icon: "Package" });
    const child = cats.addCategory({
      name: "Child Test",
      description: "Child category",
      icon: "Package",
      parentId: parent.id,
    });
    expect(cats.removeCategory(parent.id).ok).toBe(true);
    const updatedChild = useCategoriesStore.getState().categories.find((c) => c.id === child.id);
    expect(updatedChild?.parentId).toBeNull();
    useCategoriesStore.getState().reset();
  });
});

describe("auth hashing, card Luhn & CMS store", () => {
  it("hashes and verifies demo passwords", () => {
    const hashed = hashDemoPassword("demo123");
    expect(hashed).toMatch(/^sv-hash-v1:/);
    expect(hashed).not.toContain("demo123");
    expect(verifyDemoPassword("demo123", hashed)).toBe(true);
    expect(verifyDemoPassword("wrong", hashed)).toBe(false);
  });

  it("validates card Luhn checksum and passwordChangeSchema", () => {
    expect(
      cardSchema.safeParse({
        number: "4242 4242 4242 4242",
        name: "AARAV SHARMA",
        expiry: "12/29",
        cvv: "123",
      }).success
    ).toBe(true);
    expect(
      cardSchema.safeParse({
        number: "4242 4242 4242 4241",
        name: "AARAV SHARMA",
        expiry: "12/29",
        cvv: "123",
      }).success
    ).toBe(false);
    expect(
      passwordChangeSchema.safeParse({
        currentPassword: "old",
        newPassword: "newpassword",
        confirmPassword: "mismatch",
      }).success
    ).toBe(false);
  });

  it("supports password change and CMS updates", () => {
    const auth = useAuthStore.getState();
    expect(auth.login("aarav@example.com", "demo123").ok).toBe(true);
    expect(useAuthStore.getState().changePassword("demo123", "newpass123").ok).toBe(true);
    useAuthStore.getState().logout();
    expect(useAuthStore.getState().login("aarav@example.com", "newpass123").ok).toBe(true);
    // Restore demo password for isolation
    useAuthStore.getState().changePassword("newpass123", "demo123");
    useAuthStore.getState().logout();

    const cms = useCmsStore.getState();
    cms.updateAnnouncement({ enabled: false });
    expect(useCmsStore.getState().announcement.enabled).toBe(false);
    cms.reset();
    expect(useCmsStore.getState().announcement.enabled).toBe(true);
  });
});
