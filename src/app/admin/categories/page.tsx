import type { Metadata } from "next";
import { AdminCategories } from "@/components/admin/admin-categories";

export const metadata: Metadata = { title: "Admin · Categories" };

export default function AdminCategoriesPage() {
  return <AdminCategories />;
}
