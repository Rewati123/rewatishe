/**
 * Profile utility functions for frontend optimization
 */

/**
 * Debounce function to prevent rapid API calls
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export const debounce = (func, wait) => {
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
 * Create debounced save function for profile updates
 * @param {Function} saveFunction - The save function to debounce
 * @param {number} delay - Delay in milliseconds (default: 1000)
 * @returns {Function} Debounced save function
 */
export const createDebouncedProfileSave = (saveFunction, delay = 1000) => {
  return debounce(saveFunction, delay)
}

/**
 * Batch multiple profile updates into a single object
 * @param {Array} updates - Array of update objects
 * @returns {Object} Batched updates
 */
export const batchProfileUpdates = (updates) => {
  const batched = {}
  
  // Combine multiple updates into a single object
  updates.forEach(update => {
    Object.assign(batched, update)
  })
  
  return batched
}

/**
 * Check if two profile objects are different
 * @param {Object} profile1 - First profile object
 * @param {Object} profile2 - Second profile object
 * @param {Array} fields - Fields to compare (optional)
 * @returns {boolean} Whether profiles are different
 */
export const hasProfileChanged = (profile1, profile2, fields = null) => {
  if (!profile1 || !profile2) return true
  
  const fieldsToCheck = fields || ['full_name', 'bio', 'role', 'business_name', 'avatar_url']
  
  return fieldsToCheck.some(field => profile1[field] !== profile2[field])
}

/**
 * Get only changed fields between two profile objects
 * @param {Object} oldProfile - Original profile
 * @param {Object} newProfile - Updated profile
 * @param {Array} fields - Fields to check (optional)
 * @returns {Object} Object containing only changed fields
 */
export const getChangedFields = (oldProfile, newProfile, fields = null) => {
  if (!oldProfile || !newProfile) return newProfile
  
  const fieldsToCheck = fields || ['full_name', 'bio', 'role', 'business_name', 'avatar_url']
  const changes = {}
  
  fieldsToCheck.forEach(field => {
    if (oldProfile[field] !== newProfile[field]) {
      changes[field] = newProfile[field]
    }
  })
  
  return changes
}

/**
 * Validate profile data before saving
 * @param {Object} profileData - Profile data to validate
 * @returns {Object} Validation result with isValid and errors
 */
export const validateProfileData = (profileData) => {
  const errors = []
  
  // Check full name
  if (profileData.full_name !== undefined) {
    if (!profileData.full_name || profileData.full_name.trim().length < 2) {
      errors.push('Full name must be at least 2 characters long')
    }
    if (profileData.full_name && profileData.full_name.length > 100) {
      errors.push('Full name must be less than 100 characters')
    }
  }
  
  // Check bio
  if (profileData.bio !== undefined) {
    if (profileData.bio && profileData.bio.length > 500) {
      errors.push('Bio must be less than 500 characters')
    }
  }
  
  // Check role
  if (profileData.role !== undefined) {
    const validRoles = ['entrepreneur', 'business_owner', 'freelancer', 'employee', 'student', 'other']
    if (profileData.role && !validRoles.includes(profileData.role)) {
      errors.push('Invalid role selected')
    }
  }
  
  // Check business name
  if (profileData.business_name !== undefined) {
    if (profileData.business_name && profileData.business_name.length > 100) {
      errors.push('Business name must be less than 100 characters')
    }
  }
  
  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Throttle function for limiting API calls
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} Throttled function
 */
export const throttle = (func, limit) => {
  let inThrottle
  return function executedFunction(...args) {
    if (!inThrottle) {
      func.apply(this, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

/**
 * Create optimized save handler for forms
 * @param {Object} config - Configuration object
 * @returns {Object} Save handlers
 */
export const createOptimizedSaveHandlers = (config) => {
  const {
    saveFunction,
    onSuccess,
    onError,
    debounceDelay = 800,
    validationRules = null
  } = config

  // Create debounced auto-save
  const debouncedSave = createDebouncedProfileSave(async (userId, updates) => {
    try {
      // Validate if rules provided
      if (validationRules) {
        const validation = validateProfileData(updates)
        if (!validation.isValid) {
          onError?.(validation.errors.join(', '))
          return
        }
      }

      const result = await saveFunction(userId, updates)
      
      if (result.error) {
        throw new Error(result.error)
      }
      
      onSuccess?.(result.data)
    } catch (error) {
      console.error('Auto-save error:', error)
      onError?.(error.message)
    }
  }, debounceDelay)

  // Manual save (immediate)
  const manualSave = async (userId, updates) => {
    try {
      // Validate if rules provided
      if (validationRules) {
        const validation = validateProfileData(updates)
        if (!validation.isValid) {
          onError?.(validation.errors.join(', '))
          return
        }
      }

      const result = await saveFunction(userId, updates)
      
      if (result.error) {
        throw new Error(result.error)
      }
      
      onSuccess?.(result.data)
    } catch (error) {
      console.error('Manual save error:', error)
      onError?.(error.message)
    }
  }

  return {
    debouncedSave,
    manualSave
  }
}
