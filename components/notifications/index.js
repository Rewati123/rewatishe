/**
 * Shop Notification System
 * Complete customer and vendor notification system for SHEconomy
 * 
 * Features:
 * - Real-time notifications for shop followers
 * - Automatic triggers for new products, discounts, and stock updates
 * - Customer notification preferences
 * - Vendor announcement system
 * - Analytics and reporting
 * 
 * @version 1.0.0
 * @author SHEconomy Development Team
 */

// Main Components
export { default as CustomerNotificationPreferences, CompactNotificationPreferences } from './CustomerNotificationPreferences'
export { default as VendorShopAnnouncements, QuickAnnouncementWidget } from './VendorShopAnnouncements'
export { default as ShopNotificationToast, NotificationPermissionRequest } from './ShopNotificationToast'
export { default as NotificationSystemWrapper, useShopNotifications, useIntegratedNotifications } from './NotificationSystemWrapper'

// Store
export { default as useRealtimeShopNotificationStore } from '@/stores/realtime-shop-notification-store'

// Service
export { default as shopNotificationService } from '@/lib/services/shared/shop-notification-service'

/**
 * INTEGRATION GUIDE
 * ================
 * 
 * 1. SETUP (Root Level)
 * ---------------------
 * Wrap your app with NotificationSystemWrapper in your root layout:
 * 
 * ```jsx
 * import { NotificationSystemWrapper } from '@/components/notifications'
 * 
 * export default function RootLayout({ children }) {
 *   return (
 *     <html>
 *       <body>
 *         <NotificationSystemWrapper>
 *           {children}
 *         </NotificationSystemWrapper>
 *       </body>
 *     </html>
 *   )
 * }
 * ```
 * 
 * 2. CUSTOMER PREFERENCES
 * ----------------------
 * Add notification preferences to user settings:
 * 
 * ```jsx
 * import { CustomerNotificationPreferences } from '@/components/notifications'
 * 
 * function UserSettings() {
 *   return (
 *     <div>
 *       <CustomerNotificationPreferences />
 *     </div>
 *   )
 * }
 * ```
 * 
 * 3. VENDOR ANNOUNCEMENTS
 * ----------------------
 * Add to vendor dashboard:
 * 
 * ```jsx
 * import { VendorShopAnnouncements } from '@/components/notifications'
 * 
 * function VendorDashboard({ shopId }) {
 *   return (
 *     <div>
 *       <VendorShopAnnouncements shopId={shopId} />
 *     </div>
 *   )
 * }
 * ```
 * 
 * 4. QUICK ANNOUNCEMENT WIDGET
 * ---------------------------
 * Add to vendor dashboard sidebar:
 * 
 * ```jsx
 * import { QuickAnnouncementWidget } from '@/components/notifications'
 * 
 * function VendorSidebar({ shopId }) {
 *   return (
 *     <div>
 *       <QuickAnnouncementWidget shopId={shopId} />
 *     </div>
 *   )
 * }
 * ```
 * 
 * 5. MANUAL NOTIFICATIONS
 * ----------------------
 * Trigger notifications programmatically:
 * 
 * ```jsx
 * import { useShopNotifications } from '@/components/notifications'
 * 
 * function ProductPage() {
 *   const { triggerManualNotification } = useShopNotifications()
 * 
 *   const handleBackToStock = async (productId, productName, shopId) => {
 *     await triggerManualNotification(shopId, 'back_to_stock', {
 *       productId,
 *       productName
 *     })
 *   }
 * }
 * ```
 * 
 * 6. NOTIFICATION PERMISSION
 * -------------------------
 * Request browser notification permission:
 * 
 * ```jsx
 * import { NotificationPermissionRequest } from '@/components/notifications'
 * 
 * function HomePage() {
 *   return (
 *     <div>
 *       <NotificationPermissionRequest />
 *     </div>
 *   )
 * }
 * ```
 * 
 * 7. SUPABASE SETUP
 * ----------------
 * 
 * A. Deploy the edge function:
 * ```bash
 * supabase functions deploy shop-notifications
 * ```
 * 
 * B. Run the migration:
 * ```bash
 * supabase migration up
 * ```
 * 
 * C. Enable required extensions in Supabase:
 * - pg_net (for HTTP requests from triggers)
 * - Realtime (for real-time subscriptions)
 * 
 * D. Set environment variables in Supabase:
 * - SUPABASE_URL
 * - SUPABASE_SERVICE_ROLE_KEY
 * 
 * 8. AUTOMATIC TRIGGERS
 * --------------------
 * The system automatically sends notifications when:
 * 
 * - New products are published (listings table INSERT with status='published')
 * - Items come back to stock (listings table UPDATE where quantity 0 -> >0)
 * - New discounts are activated (discount_profiles table INSERT with is_active=true)
 * 
 * 9. TESTING
 * ----------
 * Use the notification system to verify everything works by triggering
 * actual shop events (creating products, updating inventory, etc.)
 * 
 * 10. CUSTOMIZATION
 * ----------------
 * 
 * A. Custom notification types:
 * - Add new types to the edge function
 * - Update the database trigger function
 * - Add UI for new types
 * 
 * B. Custom notification content:
 * - Modify createNotificationContent() in the edge function
 * - Update the notification card templates
 * 
 * C. Custom delivery methods:
 * - Extend the edge function to support email/SMS
 * - Add delivery method preferences to user profiles
 * 
 * TROUBLESHOOTING
 * ==============
 * 
 * 1. Notifications not appearing:
 * - Check browser notification permissions
 * - Verify user is following the shop
 * - Check notification preferences
 * - Verify real-time connection
 * 
 * 2. Database triggers not firing:
 * - Check pg_net extension is enabled
 * - Verify edge function is deployed
 * - Check trigger function logs
 * 
 * 3. Performance issues:
 * - Monitor notification_logs table size
 * - Implement cleanup for old notifications
 * - Consider batch processing for large follower counts
 * 
 * SECURITY CONSIDERATIONS
 * ======================
 * 
 * 1. Only shop owners can send announcements
 * 2. Notification preferences are user-specific
 * 3. Edge function validates shop ownership
 * 4. Rate limiting should be implemented for announcements
 * 5. Notification content is sanitized
 * 
 * ANALYTICS
 * =========
 * 
 * The system tracks:
 * - Notification delivery rates
 * - User engagement with notifications
 * - Popular notification types
 * - Shop follower growth
 * 
 * Access analytics through:
 * - VendorShopAnnouncements component (Analytics tab)
 * - notification_logs table queries
 * - Supabase dashboard metrics
 */

// Utility functions for external use
export const NotificationUtils = {
  /**
   * Check if browser supports notifications
   */
  isNotificationSupported: () => {
    return 'Notification' in window
  },

  /**
   * Get current notification permission status
   */
  getNotificationPermission: () => {
    if (!('Notification' in window)) return 'unsupported'
    return Notification.permission
  },

  /**
   * Request notification permission
   */
  requestNotificationPermission: async () => {
    if (!('Notification' in window)) return 'unsupported'
    return await Notification.requestPermission()
  },

  /**
   * Show native browser notification
   */
  showBrowserNotification: (title, options = {}) => {
    if (Notification.permission === 'granted') {
      return new Notification(title, {
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        ...options
      })
    }
    return null
  },

  /**
   * Format notification content for display
   */
  formatNotificationContent: (notification) => {
    const content = notification.content || {}
    return {
      title: content.title || 'Shop Update',
      message: content.message || 'You have a new update',
      actionUrl: content.action_url,
      actionText: content.action_text || 'View',
      shopName: content.shop_name,
      shopId: content.shop_id,
      icon: content.icon || '🔔'
    }
  }
}

// Constants for external use
export const NOTIFICATION_TYPES = {
  NEW_PRODUCT: 'shop_new_product',
  DISCOUNT: 'shop_discount',
  STOCK_ALERT: 'shop_stock_alert',
  ANNOUNCEMENT: 'shop_announcement'
}

export const NOTIFICATION_PREFERENCES = {
  NEW_PRODUCTS: 'new_products',
  DISCOUNTS: 'discounts',
  STOCK_UPDATES: 'stock_updates',
  SHOP_UPDATES: 'shop_updates',
  PUSH: 'push',
  EMAIL: 'email',
  SMS: 'sms'
}
