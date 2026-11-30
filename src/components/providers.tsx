"use client";

import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { StoreHydrator } from "@/components/store-hydrator";
import { ToastViewport } from "@/components/ui/toast";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <StoreHydrator />
      {children}
      <ToastViewport />
    </ThemeProvider>
  );
}
