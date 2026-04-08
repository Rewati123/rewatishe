/**
 * Google OAuth Callback Handler
 * Handles OAuth authorization code from Google and exchanges it for tokens
 */

'use client'

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import useOAuthStore from '@/stores/oauthStore'

function GoogleOAuthCallbackContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { handleOAuthCallback, handleOAuthCallbackManual, storeToken } = useOAuthStore()
  const [status, setStatus] = useState({ loading: true, error: null, success: false })
  const [callbackResult, setCallbackResult] = useState(null)
  useEffect(() => {
    const processCallback = async () => {
      try {
        // console.log('Processing OAuth callback...')
        // console.log('Current URL:', window.location.href)
        // console.log('Redirect URI from env:', process.env.NEXT_PUBLIC_GOOGLE_OAUTH_REDIRECT_URI)
          // Handle OAuth callback - try main handler first, fallback to manual if needed
        let result = await handleOAuthCallback(searchParams)
        
        // If the main handler fails due to state issues, try manual handler
        if (!result.success && result.error?.includes('OAuth state')) {
          console.log('Primary callback failed, trying manual handler...')
          result = await handleOAuthCallbackManual(searchParams, 'google')
        }
        
        setCallbackResult(result)
        if (!result.success) {
          console.error('OAuth callback failed:', result.error)
          setStatus({ loading: false, error: result.error, success: false })
          return
        }


        console.log('OAuth callback successful, exchanging code for tokens...')        // Exchange authorization code for tokens
        // Use the current URL as redirect URI if env var is not set
        const redirectUri = process.env.NEXT_PUBLIC_GOOGLE_OAUTH_REDIRECT_URI || 
                           `${window.location.origin}/oauth/callback/google`
        
        console.log('Using redirect URI:', redirectUri)
        
        const tokenResponse = await fetch('/api/oauth/exchange-token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            platform: 'google',
            code: result.code,
            redirectUri: redirectUri
          })
        })

        const tokenData = await tokenResponse.json()
        
        if (!tokenResponse.ok) {
          throw new Error(tokenData.error || 'Token exchange failed')
        }

        // Store the tokens
        const storeResult = await storeToken({
          platform: 'google',
          access_token: tokenData.access_token,
          refresh_token: tokenData.refresh_token,
          expires_at: tokenData.expires_at,
          scope: tokenData.scope,          token_type: tokenData.token_type || 'Bearer'
        })
        
        if (storeResult.success) {
          setStatus({ loading: false, error: null, success: true })
          // Get return URL from callback result, fallback to /create-listing
          const returnUrl = callbackResult?.returnUrl || '/create-listing'
          // Redirect back to original page after 2 seconds
          setTimeout(() => {
            router.push(returnUrl)
          }, 2000)
        } else {
          setStatus({ loading: false, error: storeResult.error, success: false })
        }

      } catch (error) {
        console.error('OAuth callback error:', error)
        setStatus({ loading: false, error: error.message, success: false })
      }
    }

    processCallback()
  }, [searchParams, handleOAuthCallback, storeToken, router])

  if (status.loading) {
    return (
      <div className="min-h-screen flex flex-col w-screen pb-16 xl:pb-0 bg-background text-foreground transition-colors duration-300">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-500 mx-auto"></div>
            <h2 className="text-xl font-semibold mt-4">Processing Google Authorization...</h2>
            <p className="text-gray-600 mt-2">Please wait while we complete the setup.</p>
          </div>
        </div>
      </div>
    )
  }

  if (status.error) {
    return (
      <div className="min-h-screen flex flex-col w-screen pb-16 xl:pb-0 bg-background text-foreground transition-colors duration-300">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md">
            <div className="text-red-500 text-6xl mb-4">⚠️</div>
            <h2 className="text-xl font-semibold text-red-600 mb-2">Authorization Failed</h2>
            <p className="text-gray-700 mb-4">{status.error}</p>
            <button
              onClick={() => {
                const returnUrl = callbackResult?.returnUrl || '/vendor/oauth'
                router.push(returnUrl)
              }}
              className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (status.success) {
    return (
      <div className="min-h-screen flex flex-col w-screen pb-16 xl:pb-0 bg-background text-foreground transition-colors duration-300">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-green-500 text-6xl mb-4">✅</div>
            <h2 className="text-xl font-semibold text-green-600 mb-2">Google Account Connected!</h2>
            <p className="text-gray-700 mb-4">You can now create Google Calendar events automatically.</p>
            <p className="text-sm text-gray-500">Redirecting back to OAuth management...</p>
          </div>
        </div>
      </div>
    )
  }

  return null
}

export default function GoogleOAuthCallback() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex flex-col w-screen pb-16 xl:pb-0 bg-background text-foreground transition-colors duration-300">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Processing OAuth callback...</p>
          </div>
        </div>
      </div>
    }>
      <GoogleOAuthCallbackContent />
    </Suspense>
  );
}
