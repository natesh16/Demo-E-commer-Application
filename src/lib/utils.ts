import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge conditional class names, de-duplicating Tailwind utilities. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Clamp a number between min and max (inclusive). */
export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

let counter = 0;

/** Small unique id for client-side records. */
export function uid(prefix = "id") {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}_${counter.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

/** Convert a string to a URL slug. */
export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Title-case a slug such as "out for delivery". */
export function titleCase(value: string) {
  return value.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Sum an array of numbers. */
export function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

/** Safe percentage (0 when the denominator is 0). */
export function percentOf(part: number, whole: number) {
  if (!whole) return 0;
  return Math.round((part / whole) * 100);
}

/** Read a numeric query param with a fallback. */
export function toNumber(value: string | null | undefined, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}
