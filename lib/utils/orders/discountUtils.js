/**
 * Discount Utility Functions
 * Reusable helper functions for discount operations
 * @module discountUtils
 */

import { DISCOUNT_TYPES, APPLIES_TO } from "@/lib/schemas/discounts-schema.js";

// ============================================================================
// POSTER UTILITIES
// ============================================================================

/**
 * Generate a URL-safe slug from poster name
 * @param {string} name - Poster name
 * @returns {string} URL-safe slug
 */
export function generatePosterSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "") // Remove special chars
    .replace(/\s+/g, "-") // Replace spaces with hyphens
    .replace(/-+/g, "-") // Replace multiple hyphens with single
    .substring(0, 100); // Limit length
}

/**
 * Validate image dimensions (browser environment)
 * @param {File} file - Image file
 * @returns {Promise<Object>} Validation result with dimensions
 */
export async function validateImageDimensions(file, allowedDimensions) {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      const { width, height } = img;
      URL.revokeObjectURL(objectUrl);

      const isValid = allowedDimensions.some(
        (dim) => dim.width === width && dim.height === height,
      );

      resolve({
        isValid,
        width,
        height,
        message: isValid
          ? "Valid dimensions"
          : `Invalid dimensions ${width}×${height}. Allowed: ${allowedDimensions
              .map((d) => d.label)
              .join(", ")}`,
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        isValid: false,
        width: 0,
        height: 0,
        message: "Failed to load image",
      });
    };

    img.src = objectUrl;
  });
}

// ============================================================================
// ERROR MESSAGES
// ============================================================================

export const ERRORS = {
  INVALID_ID: "Invalid or missing ID",
  INVALID_CODE: "Invalid or expired discount code",
  USAGE_EXCEEDED: "Discount usage limit exceeded",
  CUSTOMER_LIMIT: "Customer usage limit exceeded",
  MIN_ORDER: "Minimum order amount not met",
  INACTIVE: "Discount is inactive",
  EXPIRED: "Discount has expired",
  NOT_STARTED: "Discount is not yet active",
  DB_ERROR: "Database operation failed",
  VALIDATION_ERROR: "Validation failed",
  NOT_ELIGIBLE: "Not eligible for this discount",
  NO_ELIGIBLE_ITEMS: "No eligible items in cart",
};

// ============================================================================
// DISCOUNT CALCULATION
// ============================================================================

/**
 * Calculate discount amount based on discount type
 * @param {Object} discount - Discount profile
 * @param {Object} context - Calculation context
 * @param {number} context.order_total - Order total amount
 * @param {number} context.shipping_amount - Shipping amount
 * @param {number} context.item_price - Individual item price
 * @returns {number} Calculated discount amount
 */
export function calculateDiscountAmount(discount, context = {}) {
  const { order_total = 0, shipping_amount = 0, item_price = 0 } = context;
  let amount = 0;

  const baseAmount = item_price || order_total;

  switch (discount.discount_type) {
    case DISCOUNT_TYPES.PERCENTAGE:
      amount = (baseAmount * discount.discount_value) / 100;
      if (discount.max_discount_amount) {
        amount = Math.min(amount, discount.max_discount_amount);
      }
      break;

    case DISCOUNT_TYPES.FIXED:
      amount = Math.min(discount.discount_value, baseAmount);
      break;

    case DISCOUNT_TYPES.FREE_SHIPPING:
      amount = shipping_amount;
      break;

    case DISCOUNT_TYPES.BOGO:
      // BOGO discount: calculated from bogo_rule config and get item price
      if (context.bogo_rule && context.get_item_price) {
        const { get_discount_value = 100, get_quantity = 1 } =
          context.bogo_rule;
        amount =
          ((context.get_item_price * get_discount_value) / 100) * get_quantity;
      }
      break;

    default:
      amount = 0;
  }

  return Math.round(amount * 100) / 100;
}

/**
 * Calculate discount for cart with item-level breakdown
 * @param {Object} discount - Discount profile
 * @param {Array} cartItems - Array of cart items
 * @param {number} cartTotal - Total cart amount
 * @returns {Object} Discount breakdown
 */
export function calculateCartDiscount(discount, cartItems, cartTotal) {
  // Delegate BOGO to specialized function
  if (discount.discount_type === DISCOUNT_TYPES.BOGO && discount.bogo_rule) {
    return calculateBogoCartDiscount(discount, cartItems);
  }

  let totalDiscount = 0;
  const itemBreakdown = [];

  if (discount.applies_to === APPLIES_TO.ORDER) {
    // Apply discount to entire order
    totalDiscount = calculateDiscountAmount(discount, {
      order_total: cartTotal,
    });

    // Distribute proportionally across items
    cartItems.forEach((item) => {
      const itemTotal = item.price * item.quantity;
      const itemDiscount = (totalDiscount * itemTotal) / cartTotal;
      itemBreakdown.push({
        listing_id: item.listing_id,
        item_total: itemTotal,
        discount_amount: itemDiscount,
        final_price: itemTotal - itemDiscount,
        is_eligible: true,
      });
    });
  } else if (discount.applies_to === APPLIES_TO.ITEM) {
    // Apply discount to eligible items only
    cartItems.forEach((item) => {
      const itemTotal = item.price * item.quantity;
      let itemDiscount = 0;

      const isEligible = isItemEligible(item, discount);

      if (isEligible) {
        itemDiscount = calculateDiscountAmount(discount, {
          order_total: itemTotal,
          item_price: itemTotal,
        });
        totalDiscount += itemDiscount;
      }

      itemBreakdown.push({
        listing_id: item.listing_id || item.id,
        item_total: itemTotal,
        discount_amount: itemDiscount,
        final_price: itemTotal - itemDiscount,
        is_eligible: isEligible,
      });
    });
  }

  return {
    total_discount: totalDiscount,
    item_breakdown: itemBreakdown,
  };
}

/**
 * Calculate BOGO discount for a cart
 * Supports both product-based and category-based BOGO rules
 * @param {Object} discount - Discount profile with bogo_rule attached
 * @param {Array} cartItems - Array of cart items [{listing_id, price, quantity, category_id}]
 * @returns {Object} Discount breakdown
 */
export function calculateBogoCartDiscount(discount, cartItems) {
  const bogoRule = discount.bogo_rule;
  if (!bogoRule) {
    return { total_discount: 0, item_breakdown: [], is_bogo_eligible: false };
  }

  const {
    buy_listing_ids = [],
    buy_categories = [],
    buy_quantity = 1,
    get_listing_ids = [],
    get_categories = [],
    get_quantity = 1,
    get_discount_value = 100,
  } = bogoRule;

  // Determine matching mode
  const buyByProduct = buy_listing_ids.length > 0;
  const buyByCategory = buy_categories.length > 0;
  const getByProduct = get_listing_ids.length > 0;
  const getByCategory = get_categories.length > 0;

  // Find items matching buy condition
  const buyMatchingItems = cartItems.filter((item) => {
    if (buyByProduct && buy_listing_ids.includes(item.listing_id)) return true;
    if (
      buyByCategory &&
      item.category_id &&
      buy_categories.includes(item.category_id)
    )
      return true;
    return false;
  });

  // Calculate total buy quantity
  const totalBuyQty = buyMatchingItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  );

  if (totalBuyQty < buy_quantity) {
    return { total_discount: 0, item_breakdown: [], is_bogo_eligible: false };
  }

  // Calculate trigger count
  const bogoTriggerCount = Math.floor(totalBuyQty / buy_quantity);

  // Determine get condition
  // If no explicit get condition, use same as buy (same-as-buy scenario)
  const effectiveGetListings = getByProduct
    ? get_listing_ids
    : buyByProduct
      ? buy_listing_ids
      : [];
  const effectiveGetCategories = getByCategory
    ? get_categories
    : buyByCategory
      ? buy_categories
      : [];

  // Find items matching get condition
  const getMatchingItems = cartItems.filter((item) => {
    if (
      effectiveGetListings.length > 0 &&
      effectiveGetListings.includes(item.listing_id)
    )
      return true;
    if (
      effectiveGetCategories.length > 0 &&
      item.category_id &&
      effectiveGetCategories.includes(item.category_id)
    )
      return true;
    return false;
  });

  // Sort by price ascending (discount cheapest first)
  const sortedGetItems = [...getMatchingItems].sort(
    (a, b) => a.price - b.price,
  );

  // Calculate discount
  let totalDiscount = 0;
  let remainingGetQty = get_quantity * bogoTriggerCount;
  const itemBreakdown = [];
  const processedListingIds = new Set();

  for (const item of sortedGetItems) {
    if (remainingGetQty <= 0) break;

    const discountableQty = Math.min(item.quantity, remainingGetQty);
    const itemDiscount =
      ((item.price * get_discount_value) / 100) * discountableQty;

    totalDiscount += itemDiscount;
    remainingGetQty -= discountableQty;
    processedListingIds.add(item.listing_id);

    itemBreakdown.push({
      listing_id: item.listing_id,
      item_total: item.price * item.quantity,
      discount_amount: Math.round(itemDiscount * 100) / 100,
      final_price: item.price * item.quantity - itemDiscount,
      is_eligible: true,
      is_bogo_get_item: true,
      discounted_quantity: discountableQty,
    });
  }

  // Add non-discounted items to breakdown
  cartItems.forEach((item) => {
    if (!processedListingIds.has(item.listing_id)) {
      const isBuyItem = buyByProduct
        ? buy_listing_ids.includes(item.listing_id)
        : buyByCategory &&
          item.category_id &&
          buy_categories.includes(item.category_id);

      itemBreakdown.push({
        listing_id: item.listing_id,
        item_total: item.price * item.quantity,
        discount_amount: 0,
        final_price: item.price * item.quantity,
        is_eligible: isBuyItem,
        is_bogo_get_item: false,
      });
    }
  });

  return {
    total_discount: Math.round(totalDiscount * 100) / 100,
    item_breakdown: itemBreakdown,
    is_bogo_eligible: true,
    bogo_trigger_count: bogoTriggerCount,
  };
}

/**
 * Check if a cart item matches BOGO buy condition
 * @param {Object} item - Cart item with listing_id and category_id
 * @param {Object} bogoRule - BOGO rule configuration
 * @returns {boolean} True if item matches buy condition
 */
export function isBogoByItem(item, bogoRule) {
  const { buy_listing_ids = [], buy_categories = [] } = bogoRule;

  if (buy_listing_ids.length > 0 && buy_listing_ids.includes(item.listing_id)) {
    return true;
  }
  if (
    buy_categories.length > 0 &&
    item.category_id &&
    buy_categories.includes(item.category_id)
  ) {
    return true;
  }
  return false;
}

/**
 * Check if a cart item matches BOGO get condition
 * @param {Object} item - Cart item with listing_id and category_id
 * @param {Object} bogoRule - BOGO rule configuration
 * @returns {boolean} True if item matches get condition
 */
export function isBogoGetItem(item, bogoRule) {
  const {
    buy_listing_ids = [],
    buy_categories = [],
    get_listing_ids = [],
    get_categories = [],
  } = bogoRule;

  // Use explicit get conditions if available
  if (get_listing_ids.length > 0) {
    if (get_listing_ids.includes(item.listing_id)) return true;
  }
  if (get_categories.length > 0) {
    if (item.category_id && get_categories.includes(item.category_id))
      return true;
  }

  // Fallback to same-as-buy if no explicit get condition
  if (get_listing_ids.length === 0 && get_categories.length === 0) {
    if (buy_listing_ids.length > 0 && buy_listing_ids.includes(item.listing_id))
      return true;
    if (
      buy_categories.length > 0 &&
      item.category_id &&
      buy_categories.includes(item.category_id)
    )
      return true;
  }

  return false;
}

/**
 * Get a human-readable description of a BOGO rule
 * @param {Object} bogoRule - BOGO rule configuration
 * @param {Object} options - Display options (categoryNames map, productNames map)
 * @returns {string} Human-readable description
 */
export function getBogoDescription(bogoRule, options = {}) {
  const {
    buy_listing_ids = [],
    buy_categories = [],
    buy_quantity = 1,
    get_listing_ids = [],
    get_categories = [],
    get_quantity = 1,
    get_discount_type = "free",
    get_discount_value = 100,
  } = bogoRule;

  const { categoryNames = {}, productNames = {} } = options;

  // Build buy description
  let buyDesc = `Buy ${buy_quantity}`;
  if (buy_listing_ids.length > 0) {
    const names = buy_listing_ids
      .map((id) => productNames[id] || "product")
      .slice(0, 2);
    buyDesc += ` ${names.join(", ")}${buy_listing_ids.length > 2 ? "..." : ""}`;
  } else if (buy_categories.length > 0) {
    const names = buy_categories
      .map((id) => categoryNames[id] || "category")
      .slice(0, 2);
    buyDesc += ` from ${names.join(", ")}${buy_categories.length > 2 ? "..." : ""}`;
  }

  // Build get description
  let getDesc = `Get ${get_quantity}`;
  const discountText =
    get_discount_type === "free" || get_discount_value === 100
      ? "FREE"
      : `at ${get_discount_value}% OFF`;

  if (get_listing_ids.length > 0) {
    const names = get_listing_ids
      .map((id) => productNames[id] || "product")
      .slice(0, 2);
    getDesc += ` ${names.join(", ")} ${discountText}`;
  } else if (get_categories.length > 0) {
    const names = get_categories
      .map((id) => categoryNames[id] || "category")
      .slice(0, 2);
    getDesc += ` from ${names.join(", ")} ${discountText}`;
  } else {
    // Same as buy
    getDesc += ` ${discountText}`;
  }

  return `${buyDesc} → ${getDesc}`;
}

// ============================================================================
// ELIGIBILITY CHECKS
// ============================================================================

/**
 * Check if discount is currently valid
 * @param {Object} discount - Discount profile
 * @returns {Object} Validation result with reason if invalid
 */
export function isDiscountValid(discount) {
  if (!discount) {
    return { valid: false, reason: ERRORS.INVALID_CODE };
  }

  if (!discount.is_active) {
    return { valid: false, reason: ERRORS.INACTIVE };
  }

  const now = new Date().toISOString();

  if (discount.valid_from && discount.valid_from > now) {
    return { valid: false, reason: ERRORS.NOT_STARTED };
  }

  if (discount.valid_until && discount.valid_until < now) {
    return { valid: false, reason: ERRORS.EXPIRED };
  }

  if (
    discount.max_uses_total &&
    discount.total_uses >= discount.max_uses_total
  ) {
    return { valid: false, reason: ERRORS.USAGE_EXCEEDED };
  }

  return { valid: true, reason: null };
}

/**
 * Check if item is eligible for discount
 * @param {Object} item - Cart/order item
 * @param {Object} discount - Discount profile
 * @returns {boolean} True if eligible
 */
export function isItemEligible(item, discount) {
  // Check if specific listings are required
  if (discount.eligible_listings && discount.eligible_listings.length > 0) {
    return discount.eligible_listings.includes(item.listing_id);
  }

  // Check if specific categories are required
  if (discount.eligible_categories && discount.eligible_categories.length > 0) {
    return (
      item.category && discount.eligible_categories.includes(item.category)
    );
  }

  // If no restrictions, item is eligible
  return true;
}

/**
 * Check if user type is eligible for discount
 * @param {string} userType - User type
 * @param {Array} eligibleTypes - Eligible user types
 * @returns {boolean} True if eligible
 */
export function isUserTypeEligible(userType, eligibleTypes) {
  if (!eligibleTypes || eligibleTypes.length === 0) {
    return true;
  }

  if (eligibleTypes.includes("all")) {
    return true;
  }

  return userType && eligibleTypes.includes(userType);
}

/**
 * Check minimum order requirement
 * @param {number} orderTotal - Order total amount
 * @param {number} minAmount - Minimum required amount
 * @returns {Object} Check result
 */
export function checkMinimumOrder(orderTotal, minAmount) {
  if (!minAmount) {
    return { met: true, shortfall: 0 };
  }

  const met = orderTotal >= minAmount;
  const shortfall = met ? 0 : minAmount - orderTotal;

  return { met, shortfall };
}

// ============================================================================
// DATA PREPARATION
// ============================================================================

/**
 * Prepare discount data for database insert
 * @param {Object} discountData - Raw discount data
 * @returns {Object} Prepared data for insert
 */
export function prepareDiscountInsertData(discountData) {
  return {
    shop_id: discountData.shop_id || null,
    discount_name: discountData.discount_name.trim(),
    discount_code: discountData.discount_code?.trim().toUpperCase() || null,
    description: discountData.description?.trim() || null,
    discount_type: discountData.discount_type,
    discount_value: parseFloat(discountData.discount_value),
    max_discount_amount: discountData.max_discount_amount
      ? parseFloat(discountData.max_discount_amount)
      : null,
    applies_to: discountData.applies_to,
    min_order_amount: discountData.min_order_amount
      ? parseFloat(discountData.min_order_amount)
      : null,
    max_uses_total: discountData.max_uses_total || null,
    max_uses_per_customer: discountData.max_uses_per_customer || 1,
    eligible_user_types: discountData.eligible_user_types || ["all"],
    eligible_categories: discountData.eligible_categories || null,
    eligible_listings: discountData.eligible_listings || null,
    is_active: discountData.is_active !== false,
    valid_from: discountData.valid_from || new Date().toISOString(),
    valid_until: discountData.valid_until || null,
    total_uses: 0,
  };
}

/**
 * Prepare discount data for database update
 * @param {Object} updateData - Raw update data
 * @returns {Object} Prepared data for update
 */
export function prepareDiscountUpdateData(updateData) {
  const updates = {};

  if (updateData.discount_name !== undefined) {
    updates.discount_name = updateData.discount_name.trim();
  }
  if (updateData.discount_code !== undefined) {
    updates.discount_code =
      updateData.discount_code?.trim().toUpperCase() || null;
  }
  if (updateData.description !== undefined) {
    updates.description = updateData.description?.trim() || null;
  }
  if (updateData.discount_value !== undefined) {
    updates.discount_value = parseFloat(updateData.discount_value);
  }
  if (updateData.max_discount_amount !== undefined) {
    updates.max_discount_amount = updateData.max_discount_amount
      ? parseFloat(updateData.max_discount_amount)
      : null;
  }
  if (updateData.min_order_amount !== undefined) {
    updates.min_order_amount = updateData.min_order_amount
      ? parseFloat(updateData.min_order_amount)
      : null;
  }
  if (updateData.max_uses_total !== undefined) {
    updates.max_uses_total = updateData.max_uses_total || null;
  }
  if (updateData.max_uses_per_customer !== undefined) {
    updates.max_uses_per_customer = updateData.max_uses_per_customer || 1;
  }
  if (updateData.eligible_user_types !== undefined) {
    updates.eligible_user_types = updateData.eligible_user_types;
  }
  if (updateData.eligible_categories !== undefined) {
    updates.eligible_categories = updateData.eligible_categories;
  }
  if (updateData.eligible_listings !== undefined) {
    updates.eligible_listings = updateData.eligible_listings;
  }
  if (updateData.is_active !== undefined) {
    updates.is_active = updateData.is_active;
  }
  if (updateData.valid_from !== undefined) {
    updates.valid_from = updateData.valid_from;
  }
  if (updateData.valid_until !== undefined) {
    updates.valid_until = updateData.valid_until;
  }

  updates.updated_at = new Date().toISOString();

  return updates;
}

// ============================================================================
// FORMATTING & DISPLAY
// ============================================================================

/**
 * Format discount for display
 * @param {Object} discount - Discount profile
 * @param {number} itemPrice - Item price for calculating percentage discount
 * @param {string} currency - Currency symbol (default: '$')
 * @returns {Object} Formatted discount information
 */
export function formatDiscountDisplay(discount, itemPrice = 0, currency = "$") {
  let displayValue = "";
  let discountAmount = 0;

  switch (discount.discount_type) {
    case DISCOUNT_TYPES.PERCENTAGE:
      displayValue = `${discount.discount_value}% OFF`;
      if (discount.max_discount_amount) {
        displayValue += ` (Max ${currency}${discount.max_discount_amount})`;
      }
      // Calculate percentage discount amount
      if (itemPrice > 0) {
        discountAmount = (itemPrice * discount.discount_value) / 100;
        if (discount.max_discount_amount) {
          discountAmount = Math.min(
            discountAmount,
            discount.max_discount_amount,
          );
        }
      }
      break;
    case DISCOUNT_TYPES.FIXED:
      displayValue = `${currency}${discount.discount_value} OFF`;
      discountAmount = discount.discount_value;
      break;
    case DISCOUNT_TYPES.FREE_SHIPPING:
      displayValue = "FREE SHIPPING";
      discountAmount = 0; // Shipping discount doesn't affect item price
      break;
    case DISCOUNT_TYPES.BOGO:
      if (discount.bogo_rule) {
        const {
          buy_quantity = 1,
          get_quantity = 1,
          get_discount_type,
          get_discount_value,
          buy_categories = [],
          get_categories = [],
        } = discount.bogo_rule;

        const isCategoryBased =
          buy_categories.length > 0 || get_categories.length > 0;
        const discountText =
          get_discount_type === "free" || get_discount_value === 100
            ? "FREE"
            : `${get_discount_value}% OFF`;

        if (isCategoryBased) {
          displayValue = `BUY ${buy_quantity} FROM CATEGORY → GET ${get_quantity} ${discountText}`;
        } else if (get_discount_type === "free" || get_discount_value === 100) {
          displayValue = `BUY ${buy_quantity} GET ${get_quantity} FREE`;
        } else {
          displayValue = `BUY ${buy_quantity} GET ${get_quantity} AT ${get_discount_value}% OFF`;
        }
      } else {
        displayValue = "BUY ONE GET ONE";
      }
      discountAmount = 0;
      break;
    default:
      displayValue = "DISCOUNT";
      discountAmount = 0;
  }

  return {
    display: displayValue, // Changed from display_value to display for ProductList compatibility
    display_value: displayValue, // Keep for backward compatibility
    amount: discountAmount, // Calculated discount amount for price display
    code: discount.discount_code,
    name: discount.discount_name,
    description: discount.description,
    min_order: discount.min_order_amount
      ? `Min. order ${currency}${discount.min_order_amount}`
      : null,
    valid_until: discount.valid_until
      ? new Date(discount.valid_until).toLocaleDateString()
      : "No expiry",
  };
}

/**
 * Get discount summary for analytics
 * @param {Array} discounts - Array of discount applications
 * @returns {Object} Summary statistics
 */
export function getDiscountSummary(discounts) {
  if (!discounts || discounts.length === 0) {
    return {
      total_count: 0,
      total_amount: 0,
      average_amount: 0,
      by_type: {},
    };
  }

  const summary = {
    total_count: discounts.length,
    total_amount: 0,
    by_type: {},
  };

  discounts.forEach((discount) => {
    const amount = parseFloat(discount.discount_amount || 0);
    summary.total_amount += amount;

    if (!summary.by_type[discount.discount_type]) {
      summary.by_type[discount.discount_type] = {
        count: 0,
        total: 0,
      };
    }

    summary.by_type[discount.discount_type].count++;
    summary.by_type[discount.discount_type].total += amount;
  });

  summary.average_amount = summary.total_amount / summary.total_count;

  return summary;
}

// ============================================================================
// QUERY BUILDERS
// ============================================================================

/**
 * Build query filters for discount list
 * @param {Object} options - Filter options
 * @returns {Object} Query filters
 */
export function buildDiscountFilters(options) {
  const {
    active_only = false,
    include_expired = false,
    discount_type,
    applies_to,
    search,
  } = options;

  const filters = {};
  const now = new Date().toISOString();

  if (active_only) {
    filters.is_active = true;
  }

  if (!include_expired) {
    filters.valid_from_lte = now;
    filters.valid_until_or = `valid_until.is.null,valid_until.gte.${now}`;
  }

  if (discount_type) {
    filters.discount_type = discount_type;
  }

  if (applies_to) {
    filters.applies_to = applies_to;
  }

  if (search) {
    filters.search = `discount_name.ilike.%${search}%,discount_code.ilike.%${search}%`;
  }

  return filters;
}

/**
 * Build pagination parameters
 * @param {number} page - Page number
 * @param {number} limit - Items per page
 * @returns {Object} Pagination params
 */
export function buildPagination(page = 1, limit = 20) {
  const offset = (page - 1) * limit;

  return {
    offset,
    limit,
    range: { from: offset, to: offset + limit - 1 },
  };
}

/**
 * Format pagination response
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @param {number} total - Total items
 * @returns {Object} Pagination metadata
 */
export function formatPaginationResponse(page, limit, total) {
  return {
    page,
    limit,
    total,
    total_pages: total ? Math.ceil(total / limit) : 0,
    has_more: page * limit < total,
  };
}
