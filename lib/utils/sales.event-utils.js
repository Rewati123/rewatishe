/**
 * Sale Events Utility Functions
 * Reusable helpers for sale event operations
 * @module saleEventUtils
 */

import { SALE_EVENT_STATUS } from "@/lib/schemas/sales.event-validation.js";
import { SUPPORTED_CURRENCIES } from "@/lib/utils/shop-utils.js";

// ============================================================================
// CURRENCY HELPERS
// ============================================================================

/**
 * Get the symbol for a currency code from SUPPORTED_CURRENCIES.
 * Falls back to the code itself if not found.
 * @param {string} currencyCode - ISO 4217 code (e.g. "INR", "USD")
 * @returns {string} Symbol (e.g. "₹", "$")
 */
export function getCurrencySymbol(currencyCode) {
  if (!currencyCode) return "₹";
  const entry = SUPPORTED_CURRENCIES.find((c) => c.code === currencyCode);
  return entry?.symbol ?? currencyCode;
}

// ============================================================================
// SLUG HELPERS
// ============================================================================

/**
 * Generate a URL-safe slug from an event name
 * @param {string} name - Raw event name, e.g. "Big Billion Day"
 * @returns {string} slug, e.g. "big-billion-day"
 */
export function generateEventSlug(name) {
  if (!name || typeof name !== "string") return "";

  return name
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .replace(/[^a-z0-9\s-]/g, "") // remove non-alphanumeric except spaces and hyphens
    .replace(/\s+/g, "-") // spaces → hyphens
    .replace(/-+/g, "-") // collapse multiple hyphens
    .replace(/^-+|-+$/g, "") // trim leading/trailing hyphens
    .substring(0, 255);
}

// ============================================================================
// EVENT STATUS HELPERS
// ============================================================================

/**
 * Check whether an event is currently active based on its dates
 * @param {Object} event - Sale event object with start_date, end_date, status
 * @returns {boolean}
 */
export function isEventActive(event) {
  if (!event) return false;
  if (event.status !== SALE_EVENT_STATUS.ACTIVE) return false;

  const now = Date.now();
  const start = new Date(event.start_date).getTime();
  const end = new Date(event.end_date).getTime();

  return now >= start && now <= end;
}

/**
 * Check whether an event has expired
 * @param {Object} event
 * @returns {boolean}
 */
export function isEventExpired(event) {
  if (!event) return false;
  return new Date(event.end_date).getTime() < Date.now();
}

/**
 * Check whether an event has not yet started
 * @param {Object} event
 * @returns {boolean}
 */
export function isEventUpcoming(event) {
  if (!event) return false;
  return new Date(event.start_date).getTime() > Date.now();
}

// ============================================================================
// REGISTRATION WINDOW HELPERS
// ============================================================================

/**
 * Check whether vendor registration/enrollment is currently open for an event.
 * If registration dates are NULL, registration is open while the event is active.
 * @param {Object} event - Sale event object
 * @returns {boolean}
 */
export function isRegistrationOpen(event) {
  if (!event || event.status !== SALE_EVENT_STATUS.ACTIVE) return false;

  const now = Date.now();
  const regStart = event.registration_start_date
    ? new Date(event.registration_start_date).getTime()
    : null;
  const regEnd = event.registration_end_date
    ? new Date(event.registration_end_date).getTime()
    : null;

  if (regStart && now < regStart) return false;
  if (regEnd && now > regEnd) return false;
  return true;
}

/**
 * Get a human-readable label for the registration window.
 * @param {Object} event - Sale event object
 * @returns {string}
 */
export function getRegistrationLabel(event) {
  if (!event) return "";

  const now = Date.now();
  const regStart = event.registration_start_date
    ? new Date(event.registration_start_date).getTime()
    : null;
  const regEnd = event.registration_end_date
    ? new Date(event.registration_end_date).getTime()
    : null;

  if (regStart && now < regStart) {
    return `Registration opens ${formatEventDate(event.registration_start_date)}`;
  }
  if (regEnd && now > regEnd) {
    return "Registration closed";
  }
  if (regEnd) {
    return `Register by ${formatEventDate(event.registration_end_date)}`;
  }
  return "Registration open";
}

// ============================================================================
// BANNER HELPERS
// ============================================================================

const DEFAULT_BANNER_URL = "/images/defaults/sale-event-banner.png";

/**
 * Return the event banner URL, falling back to a default if absent
 * @param {string|null|undefined} url - Raw banner_image value from DB
 * @returns {string}
 */
export function formatEventBanner(url) {
  if (url && typeof url === "string" && url.trim().length > 0) {
    return url.trim();
  }
  return DEFAULT_BANNER_URL;
}

// ============================================================================
// BANNER UPLOAD HELPERS
// ============================================================================

/** Storage bucket name for sale-event banner images */
export const BANNER_BUCKET = "sale-event-banners";

/** Maximum file size for banner uploads (5 MB) */
export const BANNER_MAX_BYTES = 5 * 1024 * 1024;

/** Accepted MIME types for banner uploads */
export const BANNER_ACCEPTED_MIME = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

/**
 * Recommended banner dimensions for the storefront.
 * These are shown as guidance in the upload UI.
 */
export const BANNER_SPECS = {
  desktop: {
    label: "Desktop Banner",
    width: 1600,
    height: 600,
    ratio: "8:3",
    hint: "1600 × 600 px — aspect ratio 8:3",
  },
  mobile: {
    label: "Mobile Banner",
    width: 800,
    height: 400,
    ratio: "2:1",
    hint: "800 × 400 px — aspect ratio 2:1",
  },
  hero: {
    label: "Best Quality (Hero)",
    width: 1920,
    height: 720,
    ratio: "8:3",
    hint: "1920 × 720 px — 8:3, highest resolution",
  },
  heroMobile: {
    label: "Best Quality Mobile",
    width: 800,
    height: 500,
    ratio: "8:5",
    hint: "800 × 500 px — 8:5, recommended for mobile",
  },
};

/**
 * Validate a banner File object (type, size, minimum width).
 * Returns synchronously for type/size, resolves async for dimensions.
 *
 * @param {File} file
 * @returns {Promise<{ valid: boolean, error?: string, width?: number, height?: number }>}
 */
export function validateBannerFile(file) {
  if (!file)
    return Promise.resolve({ valid: false, error: "No file selected" });

  if (!BANNER_ACCEPTED_MIME.includes(file.type)) {
    return Promise.resolve({
      valid: false,
      error: "Only JPEG, PNG, or WebP images are accepted",
    });
  }

  if (file.size > BANNER_MAX_BYTES) {
    return Promise.resolve({
      valid: false,
      error: `File must be under 5 MB (got ${(file.size / 1024 / 1024).toFixed(1)} MB)`,
    });
  }

  // Check image dimensions via a temporary Image element (browser only)
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const w = img.naturalWidth;
      const h = img.naturalHeight;

      if (w < 800) {
        resolve({
          valid: false,
          error: `Image is too small (${w} px wide). Minimum width is 800 px.`,
          width: w,
          height: h,
        });
        return;
      }

      // Supported aspect ratios (with ±12 % tolerance):
      //   8:3  ≈ 2.667  (desktop / hero)
      //   2:1  = 2.000  (mobile)
      //   8:5  = 1.600  (best mobile)
      const ratio = w / h;
      const ALLOWED = [8 / 3, 2 / 1, 8 / 5];
      const TOLERANCE = 0.12;
      const ok = ALLOWED.some((r) => Math.abs(ratio - r) / r <= TOLERANCE);

      if (!ok) {
        resolve({
          valid: false,
          error: `Aspect ratio ${w}×${h} is not supported. Use 8:3 (desktop), 2:1 or 8:5 (mobile).`,
          width: w,
          height: h,
        });
        return;
      }

      resolve({ valid: true, width: w, height: h });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ valid: false, error: "Could not read image dimensions" });
    };

    img.src = objectUrl;
  });
}

/**
 * Upload a banner image file to Supabase Storage.
 *
 * @param {File}   file    - Browser File object
 * @param {string} [eventId] - Optional event UUID used as a path prefix
 * @returns {Promise<{ success: boolean, url?: string, path?: string, error?: string }>}
 */
export async function uploadEventBanner(file, eventId) {
  const { supabase } = await import("@/lib/supabase.js");
  const ext = file.name.split(".").pop().toLowerCase().replace("jpg", "jpeg");
  const folder = eventId ? `events/${eventId}` : "events/unsaved";
  const storagePath = `${folder}/banner_${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(BANNER_BUCKET)
    .upload(storagePath, file, {
      cacheControl: "31536000", // 1 year — banners rarely change
      upsert: false,
    });

  if (uploadError) return { success: false, error: uploadError.message };

  const {
    data: { publicUrl },
  } = supabase.storage.from(BANNER_BUCKET).getPublicUrl(storagePath);

  return { success: true, url: publicUrl, path: storagePath };
}

/**
 * Delete a banner image from Supabase Storage given its public URL.
 * Silently succeeds if the URL does not belong to the banner bucket
 * (e.g. legacy external URLs).
 *
 * @param {string} publicUrl
 * @returns {Promise<{ success: boolean, error?: string }>}
 */
export async function deleteEventBanner(publicUrl) {
  if (!publicUrl || typeof publicUrl !== "string") return { success: true };

  const marker = `/storage/v1/object/public/${BANNER_BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return { success: true }; // Not a bucket-managed URL

  const storagePath = decodeURIComponent(publicUrl.slice(idx + marker.length));
  const { supabase } = await import("@/lib/supabase.js");

  const { error } = await supabase.storage
    .from(BANNER_BUCKET)
    .remove([storagePath]);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

// ============================================================================
// OFFER PAYLOAD NORMALIZER
// ============================================================================

/**
 * Normalize an event offer payload before sending to the service
 * Ensures all numeric fields are parsed as numbers and optional nulls are clean
 * @param {Object} payload - Raw form / input payload
 * @returns {Object} Normalized payload safe for DB insertion
 */
export function normalizeOfferPayload(payload) {
  if (!payload || typeof payload !== "object") return {};

  const toFloat = (val, fallback = null) => {
    if (val === null || val === undefined || val === "") return fallback;
    const n = parseFloat(val);
    return isNaN(n) ? fallback : n;
  };

  const toInt = (val, fallback = null) => {
    if (val === null || val === undefined || val === "") return fallback;
    const n = parseInt(val, 10);
    return isNaN(n) ? fallback : n;
  };

  return {
    ...payload,
    discount_value: toFloat(payload.discount_value, 0),
    max_discount_amount: toFloat(payload.max_discount_amount, null),
    min_order_amount: toFloat(payload.min_order_amount, 0),
    max_uses_total: toInt(payload.max_uses_total, null),
    max_uses_per_customer: toInt(payload.max_uses_per_customer, 1),
  };
}

// ============================================================================
// DATE FORMATTERS
// ============================================================================

/**
 * Format a date string for display
 * @param {string|Date} date
 * @returns {string}
 */
export function formatEventDate(date) {
  if (!date) return "N/A";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "Invalid date";

  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Return a human-readable duration label for an event
 * e.g. "3 days left"  |  "Started 2 hours ago"  |  "Starts in 5 days"
 * @param {Object} event
 * @returns {string}
 */
export function getEventDurationLabel(event) {
  if (!event) return "";

  const now = Date.now();
  const start = new Date(event.start_date).getTime();
  const end = new Date(event.end_date).getTime();

  const msToHuman = (ms) => {
    const totalMinutes = Math.floor(Math.abs(ms) / 60000);
    if (totalMinutes < 60)
      return `${totalMinutes} minute${totalMinutes !== 1 ? "s" : ""}`;
    const hours = Math.floor(totalMinutes / 60);
    if (hours < 24) return `${hours} hour${hours !== 1 ? "s" : ""}`;
    const days = Math.floor(hours / 24);
    return `${days} day${days !== 1 ? "s" : ""}`;
  };

  if (now < start) return `Starts in ${msToHuman(start - now)}`;
  if (now > end) return `Ended ${msToHuman(now - end)} ago`;
  return `${msToHuman(end - now)} left`;
}

// ============================================================================
// DISCOUNT LABEL HELPERS
// ============================================================================

/**
 * Format a discount value into a human-readable string.
 * Uses SUPPORTED_CURRENCIES to resolve the symbol from a currency code.
 * @param {string} discountType - "percentage" | "fixed"
 * @param {number} discountValue
 * @param {string} [currency] - ISO currency code or symbol. Default "INR"
 * @returns {string}
 */
export function formatDiscountLabel(
  discountType,
  discountValue,
  currency = "INR",
) {
  if (discountType === "percentage") return `${discountValue}% off`;
  const symbol = getCurrencySymbol(currency);
  if (discountType === "fixed") return `${symbol}${discountValue} off`;
  return String(discountValue);
}

// ============================================================================
// ENROLLMENT HELPERS
// ============================================================================

/**
 * Determine whether a vendor can withdraw from an enrollment
 * @param {Object} enrollment - Enrollment record
 * @returns {boolean}
 */
export function canWithdrawEnrollment(enrollment) {
  return enrollment?.enrollment_status === "pending";
}

/**
 * Map raw enrollment rows to a display-ready shape
 * @param {Object[]} enrollments
 * @returns {Object[]}
 */
export function formatEnrollments(enrollments) {
  if (!Array.isArray(enrollments)) return [];

  return enrollments.map((e) => ({
    ...e,
    canWithdraw: canWithdrawEnrollment(e),
  }));
}
