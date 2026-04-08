/**
 * 🔄 OAuth Auto-Refresh Utility
 * 
 * Utility functions for automatically refreshing OAuth tokens
 * when they're expired during booking/meeting creation
 */

import { refreshOAuthToken, getVendorOAuthToken } from '@/lib/services/client/vendor-oauth-service'
import { clientLogger } from '@/lib/logger'

/**
 * Get a valid OAuth token for a platform, refreshing if necessary
 * This is the main function to use before making API calls
 * @param {string} platform - Platform: 'zoom' or 'google'
 * @returns {Promise<{success: boolean, token?: Object, error?: string}>}
 */
export async function getValidOAuthToken(platform) {
  const operationId = `get-valid-token-${platform}-${Date.now()}`
  
  try {
    clientLogger.info({ operationId, platform }, 'Getting valid OAuth token')
    
    // Get current token
    const tokenResult = await getVendorOAuthToken(platform)
    if (!tokenResult.success) {
      return { 
        success: false, 
        error: `No ${platform} token found. Please connect your ${platform} account first.` 
      }
    }

    const token = tokenResult.data
    const isExpired = token.expires_at && new Date(token.expires_at) <= new Date()

    // If token is valid, return it
    if (!isExpired) {
      clientLogger.info({ operationId, platform }, 'Token is valid, returning current token')
      return { success: true, token }
    }

    // Token is expired, try to refresh if we have a refresh token
    if (!token.refresh_token) {
      return { 
        success: false, 
        error: `${platform} token is expired and no refresh token is available. Please re-authenticate.` 
      }
    }

    clientLogger.info({ operationId, platform }, 'Token expired, attempting refresh')
    
    // Attempt to refresh the token
    const refreshResult = await refreshOAuthToken(platform)
    if (refreshResult.success) {
      clientLogger.info({ operationId, platform }, 'Token refreshed successfully')
      return { success: true, token: refreshResult.data }
    } else {
      clientLogger.error({ operationId, platform, error: refreshResult.error }, 'Token refresh failed')
      return { 
        success: false, 
        error: `Failed to refresh ${platform} token: ${refreshResult.error}` 
      }
    }

  } catch (error) {
    clientLogger.error({ operationId, platform, error: error.message }, 'Error getting valid OAuth token')
    return { success: false, error: error.message }
  }
}

/**
 * Check if a platform has a valid or refreshable token
 * @param {string} platform - Platform: 'zoom' or 'google'
 * @returns {Promise<{hasValidToken: boolean, canRefresh: boolean, error?: string}>}
 */
export async function checkTokenAvailability(platform) {
  try {
    const tokenResult = await getVendorOAuthToken(platform)
    if (!tokenResult.success) {
      return { hasValidToken: false, canRefresh: false }
    }

    const token = tokenResult.data
    const isExpired = token.expires_at && new Date(token.expires_at) <= new Date()
    const hasRefreshToken = !!token.refresh_token

    return {
      hasValidToken: !isExpired,
      canRefresh: isExpired && hasRefreshToken,
      isExpired: isExpired,
      hasRefreshToken: hasRefreshToken
    }

  } catch (error) {
    return { 
      hasValidToken: false, 
      canRefresh: false, 
      error: error.message 
    }
  }
}

/**
 * Auto-refresh tokens for multiple platforms
 * Useful for batch operations or pre-emptive refresh
 * @param {Array<string>} platforms - Array of platforms to refresh
 * @returns {Promise<{success: boolean, results?: Object, errors?: Array}>}
 */
export async function autoRefreshTokens(platforms = ['zoom', 'google']) {
  const results = {}
  const errors = []

  for (const platform of platforms) {
    try {
      const tokenResult = await getValidOAuthToken(platform)
      results[platform] = tokenResult
      
      if (!tokenResult.success) {
        errors.push({ platform, error: tokenResult.error })
      }
    } catch (error) {
      const errorMsg = `Error refreshing ${platform}: ${error.message}`
      results[platform] = { success: false, error: errorMsg }
      errors.push({ platform, error: errorMsg })
    }
  }

  return {
    success: errors.length === 0,
    results,
    errors: errors.length > 0 ? errors : undefined
  }
}
