/**
 * OAuth Callback Wrapper Component
 * 
 * Ensures the OAuth store is properly hydrated before processing callbacks
 */

'use client'

import { useEffect, useState } from 'react'
import useOAuthStore from '@/stores/oauthStore'

export default function OAuthCallbackWrapper({ children, platform }) {
  const [isHydrated, setIsHydrated] = useState(false)
  const { isOAuthFlow, oauthState } = useOAuthStore()

  useEffect(() => {
    // Give the store time to hydrate from localStorage
    const timer = setTimeout(() => {
      setIsHydrated(true)
    }, 100)

    return () => clearTimeout(timer)
  }, [])

  // Show loading while store hydrates
  if (!isHydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <h2 className="text-xl font-semibold mt-4">Initializing OAuth...</h2>
          <p className="text-gray-600 mt-2">Please wait while we prepare the authorization.</p>
        </div>
      </div>
    )
  }

  return children
}
