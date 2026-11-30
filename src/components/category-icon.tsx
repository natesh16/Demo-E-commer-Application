import {
  CookingPot,
  Gamepad2,
  Headphones,
  Laptop,
  Package,
  Shirt,
  Smartphone,
  Sparkles,
  Watch,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  Headphones,
  Watch,
  Laptop,
  Smartphone,
  CookingPot,
  Shirt,
  Sparkles,
  Gamepad2,
  Package,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Package;
  return <Icon className={cn("h-5 w-5", className)} aria-hidden />;
}
