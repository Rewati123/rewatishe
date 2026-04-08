"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import PostComposerTrigger from "./post-composer-trigger"
import MobilePostComposer from "./mobile-post-composer"
import { useAuthStore } from "@/stores/authStore"
import { useRealtimeMutations } from "@/hooks/useRealtimeData"

export default function EnhancedPostComposerMain({ className = "", onPostCreated }) {
  const router = useRouter()
  const { isAuthenticated, user } = useAuthStore()
  const { createPost } = useRealtimeMutations()
  const [isMobile, setIsMobile] = useState(false)
  const [showMobileComposer, setShowMobileComposer] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Authentication is handled by parent SmartAuthGuard, no need to redirect here

  const handlePostCreated = async (postData) => {
    try {
      // Create post in Supabase with real-time updates
      const newPostData = {
        author_id: user?.id,
        content: postData.content,
        type: postData.type || 'text',
        visibility: postData.visibility || 'public',
        mediaFiles: postData.mediaFiles || [], // Pass media files for upload
        attachments: postData.attachments || [],
        poll_data: postData.poll || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      const result = await createPost(newPostData)

      if (result.success) {
        // Real-time updates will automatically show the new post
        showPostSuccess()
        if (onPostCreated) {
          onPostCreated(result.data)
        }
      } else {
        console.error('Failed to create post:', result.error)
        throw new Error(result.error || 'Failed to create post')
      }
    } catch (error) {
      console.error('Error creating post:', error)
      throw error // Re-throw so modal can handle it
    }
  }

  const showPostSuccess = () => {
    // You could show a toast notification here
    console.log('Post created successfully!')
  }

  // Authentication is handled by parent component, always render if we get here
  // No need to check authentication state

  return (
    <div className={className}>
      {/* Desktop Post Composer Trigger */}
      <div className="hidden md:block">
        <PostComposerTrigger onPostCreated={handlePostCreated} />
      </div>

      {/* Mobile Post Composer Trigger */}
      <div className="md:hidden">
        <div
          onClick={() => setShowMobileComposer(true)}
          className="fixed bottom-20 right-4 z-40"
        >
          <button className="w-14 h-14 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Post Composer Modal */}
      <MobilePostComposer
        isOpen={showMobileComposer}
        onClose={() => setShowMobileComposer(false)}
        onPost={handlePostCreated}
      />
    </div>
  )
}
