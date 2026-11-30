import { describe, expect, it } from "vitest";
import { useCartStore } from "@/store/cart";
import { useWishlistStore } from "@/store/wishlist";
import { useOrdersStore } from "@/store/orders";
import { useCouponsStore } from "@/store/coupons";
import { useProductsStore } from "@/store/products";
import { useAuthStore } from "@/store/user";
import { seedProducts } from "@/data/seed";

const product = seedProducts[0];
const variant = product.variants[0];

describe("cart store", () => {
  it("add / update / remove", () => {
    const store = useCartStore.getState();
    expect(store.addItem(product, variant.id, 1).ok).toBe(true);
    expect(useCartStore.getState().items).toHaveLength(1);
    store.updateQty(product.id, variant.id, 3, variant.stock);
    expect(useCartStore.getState().items[0].qty).toBe(3);
    store.removeItem(product.id, variant.id);
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it("coupon set/clear", () => {
    useCartStore.getState().setCoupon("WELCOME10");
    expect(useCartStore.getState().couponCode).toBe("WELCOME10");
    useCartStore.getState().setCoupon(null);
    expect(useCartStore.getState().couponCode).toBeNull();
  });
});

describe("wishlist store", () => {
  it("toggles", () => {
    const { toggle } = useWishlistStore.getState();
    expect(toggle(product.id)).toBe(true);
    expect(useWishlistStore.getState().ids).toContain(product.id);
    expect(toggle(product.id)).toBe(false);
    expect(useWishlistStore.getState().ids).not.toContain(product.id);
  });
});

describe("orders store", () => {
  it("places order, decrements stock, supports cancellation restock", () => {
    const before = useProductsStore.getState().products.find((p) => p.id === product.id)!.variants.find((v) => v.id === variant.id)!.stock;

    const order = useOrdersStore.getState().placeOrder({
      userId: "u-demo",
      customerName: "Aarav Sharma",
      email: "aarav@example.com",
      phone: "9876543210",
      address: { id: "a", label: "Home", line1: "1 Indiranagar", city: "Bengaluru", state: "Karnataka", pincode: "560038", phone: "9876543210", isDefault: true },
      items: [{ productId: product.id, variantId: variant.id, name: product.name, variantName: variant.name, image: product.images[0], unitPrice: variant.price, mrp: variant.mrp, qty: 1, categoryId: product.categoryId }],
      deliveryMethod: "standard",
      paymentMethod: "cod",
      paymentLabel: "Cash on delivery",
    });

    const after = useProductsStore.getState().products.find((p) => p.id === product.id)!.variants.find((v) => v.id === variant.id)!.stock;
    expect(after).toBe(before - 1);
    expect(useOrdersStore.getState().orders.find((o) => o.id === order.id)?.status).toBe("Placed");

    const result = useOrdersStore.getState().cancelOrder(order.id);
    expect(result.ok).toBe(true);
    const restocked = useProductsStore.getState().products.find((p) => p.id === product.id)!.variants.find((v) => v.id === variant.id)!.stock;
    expect(restocked).toBe(before);
  });
});

describe("coupon store", () => {
  it("incrementUsage", () => {
    const before = useCouponsStore.getState().coupons.find((c) => c.code === "WELCOME10")!.usedCount;
    useCouponsStore.getState().incrementUsage("WELCOME10");
    expect(useCouponsStore.getState().coupons.find((c) => c.code === "WELCOME10")!.usedCount).toBe(before + 1);
  });
});

describe("auth store", () => {
  it("demo login + register + logout", () => {
    const auth = useAuthStore.getState();
    expect(auth.login("aarav@example.com", "wrong").ok).toBe(false);
    expect(auth.login("aarav@example.com", "demo123").ok).toBe(true);
    expect(useAuthStore.getState().user?.email).toBe("aarav@example.com");
    auth.logout();
    expect(useAuthStore.getState().user).toBeNull();

    const admin = auth.login("admin@shopverse.dev", "admin123");
    expect(admin.ok && admin.user?.role === "admin").toBe(true);
    auth.logout();

    expect(auth.register({ name: "New User", email: "new@example.com", password: "secret123", phone: "9876543210" }).ok).toBe(true);
    expect(useAuthStore.getState().user?.email).toBe("new@example.com");
    // duplicate rejected
    useAuthStore.getState().logout();
    expect(auth.register({ name: "New User", email: "new@example.com", password: "secret123", phone: "9876543210" }).ok).toBe(false);
  });
});
