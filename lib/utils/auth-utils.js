/**
 * Authentication utilities for form validation and formatting
 */

// Email validation regex
export const EMAIL_REGEX = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/

/**
 * Validate email address
 * @param {string} email - Email address to validate
 * @returns {boolean} - Whether email is valid
 */
export const validateEmail = (email) => {
  if (!email || typeof email !== 'string') return false
  return EMAIL_REGEX.test(email.toLowerCase().trim())
}

/**
 * Validate phone number using E.164 rules
 * @param {string} phone - Phone number to validate
 * @returns {boolean} - Whether phone number is valid
 */
export const validatePhone = (phone) => {
  if (!phone || typeof phone !== 'string') return false
  return /^\+[1-9]\d{6,14}$/.test(phone.trim())
}

/**
 * Format phone number for Supabase (E.164)
 * @param {string} phone - Phone number to format
 * @returns {string} - Formatted phone number with + prefix
 */
export const formatPhoneForSupabase = (phone) => {
  if (!phone) return ''
  const digits = String(phone).replace(/[^\d]/g, '')
  if (!digits) return ''
  return `+${digits}`
}

/**
 * Format phone number for display – keep E.164 by default
 * @param {string} phone - Phone number to format
 * @returns {string} - Formatted phone number for display
 */
export const formatPhoneForDisplay = (phone) => {
  if (!phone) return ''
  const trimmed = phone.trim()
  return trimmed
}

/**
 * Get authentication error message
 * @param {string} error - Raw error message from Supabase
 * @param {string} type - Auth type ('email' or 'phone')
 * @returns {string} - User-friendly error message
 */
export const getAuthErrorMessage = (error, type = 'email') => {
  if (!error) return ''
  
  const errorLower = error.toLowerCase()
  
  // Common error patterns
  if (errorLower.includes('invalid_grant') || errorLower.includes('invalid_credentials')) {
    return 'Invalid verification code. Please try again.'
  }
  
  if (errorLower.includes('too_many_requests')) {
    return 'Too many requests. Please wait a moment before trying again.'
  }
  
  if (errorLower.includes('expired')) {
    return 'Verification code has expired. Please request a new one.'
  }
  
  if (type === 'phone') {
    if (errorLower.includes('sms') || errorLower.includes('phone')) {
      return 'SMS service is not configured. Please use email authentication or contact support.'
    }
  }
  
  if (type === 'email') {
    if (errorLower.includes('email')) {
      return 'Unable to send email. Please check your email address and try again.'
    }
  }
  
  // Return original error if no pattern matches
  return error
}

/**
 * Check if phone number country supports SMS
 * @param {string} phone - Phone number with country code
 * @returns {boolean} - Whether SMS is supported for this country
 */
export const isPhoneSMSSupported = (phone) => {
  if (!phone) return false
  
  // This is a basic check - in production, you'd want a more comprehensive list
  // Based on common SMS-supported countries
  const supportedCountryCodes = [
    '+1',   // US/Canada
    '+44',  // UK
    '+91',  // India
    '+61',  // Australia
    '+49',  // Germany
    '+33',  // France
    '+34',  // Spain
    '+39',  // Italy
    '+81',  // Japan
    '+82',  // South Korea
    '+86',  // China
    '+55',  // Brazil
    '+52',  // Mexico
    '+27',  // South Africa
  ]
  
  return supportedCountryCodes.some(code => phone.startsWith(code))
}
