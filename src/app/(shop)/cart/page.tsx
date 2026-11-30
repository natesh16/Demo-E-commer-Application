import type { Metadata } from "next";
import { CartView } from "@/components/cart/cart-view";

export const metadata: Metadata = {
  title: "Your bag",
  description: "Review the items in your Shopverse bag, apply a coupon and continue to checkout.",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return <CartView />;
}
