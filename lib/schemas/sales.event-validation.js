/**
 * Sale Events Validation Schemas
 * Zod-based validation for all sale event operations
 * @module saleEventValidation
 */

import { z } from "zod";
import { SUPPORTED_CURRENCIES } from "@/lib/utils/shop-utils";

/** Valid currency codes derived from the platform's SUPPORTED_CURRENCIES list */
const CURRENCY_CODES = SUPPORTED_CURRENCIES.map((c) => c.code);

// ============================================================================
// ENUMS
// ============================================================================

export const SALE_EVENT_STATUS = {
  DRAFT: "draft",
  ACTIVE: "active",
  EXPIRED: "expired",
};

export const DISCOUNT_TYPE = {
  PERCENTAGE: "percentage",
  FIXED: "fixed",
};

export const OFFER_APPLIES_TO = {
  ORDER: "order",
  PRODUCT: "product",
  CATEGORY: "category",
};

export const ENROLLMENT_STATUS = {
  PENDING: "pending",
  ACCEPTED: "accepted",
  REJECTED: "rejected",
};

// ============================================================================
// HELPERS
// ============================================================================

const safePositiveNumber = z.union([
  z.number().positive(),
  z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().positive()),
]);

const safePositiveInt = z.union([
  z.number().int().positive(),
  z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive()),
]);

const safeNonNegativeNumber = z.union([
  z.number().min(0),
  z
    .string()
    .transform((val) => parseFloat(val))
    .pipe(z.number().min(0)),
]);

// ============================================================================
// SCHEMAS
// ============================================================================

/**
 * Base object schema for a sale event (no refine — keeps ZodObject so .partial() works)
 */
const eventBaseSchema = z.object({
  event_name: z
    .string()
    .min(3, "Event name must be at least 3 characters")
    .max(255, "Event name cannot exceed 255 characters")
    .trim(),

  event_slug: z
    .string()
    .min(3, "Slug must be at least 3 characters")
    .max(255, "Slug cannot exceed 255 characters")
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must be lowercase letters, numbers, and hyphens only",
    )
    .trim(),

  description: z
    .string()
    .max(2000, "Description cannot exceed 2000 characters")
    .optional()
    .nullable(),

  start_date: z.preprocess(
    (val) => {
      if (typeof val !== "string") return val;
      // datetime-local "YYYY-MM-DDTHH:mm" → full ISO
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(val)) return val + ":00.000Z";
      // has seconds but no timezone "YYYY-MM-DDTHH:mm:ss"
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(val))
        return val + ".000Z";
      // normalize any other valid date string (e.g. Supabase ISO with +HH:mm offset)
      const d = new Date(val);
      if (!isNaN(d.getTime())) return d.toISOString();
      return val;
    },
    z.union([
      z
        .string()
        .datetime({ message: "start_date must be a valid ISO datetime" }),
      z.date().transform((d) => d.toISOString()),
    ]),
  ),

  end_date: z.preprocess(
    (val) => {
      if (typeof val !== "string") return val;
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(val)) return val + ":00.000Z";
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(val))
        return val + ".000Z";
      // normalize any other valid date string (e.g. Supabase ISO with +HH:mm offset)
      const d = new Date(val);
      if (!isNaN(d.getTime())) return d.toISOString();
      return val;
    },
    z.union([
      z.string().datetime({ message: "end_date must be a valid ISO datetime" }),
      z.date().transform((d) => d.toISOString()),
    ]),
  ),

  banner_image: z
    .string()
    .url("banner_image must be a valid URL")
    .optional()
    .nullable(),

  currency: z
    .string()
    .refine((val) => CURRENCY_CODES.includes(val), {
      message: `currency must be one of: ${CURRENCY_CODES.join(", ")}`,
    })
    .default("INR"),

  registration_start_date: z.preprocess(
    (val) => {
      if (!val || val === "") return null;
      if (typeof val !== "string") return val;
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(val)) return val + ":00.000Z";
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(val))
        return val + ".000Z";
      // normalize any other valid date string (e.g. Supabase ISO with +HH:mm offset)
      const d = new Date(val);
      if (!isNaN(d.getTime())) return d.toISOString();
      return val;
    },
    z
      .union([
        z.string().datetime({
          message: "registration_start_date must be a valid ISO datetime",
        }),
        z.date().transform((d) => d.toISOString()),
        z.null(),
      ])
      .optional()
      .nullable(),
  ),

  registration_end_date: z.preprocess(
    (val) => {
      if (!val || val === "") return null;
      if (typeof val !== "string") return val;
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(val)) return val + ":00.000Z";
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(val))
        return val + ".000Z";
      // normalize any other valid date string (e.g. Supabase ISO with +HH:mm offset)
      const d = new Date(val);
      if (!isNaN(d.getTime())) return d.toISOString();
      return val;
    },
    z
      .union([
        z.string().datetime({
          message: "registration_end_date must be a valid ISO datetime",
        }),
        z.date().transform((d) => d.toISOString()),
        z.null(),
      ])
      .optional()
      .nullable(),
  ),

  status: z
    .enum([
      SALE_EVENT_STATUS.DRAFT,
      SALE_EVENT_STATUS.ACTIVE,
      SALE_EVENT_STATUS.EXPIRED,
    ])
    .default(SALE_EVENT_STATUS.DRAFT),
});

/**
 * Schema for creating a sale event
 */
export const createEventSchema = eventBaseSchema
  .refine((data) => new Date(data.end_date) > new Date(data.start_date), {
    message: "end_date must be after start_date",
    path: ["end_date"],
  })
  .refine(
    (data) => {
      if (data.registration_start_date && data.registration_end_date) {
        return (
          new Date(data.registration_end_date) >
          new Date(data.registration_start_date)
        );
      }
      return true;
    },
    {
      message: "registration_end_date must be after registration_start_date",
      path: ["registration_end_date"],
    },
  );

/**
 * Schema for updating a sale event (all fields optional)
 */
export const updateEventSchema = eventBaseSchema
  .partial()
  .refine(
    (data) => {
      if (data.start_date && data.end_date) {
        return new Date(data.end_date) > new Date(data.start_date);
      }
      return true;
    },
    { message: "end_date must be after start_date", path: ["end_date"] },
  )
  .refine(
    (data) => {
      if (data.registration_start_date && data.registration_end_date) {
        return (
          new Date(data.registration_end_date) >
          new Date(data.registration_start_date)
        );
      }
      return true;
    },
    {
      message: "registration_end_date must be after registration_start_date",
      path: ["registration_end_date"],
    },
  );

/**
 * Schema for creating an event offer
 */
export const createEventOfferSchema = z
  .object({
    event_id: z.string().uuid("event_id must be a valid UUID"),

    offer_name: z
      .string()
      .min(1, "Offer name is required")
      .max(255, "Offer name cannot exceed 255 characters")
      .trim(),

    discount_type: z.enum([DISCOUNT_TYPE.PERCENTAGE, DISCOUNT_TYPE.FIXED], {
      errorMap: () => ({
        message: "discount_type must be 'percentage' or 'fixed'",
      }),
    }),

    discount_value: safePositiveNumber.superRefine((val, ctx) => {
      // percentage cap at parent level via refine below
      if (!val) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "discount_value is required",
        });
      }
    }),

    max_discount_amount: safePositiveNumber.optional().nullable(),

    min_order_amount: safeNonNegativeNumber.optional().default(0),

    max_uses_total: safePositiveInt.optional().nullable(),

    max_uses_per_customer: safePositiveInt.optional().default(1),

    applies_to: z.enum(
      [
        OFFER_APPLIES_TO.ORDER,
        OFFER_APPLIES_TO.PRODUCT,
        OFFER_APPLIES_TO.CATEGORY,
      ],
      {
        errorMap: () => ({
          message: "applies_to must be 'order', 'product', or 'category'",
        }),
      },
    ),

    currency: z
      .string()
      .refine((val) => CURRENCY_CODES.includes(val), {
        message: `currency must be one of: ${CURRENCY_CODES.join(", ")}`,
      })
      .optional()
      .default("INR"),
  })
  .refine(
    (data) => {
      if (data.discount_type === DISCOUNT_TYPE.PERCENTAGE) {
        return data.discount_value <= 100;
      }
      return true;
    },
    {
      message: "Percentage discount cannot exceed 100",
      path: ["discount_value"],
    },
  );

/**
 * Schema for attaching categories to an offer.
 * category_id is TEXT in the categories table (e.g. '1', '10', '103'),
 * NOT a UUID — so we validate as a non-empty string.
 */
export const attachOfferCategoriesSchema = z.object({
  offer_id: z.string().uuid("offer_id must be a valid UUID"),
  category_ids: z
    .array(z.string().min(1, "category_id cannot be empty"))
    .min(1, "At least one category is required"),
});

/**
 * Schema for attaching listings to an offer.
 * listing_id is UUID (public.listings.id)
 */
export const attachOfferListingsSchema = z.object({
  offer_id: z.string().uuid("offer_id must be a valid UUID"),
  listing_ids: z
    .array(z.string().uuid("Each listing_id must be a valid UUID"))
    .min(1, "At least one listing is required"),
});

/**
 * Schema for category query filters
 */
export const categoryQuerySchema = z.object({
  parent_id: z.string().optional().nullable(),
  level: z.number().int().min(0).optional().nullable(),
  status: z.enum(["A", "D", "H"]).optional().default("A"),
  search: z.string().optional().nullable(),
  lang_code: z.string().optional().default("en"),
});

/**
 * Schema for listing picker query
 */
export const listingPickerQuerySchema = z.object({
  shop_ids: z
    .array(z.string().uuid("Each shop_id must be a valid UUID"))
    .optional(),
  search: z.string().optional().nullable(),
  listing_type: z
    .enum(["physical", "digital", "service"])
    .optional()
    .nullable(),
  limit: z.number().int().min(1).max(200).optional().default(50),
  offset: z.number().int().min(0).optional().default(0),
});

/**
 * Schema for vendor enrollment
 */
export const vendorEnrollSchema = z.object({
  event_id: z.string().uuid("event_id must be a valid UUID"),
  shop_id: z.string().uuid("shop_id must be a valid UUID"),
});

/**
 * Schema for updating enrollment status (admin)
 */
export const updateEnrollmentStatusSchema = z.object({
  status: z.enum([ENROLLMENT_STATUS.ACCEPTED, ENROLLMENT_STATUS.REJECTED], {
    errorMap: () => ({
      message: "status must be 'accepted' or 'rejected'",
    }),
  }),
});

// ============================================================================
// VALIDATION RUNNERS
// ============================================================================

/**
 * Run a Zod schema against data and return a normalised result
 * @param {z.ZodSchema} schema
 * @param {unknown} data
 * @returns {{ success: boolean, data: unknown|null, errors: string[]|null }}
 */
export function validate(schema, data) {
  const result = schema.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data, errors: null };
  }

  const errors = result.error.errors.map(
    (e) => `${e.path.join(".") || "root"}: ${e.message}`,
  );

  return { success: false, data: null, errors };
}
