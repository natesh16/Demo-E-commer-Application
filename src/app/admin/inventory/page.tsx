import type { Metadata } from "next";
import { AdminInventory } from "@/components/admin/admin-inventory";

export const metadata: Metadata = { title: "Admin · Inventory" };

export default function AdminInventoryPage() {
  return <AdminInventory />;
}
