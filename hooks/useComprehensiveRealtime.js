"use client"

import { useEffect, useRef, useCallback, useState } from 'react'
import comprehensiveRealtimeService from '@/lib/services/comprehensive-realtime-service'
import useAuthStore from '@/stores/authStore'

/**
 * Hook for comprehensive realtime functionality
 * Automatically manages subscriptions based on user authentication
 */
export const useComprehensiveRealtime = () => {
  const { user, isAuthenticated } = useAuthStore()
  const [isConnected, setIsConnected] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState({})
  const [mounted, setMounted] = useState(false)
  const initializationRef = useRef(false)

  // Prevent hydration mismatch and SSR issues
  useEffect(() => {
    setMounted(true)
  }, [])

  // Initialize realtime service when user authenticates
  useEffect(() => {
    // Only run on client side after mount
    if (!mounted) return

    const initializeService = async () => {
      if (isAuthenticated && user?.id && !initializationRef.current) {
        try {
          if (comprehensiveRealtimeService && typeof comprehensiveRealtimeService.initialize === 'function') {
            await comprehensiveRealtimeService.initialize()
            if (typeof comprehensiveRealtimeService.subscribeToUserData === 'function') {
              comprehensiveRealtimeService.subscribeToUserData(user.id)
            }
            setIsConnected(true)
            initializationRef.current = true
            console.log('✅ Comprehensive realtime initialized for user:', user.id)
          } else {
            console.warn('comprehensiveRealtimeService is not available')
            setIsConnected(false)
          }
        } catch (error) {
          console.error('❌ Failed to initialize comprehensive realtime:', error)
          setIsConnected(false)
        }
      } else if (!isAuthenticated && initializationRef.current) {
        if (comprehensiveRealtimeService && typeof comprehensiveRealtimeService.cleanup === 'function') {
          comprehensiveRealtimeService.cleanup()
        }
        setIsConnected(false)
        initializationRef.current = false
        console.log('🧹 Comprehensive realtime cleaned up')
      }
    }

    initializeService()
  }, [mounted, isAuthenticated, user?.id])

  // Update connection status periodically
  useEffect(() => {
    if (!mounted || !isConnected) return

    const updateStatus = () => {
      if (comprehensiveRealtimeService && typeof comprehensiveRealtimeService.getSubscriptionStatus === 'function') {
        const status = comprehensiveRealtimeService.getSubscriptionStatus()
        setConnectionStatus(status)
      } else {
        setConnectionStatus({})
      }
    }

    updateStatus()
    const interval = setInterval(updateStatus, 5000) // Check every 5 seconds

    return () => clearInterval(interval)
  }, [mounted, isConnected])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mounted && initializationRef.current) {
        if (comprehensiveRealtimeService && typeof comprehensiveRealtimeService.cleanup === 'function') {
          comprehensiveRealtimeService.cleanup()
        }
        initializationRef.current = false
      }
    }
  }, [mounted])

  // Add event listener
  const addEventListener = useCallback((eventName, callback) => {
    if (!comprehensiveRealtimeService || typeof comprehensiveRealtimeService.addEventListener !== 'function') {
      console.warn('comprehensiveRealtimeService.addEventListener is not available')
      return () => {} // Return a no-op function
    }
    return comprehensiveRealtimeService.addEventListener(eventName, callback)
  }, [])

  // Remove event listener
  const removeEventListener = useCallback((eventName, callback) => {
    if (!comprehensiveRealtimeService || typeof comprehensiveRealtimeService.removeEventListener !== 'function') {
      console.warn('comprehensiveRealtimeService.removeEventListener is not available')
      return
    }
    comprehensiveRealtimeService.removeEventListener(eventName, callback)
  }, [])

  // Get realtime data
  const getRealtimeData = useCallback((tableName, query) => {
    if (!comprehensiveRealtimeService || typeof comprehensiveRealtimeService.getRealtimeData !== 'function') {
      console.warn('comprehensiveRealtimeService.getRealtimeData is not available')
      return Promise.resolve({ data: [], error: null })
    }
    return comprehensiveRealtimeService.getRealtimeData(tableName, query)
  }, [])

  // Reconnect
  const reconnect = useCallback(async () => {
    try {
      if (!comprehensiveRealtimeService || typeof comprehensiveRealtimeService.reconnect !== 'function') {
        console.warn('comprehensiveRealtimeService.reconnect is not available')
        return
      }
      await comprehensiveRealtimeService.reconnect()
      setIsConnected(true)
    } catch (error) {
      console.error('❌ Failed to reconnect:', error)
      setIsConnected(false)
    }
  }, [])

  return {
    isConnected,
    connectionStatus,
    addEventListener,
    removeEventListener,
    getRealtimeData,
    reconnect,
    service: comprehensiveRealtimeService
  }
}

/**
 * Hook for chat realtime functionality
 */
export const useChatRealtime = (conversationId) => {
  const [messages, setMessages] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [typingUsers, setTypingUsers] = useState([])
  const [mounted, setMounted] = useState(false)
  const { addEventListener, removeEventListener, isConnected } = useComprehensiveRealtime()

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Load initial messages
  useEffect(() => {
    if (!mounted || !conversationId || !isConnected) return

    const loadMessages = async () => {
      try {
        const { data } = await comprehensiveRealtimeService.getMessages(conversationId)
        setMessages(data || [])
      } catch (error) {
        console.error('Error loading messages:', error)
      }
    }

    loadMessages()
  }, [conversationId, isConnected])

  // Listen for new messages
  useEffect(() => {
    if (!mounted || !conversationId) return

    const unsubscribeNewMessage = addEventListener('new-message', (data) => {
      if (data.message.conversation_id === conversationId) {
        setMessages(prev => [...prev, data.message])
      }
    })

    const unsubscribeReaction = addEventListener('message-reaction-changed', (data) => {
      setMessages(prev => prev.map(msg =>
        msg.id === data.reaction.message_id
          ? { ...msg, reactions: updateReactions(msg.reactions, data) }
          : msg
      ))
    })

    const unsubscribeRead = addEventListener('message-read-updated', (data) => {
      if (data.readStatus.conversation_id === conversationId) {
        setMessages(prev => prev.map(msg => ({
          ...msg,
          read_by: updateReadStatus(msg.read_by, data.readStatus)
        })))
      }
    })

    const unsubscribeUnreadCount = addEventListener('unread-count-updated', (data) => {
      if (data.conversationId === conversationId) {
        setUnreadCount(data.unreadCount)
      }
    })

    return () => {
      // Safely call unsubscribe functions if they exist
      if (typeof unsubscribeNewMessage === 'function') unsubscribeNewMessage()
      if (typeof unsubscribeReaction === 'function') unsubscribeReaction()
      if (typeof unsubscribeRead === 'function') unsubscribeRead()
      if (typeof unsubscribeUnreadCount === 'function') unsubscribeUnreadCount()
    }
  }, [mounted, conversationId, addEventListener, removeEventListener])

  const updateReactions = (currentReactions = [], data) => {
    // Update reaction logic
    return currentReactions
  }

  const updateReadStatus = (currentReadBy = [], readStatus) => {
    // Update read status logic
    return currentReadBy
  }

  return {
    messages,
    unreadCount,
    typingUsers,
    isConnected
  }
}

/**
 * Hook for posts realtime functionality
 */
export const usePostsRealtime = (userId = null) => {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)
  const { addEventListener, removeEventListener, isConnected } = useComprehensiveRealtime()

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Load initial posts
  useEffect(() => {
    if (!mounted || !isConnected) return

    const loadPosts = async () => {
      try {
        setLoading(true)
        const { data } = await comprehensiveRealtimeService.getPosts(userId)
        setPosts(data || [])
      } catch (error) {
        console.error('Error loading posts:', error)
      } finally {
        setLoading(false)
      }
    }

    loadPosts()
  }, [mounted, userId, isConnected])

  // Listen for new posts
  useEffect(() => {
    if (!mounted) return
    const unsubscribeNewPost = addEventListener('new-post', (data) => {
      if (!userId || data.post.user_id === userId) {
        setPosts(prev => [data.post, ...prev])
      }
    })

    const unsubscribePostUpdate = addEventListener('posts', (payload) => {
      const { eventType, new: newPost, old: oldPost } = payload

      if (eventType === 'UPDATE') {
        setPosts(prev => prev.map(post =>
          post.id === newPost.id ? { ...post, ...newPost } : post
        ))
      } else if (eventType === 'DELETE') {
        setPosts(prev => prev.filter(post => post.id !== oldPost.id))
      }
    })

    return () => {
      // Safely call unsubscribe functions if they exist
      if (typeof unsubscribeNewPost === 'function') unsubscribeNewPost()
      if (typeof unsubscribePostUpdate === 'function') unsubscribePostUpdate()
    }
  }, [mounted, userId, addEventListener, removeEventListener])

  return {
    posts,
    loading,
    isConnected
  }
}

/**
 * Hook for notifications realtime functionality
 */
export const useNotificationsRealtime = () => {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [mounted, setMounted] = useState(false)
  const { user } = useAuthStore()
  const { addEventListener, removeEventListener, isConnected } = useComprehensiveRealtime()

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Load initial notifications
  useEffect(() => {
    if (!mounted || !user?.id || !isConnected) return

    const loadNotifications = async () => {
      try {
        const { data } = await comprehensiveRealtimeService.getNotifications(user.id)
        const notifications = data || []
        setNotifications(notifications)
        setUnreadCount(notifications.filter(n => !n.read).length)
      } catch (error) {
        console.error('Error loading notifications:', error)
      }
    }

    loadNotifications()
  }, [mounted, user?.id, isConnected])

  // Listen for new notifications
  useEffect(() => {
    if (!mounted || !user?.id) return

    const unsubscribeNewNotification = addEventListener('new-notification', (data) => {
      if (data.notification.user_id === user.id) {
        setNotifications(prev => [data.notification, ...prev])
        setUnreadCount(prev => prev + 1)
      }
    })

    const unsubscribeNotificationUpdate = addEventListener('notifications', (payload) => {
      const { eventType, new: newNotification, old: oldNotification } = payload

      if (newNotification?.user_id === user.id || oldNotification?.user_id === user.id) {
        if (eventType === 'UPDATE') {
          setNotifications(prev => prev.map(notification =>
            notification.id === newNotification.id ? newNotification : notification
          ))

          // Update unread count if read status changed
          if (newNotification.read !== oldNotification?.read) {
            setUnreadCount(prev => newNotification.read ? prev - 1 : prev + 1)
          }
        } else if (eventType === 'DELETE') {
          setNotifications(prev => prev.filter(n => n.id !== oldNotification.id))
          if (!oldNotification.read) {
            setUnreadCount(prev => prev - 1)
          }
        }
      }
    })

    return () => {
      // Safely call unsubscribe functions if they exist
      if (typeof unsubscribeNewNotification === 'function') unsubscribeNewNotification()
      if (typeof unsubscribeNotificationUpdate === 'function') unsubscribeNotificationUpdate()
    }
  }, [mounted, user?.id, addEventListener, removeEventListener])

  return {
    notifications,
    unreadCount,
    isConnected
  }
}

/**
 * Hook for orders realtime functionality
 */
export const useOrdersRealtime = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [mounted, setMounted] = useState(false)
  const { user } = useAuthStore()
  const { addEventListener, removeEventListener, isConnected } = useComprehensiveRealtime()

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Load initial orders
  useEffect(() => {
    if (!mounted || !user?.id || !isConnected) return

    const loadOrders = async () => {
      try {
        setLoading(true)
        const { data } = await comprehensiveRealtimeService.getOrders(user.id)
        setOrders(data || [])
      } catch (error) {
        console.error('Error loading orders:', error)
      } finally {
        setLoading(false)
      }
    }

    loadOrders()
  }, [mounted, user?.id, isConnected])

  // Listen for order updates
  useEffect(() => {
    if (!mounted || !user?.id) return

    const unsubscribeOrderUpdate = addEventListener('order-updated', (data) => {
      if (data.order.user_id === user.id) {
        setOrders(prev => {
          const existingIndex = prev.findIndex(order => order.id === data.order.id)
          if (existingIndex >= 0) {
            const updated = [...prev]
            updated[existingIndex] = data.order
            return updated
          } else {
            return [data.order, ...prev]
          }
        })
      }
    })

    return () => {
      // Safely call unsubscribe functions if they exist
      if (typeof unsubscribeOrderUpdate === 'function') unsubscribeOrderUpdate()
    }
  }, [mounted, user?.id, addEventListener, removeEventListener])

  return {
    orders,
    loading,
    isConnected
  }
}

export default {
  useComprehensiveRealtime,
  useChatRealtime,
  usePostsRealtime,
  useNotificationsRealtime,
  useOrdersRealtime
}
