"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import useAuthStore from '@/stores/authStore'

export default function AuthWrapper({ children, requireAuth = false }) {
  const [isReady, setIsReady] = useState(false)
  const { isAuthenticated, hasInitialized, isInitializing } = useAuthStore()
  const router = useRouter()

  useEffect(() => {
    // Wait for auth to initialize
    if (hasInitialized && !isInitializing) {
      if (requireAuth && !isAuthenticated) {
        // Add login parameter to current URL
        const currentUrl = window.location.pathname + window.location.search
        const loginUrl = currentUrl.includes('?') 
          ? `${currentUrl}&login=1` 
          : `${currentUrl}?login=1`
        router.replace(loginUrl)
        return
      }
      setIsReady(true)
    }
  }, [isAuthenticated, hasInitialized, isInitializing, requireAuth, router])

  // Show loading while auth is initializing
  if (!hasInitialized || isInitializing) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Loading...</p>
        </div>
      </div>
    )
  }

  // If requireAuth is true and user is not authenticated, don't render children
  // (router.replace will handle redirect)
  if (requireAuth && !isAuthenticated && isReady) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Authentication Required</h1>
          <p className="text-gray-600 mb-4">Please log in to view this content.</p>
        </div>
      </div>
    )
  }

  // Render children when ready
  return isReady ? children : (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
        <p className="text-gray-600 mt-4">Loading...</p>
      </div>
    </div>
  )
}