"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Image, Video, FileText, Calendar } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import useAuthStore from "@/stores/authStore"
import EnhancedSHEconomyPostModal from "./enhanced-sheconomy-post-modal"
import EventTriggerButton from "../events/EventTriggerButton"
import { getCorrectSlugForUser } from "@/lib/utils/profileSlug"

export default function SHEconomyPostComposerTrigger({ onPostCreated }) {
  const { user, profile } = useAuthStore()
  const router = useRouter()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedPostType, setSelectedPostType] = useState("thought")
  const [isNavigating, setIsNavigating] = useState(false)

  const handlePostCreated = (postData) => {
    if (onPostCreated) {
      onPostCreated(postData)
    }
    setIsModalOpen(false)
  }

  const handleOpenModal = (postType = "thought") => {
    setSelectedPostType(postType)
    setIsModalOpen(true)
  }

  // 🔥 Avatar click handler
  const handleAvatarClick = async (e) => {
    e.stopPropagation()
    e.preventDefault()
    
    console.log("Avatar clicked!") // Debug log
    
    if (!user?.id) {
      console.warn("No user ID found")
      return
    }
    
    const fullName = profile?.full_name || user?.user_metadata?.full_name
    
    if (!fullName) {
      router.push(`/profile/${user.id}`)
      return
    }
    
    setIsNavigating(true)
    try {
      const slug = await getCorrectSlugForUser(fullName, user.id)
      console.log("Generated slug:", slug) // Debug log
      
      if (slug) {
        router.push(`/profile/${slug}`)
      } else {
        router.push(`/profile/${user.id}`)
      }
    } catch (error) {
      console.error("Navigation error:", error)
      router.push(`/profile/${user.id}`)
    } finally {
      setIsNavigating(false)
    }
  }

  const quickActions = [
    {
      icon: Image,
      label: "Photo",
      color: "text-blue-600",
      hoverColor: "hover:bg-blue-50",
    },
    {
      icon: Video,
      label: "Video",
      color: "text-green-600",
      hoverColor: "hover:bg-green-50",
    },
    {
      icon: Calendar,
      label: "Event",
      color: "text-orange-600",
      hoverColor: "hover:bg-orange-50",
    },
    {
      icon: FileText,
      label: "Article",
      color: "text-purple-600",
      hoverColor: "hover:bg-purple-50",
    },
  ]

  return (
    <>
      <Card className="bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* 🔥 Fixed Avatar with proper click handling */}
            <div className="relative">
              <button
                onClick={handleAvatarClick}
                disabled={isNavigating}
                className="block focus:outline-none"
                style={{ cursor: 'pointer' }}
                aria-label={`Go to profile`}
              >
                <Avatar className="w-10 h-10 sm:w-12 sm:h-12 flex-shrink-0 ring-2 ring-transparent hover:ring-blue-400 transition-all duration-200">
                  <AvatarImage
                    src={profile?.avatar_url || user?.user_metadata?.avatar_url || "/placeholder.svg"}
                    alt={profile?.full_name || user?.user_metadata?.full_name || "User"}
                  />
                  <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-medium">
                    {(profile?.full_name || user?.user_metadata?.full_name || user?.email || "U")
                      .charAt(0)
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </button>
            </div>

            <button
              onClick={() => handleOpenModal("thought")}
              className="flex-1 text-left px-3 sm:px-4 py-2 sm:py-3 border border-gray-300 rounded-full hover:border-gray-400 transition-all duration-200 text-gray-600 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white hover:bg-gray-50"
            >
              <span className="text-xs sm:text-sm">Start a post, share an update...</span>
            </button>
          </div>

          <div className="flex items-center justify-between mt-2 sm:mt-3 pt-2 sm:pt-3 border-t border-gray-100 overflow-x-auto gap-1 sm:gap-2">
            <div className="flex items-center gap-1 sm:gap-2 w-full min-w-0">
              {quickActions.map((action, index) => {
                const Icon = action.icon

                if (action.label === "Event") {
                  return (
                    <EventTriggerButton
                      key={index}
                      onEventCreated={onPostCreated}
                      size="sm"
                      className={`px-2 sm:px-4 py-1.5 sm:py-2 rounded-lg transition-all duration-200 text-xs sm:text-sm ${action.color} ${action.hoverColor} hover:scale-105 flex-shrink-0`}
                    />
                  )
                }

                return (
                  <Button
                    key={index}
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenModal(action.label === "Article" ? "article" : "thought")}
                    className={`flex items-center space-x-1 px-2 sm:px-4 py-1.5 sm:py-2 rounded-lg transition-all duration-200 text-xs sm:text-sm ${action.color} ${action.hoverColor} hover:scale-105 flex-shrink-0`}
                  >
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span className="font-medium hidden sm:inline">{action.label}</span>
                  </Button>
                )
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <EnhancedSHEconomyPostModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onPost={handlePostCreated}
        initialPostType={selectedPostType}
      />
    </>
  )
}