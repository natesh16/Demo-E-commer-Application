import type { Metadata } from "next";
import { CompareView } from "@/components/cart/compare-view";

export const metadata: Metadata = {
  title: "Compare products",
  description: "Compare up to four EatWallet products side by side.",
  robots: { index: false, follow: false },
};

export default function ComparePage() {
  return <CompareView />;
}
