// lib/config/notification-actions-config.js
import { generateProfileSlug } from "@/lib/utils/profileSlug";

// Template variable extraction patterns
const TEMPLATE_PATTERNS = {
  SLUGIFY: /[^a-z0-9]+/g,
  SLUG_TRIM: /(^-|-$)/g,
};

// Common notification data keys
const DATA_KEYS = {
  NOTIFICATION: ["data", "metadata", "attributes", "payload"],
  TEMPLATE_VARS: [
    "order_id",
    "shop_id",
    "listing_id",
    "sender_id",
    "conversation_id",
    "post_id",
    "order_item_id",
    "full_name",
    "sender_full_name",
    "sender_id",
    "requester_id",
    "connection_id",
    "action_url",
  ],
};

/**
 * Configuration for notification action buttons
 */
export const NOTIFICATION_ACTION_CONFIG = {
  // Order - Customer Notifications
  order_placed_customer: {
    buttonText: "View Order",
    urlTemplate: "/orders/{{order_id}}",
    variant: "primary",
    icon: "ShoppingBag",
    priority: 4,
  },
  order_confirmed_customer: {
    buttonText: "Track Order",
    urlTemplate: "/orders/{{order_id}}",
    variant: "primary",
    icon: "Package",
    priority: 4,
  },
  order_processing_customer: {
    buttonText: "View Status",
    urlTemplate: "/orders/{{order_id}}",
    variant: "secondary",
    icon: "Clock",
    priority: 3,
  },
  order_shipped_customer: {
    buttonText: "Track Package",
    urlTemplate: "/orders/{{order_id}}/tracking",
    variant: "primary",
    icon: "Truck",
    priority: 5,
  },
  order_out_for_delivery_customer: {
    buttonText: "Track Live",
    urlTemplate: "/orders/{{order_id}}/tracking",
    variant: "primary",
    icon: "MapPin",
    priority: 5,
  },
  order_delivered_customer: {
    buttonText: "Rate Order",
    urlTemplate: "/orders/{{order_id}}/review",
    variant: "success",
    icon: "Star",
    priority: 4,
  },
  order_cancelled_customer: {
    buttonText: "View Details",
    urlTemplate: "/orders/{{order_id}}",
    variant: "secondary",
    icon: "Info",
    priority: 3,
  },

  // Order Item - Customer Notifications
  order_item_confirmed_customer: {
    buttonText: "View Status",
    urlTemplate: "/orders/{{order_id}}/items/{{order_item_id}}",
    variant: "primary",
    icon: "CheckCircle",
    priority: 4,
  },
  order_item_processing_customer: {
    buttonText: "View Status",
    urlTemplate: "/orders/{{order_id}}/items/{{order_item_id}}",
    variant: "secondary",
    icon: "Clock",
    priority: 3,
  },
  order_item_shipped_customer: {
    buttonText: "Track Item",
    urlTemplate: "/orders/{{order_id}}/items/{{order_item_id}}",
    variant: "primary",
    icon: "Truck",
    priority: 5,
  },
  order_item_out_for_delivery_customer: {
    buttonText: "Track Live",
    urlTemplate: "/orders/{{order_id}}/items/{{order_item_id}}/tracking",
    variant: "primary",
    icon: "MapPin",
    priority: 5,
  },
  order_item_delivered_customer: {
    buttonText: "Rate Item",
    urlTemplate: "/orders/{{order_id}}/items/{{order_item_id}}/review",
    variant: "success",
    icon: "Star",
    priority: 4,
  },
  order_item_cancelled_customer: {
    buttonText: "View Details",
    urlTemplate: "/orders/{{order_id}}/items/{{order_item_id}}",
    variant: "secondary",
    icon: "Info",
    priority: 3,
  },

  // Payment Notifications
  payment_failed_customer: {
    buttonText: "Retry Payment",
    urlTemplate: "/orders/{{order_id}}/payment",
    variant: "danger",
    icon: "CreditCard",
    priority: 5,
  },
  refund_processed_customer: {
    buttonText: "View Details",
    urlTemplate: "/orders/{{order_id}}",
    variant: "secondary",
    icon: "DollarSign",
    priority: 3,
  },

  // Delivery Issues
  delivery_failed_customer: {
    buttonText: "Reschedule",
    urlTemplate: "/orders/{{order_id}}/delivery",
    variant: "warning",
    icon: "Calendar",
    priority: 4,
  },

  // Vendor Notifications
  new_order_vendor: {
    buttonText: "Confirm Order",
    urlTemplate: "/vendor/orders/{{order_id}}",
    variant: "primary",
    icon: "CheckSquare",
    priority: 5,
  },
  order_confirmation_reminder_vendor: {
    buttonText: "Confirm Now",
    urlTemplate: "/vendor/orders/{{order_id}}",
    variant: "danger",
    icon: "AlertTriangle",
    priority: 5,
  },
  payment_received_vendor: {
    buttonText: "Process Order",
    urlTemplate: "/vendor/orders/{{order_id}}",
    variant: "success",
    icon: "DollarSign",
    priority: 4,
  },
  cod_order_vendor: {
    buttonText: "View Order",
    urlTemplate: "/vendor/orders/{{order_id}}",
    variant: "primary",
    icon: "ShoppingBag",
    priority: 4,
  },
  low_stock_alert_vendor: {
    buttonText: "Restock Now",
    urlTemplate: "/vendor/listings/{{listing_id}}/inventory",
    variant: "warning",
    icon: "Package",
    priority: 4,
  },

  // Shop Management
  shop_created: {
    buttonText: "Go to Dashboard",
    urlTemplate: "/vendor/dashboard",
    variant: "primary",
    icon: "Home",
    priority: 4,
  },
  shop_verified: {
    buttonText: "Start Selling",
    urlTemplate: "/vendor/shop/{{shop_id}}",
    variant: "success",
    icon: "CheckCircle",
    priority: 5,
  },
  shop_under_review: {
    buttonText: "View Status",
    urlTemplate: "/vendor/shop/{{shop_id}}",
    variant: "secondary",
    icon: "Clock",
    priority: 3,
  },
  shop_documents_required: {
    buttonText: "Upload Documents",
    urlTemplate: "/vendor/shop/{{shop_id}}/documents",
    variant: "warning",
    icon: "Upload",
    priority: 5,
  },
  shop_verification_revoked: {
    buttonText: "Contact Support",
    urlTemplate: "/support/contact?shop={{shop_id}}",
    variant: "danger",
    icon: "HelpCircle",
    priority: 4,
  },
  shop_deactivated: {
    buttonText: "View Details",
    urlTemplate: "/vendor/shop/{{shop_id}}",
    variant: "secondary",
    icon: "Info",
    priority: 3,
  },
  shop_reactivated: {
    buttonText: "Manage Shop",
    urlTemplate: "/vendor/shop/{{shop_id}}",
    variant: "success",
    icon: "Settings",
    priority: 4,
  },
  shop_insights: {
    buttonText: "View Analytics",
    urlTemplate: "/vendor/shop/{{shop_id}}/analytics",
    variant: "primary",
    icon: "BarChart",
    priority: 3,
  },

  // Connection & Messages
  connection_request: {
    buttonText: "View Request",
    urlTemplate: "/community/network",
    variant: "primary",
    icon: "Users",
    priority: 3,
    secondaryAction: {
      buttonText: "Accept Request",
      variant: "success",
      icon: "UserCheck",
      actionType: "accept_connection_request",
    },
  },
  message_received: {
    buttonText: "Reply",
    urlTemplate: "/chat/{{conversation_id}}",
    variant: "primary",
    icon: "MessageCircle",
    priority: 4,
  },
  post_liked: {
    buttonText: "View Post",
    urlTemplate: "/posts/{{post_id}}",
    variant: "secondary",
    icon: "Heart",
    priority: 2,
  },

  // System
  welcome: {
    buttonText: "Complete Profile",
    urlTemplate: "/profile",
    variant: "primary",
    icon: "User",
    priority: 4,
  },
};

/**
 * @param {string} text - Text to slugify (full_name)
 * @returns {string} Slugified text
 */
const slugify = (text) => {
  if (!text || typeof text !== "string") return "";
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-") // Non-alphanumeric to hyphen
    .replace(/(^-|-$)/g, ""); // Remove leading/trailing hyphens
};

/**
 * Extract name from message text for connection requests
 * @param {string} message - Notification message
 * @returns {string|null} Extracted name or null
 */
const extractNameFromMessage = (message) => {
  if (!message || typeof message !== "string") return null;

  // Common patterns for connection request messages
  const patterns = [
    /^(.+?) sent you a connection request/, // "John Doe sent you a connection request"
    /^(.+?) wants to connect/, // "Jane Smith wants to connect"
    /^New connection request from (.+?)$/, // "New connection request from Bob Wilson"
    /^(.+?) has requested to connect/, // "Alice Johnson has requested to connect"
  ];

  for (const pattern of patterns) {
    const match = message.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }

  return null;
};

/**
 * Gets notification data from various possible locations
 * @param {Object} notification - Notification object
 * @returns {Object} Extracted data with slugified full_name
 */
const getNotificationData = (notification) => {
  // First, collect all data
  const dataSources = DATA_KEYS.NOTIFICATION;
  let data = { ...notification };

  for (const source of dataSources) {
    if (notification[source] && typeof notification[source] === "object") {
      data = { ...data, ...notification[source] };
    }
  }

  // For connection requests, extract name from message if not present
  if (
    notification.type === "connection_request" ||
    notification.template_key === "connection_request" ||
    notification.templateKey === "connection_request"
  ) {
    if (
      !data.full_name &&
      !data.sender_full_name &&
      !data.sender_name &&
      notification.message
    ) {
      const extractedName = extractNameFromMessage(notification.message);
      if (extractedName) {
        data.extracted_full_name = extractedName;
      }
    }
  }

  // Use the imported generateProfileSlug utility for generating slugs
  if (data.full_name && typeof data.full_name === "string") {
    data.full_name_slug = generateProfileSlug(data.full_name);
  }

  if (data.sender_full_name && typeof data.sender_full_name === "string") {
    data.sender_full_name_slug = generateProfileSlug(data.sender_full_name);
  }

  if (
    data.extracted_full_name &&
    typeof data.extracted_full_name === "string"
  ) {
    data.extracted_full_name_slug = generateProfileSlug(
      data.extracted_full_name,
    );
  }

  return data;
};

/**
 * Gets action configuration for a notification
 * @param {string} templateKey - Notification template key
 * @param {Object} notification - Notification object
 * @returns {Object|null} Action configuration or null if not available
 */
export const getNotificationActionConfig = (templateKey, notification) => {
  const config = NOTIFICATION_ACTION_CONFIG[templateKey];

  if (!config) {
    console.warn(`No action config found for template key: ${templateKey}`);
    return null;
  }

  // Extract data from notification
  const data = getNotificationData(notification);

  // Use notification-level action URL when present (template-driven from backend)
  const explicitActionUrl =
    typeof notification?.action_url === "string" &&
    notification.action_url.trim()
      ? notification.action_url.trim()
      : null;

  // Replace template variables in URL
  let actionUrl = explicitActionUrl || config.urlTemplate;

  if (!actionUrl) {
    return null;
  }

  // Handle connection requests specially if needed
  if (
    !explicitActionUrl &&
    (templateKey === "connection_request" ||
      notification.type === "connection_request")
  ) {
    const fullName =
      data.extracted_full_name ||
      data.full_name ||
      data.sender_full_name ||
      data.sender_name;

    if (fullName) {
      const slug = generateProfileSlug(fullName);

      // If the template uses full_name_slug, replace it
      if (actionUrl.includes("{{full_name_slug}}")) {
        actionUrl = actionUrl.replace(/{{full_name_slug}}/g, slug);
      }
      // If the template uses full_name, replace it with slug
      else if (actionUrl.includes("{{full_name}}")) {
        actionUrl = actionUrl.replace(/{{full_name}}/g, slug);
      }
      // If the template uses sender_full_name, replace it with slug
      else if (actionUrl.includes("{{sender_full_name}}")) {
        actionUrl = actionUrl.replace(/{{sender_full_name}}/g, slug);
      }
    } else if (data.context_id || notification.context_id) {
      const contextId = data.context_id || notification.context_id;
      actionUrl = `/profile/${contextId}`;
    }
  }

  // First, handle special slug replacements using generateProfileSlug
  if (actionUrl.includes("{{sender_full_name_slug}}")) {
    const senderName =
      data.sender_full_name || data.full_name || data.sender_name;
    if (senderName) {
      const slug = generateProfileSlug(senderName);
      actionUrl = actionUrl.replace(/{{sender_full_name_slug}}/g, slug);
    }
  }

  if (actionUrl.includes("{{full_name_slug}}")) {
    const fullName =
      data.full_name || data.sender_full_name || data.extracted_full_name;
    if (fullName) {
      const slug = generateProfileSlug(fullName);
      actionUrl = actionUrl.replace(/{{full_name_slug}}/g, slug);
    }
  }

  if (actionUrl.includes("{{extracted_full_name_slug}}")) {
    if (data.extracted_full_name) {
      const slug = generateProfileSlug(data.extracted_full_name);
      actionUrl = actionUrl.replace(/{{extracted_full_name_slug}}/g, slug);
    }
  }

  // Replace all template variables from data
  Object.keys(data).forEach((key) => {
    if (data[key] !== undefined && data[key] !== null) {
      const regex = new RegExp(`{{${key}}}`, "g");
      actionUrl = actionUrl.replace(regex, data[key]);
    }
  });

  // Also check notification properties directly
  DATA_KEYS.TEMPLATE_VARS.forEach((prop) => {
    if (notification[prop]) {
      const regex = new RegExp(`{{${prop}}}`, "g");
      actionUrl = actionUrl.replace(regex, notification[prop]);
    }
  });

  // Special handling: if URL still has sender_full_name, slugify it using generateProfileSlug
  if (actionUrl.includes("{{sender_full_name}}")) {
    const senderName = data.sender_full_name || notification.sender_full_name;
    if (senderName) {
      const slug = generateProfileSlug(senderName);
      const regex = new RegExp(`{{sender_full_name}}`, "g");
      actionUrl = actionUrl.replace(regex, slug);
    }
  }

  // Special handling: if URL still has full_name, slugify it using generateProfileSlug
  if (actionUrl.includes("{{full_name}}")) {
    const fullName =
      data.full_name || notification.full_name || data.extracted_full_name;
    if (fullName) {
      const slug = generateProfileSlug(fullName);
      const regex = new RegExp(`{{full_name}}`, "g");
      actionUrl = actionUrl.replace(regex, slug);
    }
  }

  // Final cleanup - remove any remaining template variables
  if (actionUrl.includes("{{")) {
    console.warn("Unresolved template variables in URL:", {
      actionUrl,
      templateKey,
      notification,
      data,
    });
    // Remove unresolved template variables
    actionUrl = actionUrl.replace(/\{\{[^}]+\}\}/g, "");
  }

  return {
    ...config,
    buttonText: notification?.action_button_text || config.buttonText,
    actionUrl,
  };
};

// Variant styles mapping
export const BUTTON_VARIANTS = {
  primary: "bg-pink-600 hover:bg-pink-700 text-white",
  secondary: "bg-gray-100 hover:bg-gray-200 text-gray-700",
  success: "bg-green-600 hover:bg-green-700 text-white",
  danger: "bg-red-600 hover:bg-red-700 text-white",
  warning: "bg-orange-600 hover:bg-orange-700 text-white",
};
