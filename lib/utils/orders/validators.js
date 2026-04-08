/**
 * Order System Validators
 * Validation utilities for order management
 */

import {
  ORDER_STATUS,
  PAYMENT_MODE,
  VALIDATION_RULES,
  VALID_STATUS_TRANSITIONS,
} from "./constants.js";

/**
 * Validates order creation data
 * @param {Object} orderData - Order data to validate
 * @returns {Object} Validation result
 */
export const validateOrderData = (orderData) => {
  const errors = [];

  // Required fields validation
  if (!orderData.user_id) {
    errors.push("User ID is required");
  }

  if (
    !orderData.cart_items ||
    !Array.isArray(orderData.cart_items) ||
    orderData.cart_items.length === 0
  ) {
    errors.push("Cart items are required");
  }

  if (!orderData.shipping_address_id) {
    errors.push("Shipping address is required");
  }

  // Cart items validation
  if (orderData.cart_items) {
    if (orderData.cart_items.length > VALIDATION_RULES.MAX_ITEMS_PER_ORDER) {
      errors.push(
        `Maximum ${VALIDATION_RULES.MAX_ITEMS_PER_ORDER} items allowed per order`,
      );
    }

    orderData.cart_items.forEach((item, index) => {
      if (!item.listing_id) {
        errors.push(`Item ${index + 1}: Listing ID is required`);
      }

      if (!item.quantity || item.quantity < VALIDATION_RULES.MIN_QUANTITY) {
        errors.push(
          `Item ${index + 1}: Minimum quantity is ${
            VALIDATION_RULES.MIN_QUANTITY
          }`,
        );
      }

      if (item.quantity > VALIDATION_RULES.MAX_QUANTITY) {
        errors.push(
          `Item ${index + 1}: Maximum quantity is ${
            VALIDATION_RULES.MAX_QUANTITY
          }`,
        );
      }
    });
  }

  // Payment mode validation
  if (
    orderData.payment_mode &&
    !Object.values(PAYMENT_MODE).includes(orderData.payment_mode)
  ) {
    errors.push("Invalid payment mode");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates order status transition
 * @param {string} currentStatus - Current order status
 * @param {string} newStatus - New status to transition to
 * @returns {Object} Validation result
 */
export const validateStatusTransition = (currentStatus, newStatus) => {
  if (!currentStatus || !newStatus) {
    return {
      isValid: false,
      error: "Both current and new status are required",
    };
  }

  if (!Object.values(ORDER_STATUS).includes(currentStatus)) {
    return {
      isValid: false,
      error: "Invalid current status",
    };
  }

  if (!Object.values(ORDER_STATUS).includes(newStatus)) {
    return {
      isValid: false,
      error: "Invalid new status",
    };
  }

  const allowedTransitions = VALID_STATUS_TRANSITIONS[currentStatus] || [];

  if (!allowedTransitions.includes(newStatus)) {
    return {
      isValid: false,
      error: `Cannot transition from ${currentStatus} to ${newStatus}`,
    };
  }

  return {
    isValid: true,
    error: null,
  };
};

/**
 * Validates refund request data
 * @param {Object} refundData - Refund data to validate
 * @returns {Object} Validation result
 */
export const validateRefundData = (refundData) => {
  const errors = [];

  if (!refundData.order_item_id) {
    errors.push("Order item ID is required");
  }

  if (!refundData.refund_amount || refundData.refund_amount <= 0) {
    errors.push("Valid refund amount is required");
  }

  if (!refundData.reason || refundData.reason.trim().length < 5) {
    errors.push("Refund reason must be at least 5 characters");
  }

  if (!refundData.initiated_by) {
    errors.push("Initiator ID is required");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates discount code data
 * @param {Object} discountData - Discount data to validate
 * @returns {Object} Validation result
 */
export const validateDiscountData = (discountData) => {
  const errors = [];

  if (
    !discountData.discount_name ||
    discountData.discount_name.trim().length < 3
  ) {
    errors.push("Discount name must be at least 3 characters");
  }

  if (!discountData.discount_type) {
    errors.push("Discount type is required");
  }

  if (discountData.discount_type !== "bogo") {
    if (!discountData.discount_value || discountData.discount_value <= 0) {
      errors.push("Valid discount value is required");
    }
  }

  if (
    discountData.discount_type === "percentage" &&
    discountData.discount_value > VALIDATION_RULES.MAX_DISCOUNT_PERCENTAGE
  ) {
    errors.push(
      `Maximum discount percentage is ${VALIDATION_RULES.MAX_DISCOUNT_PERCENTAGE}%`,
    );
  }

  if (!discountData.applies_to) {
    errors.push("Discount scope is required");
  }

  // Date validations
  if (discountData.valid_from && discountData.valid_until) {
    const fromDate = new Date(discountData.valid_from);
    const untilDate = new Date(discountData.valid_until);

    if (untilDate <= fromDate) {
      errors.push("Valid until date must be after valid from date");
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates payment data
 * @param {Object} paymentData - Payment data to validate
 * @returns {Object} Validation result
 */
export const validatePaymentData = (paymentData) => {
  const errors = [];

  if (!paymentData.order_id) {
    errors.push("Order ID is required");
  }

  if (!paymentData.amount || paymentData.amount <= 0) {
    errors.push("Valid payment amount is required");
  }

  if (
    !paymentData.payment_mode ||
    !Object.values(PAYMENT_MODE).includes(paymentData.payment_mode)
  ) {
    errors.push("Valid payment mode is required");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates delivery data
 * @param {Object} deliveryData - Delivery data to validate
 * @returns {Object} Validation result
 */
export const validateDeliveryData = (deliveryData) => {
  const errors = [];

  if (!deliveryData.order_id && !deliveryData.order_item_id) {
    errors.push("Either order ID or order item ID is required");
  }

  if (!deliveryData.delivery_address) {
    errors.push("Delivery address is required");
  }

  if (
    deliveryData.tracking_number &&
    deliveryData.tracking_number.trim().length < 5
  ) {
    errors.push("Invalid tracking number");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates fulfillment data
 * @param {Object} fulfillmentData - Fulfillment data to validate
 * @returns {Object} Validation result
 */
export const validateFulfillmentData = (fulfillmentData) => {
  const errors = [];

  // Required fields
  if (!fulfillmentData.order_item_id) {
    errors.push("Order item ID is required");
  }

  if (!fulfillmentData.fulfilled_by) {
    errors.push("Fulfilled by ID is required");
  }

  if (
    fulfillmentData.quantity_fulfilled !== undefined &&
    fulfillmentData.quantity_fulfilled <= 0
  ) {
    errors.push("Quantity fulfilled must be greater than 0");
  }

  // Validate dates
  if (
    fulfillmentData.estimated_ship_date &&
    fulfillmentData.estimated_delivery_date
  ) {
    const shipDate = new Date(fulfillmentData.estimated_ship_date);
    const deliveryDate = new Date(fulfillmentData.estimated_delivery_date);

    if (shipDate >= deliveryDate) {
      errors.push("Estimated delivery date must be after estimated ship date");
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates order issue data
 * @param {Object} issueData - Issue data to validate
 * @returns {Object} Validation result
 */
export const validateOrderIssueData = (issueData) => {
  const errors = [];

  if (!issueData.order_id) {
    errors.push("Order ID is required");
  }

  if (!issueData.issue_type) {
    errors.push("Issue type is required");
  }

  if (!issueData.description || issueData.description.trim().length < 10) {
    errors.push("Issue description must be at least 10 characters");
  }

  if (!issueData.reported_by) {
    errors.push("Reporter ID is required");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates tax data
 * @param {Object} taxData - Tax data to validate
 * @returns {Object} Validation result
 */
export const validateTaxData = (taxData) => {
  const errors = [];

  // Required fields
  if (!taxData.order_id) {
    errors.push("Order ID is required");
  }

  if (!taxData.tax_name) {
    errors.push("Tax name is required");
  }

  if (taxData.tax_amount === undefined || taxData.tax_amount < 0) {
    errors.push("Valid tax amount is required");
  }

  if (
    taxData.tax_rate === undefined ||
    taxData.tax_rate < 0 ||
    taxData.tax_rate > 100
  ) {
    errors.push("Tax rate must be between 0 and 100");
  }

  if (taxData.taxable_amount === undefined || taxData.taxable_amount < 0) {
    errors.push("Valid taxable amount is required");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Validates carrier service data
 * @param {Object} carrierData - Carrier data to validate
 * @returns {Object} Validation result
 */
export const validateCarrierData = (carrierData) => {
  const errors = [];

  // Required fields
  if (!carrierData.carrier_code) {
    errors.push("Carrier code is required");
  }

  if (!carrierData.carrier_name) {
    errors.push("Carrier name is required");
  }

  if (!carrierData.service_code) {
    errors.push("Service code is required");
  }

  if (!carrierData.service_name) {
    errors.push("Service name is required");
  }

  // Validate delivery days
  if (
    carrierData.min_delivery_days !== undefined &&
    carrierData.min_delivery_days < 0
  ) {
    errors.push("Minimum delivery days must be non-negative");
  }

  if (
    carrierData.max_delivery_days !== undefined &&
    carrierData.max_delivery_days < 0
  ) {
    errors.push("Maximum delivery days must be non-negative");
  }

  if (
    carrierData.min_delivery_days &&
    carrierData.max_delivery_days &&
    carrierData.min_delivery_days > carrierData.max_delivery_days
  ) {
    errors.push(
      "Minimum delivery days cannot be greater than maximum delivery days",
    );
  }

  // Validate rates
  if (carrierData.base_rate !== undefined && carrierData.base_rate < 0) {
    errors.push("Base rate must be non-negative");
  }

  if (carrierData.rate_per_kg !== undefined && carrierData.rate_per_kg < 0) {
    errors.push("Rate per kg must be non-negative");
  }

  if (
    carrierData.fuel_surcharge_rate !== undefined &&
    (carrierData.fuel_surcharge_rate < 0 ||
      carrierData.fuel_surcharge_rate > 100)
  ) {
    errors.push("Fuel surcharge rate must be between 0 and 100");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

/**
 * Sanitizes order data for database insertion
 * @param {Object} orderData - Raw order data
 * @returns {Object} Sanitized order data
 */
export const sanitizeOrderData = (orderData) => {
  return {
    user_id: orderData.user_id,
    cart_items: Array.isArray(orderData.cart_items) ? orderData.cart_items : [],
    shipping_address_id: orderData.shipping_address_id,
    billing_address_id:
      orderData.billing_address_id || orderData.shipping_address_id,
    payment_mode: orderData.payment_mode || PAYMENT_MODE.ONLINE,
    discount_codes: Array.isArray(orderData.discount_codes)
      ? orderData.discount_codes
      : [],
    customer_notes: orderData.customer_notes
      ? String(orderData.customer_notes).trim()
      : null,
    special_instructions: orderData.special_instructions
      ? String(orderData.special_instructions).trim()
      : null,
    // Shop currency amounts (original vendor prices)
    subtotal_amount:
      orderData.subtotal_amount !== undefined
        ? Number(orderData.subtotal_amount)
        : undefined,
    shipping_amount:
      orderData.shipping_amount !== undefined
        ? Number(orderData.shipping_amount)
        : 0,
    tax_amount:
      orderData.tax_amount !== undefined ? Number(orderData.tax_amount) : 0,
    discount_amount:
      orderData.discount_amount !== undefined
        ? Number(orderData.discount_amount)
        : undefined,
    total_amount:
      orderData.total_amount !== undefined
        ? Number(orderData.total_amount)
        : undefined,
    // Customer currency amounts (converted prices shown to customer)
    customer_subtotal_amount:
      orderData.customer_subtotal_amount !== undefined
        ? Number(orderData.customer_subtotal_amount)
        : undefined,
    customer_shipping_amount:
      orderData.customer_shipping_amount !== undefined
        ? Number(orderData.customer_shipping_amount)
        : undefined,
    customer_tax_amount:
      orderData.customer_tax_amount !== undefined
        ? Number(orderData.customer_tax_amount)
        : undefined,
    customer_discount_amount:
      orderData.customer_discount_amount !== undefined
        ? Number(orderData.customer_discount_amount)
        : undefined,
    customer_total_amount:
      orderData.customer_total_amount !== undefined
        ? Number(orderData.customer_total_amount)
        : undefined,
    estimated_delivery_date: orderData.estimated_delivery_date || null,
    requested_delivery_date: orderData.requested_delivery_date || null,
    // Currency information
    currency: orderData.currency || "INR",
    customer_currency:
      orderData.customer_currency || orderData.currency || "INR",
    customer_country: orderData.customer_country || "IN",
    // Order metadata
    order_source: orderData.order_source || "web",
    order_metadata: orderData.order_metadata || {},
  };
};
