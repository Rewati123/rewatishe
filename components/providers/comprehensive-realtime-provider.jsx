"use client"

import { createContext, useContext, useEffect, useState } from 'react'
import { useComprehensiveRealtime } from '@/hooks/useComprehensiveRealtime'
import useAuthStore from '@/stores/authStore'

const ComprehensiveRealtimeContext = createContext({})

export const useRealtimeContext = () => {
  const context = useContext(ComprehensiveRealtimeContext)
  if (!context) {
    throw new Error('useRealtimeContext must be used within ComprehensiveRealtimeProvider')
  }
  return context
}

export const ComprehensiveRealtimeProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuthStore()
  const [mounted, setMounted] = useState(false)
  const [globalStats, setGlobalStats] = useState({
    unreadMessages: 0,
    unreadNotifications: 0,
    pendingOrders: 0,
    totalUnread: 0
  })

  // Always call the hook to maintain hook order consistency
  const realtimeHook = useComprehensiveRealtime()

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true)
  }, [])

  // Extract values from the hook - use actual values only when mounted
  const {
    isConnected: actualIsConnected,
    connectionStatus: actualConnectionStatus,
    addEventListener: actualAddEventListener,
    removeEventListener: actualRemoveEventListener,
    getRealtimeData: actualGetRealtimeData,
    reconnect: actualReconnect,
    service: actualService
  } = realtimeHook

  // Provide safe fallbacks when not mounted
  const isConnected = mounted ? actualIsConnected : false
  const connectionStatus = mounted ? actualConnectionStatus : 'disconnected'
  const addEventListener = mounted ? actualAddEventListener : () => () => {}
  const removeEventListener = mounted ? actualRemoveEventListener : () => {}
  const getRealtimeData = mounted ? actualGetRealtimeData : () => Promise.resolve({ data: null })
  const reconnect = mounted ? actualReconnect : () => {}
  const service = mounted ? actualService : null

  // Update global stats when realtime events occur
  useEffect(() => {
    if (!mounted || !isConnected || !user?.id) return

    const updateGlobalStats = async () => {
      try {
        // Get unread messages count
        const { data: conversations } = await getRealtimeData('conversations', {
          select: `
            id,
            conversation_participants!inner (
              user_id
            )
          `,
          filter: { 'conversation_participants.user_id': user.id }
        })

        let unreadMessages = 0
        if (conversations) {
          for (const conv of conversations) {
            // Get messages from other users only using proper operator syntax
            const { data: messages } = await getRealtimeData('messages', {
              filter: {
                conversation_id: conv.id,
                'sender_id.neq': user.id
              }
            })

            const { data: readMessages } = await getRealtimeData('message_reads', {
              filter: {
                conversation_id: conv.id,
                user_id: user.id
              }
            })

            const convUnread = (messages?.length || 0) - (readMessages?.length || 0)
            unreadMessages += Math.max(0, convUnread)
          }
        }

        // Get unread notifications count
        const { data: notifications } = await getRealtimeData('notifications', {
          filter: { user_id: user.id, read: false }
        })

        // Get pending orders count
        const { data: orders } = await getRealtimeData('orders', {
          filter: { user_id: user.id, status: 'pending' }
        })

        const stats = {
          unreadMessages,
          unreadNotifications: notifications?.length || 0,
          pendingOrders: orders?.length || 0,
          totalUnread: unreadMessages + (notifications?.length || 0)
        }

        setGlobalStats(stats)
      } catch (error) {
        console.error('Error updating global stats:', error)
      }
    }

    // Initial load
    updateGlobalStats()

    // Listen for realtime updates
    const unsubscribeMessage = addEventListener('new-message', updateGlobalStats)
    const unsubscribeNotification = addEventListener('new-notification', updateGlobalStats)
    const unsubscribeOrder = addEventListener('order-updated', updateGlobalStats)
    const unsubscribeRead = addEventListener('message-read-updated', updateGlobalStats)

    return () => {
      // Safely call unsubscribe functions if they exist
      if (typeof unsubscribeMessage === 'function') unsubscribeMessage()
      if (typeof unsubscribeNotification === 'function') unsubscribeNotification()
      if (typeof unsubscribeOrder === 'function') unsubscribeOrder()
      if (typeof unsubscribeRead === 'function') unsubscribeRead()
    }
  }, [mounted, isConnected, user?.id, addEventListener, removeEventListener, getRealtimeData, service])

  // Connection status indicator - positioned to avoid chat widget overlap
  const ConnectionStatus = () => {
    if (!mounted || !isAuthenticated) return null

    return (
      <div className="fixed bottom-4 left-4 z-30">
        <div className={`px-3 py-2 rounded-full text-sm font-medium transition-all duration-300 ${
          isConnected
            ? 'bg-green-100 text-green-800 border border-green-200'
            : 'bg-red-100 text-red-800 border border-red-200'
        }`}>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-green-500' : 'bg-red-500'
            }`} />
            <span className="sr-only">
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
            {!isConnected && (
              <button
                onClick={reconnect}
                className="ml-2 text-xs underline hover:no-underline"
              >
                Reconnect
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const contextValue = {
    isConnected,
    connectionStatus,
    globalStats,
    addEventListener,
    removeEventListener,
    getRealtimeData,
    reconnect,
    service
  }

  return (
    <ComprehensiveRealtimeContext.Provider value={contextValue}>
      {children}
      {process.env.NODE_ENV === 'development' && <ConnectionStatus />}
    </ComprehensiveRealtimeContext.Provider>
  )
}

export default ComprehensiveRealtimeProvider
