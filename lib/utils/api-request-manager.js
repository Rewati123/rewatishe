/**
 * API Request Manager
 * Prevents excessive API requests through throttling and caching
 */

class APIRequestManager {
  constructor() {
    this.requestCache = new Map()
    this.requestQueue = new Map()
    this.lastRequestTimes = new Map()
    this.THROTTLE_DELAY = 1000 // 1 second minimum between same requests
    this.CACHE_DURATION = 5000 // 5 second cache for identical requests
  }

  /**
   * Generate a cache key for the request
   * @param {string} url - Request URL
   * @param {Object} options - Request options
   * @returns {string} Cache key
   */
  generateCacheKey(url, options = {}) {
    const method = options.method || 'GET'
    const body = options.body ? JSON.stringify(options.body) : ''
    return `${method}:${url}:${body}`
  }

  /**
   * Check if request should be throttled
   * @param {string} key - Cache key
   * @returns {boolean} Whether request should be throttled
   */
  shouldThrottle(key) {
    const lastTime = this.lastRequestTimes.get(key)
    if (!lastTime) return false
    
    const now = Date.now()
    return (now - lastTime) < this.THROTTLE_DELAY
  }

  /**
   * Get cached response if available and not expired
   * @param {string} key - Cache key
   * @returns {Object|null} Cached response or null
   */
  getCachedResponse(key) {
    const cached = this.requestCache.get(key)
    if (!cached) return null
    
    const now = Date.now()
    if ((now - cached.timestamp) > this.CACHE_DURATION) {
      this.requestCache.delete(key)
      return null
    }
    
    return cached.response
  }

  /**
   * Cache the response
   * @param {string} key - Cache key
   * @param {Response} response - Response to cache
   */
  cacheResponse(key, response) {
    try {
      // Only cache successful, non-stream responses to avoid conflicts
      if (response.ok && !response.body?.locked) {
        const clonedResponse = response.clone()
        this.requestCache.set(key, {
          response: clonedResponse,
          timestamp: Date.now()
        })
      }
    } catch (error) {
      // Silently fail if response can't be cloned (e.g., already consumed)
      console.warn('Failed to cache response:', error.message)
    }
  }

  /**
   * Throttled fetch with caching
   * @param {string} url - Request URL
   * @param {Object} options - Request options
   * @returns {Promise<Response>} Response promise
   */
  async throttledFetch(url, options = {}) {
    const key = this.generateCacheKey(url, options)
    
    // Check cache first
    const cachedResponse = this.getCachedResponse(key)
    if (cachedResponse) {
      try {
        console.log(`🚀 Cache hit for: ${url}`)
        return cachedResponse.clone()
      } catch (error) {
        // If clone fails, remove from cache and continue with fresh request
        this.requestCache.delete(key)
        console.warn('Cache clone failed, making fresh request:', error.message)
      }
    }
    
    // Check if request should be throttled
    if (this.shouldThrottle(key)) {
      console.log(`⏳ Throttling request to: ${url}`)
      // Return the last cached response if available
      const lastCached = this.requestCache.get(key)
      if (lastCached) {
        try {
          return lastCached.response.clone()
        } catch (error) {
          // If clone fails, remove from cache and continue
          this.requestCache.delete(key)
          console.warn('Cached response clone failed during throttling:', error.message)
        }
      }
      // If no cache available, wait for throttle to clear
      await new Promise(resolve => setTimeout(resolve, this.THROTTLE_DELAY))
    }
    
    // Check if request is already in flight
    if (this.requestQueue.has(key)) {
      console.log(`🔄 Request already in flight for: ${url}`)
      return this.requestQueue.get(key)
    }
    
    // Make the request
    console.log(`📡 Making new request to: ${url}`)
    const requestPromise = fetch(url, options)
      .then(response => {
        this.lastRequestTimes.set(key, Date.now())
        this.requestQueue.delete(key)
        
        if (response.ok) {
          this.cacheResponse(key, response)
        }
        
        return response
      })
      .catch(error => {
        this.requestQueue.delete(key)
        throw error
      })
    
    this.requestQueue.set(key, requestPromise)
    return requestPromise
  }

  /**
   * Clear cache for specific URL pattern
   * @param {string|RegExp} pattern - URL pattern to clear
   */
  clearCache(pattern) {
    const keys = Array.from(this.requestCache.keys())
    keys.forEach(key => {
      const url = key.split(':')[1]
      const matches = pattern instanceof RegExp ? pattern.test(url) : url.includes(pattern)
      if (matches) {
        this.requestCache.delete(key)
        this.lastRequestTimes.delete(key)
      }
    })
  }

  /**
   * Clear all caches
   */
  clearAllCache() {
    this.requestCache.clear()
    this.lastRequestTimes.clear()
    this.requestQueue.clear()
  }
}

// Create singleton instance
const apiRequestManager = new APIRequestManager()

// Override global fetch for automatic throttling
const originalFetch = global.fetch || window.fetch

// Enhanced fetch with throttling
export async function throttledFetch(url, options = {}) {
  // Skip throttling for non-API requests
  if (!url.includes('/api/')) {
    return originalFetch(url, options)
  }
  
  return apiRequestManager.throttledFetch(url, options)
}

// Note: Not overriding global fetch to avoid conflicts with Supabase throttling
// Use throttledFetch explicitly when needed

export default apiRequestManager