import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME || "Felt Studio";
export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "NPR";
export const LOCALE = process.env.NEXT_PUBLIC_LOCALE || "en-NP";

/**
 * How prices are written locally. Intl has no good default for NPR (it prints
 * "NPR 123,456"), so Nepali rupees use "Rs." with lakh grouping: Rs. 1,23,456.
 */
const LOCAL_STYLES: Record<string, { symbol: string; numberLocale: string }> = {
  NPR: { symbol: "Rs.", numberLocale: "en-IN" },
};

const localStyle = LOCAL_STYLES[CURRENCY];

/** Short label for the currency, e.g. "Rs." for form fields. */
export const CURRENCY_SYMBOL = localStyle?.symbol ?? CURRENCY;

const moneyFormat = localStyle
  ? new Intl.NumberFormat(localStyle.numberLocale, { minimumFractionDigits: 0, maximumFractionDigits: 2 })
  : new Intl.NumberFormat(LOCALE, {
      style: "currency",
      currency: CURRENCY,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });

/** Prices travel as integer minor units (paisa/cents). */
export function formatMoney(minor: number) {
  const major = minor / 100;
  if (!localStyle) return moneyFormat.format(major);
  const sign = major < 0 ? "-" : "";
  return `${sign}${localStyle.symbol} ${moneyFormat.format(Math.abs(major))}`;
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
