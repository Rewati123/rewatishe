/**
 * Enhanced Performance Cache Layer
 * Implements multi-tier caching with automatic invalidation
 */

class PerformanceCache {
  constructor() {
    // Memory cache with size limit
    this.memoryCache = new Map()
    this.maxMemorySize = 1000 // Maximum 1000 items in memory
    this.memoryHits = 0
    this.memoryMisses = 0
    
    // Browser storage cache
    this.storagePrefix = 'sheconomy_cache_'
    this.defaultTTL = 5 * 60 * 1000 // 5 minutes
    this.longTTL = 30 * 60 * 1000 // 30 minutes
    this.shortTTL = 2 * 60 * 1000 // 2 minutes
    
    // Request deduplication
    this.pendingRequests = new Map()
    
    // Initialize cleanup
    this.setupCleanup()
  }

  /**
   * Generate cache key with version support
   */
  generateKey(prefix, params, version = '1') {
    const paramStr = typeof params === 'object' ? JSON.stringify(params) : String(params)
    return `${prefix}_v${version}_${this.hashString(paramStr)}`
  }

  /**
   * Simple hash function for cache keys
   */
  hashString(str) {
    let hash = 0
    if (str.length === 0) return hash
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36)
  }

  /**
   * Get from cache (memory first, then storage)
   */
  get(key) {
    // Try memory cache first
    if (this.memoryCache.has(key)) {
      const item = this.memoryCache.get(key)
      if (item.expires > Date.now()) {
        this.memoryHits++
        // Move to front (LRU)
        this.memoryCache.delete(key)
        this.memoryCache.set(key, item)
        return item.data
      } else {
        this.memoryCache.delete(key)
      }
    }

    // Try browser storage
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(this.storagePrefix + key)
        if (stored) {
          const item = JSON.parse(stored)
          if (item.expires > Date.now()) {
            // Promote to memory cache
            this.setMemory(key, item.data, item.expires - Date.now())
            return item.data
          } else {
            localStorage.removeItem(this.storagePrefix + key)
          }
        }
      } catch (error) {
        console.warn('Cache storage error:', error)
      }
    }

    this.memoryMisses++
    return null
  }

  /**
   * Set in both memory and storage cache
   */
  set(key, data, ttl = this.defaultTTL) {
    const expires = Date.now() + ttl
    
    // Set in memory
    this.setMemory(key, data, ttl)
    
    // Set in storage
    if (typeof window !== 'undefined') {
      try {
        const item = { data, expires }
        localStorage.setItem(this.storagePrefix + key, JSON.stringify(item))
      } catch (error) {
        console.warn('Cache storage set error:', error)
      }
    }
  }

  /**
   * Set only in memory cache
   */
  setMemory(key, data, ttl) {
    // Cleanup old entries if at limit
    if (this.memoryCache.size >= this.maxMemorySize) {
      const firstKey = this.memoryCache.keys().next().value
      this.memoryCache.delete(firstKey)
    }

    this.memoryCache.set(key, {
      data,
      expires: Date.now() + ttl
    })
  }

  /**
   * Clear cache by pattern
   */
  clear(pattern) {
    // Clear memory cache
    for (const key of this.memoryCache.keys()) {
      if (key.includes(pattern)) {
        this.memoryCache.delete(key)
      }
    }

    // Clear storage cache
    if (typeof window !== 'undefined') {
      try {
        const keys = Object.keys(localStorage)
        for (const storageKey of keys) {
          if (storageKey.startsWith(this.storagePrefix) && storageKey.includes(pattern)) {
            localStorage.removeItem(storageKey)
          }
        }
      } catch (error) {
        console.warn('Cache clear error:', error)
      }
    }
  }

  /**
   * Request deduplication wrapper
   */
  async dedupe(key, requestFn, ttl = this.defaultTTL) {
    // Check cache first
    const cached = this.get(key)
    if (cached !== null) {
      return cached
    }

    // Check if request is already pending
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key)
    }

    // Make new request
    const requestPromise = requestFn()
      .then(result => {
        this.set(key, result, ttl)
        this.pendingRequests.delete(key)
        return result
      })
      .catch(error => {
        this.pendingRequests.delete(key)
        throw error
      })

    this.pendingRequests.set(key, requestPromise)
    return requestPromise
  }

  /**
   * Batch cache operations
   */
  async batchGet(keys) {
    const results = {}
    const missing = []

    for (const key of keys) {
      const cached = this.get(key)
      if (cached !== null) {
        results[key] = cached
      } else {
        missing.push(key)
      }
    }

    return { results, missing }
  }

  /**
   * Preload cache with data
   */
  preload(entries, ttl = this.defaultTTL) {
    for (const [key, data] of Object.entries(entries)) {
      this.set(key, data, ttl)
    }
  }

  /**
   * Setup automatic cleanup
   */
  setupCleanup() {
    // Clean expired entries every 5 minutes
    setInterval(() => {
      this.cleanup()
    }, 5 * 60 * 1000)
  }

  /**
   * Manual cleanup of expired entries
   */
  cleanup() {
    const now = Date.now()
    
    // Clean memory cache
    for (const [key, item] of this.memoryCache.entries()) {
      if (item.expires <= now) {
        this.memoryCache.delete(key)
      }
    }

    // Clean storage cache
    if (typeof window !== 'undefined') {
      try {
        const keys = Object.keys(localStorage)
        for (const storageKey of keys) {
          if (storageKey.startsWith(this.storagePrefix)) {
            try {
              const item = JSON.parse(localStorage.getItem(storageKey))
              if (item.expires <= now) {
                localStorage.removeItem(storageKey)
              }
            } catch {
              // Remove corrupted entries
              localStorage.removeItem(storageKey)
            }
          }
        }
      } catch (error) {
        console.warn('Cache cleanup error:', error)
      }
    }
  }

  /**
   * Get cache statistics
   */
  getStats() {
    return {
      memorySize: this.memoryCache.size,
      memoryHits: this.memoryHits,
      memoryMisses: this.memoryMisses,
      hitRate: this.memoryHits / (this.memoryHits + this.memoryMisses) || 0,
      pendingRequests: this.pendingRequests.size
    }
  }

  /**
   * Clear all caches
   */
  clearAll() {
    this.memoryCache.clear()
    this.pendingRequests.clear()
    
    if (typeof window !== 'undefined') {
      try {
        const keys = Object.keys(localStorage)
        for (const key of keys) {
          if (key.startsWith(this.storagePrefix)) {
            localStorage.removeItem(key)
          }
        }
      } catch (error) {
        console.warn('Cache clear all error:', error)
      }
    }
  }
}

// Create singleton instance
const performanceCache = new PerformanceCache()

// Cache configuration for different data types
export const CacheConfig = {
  // Static/rarely changing data - long TTL
  CATEGORIES: { ttl: 30 * 60 * 1000, prefix: 'categories' },
  SHOPS: { ttl: 15 * 60 * 1000, prefix: 'shops' },
  PROFILES: { ttl: 10 * 60 * 1000, prefix: 'profiles' },
  
  // Dynamic data - medium TTL
  LISTINGS: { ttl: 5 * 60 * 1000, prefix: 'listings' },
  REVIEWS: { ttl: 5 * 60 * 1000, prefix: 'reviews' },
  ORDERS: { ttl: 3 * 60 * 1000, prefix: 'orders' },
  
  // Real-time data - short TTL
  NOTIFICATIONS: { ttl: 1 * 60 * 1000, prefix: 'notifications' },
  POSTS: { ttl: 2 * 60 * 1000, prefix: 'posts' },
  MESSAGES: { ttl: 30 * 1000, prefix: 'messages' }
}

// Cache invalidation patterns
export const InvalidationPatterns = {
  USER_DATA: (userId) => [`profiles_${userId}`, `orders_${userId}`, `notifications_${userId}`],
  SHOP_DATA: (shopId) => [`shops_${shopId}`, `listings_shop_${shopId}`, `reviews_shop_${shopId}`],
  LISTING_DATA: (listingId) => [`listings_${listingId}`, `reviews_listing_${listingId}`],
  CATEGORY_DATA: (categoryId) => [`categories_${categoryId}`, `listings_category_${categoryId}`]
}

export default performanceCache