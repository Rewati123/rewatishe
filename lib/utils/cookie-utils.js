/**
 * Cookie utilities for client-side operations
 * Following coding standards: client-side only, SOLID principles
 */

/**
 * Get Supabase project reference from URL
 * @returns {string|null} - Project reference or null
 */
export const getSupabaseProjectRef = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  return supabaseUrl ? supabaseUrl.match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1] : null
}

/**
 * Parse all cookies into object
 * @returns {Object} - Cookies object
 */
export const parseCookies = () => {
  if (typeof window === 'undefined') return {}
  
  return document.cookie.split('; ').reduce((acc, cookie) => {
    const [name, value] = cookie.split('=')
    if (name && value) {
      acc[name] = value
    }
    return acc
  }, {})
}

/**
 * Set cookie with standard options
 * @param {string} name - Cookie name
 * @param {string} value - Cookie value
 * @param {Object} options - Cookie options
 */
export const setCookie = (name, value, options = {}) => {
  if (typeof window === 'undefined') return
  
  const expires = new Date()
  expires.setTime(expires.getTime() + (options.days || 7) * 24 * 60 * 60 * 1000)
  
  const secure = window.location.protocol === 'https:' ? 'Secure' : ''
  const cookieString = `${name}=${encodeURIComponent(value)}; expires=${expires.toUTCString()}; path=/; SameSite=Lax; ${secure}`
  
  document.cookie = cookieString
}

/**
 * Clear cookie by setting expiration to past
 * @param {string} name - Cookie name
 */
export const clearCookie = (name) => {
  if (typeof window === 'undefined') return
  
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax`
}

/**
 * Get auth tokens from cookies
 * @returns {Object} - Token information
 */
export const getAuthTokensFromCookies = () => {
  const cookies = parseCookies()
  const projectRef = getSupabaseProjectRef()
  
  let accessToken = null
  let refreshToken = null
  
  // Check project-specific cookies first
  if (projectRef) {
    accessToken = cookies[`sb-${projectRef}-auth-token`]
    refreshToken = cookies[`sb-${projectRef}-refresh-token`] || 
                   cookies[`sb-${projectRef}-auth-token-code-verifier`]
  }
  
  // Fallback to generic cookies
  if (!accessToken) {
    accessToken = cookies['sb-access-token'] || cookies['supabase-auth-token']
  }
  if (!refreshToken) {
    refreshToken = cookies['sb-refresh-token'] || cookies['supabase-refresh-token']
  }
  
  // Decode values
  try {
    if (accessToken) accessToken = decodeURIComponent(accessToken)
    if (refreshToken) refreshToken = decodeURIComponent(refreshToken)
  } catch (error) {
    console.warn('Failed to decode auth tokens:', error.message)
    return { hasTokens: false, accessToken: null, refreshToken: null }
  }
  
  return {
    hasTokens: !!(accessToken && refreshToken),
    accessToken,
    refreshToken,
    projectRef
  }
}

/**
 * Store session data in cookies
 * @param {Object} session - Supabase session object
 */
export const storeSessionInCookies = (session) => {
  if (!session) return
  
  const projectRef = getSupabaseProjectRef()
  
  // Store access token with longer expiry for OTP sessions
  if (session.access_token) {
    const options = { days: 7 } // Extend expiry to 7 days
    if (projectRef) {
      setCookie(`sb-${projectRef}-auth-token`, session.access_token, options)
    }
    setCookie('sb-access-token', session.access_token, options)
  }
  
  // Store refresh token with longer expiry
  if (session.refresh_token) {
    const options = { days: 30 } // Refresh tokens live longer
    if (projectRef) {
      setCookie(`sb-${projectRef}-refresh-token`, session.refresh_token, options)
    }
    setCookie('sb-refresh-token', session.refresh_token, options)
  }
  
  // Store user data
  if (session.user) {
    const userData = {
      id: session.user.id,
      email: session.user.email,
      role: session.user.role,
      aud: session.user.aud
    }
    setCookie('sb-user-data', JSON.stringify(userData), { days: 7 })
  }
  
  console.log('🍪 Session stored in cookies successfully', {
    hasAccessToken: !!session.access_token,
    hasRefreshToken: !!session.refresh_token,
    userId: session.user?.id
  })
}

/**
 * Clear all auth cookies
 */
export const clearAuthCookies = () => {
  const projectRef = getSupabaseProjectRef()
  
  // Clear project-specific cookies
  if (projectRef) {
    clearCookie(`sb-${projectRef}-auth-token`)
    clearCookie(`sb-${projectRef}-refresh-token`)
    clearCookie(`sb-${projectRef}-auth-token-code-verifier`)
  }
  
  // Clear generic cookies
  clearCookie('sb-access-token')
  clearCookie('sb-refresh-token')
  clearCookie('sb-user-data')
  clearCookie('supabase-auth-token')
  clearCookie('supabase-refresh-token')
}
