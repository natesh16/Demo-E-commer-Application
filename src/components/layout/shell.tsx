"use client";

import { useEffect } from "react";
import { AnnouncementBar, MobileNav, Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { MiniCart } from "@/components/layout/mini-cart";
import { CommandPalette } from "@/components/layout/command-palette";
import { ChatWidget } from "@/components/layout/chat-widget";
import { NewsletterPopup } from "@/components/layout/newsletter-popup";
import { DemoTour } from "@/components/layout/demo-tour";
import { PwaRegister } from "@/components/layout/pwa-register";
import { useUiStore } from "@/store/ui";
import { useOrdersStore } from "@/store/orders";

export function ShopShell({ children }: { children: React.ReactNode }) {
  const setPaletteOpen = useUiStore((state) => state.setPaletteOpen);
  const autoAdvance = useUiStore((state) => state.autoAdvanceOrders);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setPaletteOpen]);

  useEffect(() => {
    if (!autoAdvance) return;
    const timer = window.setInterval(() => {
      useOrdersStore.getState().autoAdvance();
    }, 90_000);
    return () => window.clearInterval(timer);
  }, [autoAdvance]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only z-[110] rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>
      <AnnouncementBar />
      <Navbar />
      <main id="main-content" className="flex-1 pb-16 lg:pb-0">
        {children}
      </main>
      <Footer />
      <MobileNav />
      <MiniCart />
      <CommandPalette />
      <ChatWidget />
      <NewsletterPopup />
      <DemoTour />
      <PwaRegister />
    </div>
  );
}
