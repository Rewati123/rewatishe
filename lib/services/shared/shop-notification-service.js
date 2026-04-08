import { supabase } from "@/lib/supabase"
import { logger } from "@/lib/log/logger.js"

/**
 * Shop Notification Service
 * Handles all shop notification operations including preferences and manual announcements
 */
class ShopNotificationService {
  constructor() {
    this.realtimeSubscription = null
  }

  /**
   * Send manual shop announcement to followers
   * @param {string} shopId - Shop ID
   * @param {string} message - Announcement message
   * @param {string} userId - Shop owner user ID
   * @returns {Promise<Object>} Result with success/error status
   */
  async sendShopAnnouncement(shopId, message, userId) {
    try {
      if (!shopId || !message || !userId) {
        throw new Error("Shop ID, message, and user ID are required")
      }

      // Verify user owns the shop
      const { data: shop, error: shopError } = await supabase
        .from('shops')
        .select('id, user_id, shop_name')
        .eq('id', shopId)
        .eq('user_id', userId)
        .single()

      if (shopError || !shop) {
        throw new Error("Shop not found or user not authorized")
      }

      // Call the database function to send announcement
      const { data: result, error } = await supabase
        .rpc('send_shop_announcement', {
          p_shop_id: shopId,
          p_message: message
        })

      if (error) throw error

      logger?.info(
        { shopId, userId, messageLength: message.length },
        "Shop announcement sent successfully"
      )

      return {
        success: true,
        data: result
      }
    } catch (error) {
      logger?.error(
        { error: error.message, shopId, userId },
        "Failed to send shop announcement"
      )
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * Update user notification preferences
   * @param {string} userId - User ID
   * @param {Object} preferences - Notification preferences
   * @returns {Promise<Object>} Result with success/error status
   */
  async updateNotificationPreferences(userId, preferences) {
    try {
      if (!userId || !preferences) {
        throw new Error("User ID and preferences are required")
      }

      // Validate preferences structure
      const validPrefs = this.validatePreferences(preferences)

      const { data: result, error } = await supabase
        .rpc('update_notification_preferences', {
          p_user_id: userId,
          p_preferences: validPrefs
        })

      if (error) throw error

      if (!result) {
        throw new Error("Failed to update preferences")
      }

      logger?.info(
        { userId, preferences: validPrefs },
        "Notification preferences updated successfully"
      )

      return {
        success: true,
        data: validPrefs
      }
    } catch (error) {
      logger?.error(
        { error: error.message, userId },
        "Failed to update notification preferences"
      )
      return {
        success: false,
        error: error.message
      }
    }
  }

  /**
   * Get user notification preferences
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Result with preferences data
   */
  async getNotificationPreferences(userId) {
    try {
      if (!userId) {
        throw new Error("User ID is required")
      }

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('notification_preferences')
        .eq('id', userId)
        .single()

      if (error) throw error

      const preferences = profile?.notification_preferences || this.getDefaultPreferences()

      return {
        success: true,
        data: preferences
      }
    } catch (error) {
      logger?.error(
        { error: error.message, userId },
        "Failed to get notification preferences"
      )
      return {
        success: false,
        error: error.message,
        data: this.getDefaultPreferences()
      }
    }
  }

  /**
   * Get notification logs for a shop (analytics)
   * @param {string} shopId - Shop ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Result with logs data
   */
  async getShopNotificationLogs(shopId, options = {}) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required")
      }

      const {
        limit = 50,
        offset = 0,
        startDate,
        endDate,
        notificationType
      } = options

      let query = supabase
        .from('notification_logs')
        .select('*')
        .eq('shop_id', shopId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      if (startDate) {
        query = query.gte('created_at', startDate)
      }

      if (endDate) {
        query = query.lte('created_at', endDate)
      }

      if (notificationType) {
        query = query.eq('notification_type', notificationType)
      }

      const { data: logs, error } = await query

      if (error) throw error

      return {
        success: true,
        data: logs || []
      }
    } catch (error) {
      logger?.error(
        { error: error.message, shopId },
        "Failed to get notification logs"
      )
      return {
        success: false,
        error: error.message,
        data: []
      }
    }
  }

  /**
   * Get notification analytics for a shop
   * @param {string} shopId - Shop ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Result with analytics data
   */
  async getShopNotificationAnalytics(shopId, options = {}) {
    try {
      if (!shopId) {
        throw new Error("Shop ID is required")
      }

      const {
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        endDate = new Date().toISOString()
      } = options

      // Get notification logs with analytics
      const { data: logs, error } = await supabase
        .from('notification_logs')
        .select('*')
        .eq('shop_id', shopId)
        .gte('created_at', startDate)
        .lte('created_at', endDate)

      if (error) throw error

      // Calculate analytics
      const analytics = this.calculateAnalytics(logs || [])

      return {
        success: true,
        data: analytics
      }
    } catch (error) {
      logger?.error(
        { error: error.message, shopId },
        "Failed to get notification analytics"
      )
      return {
        success: false,
        error: error.message,
        data: this.getEmptyAnalytics()
      }
    }
  }

  /**
   * Subscribe to shop notification updates (for shop owners)
   * @param {string} shopId - Shop ID
   * @param {Function} callback - Callback function for updates
   * @returns {Object} Subscription object
   */
  subscribeToShopNotifications(shopId, callback) {
    try {
      if (!shopId || !callback) {
        throw new Error("Shop ID and callback are required")
      }

      // Unsubscribe from existing subscription
      this.unsubscribeFromShopNotifications()

      this.realtimeSubscription = supabase
        .channel(`shop_notifications_${shopId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notification_logs',
            filter: `shop_id=eq.${shopId}`
          },
          (payload) => {
            console.log('Shop notification log update:', payload)
            callback(payload)
          }
        )
        .subscribe()

      return this.realtimeSubscription
    } catch (error) {
      logger?.error(
        { error: error.message, shopId },
        "Failed to subscribe to shop notifications"
      )
      throw error
    }
  }

  /**
   * Unsubscribe from shop notification updates
   */
  unsubscribeFromShopNotifications() {
    if (this.realtimeSubscription) {
      supabase.removeChannel(this.realtimeSubscription)
      this.realtimeSubscription = null
    }
  }

  /**
   * Validate notification preferences
   * @private
   */
  validatePreferences(preferences) {
    const defaultPrefs = this.getDefaultPreferences()
    
    return {
      new_products: Boolean(preferences.new_products ?? defaultPrefs.new_products),
      discounts: Boolean(preferences.discounts ?? defaultPrefs.discounts),
      stock_updates: Boolean(preferences.stock_updates ?? defaultPrefs.stock_updates),
      shop_updates: Boolean(preferences.shop_updates ?? defaultPrefs.shop_updates),
      push: Boolean(preferences.push ?? defaultPrefs.push),
      email: Boolean(preferences.email ?? defaultPrefs.email),
      sms: Boolean(preferences.sms ?? defaultPrefs.sms)
    }
  }

  /**
   * Get default notification preferences
   * @private
   */
  getDefaultPreferences() {
    return {
      new_products: true,
      discounts: true,
      stock_updates: true,
      shop_updates: true,
      push: true,
      email: false,
      sms: false
    }
  }

  /**
   * Calculate analytics from notification logs
   * @private
   */
  calculateAnalytics(logs) {
    const totalNotifications = logs.length
    const totalRecipients = logs.reduce((sum, log) => sum + (log.recipients_count || 0), 0)
    const totalFollowers = logs.reduce((sum, log) => sum + (log.total_followers || 0), 0)
    
    const byType = {}
    const byDate = {}
    
    logs.forEach(log => {
      // Count by type
      if (!byType[log.notification_type]) {
        byType[log.notification_type] = {
          count: 0,
          recipients: 0,
          eligible_followers: 0
        }
      }
      byType[log.notification_type].count++
      byType[log.notification_type].recipients += log.recipients_count || 0
      byType[log.notification_type].eligible_followers += log.eligible_followers || 0

      // Count by date
      const date = new Date(log.created_at).toDateString()
      if (!byDate[date]) {
        byDate[date] = {
          count: 0,
          recipients: 0
        }
      }
      byDate[date].count++
      byDate[date].recipients += log.recipients_count || 0
    })

    return {
      total_notifications: totalNotifications,
      total_recipients: totalRecipients,
      avg_recipients_per_notification: totalNotifications > 0 ? Math.round(totalRecipients / totalNotifications) : 0,
      by_type: byType,
      by_date: byDate,
      engagement_rate: totalFollowers > 0 ? Math.round((totalRecipients / totalFollowers) * 100) : 0
    }
  }

  /**
   * Get empty analytics structure
   * @private
   */
  getEmptyAnalytics() {
    return {
      total_notifications: 0,
      total_recipients: 0,
      avg_recipients_per_notification: 0,
      by_type: {},
      by_date: {},
      engagement_rate: 0
    }
  }

  /**
   * Manually trigger notification for specific event
   * @param {string} shopId - Shop ID
   * @param {string} notificationType - Type of notification
   * @param {Object} data - Notification data
   * @returns {Promise<Object>} Result with success/error status
   */
  async triggerManualNotification(shopId, notificationType, data) {
    try {
      if (!shopId || !notificationType) {
        throw new Error("Shop ID and notification type are required")
      }

      // Get shop information
      const { data: shop, error: shopError } = await supabase
        .from('shops')
        .select('id, user_id, shop_name')
        .eq('id', shopId)
        .single()

      if (shopError || !shop) {
        throw new Error("Shop not found")
      }

      // Call the edge function directly
      const { data: result, error } = await supabase.functions.invoke('shop-notifications', {
        body: {
          shopId: shop.id,
          shopOwnerId: shop.user_id,
          shopName: shop.shop_name,
          notificationType,
          ...data
        }
      })

      if (error) throw error

      logger?.info(
        { shopId, notificationType, data },
        "Manual notification triggered successfully"
      )

      return {
        success: true,
        data: result
      }
    } catch (error) {
      logger?.error(
        { error: error.message, shopId, notificationType },
        "Failed to trigger manual notification"
      )
      return {
        success: false,
        error: error.message
      }
    }
  }
}

// Export singleton instance
export const shopNotificationService = new ShopNotificationService()
export default shopNotificationService
