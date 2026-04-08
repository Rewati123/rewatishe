/**
 * =====================================================================================
 * NOTIFICATION HELPER UTILITIES
 * =====================================================================================
 * Helper functions for creating and managing notifications
 * Author: Bhavesh Sharma
 * Date: 2025-09-30
 * =====================================================================================
 */

import { getNotificationService } from "./server/notification/NotificationService.js";

/**
 * Create a broadcast notification that will be sent to all users
 * This is typically used by admins for system-wide announcements
 */
export async function createBroadcastNotification({
  title,
  message,
  type = "system_announcement",
  category = "system",
  priority = 2,
  data = {},
  action_url = null,
  image_url = null,
  channels = ["in_app"],
  created_by = null,
}) {
  const notificationService = getNotificationService();
  return await notificationService.createBroadcastNotification({
    title,
    message,
    type,
    category,
    priority,
    data,
    action_url,
    image_url,
    channels,
    created_by,
  });
}

/**
 * Create a notification for a specific user
 */
export async function createUserNotification({
  recipient_id,
  title,
  message,
  type,
  category = "transactional",
  priority = 3,
  data = {},
  action_url = null,
  image_url = null,
  channels = ["in_app"],
  context_type = null,
  context_id = null,
  created_by = null,
}) {
  const { supabaseAdmin } = await import("../supabase-admin.js");

  const { data: notification, error } = await supabaseAdmin
    .from("notifications")
    .insert({
      recipient_id,
      type,
      category,
      title,
      message,
      data,
      channels,
      priority,
      platform: "unified",
      audience_type: "individual",
      action_url,
      image_url,
      context_type,
      context_id,
      created_by,
      delivery_status: channels.reduce((acc, channel) => {
        acc[channel] = "pending";
        return acc;
      }, {}),
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create user notification: ${error.message}`);
  }

  return notification;
}

/**
 * Check if user has permission to send broadcast notifications
 */
export function canSendBroadcastNotifications(user, profile) {
  // Only admins can send broadcast notifications
  return profile?.role === "A" || user?.role === "admin";
}

/**
 * Notification types enum for consistency
 */
export const NOTIFICATION_TYPES = {
  // System notifications
  SYSTEM_ANNOUNCEMENT: "system_announcement",
  SYSTEM_MAINTENANCE: "system_maintenance",
  SYSTEM_UPDATE: "system_update",

  // Order notifications
  ORDER_PLACED: "order_placed",
  ORDER_CONFIRMED: "order_confirmed",
  ORDER_SHIPPED: "order_shipped",
  ORDER_DELIVERED: "order_delivered",
  ORDER_CANCELLED: "order_cancelled",

  // Payment notifications
  PAYMENT_RECEIVED: "payment_received",
  PAYMENT_FAILED: "payment_failed",
  PAYMENT_REFUNDED: "payment_refunded",

  // Social notifications
  NEW_FOLLOWER: "new_follower",
  NEW_LIKE: "new_like",
  NEW_COMMENT: "new_comment",
  NEW_REVIEW: "new_review",

  // Shop notifications
  SHOP_APPROVED: "shop_approved",
  SHOP_REJECTED: "shop_rejected",
  NEW_PRODUCT: "new_product",

  // Message notifications
  NEW_MESSAGE: "new_message",
  MESSAGE_REPLY: "message_reply",
};

/**
 * Notification categories enum
 */
export const NOTIFICATION_CATEGORIES = {
  SYSTEM: "system",
  TRANSACTIONAL: "transactional",
  SOCIAL: "social",
  PROMOTIONAL: "promotional",
  SECURITY: "security",
};

/**
 * Notification priorities enum
 */
export const NOTIFICATION_PRIORITIES = {
  URGENT: 1,
  HIGH: 2,
  NORMAL: 3,
  LOW: 4,
};
