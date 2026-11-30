import type { Metadata } from "next";
import { WishlistView } from "@/components/cart/wishlist-view";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Products you have saved for later in this browser.",
  robots: { index: false, follow: false },
};

export default function WishlistPage() {
  return <WishlistView />;
}
