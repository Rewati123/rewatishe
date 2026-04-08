/**
 * API Debouncer Utility
 * Prevents excessive API calls by debouncing and throttling requests
 */

class APIDebouncer {
  constructor() {
    this.debounceTimers = new Map()
    this.throttleTimers = new Map()
    this.lastExecutions = new Map()
  }

  // Debounce - delay execution until no new calls for specified time
  debounce(key, func, delay = 300) {
    return (...args) => {
      const existingTimer = this.debounceTimers.get(key)
      if (existingTimer) {
        clearTimeout(existingTimer)
      }

      const timer = setTimeout(() => {
        this.debounceTimers.delete(key)
        func.apply(this, args)
      }, delay)

      this.debounceTimers.set(key, timer)
    }
  }

  // Throttle - limit execution to once per specified time period
  throttle(key, func, limit = 1000) {
    return (...args) => {
      const lastExecution = this.lastExecutions.get(key) || 0
      const now = Date.now()

      if (now - lastExecution >= limit) {
        this.lastExecutions.set(key, now)
        return func.apply(this, args)
      }

      // If already throttled, optionally set a timer for the next available execution
      const existingTimer = this.throttleTimers.get(key)
      if (!existingTimer) {
        const timeUntilNext = limit - (now - lastExecution)
        const timer = setTimeout(() => {
          this.throttleTimers.delete(key)
          this.lastExecutions.set(key, Date.now())
          func.apply(this, args)
        }, timeUntilNext)

        this.throttleTimers.set(key, timer)
      }
    }
  }

  // Clear all timers for cleanup
  clear(key = null) {
    if (key) {
      const debounceTimer = this.debounceTimers.get(key)
      const throttleTimer = this.throttleTimers.get(key)
      
      if (debounceTimer) {
        clearTimeout(debounceTimer)
        this.debounceTimers.delete(key)
      }
      
      if (throttleTimer) {
        clearTimeout(throttleTimer)
        this.throttleTimers.delete(key)
      }
      
      this.lastExecutions.delete(key)
    } else {
      // Clear all timers
      this.debounceTimers.forEach(timer => clearTimeout(timer))
      this.throttleTimers.forEach(timer => clearTimeout(timer))
      
      this.debounceTimers.clear()
      this.throttleTimers.clear()
      this.lastExecutions.clear()
    }
  }
}

// Global instance
const apiDebouncer = new APIDebouncer()

// Convenience functions
export const debounceAPI = (key, func, delay = 300) => 
  apiDebouncer.debounce(key, func, delay)

export const throttleAPI = (key, func, limit = 1000) => 
  apiDebouncer.throttle(key, func, limit)

export { apiDebouncer }
export default apiDebouncer