/**
 * =====================================================================================
 * CLIENT-SIDE IN-APP NOTIFICATION SERVICE - FIXED VERSION
 * =====================================================================================
 * Handles real-time in-app notifications on the client side
 * Subscribes to user-specific notification channels via Supabase Realtime
 * Author: Bhavesh Sharma
 * Date: 2025-09-30
 * Fixed: Race conditions and initialization issues
 * =====================================================================================
 */

import useAuthStore from "@/stores/authStore";
import authEventBus, { AUTH_EVENTS } from "@/lib/events/auth-event-bus";

class InAppNotificationService {
  constructor() {
    this.supabase = null;
    this.currentUser = null;
    this.notificationChannel = null;
    this.broadcastChannel = null;
    this.listeners = new Map();
    this.notifications = new Map();
    this.isInitialized = false;
    this.maxNotifications = 100;

    // Guard flags to prevent concurrent operations
    this.isSubscribing = false;
    this.isBroadcastSubscribing = false;
    this.initializationPromise = null;

    // Retry state
    this.retryCount = 0;
    this.broadcastRetryCount = 0;
    this.maxRetries = 5;
    this.broadcastMaxRetries = 5;
    this.retryTimeout = null;
    this.broadcastRetryTimeout = null;

    // Auth event listener cleanup
    this.authUnsubscribe = null;
  }

  /**
   * Initialize the service with Supabase client
   * Now waits for auth initialization to complete
   */
  async initialize(supabaseClient) {
    // Prevent multiple concurrent initializations
    if (this.initializationPromise) {
      console.log("⏳ Initialization already in progress, waiting...");
      return this.initializationPromise;
    }

    // Return immediately if already initialized
    if (this.isInitialized) {
      console.log("✅ InAppNotificationService already initialized");
      return true;
    }

    // Create initialization promise to handle concurrent calls
    this.initializationPromise = this._performInitialization(supabaseClient);

    try {
      const result = await this.initializationPromise;
      return result;
    } finally {
      this.initializationPromise = null;
    }
  }

  /**
   * Internal initialization logic
   */
  async _performInitialization(supabaseClient) {
    try {
      if (!supabaseClient) {
        console.error("❌ Cannot initialize: No Supabase client provided");
        return false;
      }

      this.supabase = supabaseClient;

      // Wait for auth to fully initialize first
      const authState = useAuthStore.getState();

      if (!authState.hasInitialized) {
        console.log("⏳ Waiting for auth initialization...");

        // Wait for auth initialization event with timeout
        await this._waitForAuthInitialization(10000); // 10 second timeout
      }

      // Get user after auth is ready
      const currentAuthState = useAuthStore.getState();
      this.currentUser = currentAuthState.user;

      if (!this.currentUser) {
        console.log("ℹ️ No authenticated user - running in guest mode");
        this.isInitialized = true;

        // Subscribe to auth events for future login
        this._subscribeToAuthEvents();

        return true;
      }

      // Validate user object
      if (!this.currentUser.id) {
        console.error("❌ User object missing 'id' property");
        return false;
      }

      console.log(
        "🔄 Initializing InAppNotificationService for user:",
        this.currentUser.id
      );

      // Load existing notifications (non-blocking, cached)
      this.loadExistingNotifications().catch((err) =>
        console.warn("⚠️ Failed to load existing notifications:", err)
      );

      // Subscribe to channels (non-blocking)
      this._startSubscriptions();

      // Subscribe to auth events
      this._subscribeToAuthEvents();

      this.isInitialized = true;
      console.log(
        "✅ InAppNotificationService initialized for user:",
        this.currentUser.id
      );

      return true;
    } catch (error) {
      console.error("❌ Failed to initialize InAppNotificationService:", error);

      // Partial initialization - service works in degraded mode
      this.isInitialized = true;
      console.warn("⚠️ InAppNotificationService running in degraded mode");

      return true;
    }
  }

  /**
   * Wait for auth initialization with timeout
   */
  _waitForAuthInitialization(timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        cleanup();
        console.warn("⚠️ Auth initialization timeout - proceeding anyway");
        resolve();
      }, timeoutMs);

      const handler = () => {
        cleanup();
        console.log("✅ Auth initialization complete");
        resolve();
      };

      const cleanup = () => {
        clearTimeout(timeout);
        authEventBus.off(AUTH_EVENTS.INITIALIZATION_COMPLETE, handler);
      };

      authEventBus.on(AUTH_EVENTS.INITIALIZATION_COMPLETE, handler);

      // Double-check if auth already initialized
      if (useAuthStore.getState().hasInitialized) {
        cleanup();
        resolve();
      }
    });
  }

  /**
   * Subscribe to auth events for dynamic user changes
   */
  _subscribeToAuthEvents() {
    // Clean up existing subscription
    if (this.authUnsubscribe) {
      this.authUnsubscribe();
    }

    const handleSignIn = async ({ user }) => {
      console.log("🔐 User signed in, reinitializing notification service");
      this.currentUser = user;

      // Clean up old connections
      await this._cleanupSubscriptions();

      // Load notifications and restart subscriptions
      await this.loadExistingNotifications();
      this._startSubscriptions();
    };

    const handleSignOut = async () => {
      console.log("🔐 User signed out, cleaning up notification service");
      await this._cleanupSubscriptions();
      this.currentUser = null;
      this.notifications.clear();
    };

    authEventBus.on(AUTH_EVENTS.SIGNED_IN, handleSignIn);
    authEventBus.on(AUTH_EVENTS.SIGNED_OUT, handleSignOut);

    // Return cleanup function
    this.authUnsubscribe = () => {
      authEventBus.off(AUTH_EVENTS.SIGNED_IN, handleSignIn);
      authEventBus.off(AUTH_EVENTS.SIGNED_OUT, handleSignOut);
    };
  }

  /**
   * Start subscription processes (non-blocking)
   */
  _startSubscriptions() {
    this.subscribeToNotifications().catch((err) =>
      console.warn("⚠️ Failed to establish notification subscription:", err)
    );

    this.subscribeToBroadcastChannel().catch((err) =>
      console.warn("⚠️ Failed to establish broadcast subscription:", err)
    );
  }

  /**
   * Subscribe to real-time notifications (with guard against concurrent calls)
   */
  async subscribeToNotifications() {
    // Guard against concurrent subscription attempts
    if (this.isSubscribing) {
      console.log("⏳ Notification subscription already in progress");
      return;
    }

    if (!this.currentUser) {
      console.warn("⚠️ Cannot subscribe: No user available");
      return;
    }

    this.isSubscribing = true;

    try {
      // Remove existing subscription
      if (this.notificationChannel) {
        await this.supabase.removeChannel(this.notificationChannel);
        this.notificationChannel = null;
      }

      const channelName = `user:${this.currentUser.id}:notifications`;

      this.notificationChannel = this.supabase
        .channel(channelName, {
          config: {
            presence: { key: this.currentUser.id },
          },
        })
        .on("broadcast", { event: "new_notification" }, (payload) => {
          this.handleNewNotification(payload.payload);
        })
        .subscribe((status) => {
          console.log(`📡 Notification channel status: ${status}`);

          if (status === "SUBSCRIBED") {
            console.log("✅ Subscribed to user notifications");
            this.retryCount = 0;
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            if (this.retryCount < this.maxRetries) {
              this.retryCount++;
              const delay = Math.min(
                1000 * Math.pow(2, this.retryCount),
                30000
              );
              console.warn(
                `⚠️ Subscription failed (${this.retryCount}/${this.maxRetries}), retrying in ${delay}ms`
              );

              this.retryTimeout = setTimeout(() => {
                this.isSubscribing = false; // Reset guard before retry
                this.subscribeToNotifications();
              }, delay);
            } else {
              console.warn("⚠️ Subscription failed after max retries");
              this.retryCount = 0;
            }
          }
        });
    } catch (error) {
      console.error("❌ Failed to subscribe to notifications:", error);
    } finally {
      // Always reset guard after attempt
      if (!this.retryTimeout) {
        this.isSubscribing = false;
      }
    }
  }

  /**
   * Subscribe to broadcast channel (with guard)
   */
  async subscribeToBroadcastChannel() {
    if (this.isBroadcastSubscribing) {
      console.log("⏳ Broadcast subscription already in progress");
      return;
    }

    if (!this.currentUser) {
      console.warn("⚠️ Cannot subscribe to broadcast: No user available");
      return;
    }

    this.isBroadcastSubscribing = true;

    try {
      if (this.broadcastChannel) {
        await this.supabase.removeChannel(this.broadcastChannel);
        this.broadcastChannel = null;
      }

      const broadcastChannelName = "admin:broadcast:notifications";

      this.broadcastChannel = this.supabase
        .channel(broadcastChannelName, {
          config: {
            broadcast: { self: false },
          },
        })
        .on("broadcast", { event: "admin_notification" }, (payload) => {
          this.handleBroadcastNotification(payload.payload);
        })
        .subscribe((status) => {
          console.log(`📡 Broadcast channel status: ${status}`);

          if (status === "SUBSCRIBED") {
            console.log("✅ Subscribed to broadcast notifications");
            this.broadcastRetryCount = 0;
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            if (this.broadcastRetryCount < this.broadcastMaxRetries) {
              this.broadcastRetryCount++;
              const delay = Math.min(
                1000 * Math.pow(2, this.broadcastRetryCount),
                30000
              );
              console.warn(
                `⚠️ Broadcast subscription failed (${this.broadcastRetryCount}/${this.broadcastMaxRetries}), retrying in ${delay}ms`
              );

              this.broadcastRetryTimeout = setTimeout(() => {
                this.isBroadcastSubscribing = false;
                this.subscribeToBroadcastChannel();
              }, delay);
            } else {
              console.warn(
                "⚠️ Broadcast subscription failed after max retries"
              );
              this.broadcastRetryCount = 0;
            }
          }
        });
    } catch (error) {
      console.error("❌ Failed to subscribe to broadcast:", error);
    } finally {
      if (!this.broadcastRetryTimeout) {
        this.isBroadcastSubscribing = false;
      }
    }
  }

  /**
   * Clean up subscriptions helper
   */
  async _cleanupSubscriptions() {
    // Clear retry timers
    if (this.retryTimeout) {
      clearTimeout(this.retryTimeout);
      this.retryTimeout = null;
    }
    if (this.broadcastRetryTimeout) {
      clearTimeout(this.broadcastRetryTimeout);
      this.broadcastRetryTimeout = null;
    }

    // Remove channels
    if (this.notificationChannel) {
      try {
        await this.supabase.removeChannel(this.notificationChannel);
      } catch (err) {
        console.warn("⚠️ Error removing notification channel:", err);
      }
      this.notificationChannel = null;
    }

    if (this.broadcastChannel) {
      try {
        await this.supabase.removeChannel(this.broadcastChannel);
      } catch (err) {
        console.warn("⚠️ Error removing broadcast channel:", err);
      }
      this.broadcastChannel = null;
    }

    // Reset guards
    this.isSubscribing = false;
    this.isBroadcastSubscribing = false;
    this.retryCount = 0;
    this.broadcastRetryCount = 0;
  }

  /**
   * Handle broadcast notifications from admin
   */
  handleBroadcastNotification(notification) {
    try {
      const broadcastNotification = {
        ...notification,
        is_broadcast: true,
        recipient_id: this.currentUser.id,
      };

      this.notifications.set(broadcastNotification.id, broadcastNotification);
      this.trimNotifications();
      this.emit("new_notification", broadcastNotification);
      this.showBrowserNotification(broadcastNotification);
    } catch (error) {
      console.error("❌ Error handling broadcast notification:", error);
    }
  }

  /**
   * Load existing notifications from the database
   */
  async loadExistingNotifications() {
    if (!this.currentUser) return;

    try {
      const { data: notifications, error } = await this.supabase
        .from("notifications")
        .select(
          `
          id, type, title, message, data, action_url, image_url,
          priority, context_type, context_id, category, platform,
          created_at, read_at, clicked_at, dismissed_at
        `
        )
        .eq("recipient_id", this.currentUser.id)
        .contains("channels", ["in_app"])
        .is("dismissed_at", null)
        .order("created_at", { ascending: false })
        .limit(this.maxNotifications);

      if (error) {
        console.error("❌ Failed to load existing notifications:", error);
        return;
      }

      notifications?.forEach((notification) => {
        this.notifications.set(notification.id, notification);
      });

      console.log(
        `📱 Loaded ${notifications?.length || 0} existing notifications`
      );
      this.emit("notifications_loaded", notifications || []);
    } catch (error) {
      console.error("❌ Error loading existing notifications:", error);
    }
  }

  /**
   * Handle new real-time notification
   */
  handleNewNotification(notification) {
    try {
      console.log("📨 New in-app notification received:", notification.id);

      this.notifications.set(notification.id, notification);
      this.trimNotifications();
      this.emit("new_notification", notification);
      this.showBrowserNotification(notification);
    } catch (error) {
      console.error("❌ Error handling new notification:", error);
    }
  }

  /**
   * Trim notifications to maintain memory limit
   */
  trimNotifications() {
    if (this.notifications.size > this.maxNotifications) {
      const notificationArray = Array.from(this.notifications.entries());
      notificationArray.sort(
        (a, b) => new Date(b[1].created_at) - new Date(a[1].created_at)
      );

      this.notifications.clear();
      notificationArray
        .slice(0, this.maxNotifications)
        .forEach(([id, notification]) => {
          this.notifications.set(id, notification);
        });
    }
  }

  /**
   * Show browser notification if permissions allow
   */
  async showBrowserNotification(notification) {
    try {
      if ("Notification" in window) {
        let permission = Notification.permission;

        if (permission === "default") {
          permission = await Notification.requestPermission();
        }

        if (permission === "granted") {
          const browserNotification = new Notification(notification.title, {
            body: notification.message,
            icon: notification.image_url || "/favicon.ico",
            tag: notification.id,
            data: {
              notificationId: notification.id,
              actionUrl: notification.action_url,
            },
          });

          browserNotification.onclick = () => {
            this.markAsClicked(notification.id);
            if (notification.action_url) {
              window.focus();
              window.location.href = notification.action_url;
            }
            browserNotification.close();
          };

          setTimeout(() => browserNotification.close(), 5000);
        }
      }
    } catch (error) {
      console.error("❌ Error showing browser notification:", error);
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId) {
    try {
      const { error } = await this.supabase
        .from("notifications")
        .update({
          read_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", notificationId)
        .eq("recipient_id", this.currentUser.id);

      if (error) {
        console.error(
          `❌ Failed to mark notification ${notificationId} as read:`,
          error
        );
        return false;
      }

      const notification = this.notifications.get(notificationId);
      if (notification) {
        notification.read_at = new Date().toISOString();
        this.notifications.set(notificationId, notification);
      }

      this.emit("notification_read", notificationId);
      return true;
    } catch (error) {
      console.error(
        `❌ Error marking notification ${notificationId} as read:`,
        error
      );
      return false;
    }
  }

  /**
   * Mark notification as clicked
   */
  async markAsClicked(notificationId) {
    try {
      const { error } = await this.supabase
        .from("notifications")
        .update({
          clicked_at: new Date().toISOString(),
          read_at: new Date().toISOString(),
          action_taken: "clicked",
          updated_at: new Date().toISOString(),
        })
        .eq("id", notificationId)
        .eq("recipient_id", this.currentUser.id);

      if (error) {
        console.error(
          `❌ Failed to mark notification ${notificationId} as clicked:`,
          error
        );
        return false;
      }

      const notification = this.notifications.get(notificationId);
      if (notification) {
        notification.clicked_at = new Date().toISOString();
        notification.read_at = new Date().toISOString();
        notification.action_taken = "clicked";
        this.notifications.set(notificationId, notification);
      }

      this.emit("notification_clicked", notificationId);
      return true;
    } catch (error) {
      console.error(
        `❌ Error marking notification ${notificationId} as clicked:`,
        error
      );
      return false;
    }
  }

  /**
   * Dismiss notification
   */
  async dismissNotification(notificationId) {
    try {
      const { error } = await this.supabase
        .from("notifications")
        .update({
          dismissed_at: new Date().toISOString(),
          action_taken: "dismissed",
          updated_at: new Date().toISOString(),
        })
        .eq("id", notificationId)
        .eq("recipient_id", this.currentUser.id);

      if (error) {
        console.error(
          `❌ Failed to dismiss notification ${notificationId}:`,
          error
        );
        return false;
      }

      this.notifications.delete(notificationId);
      this.emit("notification_dismissed", notificationId);
      return true;
    } catch (error) {
      console.error(
        `❌ Error dismissing notification ${notificationId}:`,
        error
      );
      return false;
    }
  }

  /**
   * Get all notifications from local store
   */
  getAllNotifications() {
    return Array.from(this.notifications.values()).sort(
      (a, b) => new Date(b.created_at) - new Date(a.created_at)
    );
  }

  /**
   * Get unread notifications
   */
  getUnreadNotifications() {
    return this.getAllNotifications().filter((n) => !n.read_at);
  }

  /**
   * Get unread count
   */
  getUnreadCount() {
    return this.getUnreadNotifications().length;
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead() {
    try {
      const unreadIds = this.getUnreadNotifications().map((n) => n.id);

      if (unreadIds.length === 0) return true;

      const { error } = await this.supabase
        .from("notifications")
        .update({
          read_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .in("id", unreadIds)
        .eq("recipient_id", this.currentUser.id);

      if (error) {
        console.error("❌ Failed to mark all notifications as read:", error);
        return false;
      }

      const now = new Date().toISOString();
      unreadIds.forEach((id) => {
        const notification = this.notifications.get(id);
        if (notification) {
          notification.read_at = now;
          this.notifications.set(id, notification);
        }
      });

      this.emit("all_notifications_read");
      return true;
    } catch (error) {
      console.error("❌ Error marking all notifications as read:", error);
      return false;
    }
  }

  /**
   * Add event listener
   */
  addEventListener(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(callback);
  }

  /**
   * Remove event listener
   */
  removeEventListener(event, callback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(callback);
    }
  }

  /**
   * Emit event to listeners
   */
  emit(event, data) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).forEach((callback) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`❌ Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  /**
   * Check service health
   */
  checkHealth() {
    return {
      initialized: this.isInitialized,
      hasUser: !!this.currentUser?.id,
      notificationChannelState:
        this.notificationChannel?.state || "not_connected",
      broadcastChannelState: this.broadcastChannel?.state || "not_connected",
      notificationCount: this.notifications.size,
      unreadCount: this.getUnreadCount(),
      isSubscribing: this.isSubscribing,
      isBroadcastSubscribing: this.isBroadcastSubscribing,
    };
  }

  /**
   * Reconnect if connections are lost
   */
  async reconnect() {
    if (!this.currentUser) {
      console.warn("⚠️ Cannot reconnect: No user available");
      return false;
    }

    console.log("🔄 Attempting to reconnect...");

    try {
      this.retryCount = 0;
      this.broadcastRetryCount = 0;

      await this._cleanupSubscriptions();
      this._startSubscriptions();

      console.log("✅ Reconnection attempt completed");
      return true;
    } catch (error) {
      console.error("❌ Failed to reconnect:", error);
      return false;
    }
  }

  /**
   * Cleanup and disconnect
   */
  async disconnect() {
    try {
      console.log("🔄 Disconnecting InAppNotificationService...");

      // Unsubscribe from auth events
      if (this.authUnsubscribe) {
        this.authUnsubscribe();
        this.authUnsubscribe = null;
      }

      // Clean up subscriptions
      await this._cleanupSubscriptions();

      // Clear state
      this.listeners.clear();
      this.notifications.clear();
      this.currentUser = null;
      this.isInitialized = false;

      console.log("✅ InAppNotificationService disconnected");
    } catch (error) {
      console.error("❌ Error disconnecting:", error);
    }
  }

  /**
   * Get service status
   */
  getStatus() {
    return {
      initialized: this.isInitialized,
      connected: this.notificationChannel?.state === "joined",
      broadcastConnected: this.broadcastChannel?.state === "joined",
      user: this.currentUser?.id,
      notificationCount: this.notifications.size,
      unreadCount: this.getUnreadCount(),
    };
  }
}

// Singleton instance
let inAppNotificationService = null;

/**
 * Get or create the notification service instance
 */
export const getInAppNotificationService = () => {
  if (!inAppNotificationService) {
    inAppNotificationService = new InAppNotificationService();
  }
  return inAppNotificationService;
};

export default InAppNotificationService;
