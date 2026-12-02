import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME || "Felt Studio";
export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "INR";
export const LOCALE = process.env.NEXT_PUBLIC_LOCALE || "en-IN";

const moneyFormat = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Prices travel as integer minor units (paisa/cents). */
export function formatMoney(minor: number) {
  return moneyFormat.format(minor / 100);
}

/** "499.00" → 49900 */
export function toMinor(major: string | number) {
  const n = typeof major === "number" ? major : Number.parseFloat(major);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

/** 49900 → "499" / 49950 → "499.5" for form inputs. */
export function toMajor(minor: number | null | undefined) {
  return minor === null || minor === undefined ? "" : String(minor / 100);
}

export function formatDate(iso: string, withTime = false) {
  return new Date(iso).toLocaleString(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  });
}
