import type { Metadata } from "next";
import { DesignSystem } from "@/components/design/design-system";

export const metadata: Metadata = {
  title: "Design system",
  description:
    "EatWallet design tokens and UI primitives: semantic color variables, typography, spacing, buttons, badges, fields, feedback, overlays and motion.",
};

export default function DesignSystemPage() {
  return <DesignSystem />;
}
