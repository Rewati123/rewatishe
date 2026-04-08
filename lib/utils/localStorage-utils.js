/**
 * Safely get and parse JSON from localStorage
 * @param {string} key - localStorage key
 * @param {any} defaultValue - Default value if parsing fails
 * @returns {any} Parsed value or defaultValue
 */
export const safeGetLocalStorageItem = (key, defaultValue = null) => {
  try {
    if (typeof localStorage === 'undefined') {
      return defaultValue
    }
    
    const item = localStorage.getItem(key)
    
    if (!item || item.trim() === '') {
      return defaultValue
    }
    
    try {
      return JSON.parse(item)
    } catch (parseError) {
      console.warn(`Failed to parse localStorage item "${key}", removing corrupted data:`, parseError)
      localStorage.removeItem(key)
      return defaultValue
    }
  } catch (error) {
    console.warn(`Error accessing localStorage for key "${key}":`, error)
    return defaultValue
  }
}

/**
 * Safely set JSON data to localStorage
 * @param {string} key - localStorage key
 * @param {any} value - Value to store
 * @returns {boolean} Success status
 */
export const safeSetLocalStorageItem = (key, value) => {
  try {
    if (typeof localStorage === 'undefined') {
      return false
    }
    
    const serialized = JSON.stringify(value)
    localStorage.setItem(key, serialized)
    return true
  } catch (error) {
    if (error.name === 'QuotaExceededError') {
      console.warn(`localStorage quota exceeded for key "${key}"`)
    } else if (error.name === 'SecurityError') {
      console.warn(`localStorage access denied for key "${key}" (private browsing mode?)`)
    } else {
      console.warn(`Error setting localStorage item "${key}":`, error)
    }
    return false
  }
}

/**
 * Safely remove item from localStorage
 * @param {string} key - localStorage key
 * @returns {boolean} Success status
 */
export const safeRemoveLocalStorageItem = (key) => {
  try {
    if (typeof localStorage === 'undefined') {
      return false
    }
    
    localStorage.removeItem(key)
    return true
  } catch (error) {
    console.warn(`Error removing localStorage item "${key}":`, error)
    return false
  }
}

/**
 * Clear all localStorage items with a specific prefix
 * @param {string} prefix - Key prefix to match
 * @returns {number} Number of items cleared
 */
export const clearLocalStorageByPrefix = (prefix) => {
  try {
    if (typeof localStorage === 'undefined') {
      return 0
    }
    
    const keysToRemove = []
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key && key.startsWith(prefix)) {
        keysToRemove.push(key)
      }
    }
    
    keysToRemove.forEach(key => {
      try {
        localStorage.removeItem(key)
      } catch (removeError) {
        console.warn(`Failed to remove localStorage key "${key}":`, removeError)
      }
    })
    
    return keysToRemove.length
  } catch (error) {
    console.warn(`Error clearing localStorage with prefix "${prefix}":`, error)
    return 0
  }
}

/**
 * Get localStorage usage statistics
 * @returns {object} Usage statistics
 */
export const getLocalStorageStats = () => {
  try {
    if (typeof localStorage === 'undefined') {
      return { available: false }
    }
    
    let totalSize = 0
    let itemCount = 0
    const corruptedItems = []
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key) {
        itemCount++
        const value = localStorage.getItem(key)
        if (value) {
          totalSize += value.length
          
          // Check if it's valid JSON
          try {
            JSON.parse(value)
          } catch (parseError) {
            corruptedItems.push(key)
          }
        }
      }
    }
    
    return {
      available: true,
      itemCount,
      totalSize,
      corruptedItems,
      estimatedQuota: 5 * 1024 * 1024, // 5MB typical quota
      usagePercentage: Math.round((totalSize / (5 * 1024 * 1024)) * 100)
    }
  } catch (error) {
    console.warn('Error getting localStorage stats:', error)
    return { available: false, error: error.message }
  }
}
