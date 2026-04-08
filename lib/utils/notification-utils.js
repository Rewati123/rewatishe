/**
 * Notification Utilities
 * Comprehensive helper functions for notification formatting and handling
 * Supports marketplace, community, and unified platform notifications
 */

/**
 * Notification type configurations
 * Extensible configuration for all notification types
 */
export const NOTIFICATION_TYPES = {
  // ==================== MARKETPLACE - ORDER (CUSTOMER) ====================
  order_placed_customer: {
    icon: "ShoppingBag",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    title: "Order Placed",
    category: "Order",
  },
  order_confirmed_customer: {
    icon: "CheckCircle",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "Order Confirmed",
    category: "Order",
  },
  order_processing_customer: {
    icon: "Clock",
    color: "text-orange-600",
    bgColor: "bg-orange-50",
    title: "Order Processing",
    category: "Order",
  },
  order_shipped_customer: {
    icon: "Truck",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    title: "Order Shipped",
    category: "Shipping",
  },
  order_out_for_delivery_customer: {
    icon: "MapPin",
    color: "text-purple-600",
    bgColor: "bg-purple-50",
    title: "Out for Delivery",
    category: "Delivery",
  },
  order_delivered_customer: {
    icon: "Package",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "Order Delivered",
    category: "Delivery",
  },
  order_cancelled_customer: {
    icon: "XCircle",
    color: "text-red-600",
    bgColor: "bg-red-50",
    title: "Order Cancelled",
    category: "Order",
  },

  // ==================== MARKETPLACE - ORDER ITEMS (CUSTOMER) ====================
  order_item_confirmed_customer: {
    icon: "CheckCircle",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "Item Confirmed",
    category: "Order",
  },
  order_item_processing_customer: {
    icon: "Clock",
    color: "text-orange-600",
    bgColor: "bg-orange-50",
    title: "Item Processing",
    category: "Order",
  },
  order_item_shipped_customer: {
    icon: "Truck",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    title: "Item Shipped",
    category: "Shipping",
  },
  order_item_out_for_delivery_customer: {
    icon: "MapPin",
    color: "text-purple-600",
    bgColor: "bg-purple-50",
    title: "Item Out for Delivery",
    category: "Delivery",
  },
  order_item_delivered_customer: {
    icon: "Package",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "Item Delivered",
    category: "Delivery",
  },
  order_item_cancelled_customer: {
    icon: "XCircle",
    color: "text-red-600",
    bgColor: "bg-red-50",
    title: "Item Cancelled",
    category: "Order",
  },

  // ==================== MARKETPLACE - PAYMENT ====================
  payment_failed_customer: {
    icon: "CreditCard",
    color: "text-red-600",
    bgColor: "bg-red-50",
    title: "Payment Failed",
    category: "Payment",
  },
  payment_received_vendor: {
    icon: "DollarSign",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "Payment Received",
    category: "Payment",
  },
  refund_processed_customer: {
    icon: "RefreshCw",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    title: "Refund Processed",
    category: "Refund",
  },

  // ==================== MARKETPLACE - DELIVERY ISSUES ====================
  delivery_failed_customer: {
    icon: "AlertTriangle",
    color: "text-orange-600",
    bgColor: "bg-orange-50",
    title: "Delivery Failed",
    category: "Delivery",
  },

  // ==================== MARKETPLACE - VENDOR ORDERS ====================
  new_order_vendor: {
    icon: "ShoppingCart",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "New Order",
    category: "New Order",
  },
  order_confirmation_reminder_vendor: {
    icon: "AlertCircle",
    color: "text-orange-600",
    bgColor: "bg-orange-50",
    title: "Confirmation Reminder",
    category: "Reminder",
  },
  cod_order_vendor: {
    icon: "Banknote",
    color: "text-purple-600",
    bgColor: "bg-purple-50",
    title: "COD Order",
    category: "COD Order",
  },

  // ==================== MARKETPLACE - INVENTORY ====================
  low_stock_alert_vendor: {
    icon: "Package",
    color: "text-red-600",
    bgColor: "bg-red-50",
    title: "Low Stock Alert",
    category: "Inventory",
  },
  product_back_in_stock: {
    icon: "Package",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "Back in Stock",
    category: "Inventory",
  },

  // ==================== MARKETPLACE - SHOP MANAGEMENT ====================
  shop_created: {
    icon: "Store",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    title: "Shop Created",
    category: "Shop",
  },
  shop_verified: {
    icon: "CheckCircle",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "Shop Verified",
    category: "Shop",
  },
  shop_under_review: {
    icon: "Clock",
    color: "text-orange-600",
    bgColor: "bg-orange-50",
    title: "Shop Under Review",
    category: "Shop",
  },
  shop_verification_rejected: {
    icon: "XCircle",
    color: "text-red-600",
    bgColor: "bg-red-50",
    title: "Verification Rejected",
    category: "Shop",
  },
  shop_verification_revoked: {
    icon: "AlertTriangle",
    color: "text-red-600",
    bgColor: "bg-red-50",
    title: "Verification Revoked",
    category: "Shop",
  },
  shop_documents_required: {
    icon: "FileText",
    color: "text-orange-600",
    bgColor: "bg-orange-50",
    title: "Documents Required",
    category: "Documents",
  },
  shop_deactivated: {
    icon: "XCircle",
    color: "text-gray-600",
    bgColor: "bg-gray-50",
    title: "Shop Deactivated",
    category: "Shop",
  },
  shop_reactivated: {
    icon: "CheckCircle",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "Shop Reactivated",
    category: "Shop",
  },
  shop_suspended: {
    icon: "AlertTriangle",
    color: "text-red-600",
    bgColor: "bg-red-50",
    title: "Shop Suspended",
    category: "Shop",
  },
  shop_insights: {
    icon: "BarChart",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    title: "Shop Insights",
    category: "Analytics",
  },

  // ==================== COMMUNITY - SOCIAL ====================
  connection_request: {
    icon: "UserPlus",
    color: "text-orange-600",
    bgColor: "bg-orange-50",
    title: "Connection Request",
    category: "Connection",
  },
  connection_accepted: {
    icon: "Users",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "Connection Accepted",
    category: "Connection",
  },
  message_received: {
    icon: "MessageCircle",
    color: "text-purple-600",
    bgColor: "bg-purple-50",
    title: "New Message",
    category: "Message",
  },
  post_liked: {
    icon: "Heart",
    color: "text-pink-600",
    bgColor: "bg-pink-50",
    title: "Post Liked",
    category: "Activity",
  },
  comment: {
    icon: "MessageSquare",
    color: "text-green-600",
    bgColor: "bg-green-50",
    title: "New Comment",
    category: "Activity",
  },
  comment_reply: {
    icon: "Reply",
    color: "text-teal-600",
    bgColor: "bg-teal-50",
    title: "Comment Reply",
    category: "Activity",
  },
  post_mention: {
    icon: "AtSign",
    color: "text-indigo-600",
    bgColor: "bg-indigo-50",
    title: "Mentioned",
    category: "Activity",
  },

  // ==================== SYSTEM ====================
  welcome: {
    icon: "Sparkles",
    color: "text-purple-600",
    bgColor: "bg-purple-50",
    title: "Welcome",
    category: "Welcome",
  },
  security_alert: {
    icon: "Shield",
    color: "text-red-600",
    bgColor: "bg-red-50",
    title: "Security Alert",
    category: "Security",
  },

  // ==================== LEGACY TYPES (BACKWARD COMPATIBILITY) ====================
  like: {
    icon: "ThumbsUp",
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    title: "Like",
    category: "Activity",
  },
  message: {
    icon: "Mail",
    color: "text-purple-600",
    bgColor: "bg-purple-50",
    title: "Message",
    category: "Message",
  },
  connection: {
    icon: "Users",
    color: "text-orange-600",
    bgColor: "bg-orange-50",
    title: "Connection",
    category: "Connection",
  },
};

/**
 * Get notification type configuration
 * @param {string} type - Notification type or template_key
 * @returns {Object} Type configuration
 */
export function getNotificationTypeConfig(type) {
  return (
    NOTIFICATION_TYPES[type] || {
      icon: "Bell",
      color: "text-gray-600",
      bgColor: "bg-gray-50",
      title: "Notification",
      category: "Update",
    }
  );
}

/**
 * Format notification category for display
 * @param {string} templateKey - Template key from notification
 * @param {string} category - Category from notification
 * @returns {string} Formatted category label
 */
export function formatNotificationCategory(templateKey, category) {
  const genericCategories = [
    "transactional",
    "promotional",
    "system",
    "social",
  ];

  if (category && !genericCategories.includes(category)) {
    return category.charAt(0).toUpperCase() + category.slice(1);
  }

  if (templateKey) {
    const typeConfig = getNotificationTypeConfig(templateKey);
    if (typeConfig.category) {
      return typeConfig.category;
    }
  }

  const categoryLabels = {
    transactional: "Transaction",
    promotional: "Promotion",
    system: "System",
    social: "Social",
  };

  return categoryLabels[category] || "Update";
}

/**
 * Format notification message
 * @param {Object} params - Message parameters
 * @returns {string} Formatted message
 */
export function formatNotificationMessage({
  type,
  content,
  sender_name,
  message,
}) {
  if (message) return message;
  if (!type || !content) return "New notification";

  const senderName =
    sender_name || content.sender_name || content.senderName || "Someone";

  switch (type) {
    case "like":
      const reactionType = content.reaction_type || "liked";
      return `${senderName} ${reactionType} your post`;
    case "comment":
      return `${senderName} commented on your post`;
    case "message":
      const messagePreview =
        content.content_preview || content.message_preview || "";
      return messagePreview
        ? `${senderName}: ${messagePreview}${
            messagePreview.length >= 50 ? "..." : ""
          }`
        : `${senderName} sent you a message`;
    case "connection":
      const action = content.action || "request";
      if (action === "request")
        return `${senderName} sent you a connection request`;
      if (action === "accepted")
        return `${senderName} accepted your connection request`;
      return `${senderName} updated your connection`;
    case "post_mention":
      return `${senderName} mentioned you in a post`;
    case "comment_reply":
      return `${senderName} replied to your comment`;
    case "order_placed_customer":
      return `Your order #${content.order_number} for ₹${content.total_amount} has been placed successfully.`;
    case "order_confirmed_customer":
      return `Your order #${content.order_number} has been confirmed by ${content.shop_names}.`;
    case "new_order_vendor":
      return `New order #${content.order_number} worth ₹${content.order_value} from ${content.customer_name}.`;
    default:
      return `${senderName} interacted with your content`;
  }
}

/**
 * Format notification time
 * @param {string|Date} timestamp - Notification timestamp
 * @returns {string} Formatted time
 */
export function formatNotificationTime(timestamp) {
  if (!timestamp) return "";

  const date = new Date(timestamp);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) return "Just now";

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) return `${diffInDays}d ago`;

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) return `${diffInWeeks}w ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

/**
 * Get priority badge configuration
 * @param {string|number} priority - Priority level
 * @returns {Object} Priority configuration
 */
export function getPriorityConfig(priority) {
  const configs = {
    1: {
      label: "Urgent",
      className: "bg-red-100 text-red-800",
      showBadge: true,
    },
    2: {
      label: "High",
      className: "bg-orange-100 text-orange-800",
      showBadge: true,
    },
    3: { label: null, className: "", showBadge: false },
    4: { label: null, className: "", showBadge: false },
    urgent: {
      label: "Urgent",
      className: "bg-red-100 text-red-800",
      showBadge: true,
    },
    high: {
      label: "High",
      className: "bg-orange-100 text-orange-800",
      showBadge: true,
    },
    normal: { label: null, className: "", showBadge: false },
    low: { label: null, className: "", showBadge: false },
  };

  return configs[priority] || { label: null, className: "", showBadge: false };
}

/**
 * Get notification redirect URL
 * @param {Object} notification - Notification object
 * @returns {string|null} Redirect URL
 */
export function getNotificationRedirectUrl(notification) {
  if (!notification) return null;

  if (notification.action_url) {
    return notification.action_url;
  }

  const type = notification.type || notification.template_key;
  const content =
    notification.content ||
    notification.data ||
    notification.metadata ||
    notification.attributes ||
    {};

  switch (type) {
    case "like":
    case "comment":
    case "post_mention":
    case "post_liked":
      return content?.post_id ? `/feed?post=${content.post_id}` : "/feed";
    case "message":
    case "message_received":
      return content?.sender_id || content?.conversation_id
        ? `/messages?user=${content.sender_id || content.conversation_id}`
        : "/messages";
    case "connection":
    case "connection_request":
      const action = content?.action;
      if (action === "request") return "/community/network";
      if (action === "accepted") return "/community/network";
      return content?.sender_id
        ? `/profile/${content.sender_id}`
        : "/community/network";
    case "comment_reply":
      return content?.post_id
        ? `/feed?post=${content.post_id}&comment=${content.comment_id}`
        : "/feed";
    default:
      return null;
  }
}

/**
 * Check if notification should show badge
 * @param {Object} notification - Notification object
 * @returns {boolean} Should show badge
 */
export function shouldShowNotificationBadge(notification) {
  if (!notification) return false;
  return !notification.read && !notification.read_at;
}

/**
 * Group notifications by date
 * @param {Array} notifications - Array of notifications
 * @returns {Object} Grouped notifications
 */
export function groupNotificationsByDate(notifications) {
  if (!Array.isArray(notifications)) return {};

  const groups = {};
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
  const thisWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

  notifications.forEach((notification) => {
    const notificationDate = new Date(notification.created_at);
    const notificationDay = new Date(
      notificationDate.getFullYear(),
      notificationDate.getMonth(),
      notificationDate.getDate(),
    );

    let groupKey;
    if (notificationDay.getTime() === today.getTime()) {
      groupKey = "Today";
    } else if (notificationDay.getTime() === yesterday.getTime()) {
      groupKey = "Yesterday";
    } else if (notificationDate >= thisWeek) {
      groupKey = "This week";
    } else {
      groupKey = notificationDate.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      });
    }

    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(notification);
  });

  return groups;
}

/**
 * Get notification summary text
 * @param {number} count - Notification count
 * @returns {string} Summary text
 */
export function getNotificationSummary(count) {
  if (count === 0) return "No new notifications";
  if (count === 1) return "1 new notification";
  if (count > 99) return "99+ new notifications";
  return `${count} new notifications`;
}
