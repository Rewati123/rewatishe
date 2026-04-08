"use client"

import { useState, useEffect } from 'react'
import { 
  X, 
  ShoppingBag, 
  Tag, 
  Package, 
  Megaphone, 
  Heart,
  ExternalLink,
  Bell
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import useRealtimeShopNotificationStore from '@/stores/realtime-shop-notification-store'
import useAuthStore from '@/stores/authStore'
import Link from 'next/link'
import { formatProductTitle, formatButtonText, formatLabel, formatHeading, formatDescription, formatStatus, formatError, formatSuccess } from '@/lib/utils/case-converter';

/**
 * Shop Notification Toast Component
 * Displays real-time shop notifications to customers
 */
export default function ShopNotificationToast() {
  const { user } = useAuthStore()
  const { initializeCustomer } = useRealtimeShopNotificationStore()
  
  const [notifications, setNotifications] = useState([])
  const [maxNotifications] = useState(3) // Show max 3 notifications at once

  // Initialize customer notifications when component mounts
  useEffect(() => {
    if (user?.id) {
      initializeCustomer(user.id)
    }
  }, [user?.id, initializeCustomer])

  // Listen for global notification events
  useEffect(() => {
    const handleNotification = (event) => {
      const notificationData = event.detail
      if (notificationData && isShopNotification(notificationData)) {
        addNotification(notificationData)
      }
    }

    // Listen for custom notification events
    window.addEventListener('shopNotification', handleNotification)
    
    return () => {
      window.removeEventListener('shopNotification', handleNotification)
    }
  }, [])

  const isShopNotification = (notification) => {
    const shopNotificationTypes = [
      'shop_new_product',
      'shop_discount', 
      'shop_stock_alert',
      'shop_announcement'
    ]
    return shopNotificationTypes.includes(notification.type)
  }

  const addNotification = (notificationData) => {
    const newNotification = {
      id: notificationData.id || Date.now().toString(),
      type: notificationData.type,
      content: notificationData.content || {},
      created_at: notificationData.created_at || new Date().toISOString(),
      read: false
    }

    setNotifications(prev => {
      const updated = [newNotification, ...prev]
      // Keep only the latest notifications
      return updated.slice(0, maxNotifications)
    })

    // Auto-remove after 8 seconds if not manually dismissed
    setTimeout(() => {
      removeNotification(newNotification.id)
    }, 8000)
  }

  const removeNotification = (notificationId) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId))
  }

  const getNotificationIcon = (type) => {
    const icons = {
      'shop_new_product': ShoppingBag,
      'shop_discount': Tag,
      'shop_stock_alert': Package,
      'shop_announcement': Megaphone
    }
    return icons[type] || Bell
  }

  const getNotificationColor = (type) => {
    const colors = {
      'shop_new_product': 'bg-green-500',
      'shop_discount': 'bg-orange-500',
      'shop_stock_alert': 'bg-blue-500',
      'shop_announcement': 'bg-purple-500'
    }
    return colors[type] || 'bg-gray-500'
  }

  const getNotificationBadgeText = (type) => {
    const badges = {
      'shop_new_product': 'New Product',
      'shop_discount': 'Sale',
      'shop_stock_alert': 'Back in Stock',
      'shop_announcement': formatButtonText('Update')
    }
    return badges[type] || 'Notification'
  }

  if (notifications.length === 0) {
    return null
  }

  return (
    <div className="fixed top-4 right-4 z-50 space-y-3 max-w-sm">
      {notifications.map((notification) => (
        <ShopNotificationCard
          key={notification.id}
          notification={notification}
          onRemove={() => removeNotification(notification.id)}
        />
      ))}
    </div>
  )
}

/**
 * Individual Shop Notification Card
 */
function ShopNotificationCard({ notification, onRemove }) {
  const [isVisible, setIsVisible] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)

  // Animate in
  useEffect(() => {
    setTimeout(() => setIsVisible(true), 100)
  }, [])

  const handleRemove = () => {
    setIsRemoving(true)
    setTimeout(() => onRemove(), 300)
  }

  const content = notification.content || {}
  const IconComponent = getNotificationIcon(notification.type)

  return (
    <Card 
      className={`overflow-hidden transition-all duration-300 ease-out transform shadow-lg border-l-4 ${
        getNotificationColor(notification.type)
      } ${
        isVisible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
      } ${
        isRemoving ? 'translate-x-full opacity-0 scale-95' : ''
      }`}
      style={{ borderLeftColor: getNotificationColor(notification.type).replace('bg-', '#') }}
    >
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={`p-2 rounded-full ${getNotificationColor(notification.type)} bg-opacity-10`}>
            <IconComponent className={`w-4 h-4 ${getNotificationColor(notification.type).replace('bg-', 'text-')}`} />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="secondary" className="text-xs">
                {getNotificationBadgeText(notification.type)}
              </Badge>
              <span className="text-xs text-gray-500">
                {formatTimeAgo(notification.created_at)}
              </span>
            </div>

            <h4 className="font-medium text-sm mb-1 line-clamp-2">
              {content.title || 'Shop Update'}
            </h4>

            <p className="text-sm text-gray-600 line-clamp-2 mb-3">
              {content.message || 'You have a new update from a shop you follow'}
            </p>

            {/* Shop Info */}
            {content.shop_name && (
              <div className="flex items-center gap-2 mb-3">
                <Avatar className="w-5 h-5">
                  <AvatarImage src={content.shop_logo} />
                  <AvatarFallback className="text-xs">
                    {content.shop_name?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <span className="text-xs text-gray-600 truncate">
                  {content.shop_name}
                </span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              {content.action_url && (
                <Link href={content.action_url}>
                  <Button size="sm" variant="default" className="text-xs h-7">
                    <ExternalLink className="w-3 h-3 mr-1" />
                    {content.action_text || 'View'}
                  </Button>
                </Link>
              )}
              
              {content.shop_id && (
                <Link href={`/shop/${content.shop_id}`}>
                  <Button size="sm" variant="outline" className="text-xs h-7">
                    <Heart className="w-3 h-3 mr-1" />
                    Shop
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Close Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRemove}
            className="h-6 w-6 p-0 opacity-50 hover:opacity-100"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * Notification Permission Request Component
 */
export function NotificationPermissionRequest({ className = '' }) {
  const [permission, setPermission] = useState('default')
  const [requesting, setRequesting] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission)
    }
  }, [])

  const requestPermission = async () => {
    if (!('Notification' in window)) return

    setRequesting(true)

    try {
      const result = await Notification.requestPermission()
      setPermission(result)
      
      if (result === 'granted') {
        setDismissed(true)
      }
    } catch (error) {
      console.error('Failed to request notification permission:', {
        message: error.message,
        code: error.code,
        stack: error.stack
      })
    } finally {
      setRequesting(false)
    }
  }

  if (permission === 'granted' || permission === 'denied' || dismissed) {
    return null
  }

  return (
    <Card className={`border-blue-200 bg-blue-50 ${className}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <Bell className="w-5 h-5 text-blue-600" />
          <div className="flex-1">
            <h4 className="font-medium text-blue-900">Enable Notifications</h4>
            <p className="text-sm text-blue-700">
              Get instant updates when shops you follow have new products or sales
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={requestPermission}
              disabled={requesting}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {requesting ? 'Requesting...' : 'Enable'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setDismissed(true)}
              className="text-blue-600"
            >
              Later
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

/**
 * Format time ago helper
 */
function formatTimeAgo(dateString) {
  const now = new Date()
  const date = new Date(dateString)
  const diffInSeconds = Math.floor((now - date) / 1000)

  if (diffInSeconds < 60) {
    return 'just now'
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60)
    return `${minutes}m ago`
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600)
    return `${hours}h ago`
  } else {
    const days = Math.floor(diffInSeconds / 86400)
    return `${days}d ago`
  }
}

/**
 * Helper function to get notification icon
 */
function getNotificationIcon(type) {
  const icons = {
    'shop_new_product': ShoppingBag,
    'shop_discount': Tag,
    'shop_stock_alert': Package,
    'shop_announcement': Megaphone
  }
  return icons[type] || Bell
}

/**
 * Helper function to get notification color
 */
function getNotificationColor(type) {
  const colors = {
    'shop_new_product': 'border-l-green-500',
    'shop_discount': 'border-l-orange-500',
    'shop_stock_alert': 'border-l-blue-500',
    'shop_announcement': 'border-l-purple-500'
  }
  return colors[type] || 'border-l-gray-500'
}

/**
 * Helper function to get notification badge text
 */
function getNotificationBadgeText(type) {
  const badges = {
    'shop_new_product': 'New Product',
    'shop_discount': 'Sale',
    'shop_stock_alert': 'Back in Stock',
    'shop_announcement': formatButtonText('Update')
  }
  return badges[type] || 'Notification'
}

/**
 * Global function to trigger shop notifications
 * Call this from anywhere in the app: window.triggerShopNotification(notificationData)
 */
if (typeof window !== 'undefined') {
  window.triggerShopNotification = (notificationData) => {
    const event = new CustomEvent('shopNotification', {
      detail: notificationData
    })
    window.dispatchEvent(event)
  }
}
