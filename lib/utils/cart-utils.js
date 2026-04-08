/**
 * Cart Utilities
 * Helper functions for cart operations and data normalization
 */

/**
 * Normalize cart item to ensure shop_id is available
 * @param {Object} item - Cart item
 * @returns {Object} Normalized cart item with shop_id
 */
export const normalizeCartItem = (item) => {
  if (!item) return null;

  // Ensure shop_id is accessible at top level
  const shopId = item.shop_id || item.shops?.id;

  return {
    ...item,
    shop_id: shopId,
    shops: item.shops || null,
  };
};

/**
 * Normalize cart items array
 * @param {Array} items - Array of cart items
 * @returns {Array} Normalized cart items
 */
export const normalizeCartItems = (items) => {
  if (!Array.isArray(items)) return [];
  return items.map(normalizeCartItem).filter(Boolean);
};

/**
 * Group cart items by shop
 * @param {Array} items - Cart items
 * @returns {Object} Items grouped by shop_id
 */
export const groupItemsByShop = (items) => {
  const normalized = normalizeCartItems(items);
  const grouped = {};

  normalized.forEach((item) => {
    const shopId = item.shop_id;

    if (!shopId) {
      console.warn("Cart item missing shop_id after normalization:", item);
      return;
    }

    if (!grouped[shopId]) {
      grouped[shopId] = {
        shopId,
        shopInfo: item.shops,
        shopName: item.shop_name || item.shops?.shop_name,
        items: [],
        totalAmount: 0,
        currency: item.currency || item.shops?.shop_currency || "INR",
      };
    }

    // Support both cart item format (unit_price) and listing format (price/sale_price)
    const itemPrice = item.unit_price ?? item.sale_price ?? item.price ?? 0;
    const itemTotal = itemPrice * (item.quantity || 1);
    grouped[shopId].items.push(item);
    grouped[shopId].totalAmount += itemTotal;
  });

  return grouped;
};

/**
 * Calculate total price for cart items
 * @param {Array} items - Cart items
 * @returns {number} Total price
 */
export const calculateCartTotal = (items) => {
  if (!Array.isArray(items)) return 0;

  return items.reduce((total, item) => {
    // Support both cart item format (unit_price) and listing format (price/sale_price)
    const price = item.unit_price ?? item.sale_price ?? item.price ?? 0;
    const quantity = item.quantity || 1;
    return total + price * quantity;
  }, 0);
};

/**
 * Calculate total items count
 * @param {Array} items - Cart items
 * @returns {number} Total items count
 */
export const calculateCartItemsCount = (items) => {
  if (!Array.isArray(items)) return 0;

  return items.reduce((total, item) => {
    return total + (item.quantity || 1);
  }, 0);
};

/**
 * Get unique vendors from cart items
 * @param {Array} items - Cart items
 * @returns {Array} Array of unique shop IDs
 */
export const getUniqueVendors = (items) => {
  const normalized = normalizeCartItems(items);
  const vendorIds = new Set();

  normalized.forEach((item) => {
    if (item.shop_id) {
      vendorIds.add(item.shop_id);
    }
  });

  return Array.from(vendorIds);
};

/**
 * Calculate vendor-wise totals
 * @param {Array} items - Cart items
 * @returns {Object} Vendor totals map
 */
export const calculateVendorTotals = (items) => {
  const grouped = groupItemsByShop(items);
  const totals = {};

  Object.entries(grouped).forEach(([shopId, data]) => {
    totals[shopId] = {
      shopId,
      shopName: data.shopInfo?.shop_name || "Unknown Shop",
      itemCount: data.items.length,
      totalAmount: data.totalAmount,
      currency: data.currency,
    };
  });

  return totals;
};

/**
 * Validate cart item structure
 * @param {Object} item - Cart item to validate
 * @returns {Object} Validation result
 */
export const validateCartItem = (item) => {
  const errors = [];

  if (!item) {
    return { valid: false, errors: ["Item is null or undefined"] };
  }

  if (!item.id) {
    errors.push("Missing item ID");
  }

  if (!item.shop_id && !item.shops?.id) {
    errors.push("Missing shop_id");
  }

  if (!item.title) {
    errors.push("Missing title");
  }

  if (item.price === undefined && item.sale_price === undefined) {
    errors.push("Missing price");
  }

  if (item.quantity === undefined || item.quantity < 1) {
    errors.push("Invalid quantity");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Validate all cart items
 * @param {Array} items - Cart items
 * @returns {Object} Validation result with details
 */
export const validateCartItems = (items) => {
  if (!Array.isArray(items)) {
    return {
      valid: false,
      errors: ["Items must be an array"],
      invalidItems: [],
    };
  }

  const invalidItems = [];
  const allErrors = [];

  items.forEach((item, index) => {
    const validation = validateCartItem(item);
    if (!validation.valid) {
      invalidItems.push({ index, item, errors: validation.errors });
      allErrors.push(...validation.errors);
    }
  });

  return {
    valid: invalidItems.length === 0,
    errors: allErrors,
    invalidItems,
    validItemsCount: items.length - invalidItems.length,
    totalItems: items.length,
  };
};

/**
 * Format cart item for display
 * @param {Object} item - Cart item
 * @returns {Object} Formatted item
 */
export const formatCartItemForDisplay = (item) => {
  const normalized = normalizeCartItem(item);

  // Support both cart item format and listing format
  const price =
    normalized.unit_price ?? normalized.sale_price ?? normalized.price ?? 0;
  const imageUrl = normalized.image_url
    ? normalized.image_url.startsWith("http")
      ? normalized.image_url
      : `https://zsaqrrzwygzwrlzgymxk.supabase.co/storage/v1/object/public/listing-images/${normalized.image_url}`
    : normalized.listing_images?.[0]?.image_url || null;

  return {
    id: normalized.id,
    title: normalized.title,
    price: price,
    originalPrice: normalized.price,
    salePrice: normalized.sale_price,
    unitPrice: normalized.unit_price,
    quantity: normalized.quantity || 1,
    imageUrl: imageUrl,
    shopId: normalized.shop_id,
    shopName:
      normalized.shop_name || normalized.shops?.shop_name || "Unknown Shop",
    shopLogo: normalized.shops?.logo_url || null,
    currency: normalized.currency || normalized.shops?.shop_currency || "INR",
    subtotal: price * (normalized.quantity || 1),
  };
};

/**
 * Check if cart has items from multiple vendors
 * @param {Array} items - Cart items
 * @returns {boolean} True if multi-vendor cart
 */
export const isMultiVendorCart = (items) => {
  return getUniqueVendors(items).length > 1;
};

/**
 * Get cart summary
 * @param {Array} items - Cart items
 * @returns {Object} Cart summary
 */
export const getCartSummary = (items) => {
  const vendorTotals = calculateVendorTotals(items);
  const vendorCount = Object.keys(vendorTotals).length;

  return {
    totalItems: calculateCartItemsCount(items),
    totalAmount: calculateCartTotal(items),
    vendorCount,
    isMultiVendor: vendorCount > 1,
    vendors: vendorTotals,
  };
};

export default {
  normalizeCartItem,
  normalizeCartItems,
  groupItemsByShop,
  calculateCartTotal,
  calculateCartItemsCount,
  getUniqueVendors,
  calculateVendorTotals,
  validateCartItem,
  validateCartItems,
  formatCartItemForDisplay,
  isMultiVendorCart,
  getCartSummary,
};
