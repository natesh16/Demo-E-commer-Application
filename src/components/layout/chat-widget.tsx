"use client";

import { useEffect, useRef, useState } from "react";
import { Headset, MessageCircle, Send, Sparkles } from "lucide-react";
import { Drawer } from "@/components/ui/overlays";
import { Button, Input } from "@/components/ui/primitives";
import { useUiStore } from "@/store/ui";
import { useOrdersStore } from "@/store/orders";
import { useHydrated } from "@/store/hydration";
import { SUPPORT_FAQ } from "@/lib/constants";
import { STORAGE_KEYS } from "@/lib/storage";
import { formatDate } from "@/lib/format";
import { uid } from "@/lib/utils";
import type { ChatMessage } from "@/data/types";

const TRANSCRIPT_KEY = STORAGE_KEYS.supportChat;

const QUICK_PROMPTS = ["Track my order", "Return policy", "Coupons", "Talk to a human"];

function greeting(): ChatMessage {
  return {
    id: "greeting",
    role: "bot",
    text: "Hi! I'm the EatWallet demo assistant. Ask about delivery, returns, coupons, or paste an order number like SV-2026-1001.",
    at: new Date().toISOString(),
  };
}

function loadTranscript(): ChatMessage[] {
  if (typeof window === "undefined") return [greeting()];
  try {
    const raw = window.localStorage.getItem(TRANSCRIPT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ChatMessage[];
      if (parsed.length > 0) return parsed;
    }
  } catch {
    // A corrupt transcript should never block the chat.
  }
  return [greeting()];
}

export function ChatWidget() {
  const open = useUiStore((state) => state.chatOpen);
  const setOpen = useUiStore((state) => state.setChatOpen);
  const hydrated = useHydrated();
  const orders = useOrdersStore((state) => state.orders);
  const [messages, setMessages] = useState<ChatMessage[]>(loadTranscript);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0) return;
    try {
      window.localStorage.setItem(TRANSCRIPT_KEY, JSON.stringify(messages.slice(-40)));
    } catch {
      // Ignore storage failures.
    }
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  function replyTo(text: string): string {
    const lower = text.toLowerCase();
    const orderNumber = text.match(/SV-\d{4}-\d+/i);
    if (orderNumber) {
      const order = orders.find(
        (candidate) => candidate.number.toLowerCase() === orderNumber[0].toLowerCase()
      );
      if (!order) {
        return `I could not find ${orderNumber[0].toUpperCase()} in this browser. Check Account → Orders for the exact number.`;
      }
      return `Order ${order.number} is currently "${order.status}", placed ${formatDate(order.createdAt)}. Total ${(
        order.total / 100
      ).toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 })}. You can see the full timeline in Account → Orders.`;
    }
    if (lower.includes("human") || lower.includes("agent") || lower.includes("call")) {
      return "This is a scripted demo, so there is no live agent. In a real build this would hand off to support@eatwallet.dev with the transcript attached.";
    }
    if (lower.includes("track") || lower.includes("status") || lower.includes("where is")) {
      const latest = [...orders].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )[0];
      if (latest) {
        return `Your most recent order is ${latest.number} and it is "${latest.status}". Paste the order number for a specific lookup, or open Account → Orders.`;
      }
      return "I cannot see any orders in this browser yet. Place a demo order first, then ask me again.";
    }
    const faq = SUPPORT_FAQ.find((item) => item.keywords.some((keyword) => lower.includes(keyword)));
    if (faq) return faq.answer;
    if (lower.includes("hello") || lower.includes("hi")) {
      return "Hello! Ask me about shipping, returns, coupons, payments or order tracking.";
    }
    return "I did not catch that. Try “delivery time”, “return policy”, “coupons”, or paste an order number. For anything else, the About page explains what is simulated.";
  }

  function send(text: string) {
    const clean = text.trim();
    if (!clean) return;
    const userMessage: ChatMessage = {
      id: uid("msg"),
      role: "user",
      text: clean,
      at: new Date().toISOString(),
    };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setTyping(true);
    window.setTimeout(() => {
      setMessages((current) => [
        ...current,
        { id: uid("msg"), role: "bot", text: replyTo(clean), at: new Date().toISOString() },
      ]);
      setTyping(false);
    }, 650);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-tour="support"
        aria-label="Open support chat"
        className="fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift transition hover:scale-105 sm:bottom-6 sm:right-6"
      >
        <MessageCircle className="h-5 w-5" aria-hidden />
      </button>

      <Drawer open={open} onClose={() => setOpen(false)} title="EatWallet support" side="right">
        <div className="flex h-full flex-col">
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-primary/8 px-3 py-2 text-[11px] text-primary">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            Scripted assistant · answers come from local demo data
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto pb-3" aria-live="polite">
            {messages.map((message) => (
              <div
                key={message.id}
                className={
                  message.role === "user"
                    ? "ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-primary px-3.5 py-2.5 text-sm text-primary-foreground"
                    : "mr-auto max-w-[90%] rounded-2xl rounded-bl-md bg-surface-2 px-3.5 py-2.5 text-sm"
                }
              >
                {message.text}
              </div>
            ))}
            {typing ? (
              <div className="mr-auto flex items-center gap-1 rounded-2xl bg-surface-2 px-3.5 py-3">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:120ms]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:240ms]" />
              </div>
            ) : null}
          </div>

          <div className="border-t border-border pt-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => send(prompt)}
                  className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                send(input);
              }}
              className="flex gap-2"
            >
              <Input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask a question…"
                aria-label="Message"
                disabled={!hydrated}
              />
              <Button type="submit" size="icon" aria-label="Send message" disabled={!input.trim()}>
                <Send className="h-4 w-4" aria-hidden />
              </Button>
            </form>
            <p className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground">
              <Headset className="h-3 w-3" aria-hidden /> Demo only. Nothing is sent over the network.
            </p>
          </div>
        </div>
      </Drawer>
    </>
  );
}
