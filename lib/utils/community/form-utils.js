/**
 * Create a form field object
 * @param {string} name - Field name
 * @param {string} value - Field value
 * @returns {Object} Form field object
 */
export const createFormField = (name, value = "") => ({
  name,
  value,
  error: undefined,
  touched: false,
})

/**
 * Validate field with rules
 * @param {Object} field - Form field
 * @param {Array} rules - Validation rules
 * @returns {string|undefined} Error message or undefined
 */
export const validateField = (field, rules) => {
  for (const rule of rules) {
    const error = rule(field.value)
    if (error) return error
  }
  return undefined
}

/**
 * Validation rules
 */
export const validationRules = {
  required:
    (message = "This field is required") =>
    (value) =>
      value.trim() ? undefined : message,

  email:
    (message = "Please enter a valid email address") =>
    (value) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : message,

  minLength: (min, message) => (value) =>
    value.length >= min ? undefined : message || `Must be at least ${min} characters`,

  maxLength: (max, message) => (value) =>
    value.length <= max ? undefined : message || `Must be no more than ${max} characters`,

  pattern: (regex, message) => (value) => (regex.test(value) ? undefined : message),

  otp:
    (message = "Please enter a valid 6-digit code") =>
    (value) =>
      /^\d{6}$/.test(value) ? undefined : message,
}

/**
 * Debounce function
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export const debounce = (func, wait) => {
  let timeout

  return (...args) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

/**
 * Throttle function
 * @param {Function} func - Function to throttle
 * @param {number} limit - Limit in milliseconds
 * @returns {Function} Throttled function
 */
export const throttle = (func, limit) => {
  let inThrottle

  return (...args) => {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}
