import { create } from 'zustand'
import { supabase } from '@/lib/supabase'
import { safeSupabaseQuery } from '@/lib/utils/supabase-error-handler'

const useNotificationStore = create((set, get) => ({
  notifications: [],
  unreadCount: 0,
  loading: false,
  error: null,
  userId: null,
  lastFetch: null,
  isRealTimeConnected: false,

  initialize: async (userId) => {
    if (!userId) return
    set({ userId, isRealTimeConnected: true })
    
    try {
      await Promise.all([get().fetchNotifications(true), get().fetchUnreadCount()])
    } catch (error) {
      console.warn('Notification store initialization failed, continuing with empty state:', error.message)
      set({ notifications: [], unreadCount: 0, error: null })
    }
  },
  // Compatibility aliases for provider
  initializeNotifications: async (userId) => get().initialize(userId),

  fetchNotifications: async (reset = false) => {
    const { userId } = get()
    if (!userId) return
    set({ loading: true, error: null })
    
    const result = await safeSupabaseQuery(
      supabase
        .from('notifications')
        .select('id,recipient_id,created_at')
        .eq('recipient_id', userId)
        .order('created_at', { ascending: false })
        .limit(50),
      { operation: 'fetchNotifications', table: 'notifications', fallbackValue: [] }
    )
    
    const notifications = result.data || []
    set({ 
      notifications: reset ? notifications : [...get().notifications, ...notifications], 
      lastFetch: new Date(),
      error: result.success ? null : result.error,
      loading: false 
    })
  },

  fetchUnreadCount: async () => {
    const { userId } = get()
    if (!userId) return
    
    const result = await safeSupabaseQuery(
      supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('recipient_id', userId),
      { 
        operation: 'fetchUnreadCount', 
        table: 'notifications', 
        fallbackValue: { count: 0 },
        suppressErrors: true 
      }
    )
    
    set({ unreadCount: result.data?.count || 0 })
  },

  markAsRead: async (id) => {
    const { userId } = get()
    if (!userId) return
    try {
      set({ notifications: get().notifications.map(n => n.id === id ? { ...n, read: true, read_at: new Date().toISOString() } : n), unreadCount: Math.max(0, get().unreadCount - 1) })
      const { error } = await supabase.from('notifications').update({ created_at: new Date().toISOString() }).eq('id', id).eq('recipient_id', userId)
      if (error) throw error
    } catch (e) {
      set({ error: e.message })
    }
  },

  markAllAsRead: async () => {
    const { userId } = get()
    if (!userId) return
    try {
      set({ notifications: get().notifications.map(n => ({ ...n, read: true, read_at: new Date().toISOString() })), unreadCount: 0 })
      const { error } = await supabase.from('notifications').update({ created_at: new Date().toISOString() }).eq('recipient_id', userId)
      if (error) throw error
    } catch (e) {
      set({ error: e.message })
    }
  },

  deleteNotification: async (id) => {
    const { userId } = get()
    if (!userId) return
    try {
      const target = get().notifications.find(n => n.id === id)
      set({ notifications: get().notifications.filter(n => n.id !== id), unreadCount: target && !target.read ? Math.max(0, get().unreadCount - 1) : get().unreadCount })
      const { error } = await supabase.from('notifications').delete().eq('id', id).eq('recipient_id', userId)
      if (error) throw error
    } catch (e) {
      set({ error: e.message })
    }
  },

  getUnreadNotifications: () => get().notifications.filter(n => !n.read),
  getRecentNotifications: (limit = 5) => get().notifications.slice(0, limit),
  refresh: async () => {
    await Promise.all([get().fetchNotifications(true), get().fetchUnreadCount()])
  },
  refreshNotifications: async () => get().refresh(),
  reset: () => set({ notifications: [], unreadCount: 0, loading: false, error: null, lastFetch: null, isRealTimeConnected: false, userId: null }),
  resetNotifications: () => get().reset(),
  getNotificationStats: () => {
    const state = get()
    return {
      total: state.notifications.length,
      unread: state.unreadCount
    }
  }
}))

export default useNotificationStore
