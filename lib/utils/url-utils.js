/**
 * URL utilities for Next.js applications
 * Provides safe alternatives to window.location usage
 */

/**
 * Get the current origin safely
 * Falls back to a default in SSR context
 */
export const getOrigin = () => {
  if (typeof window !== 'undefined' && window.location) {
    return window.location.origin
  }
  
  // Fallback for SSR or when window is not available
  // In production, you might want to use an environment variable
  return process.env.NEXT_PUBLIC_APP_URL || 'https://app.sheconomy.com'
}

/**
 * Build a complete URL from a path
 * @param {string} path - The path to append to the origin
 * @returns {string} Complete URL
 */
export const buildUrl = (path) => {
  const origin = getOrigin()
  // Ensure path starts with /
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${origin}${normalizedPath}`
}

/**
 * Get the current pathname safely
 * @returns {string} Current pathname or fallback
 */
export const getPathname = () => {
  if (typeof window !== 'undefined' && window.location) {
    return window.location.pathname
  }
  return '/'
}

/**
 * Get the current hostname safely
 * @returns {string} Current hostname or fallback
 */
export const getHostname = () => {
  if (typeof window !== 'undefined' && window.location) {
    return window.location.hostname
  }
  return 'localhost'
}

/**
 * Check if a URL is external (different origin)
 * @param {string} url - URL to check
 * @returns {boolean} True if external
 */
export const isExternalUrl = (url) => {
  try {
    const urlObj = new URL(url, getOrigin())
    return urlObj.origin !== getOrigin()
  } catch {
    return false
  }
}
