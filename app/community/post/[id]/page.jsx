"use client"

import { useParams } from 'next/navigation'
import { useState, useEffect } from 'react'
import { enhancedPostService } from '@/lib/services/community/enhanced-post-service'
import SHEconomyPostCard from "@/components/Community/feed/sheconomy-post-card"
import SHEconomySidebar from "@/components/Community/layout/sheconomy-sidebar"
import SHEconomySuggestionsSidebar from "@/components/Community/layout/sheconomy-suggestions-sidebar"
import useAuthStore from "@/stores/authStore"

// Simple CTA panel shown to guests instead of the auth-gated sidebars
function GuestJoinPanel({ onLogin }) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 space-y-3">
      <h3 className="font-semibold text-gray-900 text-sm">Join SHEconomy</h3>
      <p className="text-xs text-gray-500">
        Connect with women entrepreneurs, share experiences and grow your network.
      </p>
      <button
        onClick={onLogin}
        className="w-full bg-pink-600 hover:bg-pink-700 text-white text-sm font-medium py-2 px-4 rounded-md transition-colors"
      >
        Sign in
      </button>
      <a
        href="/auth/register"
        className="block w-full text-center border border-pink-600 text-pink-600 hover:bg-pink-50 text-sm font-medium py-2 px-4 rounded-md transition-colors"
      >
        Create account
      </a>
    </div>
  )
}

export default function PostPage() {
  const { id } = useParams()
  const [post, setPost] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  // Read auth state WITHOUT triggering any route-protection hooks
  const { isAuthenticated, hasInitialized, setShowLoginModal, setRedirectUrl } = useAuthStore()

  const handleLoginClick = () => {
    setRedirectUrl(window.location.pathname)
    setShowLoginModal(true)
  }

  useEffect(() => {
    const fetchPost = async () => {
      if (!id) {
        setError('No post ID provided')
        setIsLoading(false)
        return
      }
      
      setIsLoading(true)
      setError(null)
      
      try {
        const result = await enhancedPostService.getPostById(id)
        
        if (result.success && result.data) {
          console.log('✅ Post loaded with user:', result.data.author)
          setPost(result.data)
          setError(null)
        } else {
          setError(result.error || 'Post not found')
          setPost(null)
        }
      } catch (err) {
        console.error('Error fetching post:', err)
        setError(`Failed to load post: ${err.message || 'Unknown error'}`)
        setPost(null)
      } finally {
        setIsLoading(false)
      }
    }

    fetchPost()
  }, [id])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Loading post...</p>
        </div>
      </div>
    )
  }

  if (error || !post) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Post not found</h1>
          <p className="text-gray-600 mb-4">
            {error || "The post you're looking for doesn't exist or has been removed."}
          </p>
          <a
            href="/community"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            ← Back to Community
          </a>
          <div className="mt-4 text-xs text-gray-500">Post ID: {id}</div>
        </div>
      </div>
    )
  }

  // Only mount the auth-gated sidebar components when the user is confirmed
  // authenticated — this prevents their internal hooks from triggering login
  // modals / redirects for public (unauthenticated) visitors.
  const showFullSidebars = hasInitialized && isAuthenticated

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="w-full px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-20 lg:pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 max-w-screen-2xl mx-auto">

          {/* Left Sidebar */}
          <div className="lg:col-span-3">
            <div className="sticky top-4">
              {showFullSidebars ? (
                <SHEconomySidebar />
              ) : (
                <GuestJoinPanel onLogin={handleLoginClick} />
              )}
            </div>
          </div>

          {/* Center Post */}
          <div className="lg:col-span-6">
            <div className="p-2 sm:p-4">
              <SHEconomyPostCard post={post} />
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-3">
            <div className="sticky top-4">
              {showFullSidebars ? (
                <SHEconomySuggestionsSidebar />
              ) : (
                <GuestJoinPanel onLogin={handleLoginClick} />
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}