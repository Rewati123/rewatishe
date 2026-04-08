/**
 * Order Services Index
 * Main exports for order management services
 */

// Customer-specific order operations
export { customerOrderService } from "./customer-order-service.js";

// Vendor-specific order operations
export { vendorOrderService } from "./vendor-order-service.js";

// Analytics and reporting
export { orderAnalyticsService } from "./order-analytics-service.js";

// Payment processing
export { paymentService } from "./payment-service.js";

// Refund management
export { refundService } from "./refund-service.js";

// Delivery tracking
export { deliveryService } from "./delivery-service.js";

// Discount management
export { discountService } from "./discount-service.js";

// Fulfillment operations
export { fulfillmentService } from "./fulfillment-service.js";

// Issue management
export { orderIssueService } from "./order-issue-service.js";

// Tax management
export { orderTaxService } from "./order-tax-service.js";
