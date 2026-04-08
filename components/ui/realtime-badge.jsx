"use client"

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { useRealtimeContext } from '@/components/providers/comprehensive-realtime-provider'

/**
 * Realtime Badge Component
 * Shows live counts for various data types with automatic updates
 */
const RealtimeBadge = ({ 
  type, // 'notifications', 'messages', 'orders', 'total'
  className = '',
  variant = 'destructive',
  showZero = false,
  maxCount = 99,
  children
}) => {
  const { globalStats, isConnected, addEventListener, removeEventListener } = useRealtimeContext()
  const [count, setCount] = useState(0)

  // Update count based on type
  useEffect(() => {
    if (!globalStats) return

    switch (type) {
      case 'notifications':
        setCount(globalStats.unreadNotifications || 0)
        break
      case 'messages':
        setCount(globalStats.unreadMessages || 0)
        break
      case 'orders':
        setCount(globalStats.pendingOrders || 0)
        break
      case 'total':
        setCount(globalStats.totalUnread || 0)
        break
      default:
        setCount(0)
    }
  }, [globalStats, type])

  // Listen for specific realtime updates
  useEffect(() => {
    if (!type || type === 'total') return

    const eventMap = {
      notifications: ['new-notification', 'notifications'],
      messages: ['new-message', 'message-read-updated'],
      orders: ['order-updated']
    }

    const events = eventMap[type] || []
    const unsubscribeFunctions = []

    events.forEach(eventName => {
      const unsubscribe = addEventListener(eventName, () => {
        // Count will be updated via globalStats effect
      })
      unsubscribeFunctions.push(unsubscribe)
    })

    return () => {
      unsubscribeFunctions.forEach(fn => fn())
    }
  }, [type, addEventListener, removeEventListener])

  // Don't render if count is 0 and showZero is false
  if (count === 0 && !showZero) {
    return children || null
  }

  // Format count display
  const displayCount = count > maxCount ? `${maxCount}+` : count.toString()

  // If children provided, render as wrapper
  if (children) {
    return (
      <div className="relative inline-block">
        {children}
        <Badge 
          variant={variant}
          className={`absolute -top-2 -right-2 h-5 min-w-[20px] flex items-center justify-center text-xs px-1 ${
            !isConnected ? 'opacity-50' : ''
          } ${className}`}
        >
          {displayCount}
        </Badge>
      </div>
    )
  }

  // Render as standalone badge
  return (
    <Badge 
      variant={variant}
      className={`${!isConnected ? 'opacity-50' : ''} ${className}`}
    >
      {displayCount}
    </Badge>
  )
}

/**
 * Specific badge components for common use cases
 */
export const NotificationBadge = ({ children, ...props }) => (
  <RealtimeBadge type="notifications" {...props}>
    {children}
  </RealtimeBadge>
)

export const MessageBadge = ({ children, ...props }) => (
  <RealtimeBadge type="messages" {...props}>
    {children}
  </RealtimeBadge>
)

export const OrderBadge = ({ children, ...props }) => (
  <RealtimeBadge type="orders" {...props}>
    {children}
  </RealtimeBadge>
)

export const TotalUnreadBadge = ({ children, ...props }) => (
  <RealtimeBadge type="total" {...props}>
    {children}
  </RealtimeBadge>
)

/**
 * Connection status indicator
 */
export const ConnectionStatusBadge = ({ className = '' }) => {
  const { isConnected } = useRealtimeContext()

  return (
    <Badge 
      variant={isConnected ? 'default' : 'destructive'}
      className={`text-xs ${className}`}
    >
      <div className={`w-2 h-2 rounded-full mr-1 ${
        isConnected ? 'bg-green-500' : 'bg-red-500'
      }`} />
      {isConnected ? 'Live' : 'Offline'}
    </Badge>
  )
}

export default RealtimeBadge