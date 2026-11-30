import type { Metadata } from "next";
import { HelpCenter } from "@/components/support/help-center";

export const metadata: Metadata = {
  title: "Help center",
  description:
    "Answers about Shopverse delivery, returns, coupons, payments and accounts, plus quick links to track an order or chat with the demo assistant.",
};

export default function HelpPage() {
  return <HelpCenter />;
}
