/**
 * Discount Validation Schemas
 * Zod-based validation for discount operations
 * @module discountValidation
 */

import { z } from "zod";

// ============================================================================
// ENUMS
// ============================================================================

export const DISCOUNT_TYPES = {
  PERCENTAGE: "percentage",
  FIXED: "fixed",
  BOGO: "bogo",
  FREE_SHIPPING: "free_shipping",
};

export const APPLIES_TO = {
  ORDER: "order",
  ITEM: "item",
  SHIPPING: "shipping",
  CATEGORY: "category",
};

export const USER_TYPES = {
  ALL: "all",
  NEW: "new",
  RETURNING: "returning",
  VIP: "vip",
};

export const BOGO_GET_DISCOUNT_TYPES = {
  FREE: "free",
  PERCENTAGE: "percentage",
};

// ============================================================================
// BOGO RULE TEMPLATES
// ============================================================================

/**
 * BOGO Rule Templates for vendor selection
 * Each template pre-configures the form for common BOGO scenarios
 */
export const BOGO_TEMPLATES = {
  // Product-based templates
  SAME_PRODUCT_FREE: {
    id: "same_product_free",
    label: "Same Product Free",
    description: "Buy 1 → Get 1 of same product FREE",
    icon: "Package",
    color: "blue",
    defaults: {
      buy_quantity: 1,
      get_quantity: 1,
      get_discount_type: "free",
      get_discount_value: 100,
      use_categories: false,
      same_buy_get: true,
    },
  },
  DIFFERENT_PRODUCT_FREE: {
    id: "different_product_free",
    label: "Different Product Free",
    description: "Buy X → Get Y FREE (different product)",
    icon: "Gift",
    color: "green",
    defaults: {
      buy_quantity: 1,
      get_quantity: 1,
      get_discount_type: "free",
      get_discount_value: 100,
      use_categories: false,
      same_buy_get: false,
    },
  },
  BUY_2_GET_1_FREE: {
    id: "buy_2_get_1_free",
    label: "Buy 2 Get 1 Free",
    description: "Buy 2 items → Get 1 FREE",
    icon: "ShoppingBag",
    color: "purple",
    defaults: {
      buy_quantity: 2,
      get_quantity: 1,
      get_discount_type: "free",
      get_discount_value: 100,
      use_categories: false,
      same_buy_get: true,
    },
  },
  PRODUCT_PERCENTAGE_OFF: {
    id: "product_percentage_off",
    label: "Buy 1 Get % Off",
    description: "Buy 1 → Get 2nd at X% off",
    icon: "Percent",
    color: "orange",
    defaults: {
      buy_quantity: 1,
      get_quantity: 1,
      get_discount_type: "percentage",
      get_discount_value: 50,
      use_categories: false,
      same_buy_get: true,
    },
  },
  // Category-based templates
  SAME_CATEGORY_FREE: {
    id: "same_category_free",
    label: "Same Category Free",
    description: "Buy from category → Get another from SAME category FREE",
    icon: "Tags",
    color: "teal",
    defaults: {
      buy_quantity: 1,
      get_quantity: 1,
      get_discount_type: "free",
      get_discount_value: 100,
      use_categories: true,
      same_buy_get: true,
    },
  },
  CROSS_CATEGORY_FREE: {
    id: "cross_category_free",
    label: "Cross Category Free",
    description: "Buy from category A → Get from category B FREE",
    icon: "ArrowRightLeft",
    color: "pink",
    defaults: {
      buy_quantity: 1,
      get_quantity: 1,
      get_discount_type: "free",
      get_discount_value: 100,
      use_categories: true,
      same_buy_get: false,
    },
  },
  PRODUCT_TO_CATEGORY: {
    id: "product_to_category",
    label: "Product → Category",
    description: "Buy specific product → Get any from category FREE",
    icon: "ArrowRight",
    color: "indigo",
    defaults: {
      buy_quantity: 1,
      get_quantity: 1,
      get_discount_type: "free",
      get_discount_value: 100,
      use_categories: "get_only",
      same_buy_get: false,
    },
  },
  CATEGORY_TO_PRODUCT: {
    id: "category_to_product",
    label: "Category → Product",
    description: "Buy any from category → Get specific product FREE",
    icon: "ArrowLeft",
    color: "amber",
    defaults: {
      buy_quantity: 1,
      get_quantity: 1,
      get_discount_type: "free",
      get_discount_value: 100,
      use_categories: "buy_only",
      same_buy_get: false,
    },
  },
  CATEGORY_PERCENTAGE_OFF: {
    id: "category_percentage_off",
    label: "Category % Off",
    description: "Buy from category → Get from category at X% off",
    icon: "BadgePercent",
    color: "rose",
    defaults: {
      buy_quantity: 1,
      get_quantity: 1,
      get_discount_type: "percentage",
      get_discount_value: 30,
      use_categories: true,
      same_buy_get: true,
    },
  },
  CUSTOM: {
    id: "custom",
    label: "Custom Rule",
    description: "Create your own custom BOGO configuration",
    icon: "Settings",
    color: "gray",
    defaults: {
      buy_quantity: 1,
      get_quantity: 1,
      get_discount_type: "free",
      get_discount_value: 100,
      use_categories: false,
      same_buy_get: false,
    },
  },
};

// Template categories for UI grouping
export const BOGO_TEMPLATE_GROUPS = {
  product_based: {
    label: "Product-Based BOGO",
    description: "Specific product combinations",
    templates: [
      BOGO_TEMPLATES.SAME_PRODUCT_FREE,
      BOGO_TEMPLATES.DIFFERENT_PRODUCT_FREE,
      BOGO_TEMPLATES.BUY_2_GET_1_FREE,
      BOGO_TEMPLATES.PRODUCT_PERCENTAGE_OFF,
    ],
  },
  category_based: {
    label: "Category-Based BOGO",
    description: "Category-wide offers",
    templates: [
      BOGO_TEMPLATES.SAME_CATEGORY_FREE,
      BOGO_TEMPLATES.CROSS_CATEGORY_FREE,
      BOGO_TEMPLATES.PRODUCT_TO_CATEGORY,
      BOGO_TEMPLATES.CATEGORY_TO_PRODUCT,
      BOGO_TEMPLATES.CATEGORY_PERCENTAGE_OFF,
    ],
  },
  custom: {
    label: "Custom",
    description: "Build your own rule",
    templates: [BOGO_TEMPLATES.CUSTOM],
  },
};

// Allowed poster dimensions (width x height)
export const ALLOWED_POSTER_DIMENSIONS = [
  { width: 330, height: 200, label: "330 × 200" },
  { width: 300, height: 50, label: "300 × 50" },
  { width: 300, height: 100, label: "300 × 100" },
  { width: 250, height: 250, label: "250 × 250" },
  { width: 200, height: 200, label: "200 × 200" },
];

// Poster configuration
export const POSTER_CONFIG = {
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_TYPES: ["image/jpeg", "image/jpg", "image/png", "image/webp"],
  BUCKET_NAME: "Promotion&Discount",
};

// ============================================================================
// ZOD SCHEMAS
// ============================================================================

const discountTypeSchema = z.enum([
  DISCOUNT_TYPES.PERCENTAGE,
  DISCOUNT_TYPES.FIXED,
  DISCOUNT_TYPES.BOGO,
  DISCOUNT_TYPES.FREE_SHIPPING,
]);

const appliesToSchema = z.enum([
  APPLIES_TO.ORDER,
  APPLIES_TO.ITEM,
  APPLIES_TO.SHIPPING,
  APPLIES_TO.CATEGORY,
]);

const userTypeSchema = z.enum([
  USER_TYPES.ALL,
  USER_TYPES.NEW,
  USER_TYPES.RETURNING,
  USER_TYPES.VIP,
]);

const bogoGetDiscountTypeSchema = z.enum([
  BOGO_GET_DISCOUNT_TYPES.FREE,
  BOGO_GET_DISCOUNT_TYPES.PERCENTAGE,
]);

export const bogoRuleFormSchema = z
  .object({
    // Product-based conditions (optional if using categories)
    buy_listing_ids: z.array(z.string().uuid()).default([]),
    get_listing_ids: z.array(z.string().uuid()).default([]),
    // Category-based conditions (optional if using listings)
    buy_categories: z.array(z.string()).default([]),
    get_categories: z.array(z.string()).default([]),
    // Quantities
    buy_quantity: z
      .union([
        z.number().int().positive("Buy quantity must be positive"),
        z.string().transform((val) => (val ? parseInt(val) : 1)),
      ])
      .default(1),
    get_quantity: z
      .union([
        z.number().int().positive("Get quantity must be positive"),
        z.string().transform((val) => (val ? parseInt(val) : 1)),
      ])
      .default(1),
    // Discount configuration
    get_discount_type: bogoGetDiscountTypeSchema.default(
      BOGO_GET_DISCOUNT_TYPES.FREE,
    ),
    get_discount_value: z
      .union([
        z.number().min(1).max(100),
        z.string().transform((val) => (val ? parseFloat(val) : 100)),
      ])
      .default(100),
    // Template tracking (for UI)
    template_id: z.string().optional(),
  })
  .refine(
    (data) => {
      // Validate discount value based on type
      if (data.get_discount_type === BOGO_GET_DISCOUNT_TYPES.FREE) {
        return data.get_discount_value === 100;
      }
      return data.get_discount_value > 0 && data.get_discount_value <= 100;
    },
    {
      message:
        "For 'free' type, discount value must be 100. For percentage, must be 1-100.",
      path: ["get_discount_value"],
    },
  )
  .refine(
    (data) => {
      // At least one buy condition must be set (products OR categories)
      const hasBuyProducts =
        data.buy_listing_ids && data.buy_listing_ids.length > 0;
      const hasBuyCategories =
        data.buy_categories && data.buy_categories.length > 0;
      return hasBuyProducts || hasBuyCategories;
    },
    {
      message: "At least one 'Buy' product or category is required",
      path: ["buy_listing_ids"],
    },
  )
  .refine(
    (data) => {
      // At least one get condition must be set (products OR categories)
      // OR we allow empty get if buy is set (same-as-buy scenario)
      const hasGetProducts =
        data.get_listing_ids && data.get_listing_ids.length > 0;
      const hasGetCategories =
        data.get_categories && data.get_categories.length > 0;
      const hasBuyProducts =
        data.buy_listing_ids && data.buy_listing_ids.length > 0;
      const hasBuyCategories =
        data.buy_categories && data.buy_categories.length > 0;
      // Get condition is valid if:
      // - Explicit get products/categories are set, OR
      // - Buy products/categories are set (implies same-as-buy)
      return (
        hasGetProducts || hasGetCategories || hasBuyProducts || hasBuyCategories
      );
    },
    {
      message: "At least one 'Get' product or category is required",
      path: ["get_listing_ids"],
    },
  );

// Form-specific schema (with string inputs that get transformed)
export const discountFormSchema = z
  .object({
    discount_name: z
      .string()
      .min(1, "Discount name is required")
      .max(100, "Name too long"),
    discount_code: z
      .string()
      .min(3, "Code must be at least 3 characters")
      .max(50, "Code too long")
      .regex(
        /^[A-Z0-9_-]+$/,
        "Only uppercase letters, numbers, hyphens and underscores allowed",
      )
      .optional()
      .or(z.literal("")),
    description: z.string().max(500, "Description too long").optional(),
    discount_type: discountTypeSchema,
    discount_value: z.union([
      z.number().nonnegative("Value must be non-negative"),
      z.string().transform((val) => (val ? parseFloat(val) : 0)),
    ]),
    max_discount_amount: z
      .union([
        z.number().positive().optional(),
        z.string().transform((val) => (val ? parseFloat(val) : undefined)),
      ])
      .optional(),
    applies_to: appliesToSchema,
    min_order_amount: z
      .union([
        z.number().nonnegative().optional(),
        z.string().transform((val) => (val ? parseFloat(val) : undefined)),
      ])
      .optional(),
    max_uses_total: z
      .union([
        z.number().int().positive().optional(),
        z.string().transform((val) => (val ? parseInt(val) : undefined)),
      ])
      .optional(),
    max_uses_per_customer: z
      .union([
        z.number().int().positive().default(1),
        z.string().transform((val) => (val ? parseInt(val) : 1)),
      ])
      .default(1),
    eligible_user_types: z.array(userTypeSchema).default([USER_TYPES.ALL]),
    is_active: z.boolean().default(true),
    valid_from: z.string().optional(),
    valid_until: z.string().optional(),
    bogo_rule: bogoRuleFormSchema.optional(),
  })
  .refine(
    (data) => {
      if (data.discount_type === DISCOUNT_TYPES.BOGO) {
        return true;
      }
      if (data.discount_type === DISCOUNT_TYPES.PERCENTAGE) {
        return data.discount_value > 0 && data.discount_value <= 100;
      }
      return true;
    },
    {
      message: "Percentage must be between 0 and 100",
      path: ["discount_value"],
    },
  )
  .refine(
    (data) => {
      if (data.discount_type === DISCOUNT_TYPES.BOGO) {
        return data.bogo_rule != null;
      }
      return true;
    },
    {
      message: "BOGO configuration is required",
      path: ["bogo_rule"],
    },
  );

// Base discount profile schema (for database operations)
export const discountProfileSchema = z
  .object({
    shop_id: z.string().uuid().nullable().optional(),
    discount_name: z.string().min(1, "Discount name is required").max(100),
    discount_code: z.string().min(3).max(50).optional().nullable(),
    description: z.string().max(500).optional().nullable(),
    discount_type: discountTypeSchema,
    discount_value: z.number().positive("Discount value must be positive"),
    max_discount_amount: z.number().positive().optional().nullable(),
    applies_to: appliesToSchema,
    min_order_amount: z.number().nonnegative().optional().nullable(),
    max_uses_total: z.number().int().positive().optional().nullable(),
    max_uses_per_customer: z.number().int().positive().default(1),
    eligible_user_types: z.array(userTypeSchema).default([USER_TYPES.ALL]),
    eligible_categories: z.array(z.string()).optional().nullable(),
    eligible_listings: z.array(z.string().uuid()).optional().nullable(),
    is_active: z.boolean().default(true),
    valid_from: z.string().datetime().optional(),
    valid_until: z.string().datetime().optional().nullable(),
  })
  .refine(
    (data) => {
      // Percentage discount should be between 0-100
      if (data.discount_type === DISCOUNT_TYPES.PERCENTAGE) {
        return data.discount_value > 0 && data.discount_value <= 100;
      }
      return true;
    },
    {
      message: "Percentage discount must be between 0 and 100",
      path: ["discount_value"],
    },
  )
  .refine(
    (data) => {
      // Valid dates check
      if (data.valid_from && data.valid_until) {
        return new Date(data.valid_from) < new Date(data.valid_until);
      }
      return true;
    },
    {
      message: "valid_until must be after valid_from",
      path: ["valid_until"],
    },
  );

// Update schema (all fields optional except those that shouldn't change)
export const discountUpdateSchema = z.object({
  discount_name: z.string().min(1).max(100).optional(),
  discount_code: z.string().min(3).max(50).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  discount_value: z.number().positive().optional(),
  max_discount_amount: z.number().positive().optional().nullable(),
  min_order_amount: z.number().nonnegative().optional().nullable(),
  max_uses_total: z.number().int().positive().optional().nullable(),
  max_uses_per_customer: z.number().int().positive().optional(),
  eligible_user_types: z.array(userTypeSchema).optional(),
  eligible_categories: z.array(z.string()).optional().nullable(),
  eligible_listings: z.array(z.string().uuid()).optional().nullable(),
  is_active: z.boolean().optional(),
  valid_from: z.string().datetime().optional(),
  valid_until: z.string().datetime().optional().nullable(),
});

// Validation context schema
export const validationContextSchema = z.object({
  user_id: z.string().uuid().optional(),
  order_total: z.number().nonnegative().optional(),
  shipping_amount: z.number().nonnegative().optional(),
  listing_ids: z.array(z.string().uuid()).optional(),
  categories: z.array(z.string()).optional(),
  user_type: userTypeSchema.optional(),
  shop_id: z.string().uuid().optional(),
});

// Discount application schema
export const discountApplicationSchema = z.object({
  order_item_id: z.string().uuid(),
  discount_profile_id: z.string().uuid(),
  listing_discount_id: z.string().uuid().optional().nullable(),
  discount_name: z.string(),
  discount_type: discountTypeSchema,
  discount_amount: z.number().nonnegative(),
  applied_by_code: z.boolean().default(false),
  metadata: z.record(z.any()).optional().default({}),
});

// Cart item schema for preview
export const cartItemSchema = z.object({
  listing_id: z.string().uuid(),
  price: z.number().positive(),
  quantity: z.number().int().positive(),
  category: z.string().optional(),
});

// ============================================================================
// VALIDATION FUNCTIONS
// ============================================================================

/**
 * Validate discount creation data
 * @param {Object} data - Discount data to validate
 * @returns {Object} Validation result with success flag and errors/data
 */
export function validateDiscountCreate(data) {
  const result = discountProfileSchema.safeParse(data);

  if (!result.success) {
    return {
      isValid: false,
      errors: result.error.errors.map(
        (err) => `${err.path.join(".")}: ${err.message}`,
      ),
      data: null,
    };
  }

  return {
    isValid: true,
    errors: [],
    data: result.data,
  };
}

/**
 * Validate discount update data
 * @param {Object} data - Update data to validate
 * @returns {Object} Validation result
 */
export function validateDiscountUpdate(data) {
  const result = discountUpdateSchema.safeParse(data);

  if (!result.success) {
    return {
      isValid: false,
      errors: result.error.errors.map(
        (err) => `${err.path.join(".")}: ${err.message}`,
      ),
      data: null,
    };
  }

  return {
    isValid: true,
    errors: [],
    data: result.data,
  };
}

/**
 * Validate validation context
 * @param {Object} context - Context to validate
 * @returns {Object} Validation result
 */
export function validateContext(context) {
  const result = validationContextSchema.safeParse(context);

  if (!result.success) {
    return {
      isValid: false,
      errors: result.error.errors.map(
        (err) => `${err.path.join(".")}: ${err.message}`,
      ),
      data: null,
    };
  }

  return {
    isValid: true,
    errors: [],
    data: result.data,
  };
}

/**
 * Validate discount application data
 * @param {Object} data - Application data to validate
 * @returns {Object} Validation result
 */
export function validateDiscountApplication(data) {
  const result = discountApplicationSchema.safeParse(data);

  if (!result.success) {
    return {
      isValid: false,
      errors: result.error.errors.map(
        (err) => `${err.path.join(".")}: ${err.message}`,
      ),
      data: null,
    };
  }

  return {
    isValid: true,
    errors: [],
    data: result.data,
  };
}

/**
 * Validate cart items for preview
 * @param {Array} items - Cart items to validate
 * @returns {Object} Validation result
 */
export function validateCartItems(items) {
  const result = z.array(cartItemSchema).safeParse(items);

  if (!result.success) {
    return {
      isValid: false,
      errors: result.error.errors.map(
        (err) => `${err.path.join(".")}: ${err.message}`,
      ),
      data: null,
    };
  }

  return {
    isValid: true,
    errors: [],
    data: result.data,
  };
}

// ============================================================================
// POSTER VALIDATION SCHEMAS
// ============================================================================

// Poster metadata schema
export const posterMetadataSchema = z.object({
  name: z
    .string()
    .min(1, "Poster name is required")
    .max(100, "Poster name too long")
    .regex(
      /^[a-zA-Z0-9\s-_]+$/,
      "Name can only contain letters, numbers, spaces, hyphens and underscores",
    ),
  width: z.number().int().positive("Width must be a positive integer"),
  height: z.number().int().positive("Height must be a positive integer"),
});

// Poster dimensions validation
export const posterDimensionsSchema = z
  .object({
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  })
  .refine(
    (data) => {
      return ALLOWED_POSTER_DIMENSIONS.some(
        (dim) => dim.width === data.width && dim.height === data.height,
      );
    },
    {
      message: `Invalid dimensions. Allowed: ${ALLOWED_POSTER_DIMENSIONS.map(
        (d) => d.label,
      ).join(", ")}`,
    },
  );

/**
 * Validate poster file (Browser environment - File object)
 * @param {File} file - Image file to validate
 * @returns {Object} Validation result
 */
export function validatePosterFile(file) {
  // Check if file exists
  if (!file) {
    return {
      isValid: false,
      errors: ["No file provided"],
      data: null,
    };
  }

  // Check file type
  if (!POSTER_CONFIG.ALLOWED_TYPES.includes(file.type)) {
    return {
      isValid: false,
      errors: [
        `Invalid file type. Allowed types: ${POSTER_CONFIG.ALLOWED_TYPES.join(
          ", ",
        )}`,
      ],
      data: null,
    };
  }

  // Check file size
  if (file.size > POSTER_CONFIG.MAX_FILE_SIZE) {
    return {
      isValid: false,
      errors: [
        `File too large. Maximum size: ${
          POSTER_CONFIG.MAX_FILE_SIZE / 1024 / 1024
        }MB`,
      ],
      data: null,
    };
  }

  return {
    isValid: true,
    errors: [],
    data: file,
  };
}

/**
 * Validate poster dimensions after image loads
 * @param {Object} dimensions - {width, height}
 * @returns {Object} Validation result
 */
export function validatePosterDimensions(dimensions) {
  const result = posterDimensionsSchema.safeParse(dimensions);

  if (!result.success) {
    return {
      isValid: false,
      errors: result.error.errors.map((err) => err.message),
      data: null,
    };
  }

  return {
    isValid: true,
    errors: [],
    data: result.data,
  };
}

/**
 * Validate poster name/metadata
 * @param {string} name - Poster name
 * @param {Object} dimensions - {width, height}
 * @returns {Object} Validation result
 */
export function validatePosterMetadata(name, dimensions) {
  const result = posterMetadataSchema.safeParse({
    name,
    ...dimensions,
  });

  if (!result.success) {
    return {
      isValid: false,
      errors: result.error.errors.map(
        (err) => `${err.path.join(".")}: ${err.message}`,
      ),
      data: null,
    };
  }

  return {
    isValid: true,
    errors: [],
    data: result.data,
  };
}

/**
 * Validate BOGO rule data
 * @param {Object} data - BOGO rule data to validate
 * @returns {Object} Validation result
 */
export function validateBogoRule(data) {
  const result = bogoRuleFormSchema.safeParse(data);

  if (!result.success) {
    return {
      isValid: false,
      errors: result.error.errors.map(
        (err) => `${err.path.join(".")}: ${err.message}`,
      ),
      data: null,
    };
  }

  return {
    isValid: true,
    errors: [],
    data: result.data,
  };
}
