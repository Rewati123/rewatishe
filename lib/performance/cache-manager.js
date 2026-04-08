/**
 * Advanced Cache Manager for Instant Loading
 * Implements multi-tier caching with automatic invalidation
 */

class CacheManager {
  constructor() {
    this.cache = new Map();
    this.timeouts = new Map();
    this.defaultTTL = 5 * 60 * 1000; // 5 minutes
    this.maxSize = 500; // Maximum cache entries
  }

  /**
   * Get cached data
   */
  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;

    if (Date.now() > item.expiry) {
      this.delete(key);
      return null;
    }

    // Update access time for LRU
    item.lastAccess = Date.now();
    return item.data;
  }

  /**
   * Set cache data with TTL
   */
  set(key, data, ttl = this.defaultTTL) {
    // Clean up if cache is full
    if (this.cache.size >= this.maxSize) {
      this.cleanup();
    }

    const expiry = Date.now() + ttl;
    
    this.cache.set(key, {
      data,
      expiry,
      lastAccess: Date.now(),
      createdAt: Date.now()
    });

    // Set auto-cleanup timeout
    if (this.timeouts.has(key)) {
      clearTimeout(this.timeouts.get(key));
    }

    const timeout = setTimeout(() => {
      this.delete(key);
    }, ttl);

    this.timeouts.set(key, timeout);
  }

  /**
   * Delete cached item
   */
  delete(key) {
    this.cache.delete(key);
    
    if (this.timeouts.has(key)) {
      clearTimeout(this.timeouts.get(key));
      this.timeouts.delete(key);
    }
  }

  /**
   * Check if key exists and is valid
   */
  has(key) {
    return this.get(key) !== null;
  }

  /**
   * Clean up expired and least recently used items
   */
  cleanup() {
    const now = Date.now();
    const entries = Array.from(this.cache.entries());

    // Remove expired items first
    entries.forEach(([key, item]) => {
      if (now > item.expiry) {
        this.delete(key);
      }
    });

    // If still over capacity, remove LRU items
    if (this.cache.size >= this.maxSize) {
      const sortedEntries = entries
        .filter(([key]) => this.cache.has(key))
        .sort((a, b) => a[1].lastAccess - b[1].lastAccess);

      const toRemove = sortedEntries.slice(0, Math.floor(this.maxSize * 0.2));
      toRemove.forEach(([key]) => this.delete(key));
    }
  }

  /**
   * Clear all cache
   */
  clear() {
    this.cache.clear();
    this.timeouts.forEach(timeout => clearTimeout(timeout));
    this.timeouts.clear();
  }

  /**
   * Get cache stats
   */
  getStats() {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      timeouts: this.timeouts.size
    };
  }
}

// Create global cache instance
export const cacheManager = new CacheManager();

// Cache key generators
export const cacheKeys = {
  categories: () => 'categories:all',
  categoryImages: (categoryId) => `category:${categoryId}:image`,
  listings: (filters) => `listings:${JSON.stringify(filters)}`,
  shops: (filters) => `shops:${JSON.stringify(filters)}`,
  slides: () => 'slides:active',
  profile: (userId) => `profile:${userId}`,
  userShops: (userId) => `user:${userId}:shops`,
  featuredListings: () => 'listings:featured',
  bestSellers: () => 'listings:bestsellers',
  deals: () => 'listings:deals',
  trending: () => 'listings:trending'
};

// Cache utilities
export const cacheUtils = {
  /**
   * Cached API call wrapper
   */
  async cachedCall(key, apiCall, ttl = 5 * 60 * 1000) {
    // Check cache first
    const cached = cacheManager.get(key);
    if (cached) {
      return cached;
    }

    try {
      // Make API call
      const result = await apiCall();
      
      // Cache successful results
      if (result && !result.error) {
        cacheManager.set(key, result, ttl);
      }
      
      return result;
    } catch (error) {
      console.error('Cached call error:', error);
      throw error;
    }
  },

  /**
   * Preload data into cache
   */
  async preload(key, apiCall, ttl = 5 * 60 * 1000) {
    if (cacheManager.has(key)) {
      return; // Already cached
    }

    try {
      const result = await apiCall();
      if (result && !result.error) {
        cacheManager.set(key, result, ttl);
      }
    } catch (error) {
      console.warn('Preload failed for key:', key, error);
    }
  },

  /**
   * Batch preload multiple data sources
   */
  async batchPreload(preloadTasks) {
    const promises = preloadTasks.map(({ key, apiCall, ttl }) =>
      this.preload(key, apiCall, ttl).catch(err => 
        console.warn('Preload failed for', key, err)
      )
    );

    await Promise.allSettled(promises);
  },

  /**
   * Invalidate related cache entries
   */
  invalidate(pattern) {
    const keys = Array.from(cacheManager.cache.keys());
    keys.forEach(key => {
      if (key.includes(pattern)) {
        cacheManager.delete(key);
      }
    });
  }
};

export default cacheManager;
