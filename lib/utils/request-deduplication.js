/**
 * Request Deduplication Utility
 * Prevents multiple identical API requests from being made simultaneously
 */

class RequestDeduplicator {
  constructor() {
    this.pendingRequests = new Map()
    this.cache = new Map()
    this.cacheTimeout = 30000 // 30 seconds default cache
  }

  /**
   * Get or create a deduplicated request
   * @param {string} key - Unique key for the request
   * @param {Function} requestFn - Function that returns a promise
   * @param {number} cacheTime - Cache duration in milliseconds
   * @returns {Promise} The request result
   */
  async request(key, requestFn, cacheTime = this.cacheTimeout) {
    // Check cache first
    const cached = this.cache.get(key)
    if (cached && Date.now() - cached.timestamp < cacheTime) {
      return cached.data
    }

    // Check if request is already pending
    if (this.pendingRequests.has(key)) {
      return this.pendingRequests.get(key)
    }

    // Create new request
    const promise = requestFn()
      .then(result => {
        // Cache successful results
        this.cache.set(key, {
          data: result,
          timestamp: Date.now()
        })
        return result
      })
      .finally(() => {
        // Remove from pending requests
        this.pendingRequests.delete(key)
      })

    // Store pending request
    this.pendingRequests.set(key, promise)

    return promise
  }

  /**
   * Clear cached data for a specific key or all data
   * @param {string} key - Optional key to clear, if not provided clears all
   */
  clearCache(key = null) {
    if (key) {
      this.cache.delete(key)
    } else {
      this.cache.clear()
    }
  }

  /**
   * Get cache stats for debugging
   */
  getCacheStats() {
    return {
      cacheSize: this.cache.size,
      pendingRequests: this.pendingRequests.size,
      cacheKeys: Array.from(this.cache.keys())
    }
  }
}

// Create singleton instances for different types of requests
export const connectionDeduplicator = new RequestDeduplicator()
export const profileDeduplicator = new RequestDeduplicator()
export const eventDeduplicator = new RequestDeduplicator()

// General purpose deduplicator
export default new RequestDeduplicator()