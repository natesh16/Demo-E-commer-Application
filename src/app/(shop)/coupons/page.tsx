import type { Metadata } from "next";
import { CouponsView } from "@/components/cart/coupons-view";

export const metadata: Metadata = {
  title: "Coupons & deals",
  description: "Shopverse coupon codes: percent off, flat discounts and free shipping.",
};

export default function CouponsPage() {
  return <CouponsView />;
}
