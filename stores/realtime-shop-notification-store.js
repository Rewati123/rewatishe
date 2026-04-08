import { create } from "zustand"
import { subscribeWithSelector } from "zustand/middleware"
import { supabase } from "@/lib/supabase"
import { shopNotificationService } from "@/lib/services/shared/shop-notification-service"

/**
 * Realtime Shop Notification Store
 * Manages shop notification state with real-time updates for both customers and vendors
 */
export const useRealtimeShopNotificationStore = create(
  subscribeWithSelector((set, get) => ({
    // State for customers (notification preferences)
    customerPreferences: null,
    customerPreferencesLoaded: false,
    
    // State for vendors (shop notification analytics)
    shopNotificationLogs: [],
    shopAnalytics: null,
    
    // General state
    loading: false,
    error: null,
    isRealTimeConnected: false,
    lastSync: null,
    userId: null,
    shopId: null, // For vendors
    
    // Real-time subscriptions
    customerSubscription: null,
    vendorSubscription: null,

    // Actions
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),

    /**
     * Initialize for customer (notification preferences and shop updates)
     */
    initializeCustomer: async (userId) => {
      if (!userId) return

      const state = get()
      if (state.loading) return

      set({ loading: true, error: null, userId })

      try {
        // Load customer notification preferences
        await get().loadCustomerPreferences(userId)
        
        // Subscribe to notification updates for followed shops
        get().subscribeToCustomerNotifications(userId)
        
        set({ lastSync: new Date() })
      } catch (error) {
        set({ error: error.message })
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Initialize for vendor (shop notification analytics)
     */
    initializeVendor: async (userId, shopId) => {
      if (!userId || !shopId) return

      const state = get()
      if (state.loading) return

      set({ loading: true, error: null, userId, shopId })

      try {
        // Load shop notification analytics
        await get().loadShopAnalytics(shopId)
        
        // Load recent notification logs
        await get().loadShopNotificationLogs(shopId)
        
        // Subscribe to shop notification updates
        get().subscribeToVendorNotifications(shopId)
        
        set({ lastSync: new Date() })
      } catch (error) {
        set({ error: error.message })
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Load customer notification preferences
     */
    loadCustomerPreferences: async (userId) => {
      try {
        const result = await shopNotificationService.getNotificationPreferences(userId)
        
        if (result.success) {
          set({ 
            customerPreferences: result.data,
            customerPreferencesLoaded: true
          })
        } else {
          throw new Error(result.error)
        }
      } catch (error) {
        set({ error: error.message })
      }
    },

    /**
     * Update customer notification preferences
     */
    updateCustomerPreferences: async (userId, preferences) => {
      set({ loading: true, error: null })

      try {
        const result = await shopNotificationService.updateNotificationPreferences(userId, preferences)
        
        if (result.success) {
          set({ 
            customerPreferences: result.data,
            loading: false
          })
          return { success: true }
        } else {
          throw new Error(result.error)
        }
      } catch (error) {
        set({ error: error.message, loading: false })
        return { success: false, error: error.message }
      }
    },

    /**
     * Load shop notification analytics
     */
    loadShopAnalytics: async (shopId, options = {}) => {
      try {
        const result = await shopNotificationService.getShopNotificationAnalytics(shopId, options)
        
        if (result.success) {
          set({ shopAnalytics: result.data })
        } else {
          throw new Error(result.error)
        }
      } catch (error) {
        set({ error: error.message })
      }
    },

    /**
     * Load shop notification logs
     */
    loadShopNotificationLogs: async (shopId, options = {}) => {
      const state = get()
      
      try {
        const result = await shopNotificationService.getShopNotificationLogs(shopId, {
          limit: 50,
          offset: options.reset ? 0 : state.shopNotificationLogs.length,
          ...options
        })
        
        if (result.success) {
          const newLogs = options.reset 
            ? result.data 
            : [...state.shopNotificationLogs, ...result.data]
            
          set({ shopNotificationLogs: newLogs })
        } else {
          throw new Error(result.error)
        }
      } catch (error) {
        set({ error: error.message })
      }
    },

    /**
     * Send shop announcement
     */
    sendShopAnnouncement: async (shopId, message, userId) => {
      set({ loading: true, error: null })

      try {
        const result = await shopNotificationService.sendShopAnnouncement(shopId, message, userId)
        
        if (result.success) {
          // Refresh logs to show the new announcement
          await get().loadShopNotificationLogs(shopId, { reset: true })
          set({ loading: false })
          return { success: true, data: result.data }
        } else {
          throw new Error(result.error)
        }
      } catch (error) {
        set({ error: error.message, loading: false })
        return { success: false, error: error.message }
      }
    },

    /**
     * Trigger manual notification
     */
    triggerManualNotification: async (shopId, notificationType, data) => {
      set({ loading: true, error: null })

      try {
        const result = await shopNotificationService.triggerManualNotification(
          shopId, 
          notificationType, 
          data
        )
        
        if (result.success) {
          // Refresh logs and analytics
          await Promise.all([
            get().loadShopNotificationLogs(shopId, { reset: true }),
            get().loadShopAnalytics(shopId)
          ])
          
          set({ loading: false })
          return { success: true, data: result.data }
        } else {
          throw new Error(result.error)
        }
      } catch (error) {
        set({ error: error.message, loading: false })
        return { success: false, error: error.message }
      }
    },

    /**
     * Subscribe to customer notifications (for followed shops)
     */
    subscribeToCustomerNotifications: (userId) => {
      if (!userId) return

      try {
        // Unsubscribe from existing subscription
        get().unsubscribeFromCustomerNotifications()

        // Subscribe to notifications for this user
        const subscription = supabase
          .channel(`customer_shop_notifications_${userId}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'notifications',
              filter: `user_id=eq.${userId}`
            },
            (payload) => {
              get().handleCustomerNotificationUpdate(payload)
            }
          )
          .subscribe()

        set({ 
          customerSubscription: subscription, 
          isRealTimeConnected: true 
        })

      } catch (error) {
        set({ error: error.message })
      }
    },

    /**
     * Subscribe to vendor notifications (shop analytics updates)
     */
    subscribeToVendorNotifications: (shopId) => {
      if (!shopId) return

      try {
        // Unsubscribe from existing subscription
        get().unsubscribeFromVendorNotifications()

        const subscription = shopNotificationService.subscribeToShopNotifications(
          shopId,
          (payload) => {
            get().handleVendorNotificationUpdate(payload)
          }
        )

        set({ 
          vendorSubscription: subscription, 
          isRealTimeConnected: true 
        })

      } catch (error) {
        set({ error: error.message })
      }
    },

    /**
     * Handle real-time customer notification updates
     */
    handleCustomerNotificationUpdate: (payload) => {
      const { eventType, new: newRecord } = payload

      if (eventType === 'INSERT' && newRecord) {
        // Check if it's a shop-related notification
        const isShopNotification = [
          'shop_new_product',
          'shop_discount', 
          'shop_stock_alert',
          'shop_announcement'
        ].includes(newRecord.type)

        if (isShopNotification) {
          // Show toast or update UI for new shop notification
          get().showShopNotificationToast(newRecord)
        }
      }
    },

    /**
     * Handle real-time vendor notification updates
     */
    handleVendorNotificationUpdate: (payload) => {
      const { eventType, new: newRecord } = payload
      const state = get()

      if (eventType === 'INSERT' && newRecord) {
        // Add new log to the beginning of the list
        set({
          shopNotificationLogs: [newRecord, ...state.shopNotificationLogs],
          lastSync: new Date()
        })

        // Update analytics if needed
        if (state.shopId) {
          get().loadShopAnalytics(state.shopId)
        }
      }
    },

    /**
     * Show notification toast for customers
     */
    showShopNotificationToast: (notification) => {
      // This can be customized based on your toast system
      if (typeof window !== 'undefined' && window.showToast) {
        const content = notification.content || {}
        window.showToast({
          title: content.title || 'Shop Update',
          message: content.message || 'You have a new update from a shop you follow',
          type: 'info',
          action: content.action_url ? {
            text: content.action_text || 'View',
            url: content.action_url
          } : null,
          duration: 5000
        })
      }
    },

    /**
     * Unsubscribe from customer notifications
     */
    unsubscribeFromCustomerNotifications: () => {
      const state = get()
      if (state.customerSubscription) {
        supabase.removeChannel(state.customerSubscription)
        set({ customerSubscription: null })
      }
    },

    /**
     * Unsubscribe from vendor notifications
     */
    unsubscribeFromVendorNotifications: () => {
      const state = get()
      if (state.vendorSubscription) {
        shopNotificationService.unsubscribeFromShopNotifications()
        set({ vendorSubscription: null })
      }
    },

    /**
     * Unsubscribe from all real-time updates
     */
    unsubscribeFromAllRealTime: () => {
      get().unsubscribeFromCustomerNotifications()
      get().unsubscribeFromVendorNotifications()
      set({ isRealTimeConnected: false })
    },

    /**
     * Get customer preferences by category
     */
    getCustomerPreferencesByCategory: () => {
      const state = get()
      if (!state.customerPreferences) return {}

      return {
        content: {
          new_products: state.customerPreferences.new_products || false,
          discounts: state.customerPreferences.discounts || false,
          stock_updates: state.customerPreferences.stock_updates || false,
          shop_updates: state.customerPreferences.shop_updates || false
        },
        delivery: {
          push: state.customerPreferences.push || false,
          email: state.customerPreferences.email || false,
          sms: state.customerPreferences.sms || false
        }
      }
    },

    /**
     * Get shop analytics summary
     */
    getShopAnalyticsSummary: () => {
      const state = get()
      if (!state.shopAnalytics) return null

      return {
        totalNotifications: state.shopAnalytics.total_notifications || 0,
        totalRecipients: state.shopAnalytics.total_recipients || 0,
        avgRecipientsPerNotification: state.shopAnalytics.avg_recipients_per_notification || 0,
        engagementRate: state.shopAnalytics.engagement_rate || 0,
        topNotificationType: get().getTopNotificationType(),
        recentActivity: state.shopNotificationLogs.slice(0, 5)
      }
    },

    /**
     * Get top notification type by usage
     */
    getTopNotificationType: () => {
      const state = get()
      if (!state.shopAnalytics?.by_type) return null

      const types = Object.entries(state.shopAnalytics.by_type)
      if (types.length === 0) return null

      return types.reduce((top, [type, data]) => 
        data.count > (top.data?.count || 0) ? { type, data } : top,
        { type: null, data: { count: 0 } }
      )
    },

    /**
     * Refresh all data
     */
    refreshAll: async () => {
      const state = get()
      
      if (state.userId && state.shopId) {
        // Vendor refresh
        await Promise.all([
          get().loadShopAnalytics(state.shopId),
          get().loadShopNotificationLogs(state.shopId, { reset: true })
        ])
      } else if (state.userId) {
        // Customer refresh
        await get().loadCustomerPreferences(state.userId)
      }
      
      set({ lastSync: new Date() })
    },

    /**
     * Reset store
     */
    resetStore: () => {
      get().unsubscribeFromAllRealTime()
      set({
        customerPreferences: null,
        customerPreferencesLoaded: false,
        shopNotificationLogs: [],
        shopAnalytics: null,
        loading: false,
        error: null,
        isRealTimeConnected: false,
        lastSync: null,
        userId: null,
        shopId: null,
        customerSubscription: null,
        vendorSubscription: null
      })
    }
  }))
)

export default useRealtimeShopNotificationStore
