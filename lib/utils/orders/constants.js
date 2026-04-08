/**
 * Order System Constants
 * Centralized constants for the order management system
 */

// Order Status Flow
export const ORDER_STATUS = {
  PENDING: "pending",
  AWAITING_PAYMENT: "awaiting_payment",
  PAYMENT_FAILED: "payment_failed",
  CONFIRMED: "confirmed",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  PARTIALLY_SHIPPED: "partially_shipped",
  IN_TRANSIT: "in_transit",
  OUT_FOR_DELIVERY: "out_for_delivery",
  DELIVERED: "delivered",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
  RETURNED: "returned",
  DISPUTED: "disputed",
  ON_HOLD: "on_hold",
};

// Payment Status
export const PAYMENT_STATUS = {
  PENDING: "pending",
  PROCESSING: "processing",
  COMPLETED: "completed",
  FAILED: "failed",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
  PARTIALLY_REFUNDED: "partially_refunded",
  ON_HOLD: "on_hold",
};

// Payment Modes
export const PAYMENT_MODE = {
  ONLINE: "online",
  COD: "cod",
  WALLET: "wallet",
  UPI: "upi",
  CARD: "card",
  NET_BANKING: "net_banking",
  PAY_LATER: "pay_later",
};

// Delivery Status
export const DELIVERY_STATUS = {
  SHIPPED: "shipped",
  CONFIRMED: "confirmed",
  PICKED_UP: "picked_up",
  IN_TRANSIT: "in_transit",
  OUT_FOR_DELIVERY: "out_for_delivery",
  DELIVERED: "delivered",
  FAILED: "failed",
  RETURNED: "returned",
  CANCELLED: "cancelled",
  EXCEPTION: "exception",
};

// Fulfillment Status
export const FULFILLMENT_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  PICKING: "picking",
  PICKED: "picked",
  PACKING: "packing",
  PACKED: "packed",
  READY_TO_SHIP: "ready_to_ship",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
  EXCEPTION: "exception",
};

// Refund Status
export const REFUND_STATUS = {
  REQUESTED: "requested",
  APPROVED: "approved",
  PROCESSING: "processing",
  COMPLETED: "completed",
  REJECTED: "rejected",
  CANCELLED: "cancelled",
};

// Item Status
export const ITEM_STATUS = {
  ACTIVE: "active",
  CANCELLED: "cancelled",
  RETURNED: "returned",
  REFUNDED: "refunded",
  EXCHANGED: "exchanged",
};

// Discount Types
export const DISCOUNT_TYPE = {
  PERCENTAGE: "percentage",
  FIXED: "fixed",
  FREE_SHIPPING: "free_shipping",
  BUY_X_GET_Y: "buy_x_get_y",
};

// Discount Application Scope
export const DISCOUNT_APPLIES_TO = {
  ORDER: "order",
  ITEM: "item",
  CATEGORY: "category",
  COLLECTION: "collection",
};

// Priority Levels
export const PRIORITY_LEVEL = {
  LOW: "low",
  NORMAL: "normal",
  HIGH: "high",
  URGENT: "urgent",
};

// Fulfillment Events
export const FULFILLMENT_EVENT_TYPE = {
  STATUS_CHANGE: "status_change",
  CARRIER_SCAN: "carrier_scan",
  DELIVERY_ATTEMPT: "delivery_attempt",
  EXCEPTION: "exception",
  PACKAGE_PICKUP: "package_pickup",
  PACKAGE_SORTED: "package_sorted",
  TRANSIT_UPDATE: "transit_update",
  DELIVERY_RESCHEDULED: "delivery_rescheduled",
  RETURN_INITIATED: "return_initiated",
  CUSTOMS_CLEARANCE: "customs_clearance",
};

// Tax Types
export const TAX_TYPE = {
  PERCENTAGE: "percentage",
  FIXED: "fixed",
  COMPOUND: "compound",
};

// Discount Status
export const DISCOUNT_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  EXPIRED: "expired",
  USED_UP: "used_up",
};

// Carrier Status
export const CARRIER_STATUS = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  SUSPENDED: "suspended",
};

// Fulfillment Status Extended
export const FULFILLMENT_STATUS_EXTENDED = {
  ...FULFILLMENT_STATUS,
  PREPARING: "preparing",
  PACKED: "packed",
  READY_FOR_PICKUP: "ready_for_pickup",
  PICKED_UP: "picked_up",
  IN_TRANSIT: "in_transit",
  OUT_FOR_DELIVERY: "out_for_delivery",
  ATTEMPTED_DELIVERY: "attempted_delivery",
  EXCEPTION: "exception",
};

// Event Types for Fulfillment
export const FULFILLMENT_EVENT_TYPES = {
  STATUS_CHANGE: "status_change",
  LOCATION_UPDATE: "location_update",
  DELIVERY_ATTEMPT: "delivery_attempt",
  EXCEPTION: "exception",
  CUSTOMER_NOTIFICATION: "customer_notification",
  CARRIER_UPDATE: "carrier_update",
};

// Order Item Types
export const ORDER_ITEM_TYPE = {
  SERVICE: "service",
  DIGITAL: "digital",
  PHYSICAL: "physical",
  ONLINE_SERVICE: "online_service",
  ON_SITE_SERVICE: "on_site_service",
  SUBSCRIPTION: "subscription",
  GIFT_CARD: "gift_card",
  MEMBERSHIP: "membership",
  DONATION: "donation",
  CUSTOM: "custom",
};

// Order Issue Types
export const ORDER_ISSUE_TYPE = {
  DELIVERY_DELAY: "delivery_delay",
  PRODUCT_DEFECT: "product_defect",
  WRONG_ITEM: "wrong_item",
  MISSING_ITEM: "missing_item",
  DAMAGED_ITEM: "damaged_item",
  INCORRECT_ITEM: "incorrect_item",
  DAMAGED_PACKAGE: "damaged_package",
  LATE_DELIVERY: "late_delivery",
  SIZE_ISSUE: "size_issue",
  QUALITY_ISSUE: "quality_issue",
  PAYMENT_ISSUE: "payment_issue",
  BILLING_ISSUE: "billing_issue",
  RETURN_REQUEST: "return_request",
  REFUND_REQUEST: "refund_request",
  CUSTOMER_COMPLAINT: "customer_complaint",
  SHIPPING_ISSUE: "shipping_issue",
  DELIVERY_ISSUE: "delivery_issue",
  OTHER: "other",
};

// Issue Priority Levels
export const ISSUE_PRIORITY = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  URGENT: "urgent",
  CRITICAL: "critical",
};

// Issue Status
export const ISSUE_STATUS = {
  OPEN: "open",
  ASSIGNED: "assigned",
  IN_PROGRESS: "in_progress",
  WAITING_CUSTOMER: "waiting_customer",
  ESCALATED: "escalated",
  RESOLVED: "resolved",
  CLOSED: "closed",
  CANCELLED: "cancelled",
};

// Carrier Codes
export const CARRIER_CODE = {
  BLUEDART: "BLUEDART",
  FEDEX: "FEDEX",
  DTDC: "DTDC",
  DELHIVERY: "DELHIVERY",
  ECOM: "ECOM",
  ARAMEX: "ARAMEX",
  PROFESSIONAL: "PROFESSIONAL",
  INDIA_POST: "INDIA_POST",
  GATI: "GATI",
  UPS: "UPS",
};

// Shipping Service Types
export const SHIPPING_SERVICE_TYPE = {
  STANDARD: "STANDARD",
  EXPRESS: "EXPRESS",
  OVERNIGHT: "OVERNIGHT",
  ECONOMY: "ECONOMY",
  PRIORITY: "PRIORITY",
  SURFACE: "SURFACE",
  INTERNATIONAL: "INTERNATIONAL",
};

// Analytics Time Periods
export const ANALYTICS_PERIOD = {
  TODAY: "today",
  YESTERDAY: "yesterday",
  LAST_7_DAYS: "last_7_days",
  LAST_30_DAYS: "last_30_days",
  THIS_MONTH: "this_month",
  LAST_MONTH: "last_month",
  THIS_QUARTER: "this_quarter",
  LAST_QUARTER: "last_quarter",
  THIS_YEAR: "this_year",
  LAST_YEAR: "last_year",
  CUSTOM: "custom",
};

// Default Values
export const DEFAULT_VALUES = {
  CURRENCY: "INR",
  SHIPPING_WEIGHT: 0.5, // kg
  MAX_DELIVERY_RETRIES: 3,
  RETURN_WINDOW_DAYS: 7,
  REFUND_PROCESSING_DAYS: 3,
};

// API Response Messages
export const MESSAGES = {
  // Order Messages
  ORDER_CREATED: "Order created successfully",
  ORDER_UPDATED: "Order updated successfully",
  ORDER_CANCELLED: "Order cancelled successfully",
  ORDER_CONFIRMED: "Order confirmed successfully",
  ORDER_PROCESSING: "Order processing started",
  ORDER_SHIPPED: "Order shipped successfully",
  ORDER_DELIVERED: "Order delivered successfully",
  ORDER_COMPLETED: "Order completed successfully",
  ORDER_RETURNED: "Order returned successfully",
  ORDER_REFUNDED: "Order refunded successfully",
  ORDER_DISPUTED: "Order disputed successfully",
  ORDER_ON_HOLD: "Order placed on hold",
  ORDER_NOT_FOUND: "Order not found",
  ORDER_ALREADY_PROCESSED: "Order already processed",
  ORDER_ITEMS_UPDATED: "Order items updated successfully",
  ORDER_HISTORY_RETRIEVED: "Order history retrieved successfully",

  // Payment Messages
  PAYMENT_PROCESSED: "Payment processed successfully",
  PAYMENT_FAILED: "Payment processing failed",
  PAYMENT_REFUNDED: "Payment refunded successfully",
  PAYMENT_PENDING: "Payment pending confirmation",
  PAYMENT_CAPTURED: "Payment captured successfully",
  PAYMENT_AUTHORIZED: "Payment authorized successfully",
  PAYMENT_DECLINED: "Payment declined",
  PAYMENT_REVERSED: "Payment reversed successfully",
  PAYMENT_NOT_FOUND: "Payment record not found",
  PAYMENT_METHOD_ADDED: "Payment method added successfully",
  PAYMENT_METHOD_REMOVED: "Payment method removed successfully",

  // Refund Messages
  REFUND_INITIATED: "Refund initiated successfully",
  REFUND_PROCESSING: "Refund processing",
  REFUND_COMPLETED: "Refund completed successfully",
  REFUND_REJECTED: "Refund request rejected",
  REFUND_CANCELLED: "Refund cancelled",
  REFUND_NOT_ALLOWED: "Refund not allowed for this item",
  REFUND_PARTIALLY_APPROVED: "Refund partially approved",
  REFUND_DISPUTED: "Refund disputed",
  REFUND_RECORD_NOT_FOUND: "Refund record not found",

  // Delivery & Fulfillment Messages
  DELIVERY_UPDATED: "Delivery status updated",
  DELIVERY_SCHEDULED: "Delivery scheduled successfully",
  DELIVERY_RESCHEDULED: "Delivery rescheduled successfully",
  DELIVERY_FAILED: "Delivery attempt failed",
  DELIVERY_OUT_FOR_DELIVERY: "Package out for delivery",
  DELIVERY_IN_TRANSIT: "Package in transit",
  DELIVERY_EXCEPTION: "Delivery exception occurred",
  DELIVERY_ADDRESS_UPDATED: "Delivery address updated",
  FULFILLMENT_CREATED: "Fulfillment created successfully",
  FULFILLMENT_UPDATED: "Fulfillment updated successfully",
  FULFILLMENT_CANCELLED: "Fulfillment cancelled successfully",
  FULFILLMENT_PARTIALLY_SHIPPED: "Fulfillment partially shipped",
  FULFILLMENT_COMPLETED: "Fulfillment completed",
  FULFILLMENT_NOT_FOUND: "Fulfillment record not found",
  TRACKING_NUMBER_ADDED: "Tracking number added successfully",
  FULFILLMENT_READY_TO_SHIP: "Fulfillment ready to ship",
  FULFILLMENT_SHIPPED: "Fulfillment shipped",
  FULFILLMENT_RETURNED: "Fulfillment returned to sender",
  FULFILLMENT_LOST: "Fulfillment package lost",
  FULFILLMENT_DAMAGED: "Fulfillment package damaged",

  // Inventory & Stock Messages
  INSUFFICIENT_STOCK: "Insufficient stock available",
  STOCK_UPDATED: "Stock levels updated successfully",
  STOCK_RESERVED: "Stock reserved successfully",
  STOCK_RELEASED: "Stock released successfully",
  STOCK_ALERT: "Low stock alert",
  STOCK_NOT_FOUND: "Stock record not found",
  STOCK_HISTORY_RETRIEVED: "Stock history retrieved",

  // Discount & Promotion Messages
  DISCOUNT_APPLIED: "Discount applied successfully",
  DISCOUNT_CREATED: "Discount profile created successfully",
  DISCOUNT_UPDATED: "Discount profile updated successfully",
  DISCOUNT_DELETED: "Discount profile deleted successfully",
  DISCOUNT_EXPIRED: "Discount code expired",
  DISCOUNT_LIMIT_REACHED: "Discount usage limit reached",
  INVALID_DISCOUNT_CODE: "Invalid or expired discount code",
  PROMOTION_ACTIVATED: "Promotion activated successfully",
  PROMOTION_DEACTIVATED: "Promotion deactivated successfully",

  // Tax Messages
  TAX_CALCULATED: "Tax calculated successfully",
  TAX_APPLIED: "Tax applied successfully",
  TAX_EXEMPTED: "Tax exempted successfully",
  TAX_DELETED: "Tax record deleted successfully",
  TAX_RULE_ADDED: "Tax rule added successfully",
  TAX_RULE_UPDATED: "Tax rule updated successfully",

  // Carrier & Shipping Messages
  CARRIER_CREATED: "Carrier service created successfully",
  CARRIER_UPDATED: "Carrier service updated successfully",
  CARRIER_DELETED: "Carrier service deleted successfully",
  SHIPPING_RATES_CALCULATED: "Shipping rates calculated successfully",
  SHIPPING_METHOD_ADDED: "Shipping method added successfully",
  SHIPPING_METHOD_UPDATED: "Shipping method updated successfully",
  SHIPPING_PREFERENCE_SAVED: "Shipping preference saved",
  SHIPPING_LABEL_GENERATED: "Shipping label generated successfully",

  // Issue & Dispute Messages
  ISSUE_CREATED: "Issue reported successfully",
  ISSUE_UPDATED: "Issue updated successfully",
  ISSUE_RESOLVED: "Issue resolved successfully",
  ISSUE_DELETED: "Issue deleted successfully",
  ISSUES_RETRIEVED: "Issues retrieved successfully",
  NO_ISSUES_FOUND: "No issues found for this order",
  ISSUE_CLOSED: "Issue closed successfully",
  ISSUE_REOPENED: "Issue reopened",
  ISSUE_ESCALATED: "Issue escalated",
  ISSUE_COMMENT_ADDED: "Comment added to issue",
  ISSUE_ANALYTICS_RETRIEVED: "Issue analytics retrieved successfully",
  DISPUTE_OPENED: "Dispute opened successfully",
  DISPUTE_RESOLVED: "Dispute resolved",
  DISPUTE_EVIDENCE_SUBMITTED: "Dispute evidence submitted",

  // Status Transition Messages
  INVALID_STATUS_TRANSITION: "Invalid status transition",
  STATUS_TRANSITION_COMPLETE: "Status transition completed",
  STATUS_HISTORY_RETRIEVED: "Status history retrieved",

  // User & Permission Messages
  UNAUTHORIZED_ACCESS: "Unauthorized access to order",
  PERMISSION_DENIED: "Permission denied for this operation",
  USER_NOT_ASSOCIATED: "User not associated with this order",
  CUSTOMER_NOTIFIED: "Customer notified successfully",

  // System & General Messages
  OPERATION_SUCCESSFUL: "Operation completed successfully",
  OPERATION_FAILED: "Operation failed",
  RECORD_NOT_FOUND: "Record not found",
  VALIDATION_ERROR: "Validation error occurred",
  CONFLICT_DETECTED: "Conflict detected",
  RATE_LIMIT_EXCEEDED: "Rate limit exceeded",
  MAINTENANCE_MODE: "System in maintenance mode",
  SERVICE_UNAVAILABLE: "Service temporarily unavailable",
  INTERNAL_SERVER_ERROR: "Internal server error",

  // System Messages
  SYSTEM_ERROR: "An unexpected system error occurred",
  DATABASE_ERROR: "Database operation failed",
  NETWORK_ERROR: "Network communication failed",
  TIMEOUT_ERROR: "Operation timed out",
  RATE_LIMITED: "Too many requests, please try again later",
  MAINTENANCE_MODE: "System is in maintenance mode",

  // Analytics Messages
  ANALYTICS_DATA_RETRIEVED: "Analytics data retrieved successfully",
  ANALYTICS_DATA_EMPTY: "No analytics data available for the specified criteria",
  ANALYTICS_QUERY_INVALID: "Invalid analytics query parameters",
  ANALYTICS_DATE_RANGE_INVALID: "Invalid date range specified",
  ANALYTICS_PROCESSING_ERROR: "Error processing analytics data",

  // Vendor-specific Messages
  VENDOR_ORDER_RETRIEVED: "Vendor orders retrieved successfully",
  VENDOR_ORDER_ITEMS_RETRIEVED: "Vendor order items retrieved successfully",
  VENDOR_ANALYTICS_RETRIEVED: "Vendor analytics retrieved successfully",
  VENDOR_DASHBOARD_RETRIEVED: "Vendor dashboard data retrieved successfully",
  VENDOR_ORDER_UPDATED: "Vendor order updated successfully",
  VENDOR_ORDER_ITEM_UPDATED: "Vendor order item updated successfully",
  VENDOR_NOT_FOUND: "Vendor shop not found",
  VENDOR_PERMISSION_DENIED: "Access denied for vendor operations",
  DELIVERY_DATA_RETRIEVED: "Delivery performance data retrieved successfully",
  DELIVERY_DATA_EMPTY: "No delivery data available for the specified period",
  DASHBOARD_DATA_RETRIEVED: "Dashboard data retrieved successfully",
};

// Validation Rules
export const VALIDATION_RULES = {
  ORDER_NUMBER_LENGTH: 12,
  MIN_ORDER_AMOUNT: 1,
  MAX_ORDER_AMOUNT: 500000,
  MIN_QUANTITY: 1,
  MAX_QUANTITY: 100,
  MAX_DISCOUNT_PERCENTAGE: 100,
  MIN_SHIPPING_AMOUNT: 0,
  MAX_ITEMS_PER_ORDER: 50,
};

// Date Formats
export const DATE_FORMATS = {
  ORDER_DISPLAY: "DD MMM YYYY",
  DATETIME_DISPLAY: "DD MMM YYYY, hh:mm A",
  API_FORMAT: "YYYY-MM-DD HH:mm:ss",
};

// User Roles for Order Management
export const USER_ROLES = {
  CUSTOMER: "customer",
  VENDOR: "vendor", 
  ADMIN: "admin",
  MODERATOR: "moderator",
  SUPPORT: "support"
};

// Valid Status Transitions Matrix
export const VALID_STATUS_TRANSITIONS = {
  [ORDER_STATUS.PENDING]: [
    ORDER_STATUS.AWAITING_PAYMENT,
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.CANCELLED,
    ORDER_STATUS.PROCESSING 
  ],
  [ORDER_STATUS.AWAITING_PAYMENT]: [
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.PAYMENT_FAILED,
    ORDER_STATUS.CANCELLED
  ],
  [ORDER_STATUS.PAYMENT_FAILED]: [
    ORDER_STATUS.AWAITING_PAYMENT,
    ORDER_STATUS.CANCELLED
  ],
  [ORDER_STATUS.CONFIRMED]: [
    ORDER_STATUS.PROCESSING,
    ORDER_STATUS.ON_HOLD,
    ORDER_STATUS.CANCELLED
  ],
  [ORDER_STATUS.PROCESSING]: [
    ORDER_STATUS.SHIPPED,
    ORDER_STATUS.PARTIALLY_SHIPPED,
    ORDER_STATUS.ON_HOLD,
    ORDER_STATUS.CANCELLED
  ],
  [ORDER_STATUS.SHIPPED]: [
    ORDER_STATUS.IN_TRANSIT,
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.RETURNED
  ],
  [ORDER_STATUS.PARTIALLY_SHIPPED]: [
    ORDER_STATUS.SHIPPED,
    ORDER_STATUS.IN_TRANSIT,
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.RETURNED
  ],
  [ORDER_STATUS.IN_TRANSIT]: [
    ORDER_STATUS.OUT_FOR_DELIVERY,
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.RETURNED
  ],
  [ORDER_STATUS.OUT_FOR_DELIVERY]: [
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.RETURNED
  ],
  [ORDER_STATUS.DELIVERED]: [
    ORDER_STATUS.COMPLETED,
    ORDER_STATUS.RETURNED,
    ORDER_STATUS.DISPUTED
  ],
  [ORDER_STATUS.COMPLETED]: [
    ORDER_STATUS.RETURNED,
    ORDER_STATUS.DISPUTED
  ],
  [ORDER_STATUS.CANCELLED]: [],
  [ORDER_STATUS.REFUNDED]: [],
  [ORDER_STATUS.RETURNED]: [
    ORDER_STATUS.REFUNDED
  ],
  [ORDER_STATUS.DISPUTED]: [
    ORDER_STATUS.COMPLETED,
    ORDER_STATUS.REFUNDED,
    ORDER_STATUS.RETURNED
  ],
  [ORDER_STATUS.ON_HOLD]: [
    ORDER_STATUS.PROCESSING,
    ORDER_STATUS.CANCELLED
  ]
};
