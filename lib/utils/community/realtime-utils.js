/**
 * Real-time Utilities
 * Helper functions for managing real-time subscriptions and notifications
 */

/**
 * Browser notification utilities
 */
export class BrowserNotificationManager {
  constructor() {
    this.permission = "default"
    this.checkPermission()
  }

  /**
   * Check current notification permission
   */
  checkPermission() {
    if ("Notification" in window) {
      this.permission = Notification.permission
    }
  }

  /**
   * Request notification permission
   * @returns {Promise<string>} Permission status
   */
  async requestPermission() {
    if (!("Notification" in window)) {
      console.warn("This browser does not support notifications")
      return "denied"
    }

    if (this.permission === "granted") {
      return "granted"
    }

    try {
      const permission = await Notification.requestPermission()
      this.permission = permission
      return permission
    } catch (error) {
      console.error("Error requesting notification permission:", error)
      return "denied"
    }
  }

  /**
   * Show browser notification
   * @param {Object} options - Notification options
   */
  showNotification(options = {}) {
    if (this.permission !== "granted") return

    const {
      title = "New Notification",
      body = "",
      icon = "/favicon.ico",
      tag = "linkedin-notification",
      requireInteraction = false,
      silent = false,
      onClick = null,
    } = options

    try {
      const notification = new Notification(title, {
        body,
        icon,
        tag,
        requireInteraction,
        silent,
      })

      if (onClick && typeof onClick === "function") {
        notification.onclick = onClick
      }

      // Auto close after 5 seconds if not requiring interaction
      if (!requireInteraction) {
        setTimeout(() => {
          notification.close()
        }, 5000)
      }

      return notification
    } catch (error) {
      console.error("Error showing notification:", error)
    }
  }

  /**
   * Show notification for LinkedIn-style notification
   * @param {Object} notification - Notification data
   * @param {Function} onClick - Click handler
   */
  showLinkedInNotification(notification, onClick) {
    if (!notification) return

    const { formatNotificationMessage } = require("./notification-utils")

    const title = notification.sender_name || "LinkedIn"
    const body = formatNotificationMessage(notification)
    const icon = notification.sender_avatar || "/favicon.ico"

    this.showNotification({
      title,
      body,
      icon,
      tag: `notification-${notification.id}`,
      onClick: () => {
        window.focus()
        if (onClick) onClick(notification)
      },
    })
  }
}

/**
 * Real-time connection manager
 */
export class RealtimeConnectionManager {
  constructor() {
    this.connections = new Map()
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 1000
    this.isOnline = navigator.onLine
    this.setupNetworkListeners()
  }

  /**
   * Setup network status listeners
   */
  setupNetworkListeners() {
    window.addEventListener("online", () => {
      this.isOnline = true
      this.handleNetworkReconnect()
    })

    window.addEventListener("offline", () => {
      this.isOnline = false
      this.handleNetworkDisconnect()
    })
  }

  /**
   * Handle network reconnection
   */
  handleNetworkReconnect() {
    console.log("Network reconnected, attempting to restore real-time connections")
    this.reconnectAttempts = 0

    // Attempt to reconnect all subscriptions
    this.connections.forEach((connection, key) => {
      if (connection.shouldReconnect) {
        this.reconnectSubscription(key, connection)
      }
    })
  }

  /**
   * Handle network disconnection
   */
  handleNetworkDisconnect() {
    console.log("Network disconnected, marking connections for reconnection")

    this.connections.forEach((connection) => {
      connection.shouldReconnect = true
    })
  }

  /**
   * Add connection to manager
   * @param {string} key - Connection key
   * @param {Object} subscription - Supabase subscription
   * @param {Function} reconnectFn - Function to recreate subscription
   */
  addConnection(key, subscription, reconnectFn) {
    this.connections.set(key, {
      subscription,
      reconnectFn,
      shouldReconnect: false,
      lastConnected: new Date(),
    })
  }

  /**
   * Remove connection from manager
   * @param {string} key - Connection key
   */
  removeConnection(key) {
    const connection = this.connections.get(key)
    if (connection && connection.subscription) {
      // Unsubscribe from Supabase
      if (typeof connection.subscription.unsubscribe === "function") {
        connection.subscription.unsubscribe()
      }
    }
    this.connections.delete(key)
  }

  /**
   * Reconnect subscription
   * @param {string} key - Connection key
   * @param {Object} connection - Connection object
   */
  async reconnectSubscription(key, connection) {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error(`Max reconnection attempts reached for ${key}`)
      return
    }

    try {
      this.reconnectAttempts++
      console.log(`Attempting to reconnect ${key} (attempt ${this.reconnectAttempts})`)

      // Wait before reconnecting
      await new Promise((resolve) => setTimeout(resolve, this.reconnectDelay))

      // Remove old subscription
      if (connection.subscription) {
        connection.subscription.unsubscribe()
      }

      // Create new subscription
      const newSubscription = await connection.reconnectFn()

      // Update connection
      this.connections.set(key, {
        ...connection,
        subscription: newSubscription,
        shouldReconnect: false,
        lastConnected: new Date(),
      })

      console.log(`Successfully reconnected ${key}`)
      this.reconnectAttempts = 0
    } catch (error) {
      console.error(`Failed to reconnect ${key}:`, error)

      // Exponential backoff
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30000)

      // Retry if we haven't exceeded max attempts
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        setTimeout(() => {
          this.reconnectSubscription(key, connection)
        }, this.reconnectDelay)
      }
    }
  }

  /**
   * Get connection status
   * @param {string} key - Connection key
   * @returns {Object} Connection status
   */
  getConnectionStatus(key) {
    const connection = this.connections.get(key)
    if (!connection) {
      return { connected: false, lastConnected: null }
    }

    return {
      connected: !!connection.subscription,
      lastConnected: connection.lastConnected,
      shouldReconnect: connection.shouldReconnect,
    }
  }

  /**
   * Get all connection statuses
   * @returns {Object} All connection statuses
   */
  getAllConnectionStatuses() {
    const statuses = {}
    this.connections.forEach((connection, key) => {
      statuses[key] = this.getConnectionStatus(key)
    })
    return statuses
  }

  /**
   * Cleanup all connections
   */
  cleanup() {
    this.connections.forEach((connection, key) => {
      this.removeConnection(key)
    })
    this.connections.clear()
  }
}

/**
 * Debounce function for real-time updates
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounceRealtimeUpdate(func, wait = 300) {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

/**
 * Throttle function for real-time updates
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} Throttled function
 */
export function throttleRealtimeUpdate(func, limit = 1000) {
  let inThrottle
  return function executedFunction(...args) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

/**
 * Real-time update queue manager
 */
export class RealtimeUpdateQueue {
  constructor(options = {}) {
    this.queue = []
    this.processing = false
    this.batchSize = options.batchSize || 10
    this.batchDelay = options.batchDelay || 100
    this.maxQueueSize = options.maxQueueSize || 100
  }

  /**
   * Add update to queue
   * @param {Object} update - Update object
   */
  addUpdate(update) {
    // Prevent queue from growing too large
    if (this.queue.length >= this.maxQueueSize) {
      this.queue.shift() // Remove oldest update
    }

    this.queue.push({
      ...update,
      timestamp: Date.now(),
    })

    this.processQueue()
  }

  /**
   * Process queued updates
   */
  async processQueue() {
    if (this.processing || this.queue.length === 0) return

    this.processing = true

    try {
      while (this.queue.length > 0) {
        const batch = this.queue.splice(0, this.batchSize)
        await this.processBatch(batch)

        // Small delay between batches
        if (this.queue.length > 0) {
          await new Promise((resolve) => setTimeout(resolve, this.batchDelay))
        }
      }
    } catch (error) {
      console.error("Error processing real-time update queue:", error)
    } finally {
      this.processing = false
    }
  }

  /**
   * Process batch of updates
   * @param {Array} batch - Batch of updates
   */
  async processBatch(batch) {
    // Group updates by type for efficient processing
    const groupedUpdates = batch.reduce((groups, update) => {
      const key = `${update.table}_${update.eventType}`
      if (!groups[key]) groups[key] = []
      groups[key].push(update)
      return groups
    }, {})

    // Process each group
    for (const [key, updates] of Object.entries(groupedUpdates)) {
      try {
        await this.processUpdateGroup(key, updates)
      } catch (error) {
        console.error(`Error processing update group ${key}:`, error)
      }
    }
  }

  /**
   * Process group of similar updates
   * @param {string} key - Group key
   * @param {Array} updates - Array of updates
   */
  async processUpdateGroup(key, updates) {
    // This method should be overridden by implementations
    console.log(`Processing ${updates.length} updates for ${key}`)
  }

  /**
   * Clear queue
   */
  clearQueue() {
    this.queue = []
  }

  /**
   * Get queue status
   * @returns {Object} Queue status
   */
  getStatus() {
    return {
      queueLength: this.queue.length,
      processing: this.processing,
      oldestUpdate: this.queue.length > 0 ? this.queue[0].timestamp : null,
    }
  }
}

/**
 * Create singleton instances
 */
export const browserNotificationManager = new BrowserNotificationManager()
export const realtimeConnectionManager = new RealtimeConnectionManager()

/**
 * Initialize real-time utilities
 */
export function initializeRealtimeUtils() {
  // Request notification permission on first interaction
  document.addEventListener(
    "click",
    async () => {
      await browserNotificationManager.requestPermission()
    },
    { once: true },
  )

  // Cleanup on page unload
  window.addEventListener("beforeunload", () => {
    realtimeConnectionManager.cleanup()
  })
}

// Auto-initialize if in browser environment
if (typeof window !== "undefined") {
  initializeRealtimeUtils()
}

export default {
  BrowserNotificationManager,
  RealtimeConnectionManager,
  RealtimeUpdateQueue,
  debounceRealtimeUpdate,
  throttleRealtimeUpdate,
  browserNotificationManager,
  realtimeConnectionManager,
  initializeRealtimeUtils,
}
