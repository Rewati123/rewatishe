/**
 * Request Cache Utility
 * Prevents duplicate API calls and caches responses for better performance
 */

class RequestCache {
  constructor(defaultTtl = 30000) { // 30 seconds default TTL
    this.cache = new Map()
    this.pending = new Map()
    this.defaultTtl = defaultTtl
  }

  // Generate cache key from request parameters
  generateKey(table, query = {}) {
    const sortedQuery = Object.keys(query)
      .sort()
      .reduce((obj, key) => {
        obj[key] = query[key]
        return obj
      }, {})
    return `${table}:${JSON.stringify(sortedQuery)}`
  }

  // Get cached result or execute function
  async get(key, fetchFn, ttl = this.defaultTtl) {
    // Check if result is cached and not expired
    if (this.cache.has(key)) {
      const { data, timestamp } = this.cache.get(key)
      if (Date.now() - timestamp < ttl) {
        return data
      }
      this.cache.delete(key)
    }

    // Check if request is already pending
    if (this.pending.has(key)) {
      return this.pending.get(key)
    }

    // Execute the request
    const promise = fetchFn()
      .then(result => {
        // Cache successful result
        this.cache.set(key, {
          data: result,
          timestamp: Date.now()
        })
        this.pending.delete(key)
        return result
      })
      .catch(error => {
        this.pending.delete(key)
        throw error
      })

    this.pending.set(key, promise)
    return promise
  }

  // Clear cache for specific key or all
  clear(key = null) {
    if (key) {
      this.cache.delete(key)
      this.pending.delete(key)
    } else {
      this.cache.clear()
      this.pending.clear()
    }
  }

  // Get cache stats
  getStats() {
    return {
      cacheSize: this.cache.size,
      pendingRequests: this.pending.size,
      totalMemory: this.cache.size + this.pending.size
    }
  }
}

// Create global instance
const requestCache = new RequestCache()

// Wrapper for Supabase queries
export const cachedSupabaseQuery = async (supabaseQuery, cacheKey, ttl = 30000) => {
  return requestCache.get(cacheKey, async () => {
    const { data, error } = await supabaseQuery
    if (error) throw error
    return data
  }, ttl)
}

// Profile cache (longer TTL since profiles change less frequently)
export const getCachedProfile = (supabase, userId) => {
  const key = `profile:${userId}`
  return cachedSupabaseQuery(
    supabase.from('profiles').select('*').eq('id', userId).single(),
    key,
    300000 // 5 minutes
  )
}

// Shop cache
export const getCachedShop = (supabase, shopId) => {
  const key = `shop:${shopId}`
  return cachedSupabaseQuery(
    supabase.from('shops').select('*').eq('id', shopId).single(),
    key,
    120000 // 2 minutes
  )
}

// Listings cache (shorter TTL for dynamic content)
export const getCachedListings = (supabase, filters = {}) => {
  const key = `listings:${JSON.stringify(filters)}`
  let query = supabase.from('listings').select('*')
  
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      query = query.eq(key, value)
    }
  })
  
  return cachedSupabaseQuery(query, key, 60000) // 1 minute
}

export { requestCache }
export default requestCache