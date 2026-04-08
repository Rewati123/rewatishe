/**
 * 🎯 Client-Side Vendor OAuth Tokens Service
 * 
 * Client-side service for managing OAuth tokens for vendors
 * to access third-party APIs (Zoom, Google Meet) on their behalf.
 * 
 * This service handles:
 * - Storing new OAuth tokens
 * - Updating existing tokens
 * - Retrieving tokens for API calls
 * - Token refresh logic
 * - Secure token management with proper logging
 */

import { supabase, authUtils } from '@/lib/supabase'
import { clientLogger } from '@/lib/log/logger'

// Supported OAuth platforms
export const OAUTH_PLATFORMS = {
  ZOOM: 'zoom',
  GOOGLE: 'google'
}

/**
 * Get current authenticated user
 * @returns {Promise<{user: Object|null, error: string|null}>}
 */
async function getCurrentUser() {
  try {
    const result = await authUtils.getCurrentUser()
    if (!result.user) {
      throw new Error('User not authenticated')
    }
    return result.user
  } catch (error) {
    clientLogger.error({ error: error.message }, 'Failed to get current user')
    throw error
  }
}

/**
 * Store or update OAuth tokens for a vendor
 * @param {Object} params - Token parameters
 * @param {string} params.platform - Platform: 'zoom' or 'google'
 * @param {string} params.access_token - OAuth access token
 * @param {string} [params.refresh_token] - OAuth refresh token
 * @param {string} [params.expires_at] - Token expiration (ISO timestamp)
 * @param {string} [params.scope] - OAuth scopes granted
 * @param {string} [params.token_type] - Token type (default: 'Bearer')
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
export async function storeVendorOAuthToken({
  platform,
  access_token,
  refresh_token = null,
  expires_at = null,
  scope = null,
  token_type = 'Bearer'
}) {
  const operationId = `store-oauth-${platform}-${Date.now()}`
  
  try {
    // Validate inputs
    if (!platform || !access_token) {
      const error = 'Missing required parameters: platform and access_token'
      clientLogger.error({ operationId, platform, hasToken: !!access_token }, error)
      return { success: false, error }
    }

    if (!Object.values(OAUTH_PLATFORMS).includes(platform)) {
      const error = `Invalid platform: ${platform}. Must be 'zoom' or 'google'`
      clientLogger.error({ operationId, platform }, error)
      return { success: false, error }
    }

    // Get authenticated user
    const user = await getCurrentUser()
    // clientLogger.info({ 
    //   operationId, 
    //   userId: user.id, 
    //   platform,
    //   hasRefreshToken: !!refresh_token,
    //   expiresAt: expires_at 
    // }, `Storing OAuth token for vendor`)

    // Prepare token data
    const tokenData = {
      user_id: user.id,
      platform,
      access_token,
      refresh_token,
      expires_at: expires_at ? new Date(expires_at).toISOString() : null,
      scope,
      token_type,
      updated_at: new Date().toISOString()
    }

    // Use upsert to insert or update existing token
    const { data, error } = await supabase
      .from('vendor_oauth_tokens')
      .upsert(tokenData, {
        onConflict: 'user_id,platform',
        ignoreDuplicates: false
      })
      .select('id, platform, created_at, updated_at')
      .single()

    if (error) {
      clientLogger.error({ 
        operationId, 
        userId: user.id, 
        platform, 
        error: error.message,
        code: error.code 
      }, `Failed to store OAuth token`)
      return { success: false, error: error.message }
    }

    clientLogger.info({ 
      operationId, 
      userId: user.id, 
      platform, 
      tokenId: data.id 
    }, `Successfully stored OAuth token`)

    return { 
      success: true, 
      data: {
        ...data,
        expires_at,
        scope,
        token_type,
        is_expired: expires_at ? new Date(expires_at) <= new Date() : false
      }
    }

  } catch (error) {
    clientLogger.error({ 
      operationId, 
      platform, 
      error: error.message 
    }, `Error storing OAuth token`)
    return { success: false, error: error.message }
  }
}

/**
 * Retrieve OAuth token for a platform
 * @param {string} platform - Platform: 'zoom' or 'google'
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
export async function getVendorOAuthToken(platform) {
  const operationId = `get-oauth-${platform}-${Date.now()}`
  
  try {
    // Validate platform
    if (!Object.values(OAUTH_PLATFORMS).includes(platform)) {
      const error = `Invalid platform: ${platform}`
      clientLogger.error({ operationId, platform }, error)
      return { success: false, error }
    }

    // Get authenticated user
    const user = await getCurrentUser()
    clientLogger.info({ operationId, userId: user.id, platform }, `Retrieving OAuth token`)

    // Get token from database
    const { data, error } = await supabase
      .from('vendor_oauth_tokens')
      .select('*')
      .eq('user_id', user.id)
      .eq('platform', platform)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No token found
        clientLogger.info({ operationId, userId: user.id, platform }, `No OAuth token found`)
        return { success: false, error: 'No OAuth token found for this platform' }
      }
      
      clientLogger.error({ 
        operationId, 
        userId: user.id, 
        platform, 
        error: error.message,
        code: error.code 
      }, `Failed to retrieve OAuth token`)
      return { success: false, error: error.message }
    }

    // Check if token is expired
    const isExpired = data.expires_at && new Date(data.expires_at) <= new Date()
    
    clientLogger.info({ 
      operationId, 
      userId: user.id, 
      platform, 
      tokenId: data.id,
      isExpired,
      expiresAt: data.expires_at
    }, `Retrieved OAuth token`)

    return { 
      success: true, 
      data: {
        ...data,
        is_expired: isExpired
      }
    }

  } catch (error) {
    clientLogger.error({ 
      operationId, 
      platform, 
      error: error.message 
    }, `Error retrieving OAuth token`)
    return { success: false, error: error.message }
  }
}

/**
 * Delete OAuth token for a platform
 * @param {string} platform - Platform: 'zoom' or 'google'
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function deleteVendorOAuthToken(platform) {
  const operationId = `delete-oauth-${platform}-${Date.now()}`
  
  try {
    // Validate platform
    if (!Object.values(OAUTH_PLATFORMS).includes(platform)) {
      const error = `Invalid platform: ${platform}`
      clientLogger.error({ operationId, platform }, error)
      return { success: false, error }
    }

    // Get authenticated user
    const user = await getCurrentUser()
    clientLogger.info({ operationId, userId: user.id, platform }, `Deleting OAuth token`)

    // Delete token from database
    const { error } = await supabase
      .from('vendor_oauth_tokens')
      .delete()
      .eq('user_id', user.id)
      .eq('platform', platform)

    if (error) {
      clientLogger.error({ 
        operationId, 
        userId: user.id, 
        platform, 
        error: error.message,
        code: error.code 
      }, `Failed to delete OAuth token`)
      return { success: false, error: error.message }
    }

    clientLogger.info({ 
      operationId, 
      userId: user.id, 
      platform 
    }, `Successfully deleted OAuth token`)

    return { success: true }

  } catch (error) {
    clientLogger.error({ 
      operationId, 
      platform, 
      error: error.message 
    }, `Error deleting OAuth token`)
    return { success: false, error: error.message }
  }
}

/**
 * Get all OAuth tokens for the current user
 * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
 */
export async function getAllVendorOAuthTokens() {
  const operationId = `get-all-oauth-${Date.now()}`
  
  try {
    // Get authenticated user
    const user = await getCurrentUser()
    clientLogger.info({ operationId, userId: user.id }, `Retrieving all OAuth tokens`)

    // Get all tokens from database
    const { data, error } = await supabase
      .from('vendor_oauth_tokens')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      clientLogger.error({ 
        operationId, 
        userId: user.id, 
        error: error.message,
        code: error.code 
      }, `Failed to retrieve OAuth tokens`)
      return { success: false, error: error.message }
    }

    // Add expiration status to each token
    const tokensWithStatus = data.map(token => ({
      ...token,
      is_expired: token.expires_at && new Date(token.expires_at) <= new Date()
    }))

    clientLogger.info({ 
      operationId, 
      userId: user.id, 
      tokenCount: data.length,
      platforms: data.map(t => t.platform)
    }, `Retrieved all OAuth tokens`)

    return { 
      success: true, 
      data: tokensWithStatus
    }

  } catch (error) {
    clientLogger.error({ 
      operationId, 
      error: error.message 
    }, `Error retrieving all OAuth tokens`)
    return { success: false, error: error.message }
  }
}

/**
 * Check if user has a valid OAuth token for a platform
 * @param {string} platform - Platform: 'zoom' or 'google'
 * @returns {Promise<{success: boolean, hasValidToken: boolean, error?: string}>}
 */
export async function hasValidOAuthToken(platform) {
  const operationId = `check-oauth-${platform}-${Date.now()}`
  
  try {
    // Validate platform
    if (!Object.values(OAUTH_PLATFORMS).includes(platform)) {
      const error = `Invalid platform: ${platform}`
      clientLogger.error({ operationId, platform }, error)
      return { success: false, hasValidToken: false, error }
    }

    // Get token
    const result = await getVendorOAuthToken(platform)
    
    if (!result.success) {
      return { 
        success: true, 
        hasValidToken: false,
        error: result.error
      }
    }

    const hasValidToken = !result.data.is_expired
    
    clientLogger.info({ 
      operationId, 
      platform, 
      hasValidToken,
      isExpired: result.data.is_expired
    }, `Checked OAuth token validity`)

    return { 
      success: true, 
      hasValidToken,
      tokenData: result.data
    }

  } catch (error) {
    clientLogger.error({ 
      operationId, 
      platform, 
      error: error.message 
    }, `Error checking OAuth token validity`)
    return { success: false, hasValidToken: false, error: error.message }
  }
}

/**
 * Refresh OAuth token using refresh token
 * @param {string} platform - Platform: 'zoom' or 'google'
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
export async function refreshOAuthToken(platform) {
  const operationId = `refresh-oauth-${platform}-${Date.now()}`
  
  try {
    // Validate platform
    if (!Object.values(OAUTH_PLATFORMS).includes(platform)) {
      const error = `Invalid platform: ${platform}`
      clientLogger.error({ operationId, platform }, error)
      return { success: false, error }
    }

    // Get current user
    const user = await getCurrentUser()
    clientLogger.info({ operationId, userId: user.id, platform }, 'Starting OAuth token refresh')

    // Get current token
    const tokenResult = await getVendorOAuthToken(platform)
    if (!tokenResult.success) {
      return { success: false, error: 'No existing token found to refresh' }
    }

    const currentToken = tokenResult.data
    if (!currentToken.refresh_token) {
      return { 
        success: false, 
        error: 'No refresh token available. Please re-authenticate to get a new token.' 
      }
    }

    // Call refresh endpoint
    const refreshResult = await fetch('/api/oauth/refresh-token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        platform,
        refresh_token: currentToken.refresh_token
      })
    })

    if (!refreshResult.ok) {
      const errorData = await refreshResult.json()
      throw new Error(errorData.error || 'Failed to refresh token')
    }

    const newTokenData = await refreshResult.json()

    // Store the new token
    const storeResult = await storeVendorOAuthToken({
      platform,
      access_token: newTokenData.access_token,
      refresh_token: newTokenData.refresh_token || currentToken.refresh_token, // Keep old refresh token if new one not provided
      expires_at: newTokenData.expires_at,
      scope: newTokenData.scope || currentToken.scope,
      token_type: newTokenData.token_type || 'Bearer'
    })

    if (storeResult.success) {
      clientLogger.info({ 
        operationId, 
        userId: user.id, 
        platform,
        newExpiresAt: newTokenData.expires_at
      }, 'Successfully refreshed OAuth token')
      
      return { 
        success: true, 
        data: storeResult.data,
        refreshed: true
      }
    } else {
      throw new Error(`Failed to store refreshed token: ${storeResult.error}`)
    }

  } catch (error) {
    clientLogger.error({ 
      operationId, 
      platform, 
      error: error.message 
    }, `Error refreshing OAuth token`)
    
    return { 
      success: false, 
      error: error.message.includes('invalid_grant') || error.message.includes('expired') 
        ? 'Refresh token expired. Please re-authenticate to get a new token.'
        : error.message
    }
  }
}

/**
 * Get user's OAuth tokens for specific platforms
 * @param {Array<string>} platforms - Array of platforms to get tokens for
 * @returns {Promise<{success: boolean, data?: Object, error?: string}>}
 */
export async function getUserOAuthTokens(platforms = Object.values(OAUTH_PLATFORMS)) {
  const operationId = `get-user-tokens-${Date.now()}`
  
  try {
    clientLogger.info({ operationId, platforms }, 'Getting user OAuth tokens for platforms')
    
    const results = {}
    const errors = []
    
    // Get tokens for each platform
    for (const platform of platforms) {
      const result = await getVendorOAuthToken(platform)
      
      if (result.success) {
        results[platform] = result.data
      } else {
        errors.push({ platform, error: result.error })
        results[platform] = null
      }
    }
    
    clientLogger.info({ 
      operationId, 
      platforms, 
      foundTokens: Object.keys(results).filter(p => results[p] !== null),
      errorCount: errors.length
    }, 'Retrieved user OAuth tokens')
    
    return {
      success: true,
      data: results,
      errors: errors.length > 0 ? errors : undefined
    }
    
  } catch (error) {
    clientLogger.error({ 
      operationId, 
      platforms, 
      error: error.message 
    }, `Error getting user OAuth tokens`)
    return { success: false, error: error.message }
  }
}
