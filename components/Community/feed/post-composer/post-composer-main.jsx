"use client"

import { useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import useFeedStore from "@/stores/community/feed-store"
import useAuthStore from "@/stores/authStore"
import { useIsMobile } from "@/hooks/use-mobile"
import PostComposerQuickActions from "./post-composer-quick-actions"
import PostComposerForm from "./post-composer-form"

/**
 * Main Post Composer Component
 * Handles the overall post creation flow and modal management
 */
export default function PostComposerMain() {
 const { profile } = useAuthStore()
  const isMobile = useIsMobile()
  const { composerOpen, closeComposer, clearComposerError } = useFeedStore()

  // State for composer modal
  const [showFullComposer, setShowFullComposer] = useState(false)
  const [activeTab, setActiveTab] = useState("post")
  const router = useRouter()
  // Handle opening composer
  const handleOpenComposer = (type = "post") => {
    setActiveTab(type)
    setShowFullComposer(true)
    clearComposerError()
  }

  // Handle closing composer
  const handleCloseComposer = () => {
    setShowFullComposer(false)
    closeComposer()
    clearComposerError()
  }
     const getProfileUrl = () => {
    if (!profile) return "/community/profile"
  
    const cleanName = profile.full_name
      ?.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-') // Replace special characters with hyphens
      .replace(/(^-|-$)/g, '') // Remove leading/trailing hyphens
      || 'user'
  
    return `/community/profile/${cleanName}-${profile.id}`
  }

  return (
    <>
      {/* Quick Composer Card */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-4 lg:mb-6">
        <div className="p-4">
          <div className="flex items-start space-x-3">
            <Avatar className="w-12 h-12 ring-2 ring-pink-100 cursor-pointer"  onClick={() => router.push(getProfileUrl())}>
              <AvatarImage src={profile?.avatar_url || "/placeholder.svg"} alt={profile?.full_name} />
              <AvatarFallback className="bg-pink-100 text-pink-700 font-semibold">
                {profile?.full_name?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>

            <button
              onClick={() => handleOpenComposer("post")}
              className="flex-1 text-left px-4 py-3 bg-gray-50 hover:bg-gray-100 rounded-full text-gray-600 border border-gray-200 transition-all duration-200 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
            >
              Start a post...
            </button>
          </div>

          {/* Quick Actions */}
          <PostComposerQuickActions onOpenComposer={handleOpenComposer} />
        </div>
      </div>

      {/* Full Composer Modal */}
      <Dialog open={showFullComposer} onOpenChange={handleCloseComposer}>
        <DialogContent
          className={`${
            isMobile ? "w-full h-[100dvh] max-w-none m-0 rounded-none" : "sm:max-w-2xl w-full max-h-[90vh]"
          } overflow-hidden p-0 flex flex-col`}
        >
          <DialogHeader className="px-6 py-4 border-b border-gray-200 flex-shrink-0">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-semibold text-gray-900">
                {activeTab === "post" && "Create a post"}
                {activeTab === "media" && "Add media to your post"}
                {activeTab === "poll" && "Create a poll"}
                {activeTab === "event" && "Create an event"}
              </DialogTitle>
              <button
                onClick={handleCloseComposer}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-pink-500"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </DialogHeader>

          {/* Composer Form */}
          <PostComposerForm activeTab={activeTab} onTabChange={setActiveTab} onClose={handleCloseComposer} />
        </DialogContent>
      </Dialog>
    </>
  )
}
