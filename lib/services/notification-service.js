import { supabase } from "@/lib/supabase"

/**
 * Notification Service
 * Handles all notification-related operations with Supabase
 */
class NotificationService {
  constructor() {
    this.realtimeSubscription = null
  }

  /**
   * Get user notifications with pagination
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Notifications data
   */
  async getUserNotifications(options = {}) {
    try {
      const { limit = 20, offset = 0, unreadOnly = false, userId } = options

      if (!userId) {
        throw new Error("User ID is required")
      }

      // Check if user is authenticated
      const { data: { session }, error: authError } = await supabase.auth.getSession()
      if (authError || !session?.user) {
        throw new Error("User not authenticated")
      }

      // Since get_user_notifications RPC doesn't exist, use direct table query
      let query = supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (unreadOnly) {
        query = query.eq('read', false);
      }

      const { data, error } = await query;

      if (error) throw error

      return {
        notifications: data || [],
        hasMore: data?.length === limit,
      }
    } catch (error) {
      console.error("Error fetching notifications:", JSON.stringify(error, null, 2))
      console.error("Error details:", { message: error.message, code: error.code, details: error.details })
      throw new Error(`Failed to fetch notifications: ${error.message || error.toString()}`)
    }
  }

  /**
   * Get unread notification count
   * @param {string} userId - User ID
   * @returns {Promise<number>} Unread count
   */
  async getUnreadCount(userId) {
    try {
      if (!userId) return 0

      // Check if user is authenticated
      const { data: { session }, error: authError } = await supabase.auth.getSession()
      if (authError || !session?.user) {
        console.warn("User not authenticated for unread count check")
        return 0
      }

      const { data, error } = await supabase.rpc("get_unread_notification_count")

      if (error) throw error
      return data || 0
    } catch (error) {
      console.error("Error fetching unread count:", JSON.stringify(error, null, 2))
      console.error("Error details:", { message: error.message, code: error.code, details: error.details })
      return 0
    }
  }

  /**
   * Mark notification as read
   * @param {string} notificationId - Notification ID
   * @param {string} userId - User ID
   * @returns {Promise<boolean>} Success status
   */
  async markAsRead(notificationId, userId) {
    try {
      if (!notificationId || !userId) {
        throw new Error("Notification ID and User ID are required")
      }

      const { data, error } = await supabase.rpc("mark_notification_read", notificationId)

      if (error) throw error
      return data || false
    } catch (error) {
      console.error("Error marking notification as read:", error)
      throw new Error(`Failed to mark notification as read: ${error.message}`)
    }
  }

  /**
   * Mark all notifications as read
   * @param {string} userId - User ID
   * @returns {Promise<number>} Number of updated notifications
   */
  async markAllAsRead(userId) {
    try {
      if (!userId) {
        throw new Error("User ID is required")
      }

      const { data, error } = await supabase.rpc("mark_all_notifications_read")

      if (error) throw error
      return data || 0
    } catch (error) {
      console.error("Error marking all notifications as read:", error)
      throw new Error(`Failed to mark all notifications as read: ${error.message}`)
    }
  }

  /**
   * Delete notification
   * @param {string} notificationId - Notification ID
   * @returns {Promise<boolean>} Success status
   */
  async deleteNotification(notificationId) {
    try {
      if (!notificationId) {
        throw new Error("Notification ID is required")
      }

      const { error } = await supabase.from("notifications").delete().eq("id", notificationId)

      if (error) throw error
      return true
    } catch (error) {
      console.error("Error deleting notification:", error)
      throw new Error(`Failed to delete notification: ${error.message}`)
    }
  }

  /**
   * Create notification (used by system)
   * @param {Object} notification - Notification data
   * @returns {Promise<string>} Notification ID
   */
  async createNotification(notification) {
    try {
      const { userId, type, content } = notification

      if (!userId || !type) {
        throw new Error("User ID and type are required")
      }

      const { data, error } = await supabase.rpc("create_notification", {
        p_user_id: userId,
        p_actor_id: null, // Will be set by the calling code
        p_type: type,
        p_title: content?.title || type,
        p_message: content?.message || '',
        p_data: content || {},
      })

      if (error) throw error
      return data
    } catch (error) {
      console.error("Error creating notification:", error)
      throw new Error(`Failed to create notification: ${error.message}`)
    }
  }

  /**
   * Subscribe to real-time notification changes
   * @param {string} userId - User ID
   * @param {Function} callback - Callback function for changes
   * @returns {Object} Subscription object
   */
  subscribeToNotifications(userId, callback) {
    try {
      if (!userId || !callback) {
        throw new Error("User ID and callback are required")
      }

      // Unsubscribe from existing subscription
      this.unsubscribeFromNotifications()

      this.realtimeSubscription = supabase
        .channel("notifications")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            console.log("Notification change:", payload)
            callback(payload)
          },
        )
        .subscribe()

      return this.realtimeSubscription
    } catch (error) {
      console.error("Error subscribing to notifications:", error)
      throw new Error(`Failed to subscribe to notifications: ${error.message}`)
    }
  }

  /**
   * Unsubscribe from real-time notifications
   */
  unsubscribeFromNotifications() {
    if (this.realtimeSubscription) {
      supabase.removeChannel(this.realtimeSubscription)
      this.realtimeSubscription = null
    }
  }

  /**
   * Get notification statistics
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Notification statistics
   */
  async getNotificationStats(userId) {
    try {
      if (!userId) {
        throw new Error("User ID is required")
      }

      const { data, error } = await supabase.from("notifications").select("type, read").eq("user_id", userId)

      if (error) throw error

      const stats = {
        total: data.length,
        unread: data.filter((n) => !n.read).length,
        byType: {},
      }

      // Count by type
      data.forEach((notification) => {
        if (!stats.byType[notification.type]) {
          stats.byType[notification.type] = { total: 0, unread: 0 }
        }
        stats.byType[notification.type].total++
        if (!notification.read) {
          stats.byType[notification.type].unread++
        }
      })

      return stats
    } catch (error) {
      console.error("Error fetching notification stats:", error)
      throw new Error(`Failed to fetch notification stats: ${error.message}`)
    }
  }

  /**
   * Search notifications
   * @param {Object} options - Search options
   * @returns {Promise<Array>} Search results
   */
  async searchNotifications(options = {}) {
    try {
      const { userId, query, type, limit = 20 } = options

      if (!userId) {
        throw new Error("User ID is required")
      }

      let queryBuilder = supabase
        .from("notification_details")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(limit)

      if (type) {
        queryBuilder = queryBuilder.eq("type", type)
      }

      if (query) {
        queryBuilder = queryBuilder.or(`sender_name.ilike.%${query}%,post_preview.ilike.%${query}%`)
      }

      const { data, error } = await queryBuilder

      if (error) throw error
      return data || []
    } catch (error) {
      console.error("Error searching notifications:", error)
      throw new Error(`Failed to search notifications: ${error.message}`)
    }
  }

  /**
   * Cleanup old notifications
   * @returns {Promise<number>} Number of deleted notifications
   */
  async cleanupOldNotifications() {
    try {
      const { data, error } = await supabase.rpc("cleanup_old_notifications")

      if (error) throw error
      return data || 0
    } catch (error) {
      console.error("Error cleaning up notifications:", error)
      throw new Error(`Failed to cleanup notifications: ${error.message}`)
    }
  }
}

// Export singleton instance
export const notificationService = new NotificationService()
export default notificationService
