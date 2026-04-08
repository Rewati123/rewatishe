/**
 * =====================================================================================
 * SERVER-SIDE NOTIFICATION SERVICE
 * =====================================================================================
 * Handles edge function calls when notifications are created via Supabase Realtime
 * or updated to be sent (e.g., scheduled notifications)
 * Capabilities:
 * - External notifications via edge function calls (email, SMS, push)
 * - Retry mechanism for failed deliveries
 * - Health monitoring and logging
 * This replaces the database-level edge function calls for better reliability
 * Author: Bhavesh Sharma
 * Date: 2025-09-29
 * =====================================================================================
 */

import { supabaseAdmin } from "../../../supabase-admin.js";

class NotificationService {
  constructor() {
    this.isInitialized = false;
    this.realtimeChannel = null;
    this.edgeFunctionUrl = null;
    this.serviceRoleKey = null;
    this.retryQueue = new Map(); // For failed deliveries
    this.maxRetries = 3;
    this.retryDelay = 1000; // 1 second initial delay

    this.initializeService();
  }

  /**
   * Initialize the notification service
   */
  async initializeService() {
    try {
      // Validate environment variables
      this.edgeFunctionUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/send-external-notification`;
      this.serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

      if (!this.edgeFunctionUrl || !this.serviceRoleKey) {
        throw new Error(
          "Missing required environment variables for notification service"
        );
      }

      // Set up realtime subscription
      await this.setupRealtimeSubscription();

      this.isInitialized = true;
      console.log("✅ Notification Service initialized successfully");

      // Process any queued retries
      this.processRetryQueue();
    } catch (error) {
      console.error("❌ Failed to initialize Notification Service:", error);
      // Try to reinitialize after delay
      setTimeout(() => this.initializeService(), 5000);
    }
  }

  /**
   * Set up Supabase Realtime subscription to notifications table
   */
  async setupRealtimeSubscription() {
    try {
      // Remove existing subscription if any
      if (this.realtimeChannel) {
        await supabaseAdmin.removeChannel(this.realtimeChannel);
      }

      // Create new subscription
      this.realtimeChannel = supabaseAdmin
        .channel("notification-changes")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
          },
          (payload) => this.handleNotificationInserted(payload)
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "notifications",
            filter: "scheduled_for=lte.now()", // Only process notifications that are due
          },
          (payload) => this.handleNotificationUpdated(payload)
        )
        .subscribe((status) => {
          console.log("📡 Realtime subscription status:", status);
          if (status === "SUBSCRIBED") {
            console.log("✅ Successfully subscribed to notification changes");
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            console.error("❌ Realtime subscription failed, retrying...");
            setTimeout(() => this.setupRealtimeSubscription(), 3000);
          }
        });

      // Set up notification broadcasting capability
      this.setupNotificationBroadcasting();
    } catch (error) {
      console.error("❌ Failed to setup realtime subscription:", error);
      throw error;
    }
  }

  /**
   * Set up notification broadcasting capability for in-app notifications
   */
  setupNotificationBroadcasting() {
    try {
      // This allows us to broadcast to user-specific channels for in-app notifications
      // Each user gets their own channel: user:{user_id}:notifications
      console.log(
        "📡 Setting up notification broadcasting for in-app notifications"
      );

      // Note: Individual user channels are created dynamically when needed
      // The main channel subscription above handles the trigger events
      // and then we broadcast to user-specific channels in handleInAppNotification
    } catch (error) {
      console.error("❌ Failed to setup notification broadcasting:", error);
    }
  }

  /**
   * Handle new notification insertion
   */
  async handleNotificationInserted(payload) {
    try {
      const notification = payload.new;
      console.log("📨 New notification inserted:", notification.id);

      // Handle in-app notifications directly
      if (this.hasInAppChannel(notification)) {
        await this.handleInAppNotification(notification);
      }

      // Check if notification needs external delivery (non-in-app channels)
      if (this.needsExternalDelivery(notification)) {
        await this.callEdgeFunction(notification);
      }
    } catch (error) {
      console.error("❌ Error handling notification insertion:", error);
      // Add to retry queue
      this.addToRetryQueue(payload.new, "insert");
    }
  }

  /**
   * Handle notification updates (mainly for scheduled notifications)
   */
  async handleNotificationUpdated(payload) {
    try {
      const notification = payload.new;
      const oldNotification = payload.old;

      // Only process if notification became due for delivery
      if (this.shouldProcessUpdate(notification, oldNotification)) {
        console.log("📨 Processing updated notification:", notification.id);

        // Handle in-app notifications directly
        if (this.hasInAppChannel(notification)) {
          await this.handleInAppNotification(notification);
        }

        // Handle external notifications via edge function
        if (this.needsExternalDelivery(notification)) {
          await this.callEdgeFunction(notification);
        }
      }
    } catch (error) {
      console.error("❌ Error handling notification update:", error);
      // Add to retry queue
      this.addToRetryQueue(payload.new, "update");
    }
  }

  /**
   * Handle in-app notification delivery via Supabase Realtime
   */
  async handleInAppNotification(notification) {
    try {
      console.log(
        `📱 Processing in-app notification for user ${notification.recipient_id}`
      );

      // Update delivery status to processing
      await this.updateNotificationDeliveryStatus(
        notification.id,
        "in_app",
        "processing"
      );

      // Create realtime payload for the recipient
      const realtimePayload = {
        id: notification.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        data: notification.data || {},
        action_url: notification.action_url,
        image_url: notification.image_url,
        priority: notification.priority,
        context_type: notification.context_type,
        context_id: notification.context_id,
        category: notification.category,
        platform: notification.platform,
        created_at: notification.created_at,
        read_at: null,
        clicked_at: null,
      };

      // Check if this is a broadcast notification
      if (notification.audience_type === "broadcast") {
        await this.handleBroadcastNotification(realtimePayload);
      } else {
        // Send to specific user channel
        const userChannel = `user:${notification.recipient_id}:notifications`;

        // Broadcast to user's private channel
        await supabaseAdmin.channel(userChannel).send({
          type: "broadcast",
          event: "new_notification",
          payload: realtimePayload,
        });
      }

      // Update delivery status to delivered
      await this.updateNotificationDeliveryStatus(
        notification.id,
        "in_app",
        "delivered"
      );

      // Log successful delivery
      await this.logNotificationEvent(
        notification.id,
        "delivered",
        "in_app",
        "success"
      );

      console.log(
        `✅ In-app notification ${notification.id} delivered successfully`
      );

      return {
        success: true,
        channel: "in_app",
        recipient_id: notification.recipient_id,
        notification_id: notification.id,
      };
    } catch (error) {
      console.error(
        `❌ Failed to deliver in-app notification ${notification.id}:`,
        error
      );

      // Update delivery status to failed
      await this.updateNotificationDeliveryStatus(
        notification.id,
        "in_app",
        "failed",
        error.message
      );

      // Log failed delivery
      await this.logNotificationEvent(
        notification.id,
        "failed",
        "in_app",
        "failed",
        error.message
      );

      throw error;
    }
  }

  /**
   * Handle broadcast notifications for all users
   */
  async handleBroadcastNotification(realtimePayload) {
    try {
      console.log(
        `📢 Broadcasting notification to all users: ${realtimePayload.id}`
      );

      // Send to admin broadcast channel that all clients subscribe to
      const broadcastChannel = "admin:broadcast:notifications";

      await supabaseAdmin.channel(broadcastChannel).send({
        type: "broadcast",
        event: "admin_notification",
        payload: realtimePayload,
      });

      console.log(
        `✅ Broadcast notification ${realtimePayload.id} sent successfully`
      );
    } catch (error) {
      console.error(
        `❌ Failed to broadcast notification ${realtimePayload.id}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Update notification delivery status for a specific channel
   */
  async updateNotificationDeliveryStatus(
    notificationId,
    channel,
    status,
    errorMessage = null
  ) {
    try {
      // First get the current delivery status
      const { data: currentNotification, error: fetchError } =
        await supabaseAdmin
          .from("notifications")
          .select("delivery_status")
          .eq("id", notificationId)
          .single();

      if (fetchError) {
        console.error(
          `❌ Failed to fetch current notification ${notificationId}:`,
          fetchError
        );
        return;
      }

      // Update the delivery status for the specific channel
      const currentStatus = currentNotification.delivery_status || {};
      const updatedStatus = {
        ...currentStatus,
        [channel]: status,
      };

      const updateData = {
        delivery_status: updatedStatus,
        updated_at: new Date().toISOString(),
      };

      // Add delivered_at timestamp if status is delivered
      if (status === "delivered") {
        updateData.delivered_at = new Date().toISOString();
      }

      const { error } = await supabaseAdmin
        .from("notifications")
        .update(updateData)
        .eq("id", notificationId);

      if (error) {
        console.error(
          `❌ Failed to update delivery status for ${notificationId}:`,
          error
        );
      } else {
        console.log(
          `✅ Updated delivery status for ${notificationId} - ${channel}: ${status}`
        );
      }
    } catch (error) {
      console.error(
        `❌ Error updating delivery status for ${notificationId}:`,
        error
      );
    }
  }

  /**
   * Log notification delivery event
   */
  async logNotificationEvent(
    notificationId,
    eventType,
    channel,
    status,
    errorMessage = null
  ) {
    try {
      const { error } = await supabaseAdmin.from("notification_events").insert({
        notification_id: notificationId,
        event_type: eventType,
        channel: channel,
        status: status,
        error_message: errorMessage,
        occurred_at: new Date().toISOString(),
      });

      if (error) {
        console.error(`❌ Failed to log notification event:`, error);
      }
    } catch (error) {
      console.error(`❌ Error logging notification event:`, error);
    }
  }

  /**
   * Check if notification has in-app channel
   */
  hasInAppChannel(notification) {
    if (!notification.channels || !Array.isArray(notification.channels)) {
      return false;
    }
    return notification.channels.includes("in_app");
  }

  /**
   * Check if notification needs external delivery (non-in-app channels)
   */
  needsExternalDelivery(notification) {
    if (!notification.channels || !Array.isArray(notification.channels)) {
      return false;
    }

    // Check if there are any non-in-app channels
    const externalChannels = notification.channels.filter(
      (channel) => channel !== "in_app"
    );
    return externalChannels.length > 0;
  }

  /**
   * Check if notification update should be processed
   */
  shouldProcessUpdate(newNotification, oldNotification) {
    // Process if notification is now due (scheduled_for changed or passed)
    const wasScheduled =
      oldNotification.scheduled_for &&
      new Date(oldNotification.scheduled_for) > new Date();
    const isNowDue =
      !newNotification.scheduled_for ||
      new Date(newNotification.scheduled_for) <= new Date();

    // Process for both individual and broadcast notifications
    const needsProcessing =
      this.needsExternalDelivery(newNotification) ||
      this.hasInAppChannel(newNotification);

    return wasScheduled && isNowDue && needsProcessing;
  }

  /**
   * Call the edge function with the notification data
   */
  async callEdgeFunction(notification, attempt = 1) {
    try {
      console.log(
        `📤 Calling edge function for notification ${notification.id} (attempt ${attempt})`
      );

      const response = await fetch(this.edgeFunctionUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.serviceRoleKey}`,
          "x-notification-source": "server-side-service",
        },
        body: JSON.stringify({
          notificationId: notification.id,
          notificationData: notification,
          attempt: attempt,
          source: "realtime-listener",
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Edge function returned ${response.status}: ${response.statusText}`
        );
      }

      const result = await response.json();
      console.log("✅ Edge function called successfully:", result);

      // Remove from retry queue if it was there
      this.retryQueue.delete(notification.id);

      return result;
    } catch (error) {
      console.error(
        `❌ Edge function call failed (attempt ${attempt}):`,
        error
      );

      // Retry logic
      if (attempt < this.maxRetries) {
        console.log(`🔄 Retrying in ${this.retryDelay * attempt}ms...`);
        setTimeout(() => {
          this.callEdgeFunction(notification, attempt + 1);
        }, this.retryDelay * attempt);
      } else {
        console.error(
          `💀 Max retries reached for notification ${notification.id}`
        );
        // Log final failure (could also update notification status in DB)
        this.logFailedDelivery(notification, error);
      }

      throw error;
    }
  }

  /**
   * Add notification to retry queue
   */
  addToRetryQueue(notification, operation) {
    const retryItem = {
      notification,
      operation,
      attempts: 0,
      lastAttempt: Date.now(),
      nextRetry: Date.now() + this.retryDelay,
    };

    this.retryQueue.set(notification.id, retryItem);
    console.log(`📋 Added notification ${notification.id} to retry queue`);
  }

  /**
   * Process retry queue
   */
  async processRetryQueue() {
    if (this.retryQueue.size === 0) {
      return;
    }

    console.log(`🔄 Processing ${this.retryQueue.size} items in retry queue`);

    const now = Date.now();
    const retryPromises = [];

    for (const [notificationId, retryItem] of this.retryQueue.entries()) {
      if (retryItem.nextRetry <= now && retryItem.attempts < this.maxRetries) {
        retryItem.attempts++;
        retryItem.lastAttempt = now;
        retryItem.nextRetry = now + this.retryDelay * retryItem.attempts;

        retryPromises.push(
          this.callEdgeFunction(
            retryItem.notification,
            retryItem.attempts
          ).catch((error) => {
            console.error(
              `Retry failed for notification ${notificationId}:`,
              error
            );
          })
        );
      } else if (retryItem.attempts >= this.maxRetries) {
        // Remove from queue after max retries
        this.retryQueue.delete(notificationId);
        console.error(
          `💀 Removing notification ${notificationId} from retry queue - max retries exceeded`
        );
      }
    }

    if (retryPromises.length > 0) {
      await Promise.allSettled(retryPromises);
    }

    // Schedule next retry processing
    setTimeout(() => this.processRetryQueue(), 30000); // Check every 30 seconds
  }

  /**
   * Log failed delivery for monitoring
   */
  logFailedDelivery(notification, error) {
    const logEntry = {
      timestamp: new Date().toISOString(),
      notificationId: notification.id,
      recipientId: notification.recipient_id,
      type: notification.type,
      channels: notification.channels,
      error: error.message,
      stack: error.stack,
    };

    console.error(
      "💀 FINAL DELIVERY FAILURE:",
      JSON.stringify(logEntry, null, 2)
    );

    // TODO: Could also log to a separate failed_deliveries table or external monitoring service
  }

  /**
   * Get service health status
   */
  getHealthStatus() {
    return {
      initialized: this.isInitialized,
      realtimeConnected: this.realtimeChannel?.state === "joined",
      retryQueueSize: this.retryQueue.size,
      edgeFunctionUrl: this.edgeFunctionUrl ? "✅ Configured" : "❌ Missing",
      serviceRoleKey: this.serviceRoleKey ? "✅ Configured" : "❌ Missing",
      capabilities: {
        inAppNotifications: "✅ Enabled",
        broadcastNotifications: "✅ Enabled",
        externalNotifications:
          this.edgeFunctionUrl && this.serviceRoleKey
            ? "✅ Enabled"
            : "❌ Disabled",
        realtimeBroadcasting: "✅ Enabled",
      },
    };
  }

  /**
   * Create and send broadcast notification to all users
   * This is typically used by admins for system-wide announcements
   */
  async createBroadcastNotification({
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
    try {
      console.log("📢 Creating broadcast notification:", title);

      // Create the broadcast notification in database
      // For broadcast notifications we must not insert a null `recipient_id` if the DB enforces NOT NULL.
      // Omit recipient_id entirely and use `audience_type: 'broadcast'` to indicate this is for all users.
      const insertPayload = {
        type,
        category,
        title,
        message,
        data,
        channels,
        priority,
        platform: "unified",
        audience_type: "broadcast",
        action_url,
        image_url,
        created_by,
        delivery_status: { in_app: "pending" },
      };

      const { data: notification, error } = await supabaseAdmin
        .from("notifications")
        .insert(insertPayload)
        .select()
        .single();

      if (error) {
        throw new Error(
          `Failed to create broadcast notification: ${error.message}`
        );
      }

      console.log(`✅ Broadcast notification created: ${notification.id}`);

      // The handleNotificationInserted will be triggered automatically
      // and will handle the broadcast delivery

      return notification;
    } catch (error) {
      console.error("❌ Failed to create broadcast notification:", error);
      throw error;
    }
  }

  /**
   * Graceful shutdown
   */
  async shutdown() {
    console.log("🛑 Shutting down Notification Service...");

    if (this.realtimeChannel) {
      await supabaseAdmin.removeChannel(this.realtimeChannel);
      this.realtimeChannel = null;
    }

    this.isInitialized = false;
    console.log("✅ Notification Service shut down complete");
  }
}

// Create singleton instance
let notificationServiceInstance = null;

/**
 * Get or create notification service instance
 */
export const getNotificationService = () => {
  if (!notificationServiceInstance) {
    notificationServiceInstance = new NotificationService();
  }
  return notificationServiceInstance;
};

/**
 * Initialize notification service (call this in your app startup)
 */
export const initializeNotificationService = async () => {
  const service = getNotificationService();
  if (!service.isInitialized) {
    await service.initializeService();
  }
  return service;
};

export default NotificationService;
