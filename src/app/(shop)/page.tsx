import type { Metadata } from "next";
import { HomePage } from "@/components/home/home-page";

export const metadata: Metadata = {
  title: "Considered goods, delivered beautifully",
  description:
    "Shop audio, wearables, computers, home, fashion, beauty and gaming from 12 independent brands. A complete frontend-only commerce demo.",
  alternates: { canonical: "/" },
};

export default function Page() {
  return <HomePage />;
}
