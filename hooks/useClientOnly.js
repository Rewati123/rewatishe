'use client'

import { useState, useEffect } from 'react'

/**
 * Hook to detect if we're running on the client side
 * Useful for preventing hydration mismatches
 */
export function useIsClient() {
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  return isClient
}

/**
 * Hook for client-only operations
 * Returns the value only after client-side hydration
 */
export function useClientValue(clientValue, serverValue = null) {
  const isClient = useIsClient()
  return isClient ? clientValue : serverValue
}

/**
 * Hook for safely accessing browser APIs
 * Returns null during SSR, actual value on client
 */
export function useBrowserAPI(apiAccess, dependencies = []) {
  const [value, setValue] = useState(null)
  const isClient = useIsClient()

  useEffect(() => {
    if (isClient && typeof apiAccess === 'function') {
      try {
        const result = apiAccess()
        setValue(result)
      } catch (error) {
        console.warn('Browser API access failed:', error)
        setValue(null)
      }
    }
  }, [isClient, ...dependencies])

  return value
}

/**
 * Hook for user agent detection (client-safe)
 */
export function useUserAgent() {
  return useBrowserAPI(() => navigator.userAgent, [])
}

/**
 * Hook for screen dimensions (client-safe)
 */
export function useScreen() {
  return useBrowserAPI(() => ({
    width: screen.width,
    height: screen.height,
    availWidth: screen.availWidth,
    availHeight: screen.availHeight,
    colorDepth: screen.colorDepth,
    pixelDepth: screen.pixelDepth
  }), [])
}

/**
 * Hook for location information (client-safe)
 */
export function useLocation() {
  return useBrowserAPI(() => ({
    href: window.location.href,
    origin: window.location.origin,
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash,
    hostname: window.location.hostname,
    port: window.location.port,
    protocol: window.location.protocol
  }), [])
}

/**
 * Hook for online/offline status
 */
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(true) // Default to online for SSR
  const isClient = useIsClient()

  useEffect(() => {
    if (!isClient) return

    setIsOnline(navigator.onLine)

    const handleOnline = () => setIsOnline(true)
    const handleOffline = () => setIsOnline(false)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [isClient])

  return isOnline
}
