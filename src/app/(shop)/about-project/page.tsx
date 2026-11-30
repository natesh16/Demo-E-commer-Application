import type { Metadata } from "next";
import { AboutProject } from "@/components/about/about-project";

export const metadata: Metadata = {
  title: "About this project",
  description:
    "Shopverse is a premium, 100% frontend-only e-commerce demo built with Next.js, TypeScript, Tailwind, Zustand and Recharts. No backend, no real payments.",
};

export default function AboutProjectPage() {
  return <AboutProject />;
}
