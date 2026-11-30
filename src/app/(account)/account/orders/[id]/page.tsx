import type { Metadata } from "next";
import { OrderDetailView } from "@/components/account/order-detail";

export const metadata: Metadata = { title: "Order details" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetailView id={id} />;
}
