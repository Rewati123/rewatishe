export const AUTH_CONFIG = {
  OTP_LENGTH: 6,
  RATE_LIMIT: {
    MAX_ATTEMPTS: 5,
    WINDOW_MINUTES: 15,
  },
  SESSION_DURATION: 24 * 60 * 60 * 1000, // 24 hours
  REDIRECT_URLS: {
    AFTER_AUTH: "/feed", // Changed from "/dashboard" to "/feed"
    AFTER_LOGOUT: "/auth/signin",
  },
}

export const AUTH_MESSAGES = {
  OTP_SENT: "Check your email for the verification code",
  OTP_INVALID: "Invalid verification code. Please try again.",
  OTP_EXPIRED: "Verification code has expired. Please request a new one.",
  RATE_LIMITED: "Too many attempts. Please try again later.",
  EMAIL_REQUIRED: "Email address is required",
  EMAIL_INVALID: "Please enter a valid email address",
  GENERIC_ERROR: "Something went wrong. Please try again.",
  SIGNIN_SUCCESS: "Welcome back!",
  SIGNUP_SUCCESS: "Account created successfully!",
}

/**
 * Validate email address
 * @param {string} email - Email to validate
 * @returns {boolean} Whether email is valid
 */
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Validate OTP code
 * @param {string} otp - OTP to validate
 * @returns {boolean} Whether OTP is valid
 */
export const validateOTP = (otp) => {
  return /^\d{6}$/.test(otp)
}

/**
 * Format OTP input
 * @param {string} value - Input value
 * @returns {string} Formatted OTP
 */
export const formatOTP = (value) => {
  return value.replace(/\D/g, "").slice(0, AUTH_CONFIG.OTP_LENGTH)
}

/**
 * Get user-friendly error message
 * @param {string} error - Error message
 * @returns {string} User-friendly error message
 */
export const getAuthErrorMessage = (error) => {
  const errorMap = {
    "Invalid login credentials": "Invalid email or verification code",
    "Email not confirmed": "Please check your email and click the confirmation link",
    "Token has expired or is invalid": AUTH_MESSAGES.OTP_EXPIRED,
    "For security purposes, you can only request this once every 60 seconds": AUTH_MESSAGES.RATE_LIMITED,
  }

  return errorMap[error] || AUTH_MESSAGES.GENERIC_ERROR
}

/**
 * Check if URL is valid redirect URL
 * @param {string} url - URL to validate
 * @returns {boolean} Whether URL is valid
 */
export const isValidRedirectUrl = (url) => {
  try {
    const parsedUrl = new URL(url, window.location.origin)
    return parsedUrl.origin === window.location.origin
  } catch {
    return false
  }
}

/**
 * Get redirect URL from query params or fallback
 * @param {string} fallback - Fallback URL
 * @returns {string} Redirect URL
 */
export const getRedirectUrl = (fallback = AUTH_CONFIG.REDIRECT_URLS.AFTER_AUTH) => {
  if (typeof window === "undefined") return fallback

  const urlParams = new URLSearchParams(window.location.search)
  const redirectTo = urlParams.get("redirect_to")

  if (redirectTo && isValidRedirectUrl(redirectTo)) {
    return redirectTo
  }

  return fallback
}

/**
 * Generate device fingerprint for security
 * @returns {string} Device fingerprint
 */
export const generateDeviceFingerprint = () => {
  if (typeof window === "undefined") return "server"

  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  ctx?.fillText("fingerprint", 10, 10)

  const fingerprint = [
    navigator.userAgent,
    navigator.language,
    screen.width + "x" + screen.height,
    new Date().getTimezoneOffset(),
    canvas.toDataURL(),
  ].join("|")

  return btoa(fingerprint).slice(0, 32)
}
