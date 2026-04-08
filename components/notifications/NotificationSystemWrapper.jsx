"use client"

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import ShopNotificationToast from './ShopNotificationToast'
import useRealtimeShopNotificationStore from '@/stores/realtime-shop-notification-store'
import useAuthStore from '@/stores/authStore'

/**
 * Notification System Wrapper
 * Integrates the complete shop notification system into the app
 * Should be placed at the root level of the application
 */
export default function NotificationSystemWrapper({ children }) {
  const { user, isAuthenticated } = useAuthStore()
  const {
    initializeCustomer,
    unsubscribeFromAllRealTime,
    resetStore
  } = useRealtimeShopNotificationStore()

  const pathname = usePathname()

  // Initialize notification system when user logs in
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      // Initialize customer notifications for logged-in users
      initializeCustomer(user.id)
    } else {
      // Clean up when user logs out
      unsubscribeFromAllRealTime()
      resetStore()
    }

    // Cleanup on unmount
    return () => {
      unsubscribeFromAllRealTime()
    }
  }, [isAuthenticated, user?.id, initializeCustomer, unsubscribeFromAllRealTime, resetStore])

  // Cleanup when navigating away from the app
  useEffect(() => {
    const handleBeforeUnload = () => {
      unsubscribeFromAllRealTime()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
    }
  }, [unsubscribeFromAllRealTime])

  return (
    <>
      {children}
      
      {/* Show notification toasts only for authenticated users */}
      {isAuthenticated && user?.id && (
        <ShopNotificationToast />
      )}
    </>
  )
}

/**
 * Shop Notification Provider Hook
 * Custom hook for components that need access to shop notification functionality
 */
export function useShopNotifications() {
  const store = useRealtimeShopNotificationStore()
  const { user } = useAuthStore()

  const triggerTestNotification = (type = 'shop_new_product') => {
    if (typeof window !== 'undefined' && window.triggerShopNotification) {
      const testData = {
        id: `test_${Date.now()}`,
        type,
        content: {
          title: getTestNotificationTitle(type),
          message: getTestNotificationMessage(type),
          shop_name: 'Sample Shop',
          shop_id: 'sample-shop-123',
          action_url: '/shop/sample-shop-123',
          action_text: 'View Shop',
          icon: getTestNotificationIcon(type)
        },
        created_at: new Date().toISOString(),
        user_id: user?.id
      }
      
      window.triggerShopNotification(testData)
    }
  }

  return {
    ...store,
    triggerTestNotification,
    isInitialized: !!user?.id
  }
}

/**
 * Integration with existing notification store
 * Connects shop notifications with the main notification system
 */
export function useIntegratedNotifications() {
  const shopNotifications = useShopNotifications()
  
  // You can integrate with existing notification store here
  // const mainNotifications = useNotificationStore()

  return {
    shop: shopNotifications,
    // main: mainNotifications,
    
    // Combined methods
    markAllAsRead: async () => {
      // Implement combined mark all as read
      // await mainNotifications.markAllAsRead(user.id)
    },
    
    getUnreadCount: () => {
      // Combine unread counts from both systems
      // return mainNotifications.unreadCount + shopNotifications.unreadCount
      return 0
    }
  }
}

// Helper functions for test notifications
function getTestNotificationTitle(type) {
  const titles = {
    'shop_new_product': 'New Product Added!',
    'shop_discount': 'Special Offer Available!',
    'shop_stock_alert': 'Back in Stock!',
    'shop_announcement': 'Shop Update'
  }
  return titles[type] || 'Shop Notification'
}

function getTestNotificationMessage(type) {
  const messages = {
    'shop_new_product': 'A shop just added a new product you might like!',
    'shop_discount': 'A shop is offering 20% off on selected items!',
    'shop_stock_alert': 'The item you were waiting for is back in stock!',
    'shop_announcement': 'A shop has an important announcement for you!'
  }
  return messages[type] || 'You have a new shop update'
}

function getTestNotificationIcon(type) {
  const icons = {
    'shop_new_product': '🆕',
    'shop_discount': '🏷️',
    'shop_stock_alert': '📦',
    'shop_announcement': '📢'
  }
  return icons[type] || '🔔'
}
