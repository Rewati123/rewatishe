import { create } from "zustand"
import { create } from "zustand"
import { subscribeWithSelector } from "zustand/middleware"
import { notificationService } from "@/lib/services/notification-service"

/**
 * Notification Store
 * Manages notification state with Zustand and real-time updates
 */
export const useNotificationStore = create(
  subscribeWithSelector((set, get) => ({
    // State
    notifications: [],
    unreadCount: 0,
    loading: false,
    error: null,
    hasMore: true,
    currentPage: 0,
    searchQuery: "",
    selectedType: "all",
    isRealTimeConnected: false,
    lastFetch: null,

    // Actions
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),

    /**
     * Initialize notifications for user
     */
    initializeNotifications: async (userId) => {
      if (!userId) return

      const state = get()
      if (state.loading) return

      set({ loading: true, error: null })

      try {
        // Fetch initial notifications
        await get().fetchNotifications(userId, true)

        // Fetch unread count
        await get().fetchUnreadCount(userId)

        // Subscribe to real-time updates
        get().subscribeToRealTime(userId)

        set({ lastFetch: new Date() })
      } catch (error) {
        console.error("Error initializing notifications:", error)
        set({ error: error.message })
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Fetch notifications with pagination
     */
    fetchNotifications: async (userId, reset = false) => {
      if (!userId) return

      const state = get()
      if (state.loading && !reset) return

      set({ loading: true, error: null })

      try {
        const offset = reset ? 0 : state.notifications.length
        const result = await notificationService.getUserNotifications({
          userId,
          limit: 20,
          offset,
          unreadOnly: state.selectedType === "unread",
        })

        const newNotifications = reset ? result.notifications : [...state.notifications, ...result.notifications]

        set({
          notifications: newNotifications,
          hasMore: result.hasMore,
          currentPage: reset ? 1 : state.currentPage + 1,
        })
      } catch (error) {
        console.error("Error fetching notifications:", error)
        set({ error: error.message })
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Fetch unread count
     */
    fetchUnreadCount: async (userId) => {
      if (!userId) return

      try {
        const count = await notificationService.getUnreadCount(userId)
        set({ unreadCount: count })
      } catch (error) {
        console.error("Error fetching unread count:", error)
      }
    },

    /**
     * Mark notification as read
     */
    markAsRead: async (notificationId, userId) => {
      if (!notificationId || !userId) return

      try {
        // Optimistic update
        const state = get()
        const updatedNotifications = state.notifications.map((notification) =>
          notification.id === notificationId ? { ...notification, is_read: true } : notification,
        )

        const wasUnread = state.notifications.find((n) => n.id === notificationId)?.is_read === false
        const newUnreadCount = wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount

        set({
          notifications: updatedNotifications,
          unreadCount: newUnreadCount,
        })

        // Make API call
        await notificationService.markAsRead(notificationId, userId)
      } catch (error) {
        console.error("Error marking notification as read:", error)
        // Revert optimistic update
        get().fetchNotifications(userId, true)
        get().fetchUnreadCount(userId)
        set({ error: error.message })
      }
    },

    /**
     * Mark all notifications as read
     */
    markAllAsRead: async (userId) => {
      if (!userId) return

      try {
        // Optimistic update
        const state = get()
        const updatedNotifications = state.notifications.map((notification) => ({
          ...notification,
          is_read: true,
        }))

        set({
          notifications: updatedNotifications,
          unreadCount: 0,
        })

        // Make API call
        await notificationService.markAllAsRead(userId)
      } catch (error) {
        console.error("Error marking all notifications as read:", error)
        // Revert optimistic update
        get().fetchNotifications(userId, true)
        get().fetchUnreadCount(userId)
        set({ error: error.message })
      }
    },

    /**
     * Delete notification
     */
    deleteNotification: async (notificationId, userId) => {
      if (!notificationId) return

      try {
        // Optimistic update
        const state = get()
        const notificationToDelete = state.notifications.find((n) => n.id === notificationId)
        const updatedNotifications = state.notifications.filter((n) => n.id !== notificationId)
        const newUnreadCount =
          notificationToDelete && !notificationToDelete.is_read ? Math.max(0, state.unreadCount - 1) : state.unreadCount

        set({
          notifications: updatedNotifications,
          unreadCount: newUnreadCount,
        })

        // Make API call
        await notificationService.deleteNotification(notificationId)
      } catch (error) {
        console.error("Error deleting notification:", error)
        // Revert optimistic update
        get().fetchNotifications(userId, true)
        get().fetchUnreadCount(userId)
        set({ error: error.message })
      }
    },

    /**
     * Search notifications
     */
    searchNotifications: async (userId, query) => {
      if (!userId) return

      set({ loading: true, error: null, searchQuery: query })

      try {
        const results = await notificationService.searchNotifications({
          userId,
          query,
          type: get().selectedType === "all" ? null : get().selectedType,
          limit: 50,
        })

        set({
          notifications: results,
          hasMore: false,
          currentPage: 1,
        })
      } catch (error) {
        console.error("Error searching notifications:", error)
        set({ error: error.message })
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Filter notifications by type
     */
    filterByType: async (userId, type) => {
      set({ selectedType: type, loading: true })
      await get().fetchNotifications(userId, true)
    },

    /**
     * Subscribe to real-time updates
     */
    subscribeToRealTime: (userId) => {
      if (!userId) return

      try {
        notificationService.subscribeToNotifications(userId, (payload) => {
          const { eventType, new: newRecord, old: oldRecord } = payload

          const state = get()

          switch (eventType) {
            case "INSERT":
              // Add new notification to the beginning
              set({
                notifications: [newRecord, ...state.notifications],
                unreadCount: state.unreadCount + 1,
              })
              break

            case "UPDATE":
              // Update existing notification
              const updatedNotifications = state.notifications.map((notification) =>
                notification.id === newRecord.id ? newRecord : notification,
              )

              // Update unread count if read status changed
              let newUnreadCount = state.unreadCount
              if (oldRecord.is_read !== newRecord.is_read) {
                newUnreadCount = newRecord.is_read ? Math.max(0, state.unreadCount - 1) : state.unreadCount + 1
              }

              set({
                notifications: updatedNotifications,
                unreadCount: newUnreadCount,
              })
              break

            case "DELETE":
              // Remove deleted notification
              const filteredNotifications = state.notifications.filter((n) => n.id !== oldRecord.id)
              const deletedUnreadCount = !oldRecord.is_read ? 1 : 0

              set({
                notifications: filteredNotifications,
                unreadCount: Math.max(0, state.unreadCount - deletedUnreadCount),
              })
              break
          }
        })

        set({ isRealTimeConnected: true })
      } catch (error) {
        console.error("Error subscribing to real-time notifications:", error)
        set({ error: error.message })
      }
    },

    /**
     * Unsubscribe from real-time updates
     */
    unsubscribeFromRealTime: () => {
      notificationService.unsubscribeFromNotifications()
      set({ isRealTimeConnected: false })
    },

    /**
     * Refresh notifications
     */
    refreshNotifications: async (userId) => {
      if (!userId) return

      await Promise.all([get().fetchNotifications(userId, true), get().fetchUnreadCount(userId)])
    },

    /**
     * Clear all notifications data
     */
    clearNotifications: () => {
      get().unsubscribeFromRealTime()
      set({
        notifications: [],
        unreadCount: 0,
        loading: false,
        error: null,
        hasMore: true,
        currentPage: 0,
        searchQuery: "",
        selectedType: "all",
        isRealTimeConnected: false,
        lastFetch: null,
      })
    },

    /**
     * Get notification by ID
     */
    getNotificationById: (id) => {
      return get().notifications.find((notification) => notification.id === id)
    },

    /**
     * Get notifications by type
     */
    getNotificationsByType: (type) => {
      return get().notifications.filter((notification) => notification.type === type)
    },

    /**
     * Get unread notifications
     */
    getUnreadNotifications: () => {
      return get().notifications.filter((notification) => !notification.is_read)
    },
  })),
)

export default useNotificationStore
