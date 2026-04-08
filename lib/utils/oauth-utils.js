/**
 * 🔧 OAuth Token Utilities
 * 
 * Helper functions for working with OAuth tokens
 * Includes validation, formatting, and security utilities
 */

import { logger } from '@/lib/log/logger'
import { OAUTH_PLATFORMS } from '@/lib/constants/oauth-constants'

/**
 * Validate OAuth token data before storage
 * @param {Object} tokenData - Token data to validate
 * @returns {Object} Validation result with success flag and errors
 */
export function validateOAuthTokenData(tokenData) {
  const errors = []
  
  // Required fields
  if (!tokenData.platform) {
    errors.push('Platform is required')
  }
  
  if (!tokenData.access_token) {
    errors.push('Access token is required')
  }
  
  // Platform validation
  const validPlatforms = ['zoom', 'google']
  if (tokenData.platform && !validPlatforms.includes(tokenData.platform)) {
    errors.push(`Platform must be one of: ${validPlatforms.join(', ')}`)
  }
  
  // Token format validation (basic checks)
  if (tokenData.access_token && typeof tokenData.access_token !== 'string') {
    errors.push('Access token must be a string')
  }
  
  if (tokenData.refresh_token && typeof tokenData.refresh_token !== 'string') {
    errors.push('Refresh token must be a string')
  }
  
  // Expiration date validation
  if (tokenData.expires_at) {
    const expirationDate = new Date(tokenData.expires_at)
    if (isNaN(expirationDate.getTime())) {
      errors.push('Expires at must be a valid ISO timestamp')
    } else if (expirationDate <= new Date()) {
      errors.push('Token expiration date cannot be in the past')
    }
  }
  
  return {
    success: errors.length === 0,
    errors
  }
}

/**
 * Sanitize token data for logging (remove sensitive information)
 * @param {Object} tokenData - Token data to sanitize
 * @returns {Object} Sanitized token data safe for logging
 */
export function sanitizeTokenDataForLogging(tokenData) {
  const sanitized = { ...tokenData }
  
  // Mask sensitive fields
  if (sanitized.access_token) {
    sanitized.access_token = `${sanitized.access_token.substring(0, 8)}...`
  }
  
  if (sanitized.refresh_token) {
    sanitized.refresh_token = `${sanitized.refresh_token.substring(0, 8)}...`
  }
  
  return sanitized
}

/**
 * Check if a token is expired or will expire soon
 * @param {string} expiresAt - ISO timestamp of token expiration
 * @param {number} bufferMinutes - Buffer time in minutes (default: 5)
 * @returns {Object} Expiration status
 */
export function checkTokenExpiration(expiresAt, bufferMinutes = 5) {
  if (!expiresAt) {
    return {
      isExpired: false,
      willExpireSoon: false,
      timeToExpiry: null
    }
  }
  
  const expirationDate = new Date(expiresAt)
  const now = new Date()
  const bufferTime = new Date(now.getTime() + (bufferMinutes * 60 * 1000))
  
  const isExpired = expirationDate <= now
  const willExpireSoon = expirationDate <= bufferTime && !isExpired
  const timeToExpiry = expirationDate.getTime() - now.getTime()
  
  return {
    isExpired,
    willExpireSoon,
    timeToExpiry: timeToExpiry > 0 ? timeToExpiry : 0,
    expiresIn: timeToExpiry > 0 ? Math.floor(timeToExpiry / 1000) : 0 // seconds
  }
}

/**
 * Generate a secure random state parameter for OAuth flows
 * @param {number} length - Length of the state string (default: 32)
 * @returns {string} Random state string
 */
export function generateOAuthState(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  
  return result
}

/**
 * Create OAuth authorization URL for different platforms
 * @param {string} platform - OAuth platform ('zoom' or 'google')
 * @param {Object} config - OAuth configuration
 * @returns {string} Authorization URL
 */
export function createOAuthAuthorizationUrl(platform, config) {
  const { clientId, redirectUri, scope, state } = config
  
  const baseUrls = {
    zoom: 'https://zoom.us/oauth/authorize',
    google: 'https://accounts.google.com/o/oauth2/v2/auth'
  }
  
  const baseUrl = baseUrls[platform]
  if (!baseUrl) {
    throw new Error(`Unsupported OAuth platform: ${platform}`)
  }
  
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: scope,
    state: state
  })
  
  // Platform-specific parameters
  if (platform === 'google') {
    params.append('access_type', 'offline') // To get refresh token
    params.append('prompt', 'consent') // Force consent screen
  }
  
  return `${baseUrl}?${params.toString()}`
}

/**
 * Parse OAuth callback parameters
 * @param {Object} searchParams - URL search parameters from OAuth callback
 * @returns {Object} Parsed OAuth callback data
 */
export function parseOAuthCallback(searchParams) {
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')
  const errorDescription = searchParams.get('error_description')
  
  return {
    success: !!code && !error,
    code,
    state,
    error,
    errorDescription
  }
}

/**
 * Get platform-specific token endpoint URLs
 * @param {string} platform - OAuth platform
 * @returns {string} Token endpoint URL
 */
export function getTokenEndpoint(platform) {
  const endpoints = {
    zoom: 'https://zoom.us/oauth/token',
    google: 'https://oauth2.googleapis.com/token'
  }
  
  return endpoints[platform]
}

/**
 * Get platform-specific user info endpoint URLs
 * @param {string} platform - OAuth platform
 * @returns {string} User info endpoint URL
 */
export function getUserInfoEndpoint(platform) {
  const endpoints = {
    zoom: 'https://api.zoom.us/v2/users/me',
    google: 'https://www.googleapis.com/oauth2/v2/userinfo'
  }
  
  return endpoints[platform]
}

/**
 * Log OAuth operation for audit trail
 * @param {string} operation - Operation type
 * @param {string} platform - OAuth platform
 * @param {string} userId - User ID
 * @param {Object} metadata - Additional metadata
 */
export function logOAuthOperation(operation, platform, userId, metadata = {}) {
  logger.info({
    operation,
    platform,
    userId,
    timestamp: new Date().toISOString(),
    ...metadata
  }, `OAuth operation: ${operation}`)
}

/**
 * Validate OAuth scopes for a platform
 * @param {string} platform - OAuth platform
 * @param {string} scopes - Space-separated scopes string
 * @returns {Object} Validation result
 */
export function validateOAuthScopes(platform, scopes) {
  const validScopes = {
    zoom: [
      'meeting:write',
      'meeting:read',
      'user:read',
      'webinar:write',
      'webinar:read'
    ],
    google: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/calendar.events',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile'
    ]
  }
  
  const platformScopes = validScopes[platform]
  if (!platformScopes) {
    return {
      success: false,
      error: `Unknown platform: ${platform}`
    }
  }
  
  const requestedScopes = scopes.split(' ').filter(s => s.trim())
  const invalidScopes = requestedScopes.filter(scope => !platformScopes.includes(scope))
  
  return {
    success: invalidScopes.length === 0,
    validScopes: requestedScopes.filter(scope => platformScopes.includes(scope)),
    invalidScopes,
    allValidScopes: platformScopes
  }
}
