/**
 * Dashboard formatting utilities
 *
 * These helpers are intentionally small and framework‑agnostic so they can be
 * reused in charts, cards and tooltips.
 */

// Import from sales-analytics-utils
import { formatAmount as salesFormatAmount } from "./sales-analytics-utils.js";

/**
 * STATUS_PALETTE
 * Shared colour palette for order status charts / legends.
 */
export const STATUS_PALETTE = [
  "#16a34a", // delivered / completed
  "#0ea5e9", // processing
  "#f97316", // shipped / out for delivery
  "#eab308", // pending / awaiting payment
  "#f43f5e", // cancelled / failed
  "#6366f1", // returned
  "#8b5cf6", // refunded
  "#64748b", // others / fallback
];

/**
 * formatCount
 * Nicely formats integer counts for KPIs, with thousands separators.
 *
 * Examples:
 *  - 0        → "0"
 *  - 1234     → "1,234"
 *  - null/undefined/NaN → "0"
 */
export function formatCount(value) {
  const n = Number.isFinite(Number(value)) ? Number(value) : 0;
  return n.toLocaleString("en-IN");
}

/**
 * formatCompact
 * Compact number formatting for axes / small labels.
 *
 * Examples (approx):
 *  - 950       → "950"
 *  - 1_200     → "1.2K"
 *  - 1_500_000 → "1.5M"
 */
export function formatCompact(value) {
  const n = Number.isFinite(Number(value)) ? Number(value) : 0;

  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) {
    return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
  }
  if (abs >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (abs >= 1_000) {
    return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }

  return n.toString();
}

/**
 * formatAmount
 * Formats currency amounts using the sales-analytics-utils formatter
 *
 * Examples:
 *  - 0        → "₹0"
 *  - 1234     → "₹1,234"
 *  - 1234567  → "₹12,34,567"
 */
export function formatAmount(value) {
  return salesFormatAmount(value);
}

/**
 * formatTrendLabel
 * Converts a period string (day / month) into a friendlier label for charts.
 *
 * Expected formats:
 *  - "2025-01-15" → "15 Jan 2025"
 *  - "2025-01"    → "Jan 2025"
 *  - fallback: returns the original string.
 */
export function formatTrendLabel(period) {
  if (typeof period !== "string") return "";

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(period)) {
    const [y, m, d] = period.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-US", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  // YYYY-MM
  if (/^\d{4}-\d{2}$/.test(period)) {
    const [y, m] = period.split("-").map(Number);
    const date = new Date(y, m - 1, 1);
    return date.toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    });
  }

  return period;
}