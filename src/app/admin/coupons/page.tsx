import type { Metadata } from "next";
import { AdminCoupons } from "@/components/admin/admin-coupons";

export const metadata: Metadata = { title: "Admin · Coupons" };

export default function AdminCouponsPage() {
  return <AdminCoupons />;
}
