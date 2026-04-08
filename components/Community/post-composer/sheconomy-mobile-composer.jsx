"use client"

import { useState, useRef } from "react"
import { 
  X, 
  Image, 
  Video, 
  Calendar, 
  BarChart3, 
  Globe, 
  Users, 
  Lock,
  ArrowLeft,
  Check
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import useAuthStore from "@/stores/authStore"
import { useRealtimeMutations } from "@/hooks/useRealtimeData"
import { useToast } from "@/hooks/use-toast"

const visibilityOptions = [
  {
    value: "public",
    icon: Globe,
    label: "Anyone",
    description: "Visible to anyone on or off the platform"
  },
  {
    value: "connections",
    icon: Users,
    label: "Connections only",
    description: "Visible to your connections"
  },
  {
    value: "private",
    icon: Lock,
    label: "Only you",
    description: "Only visible to you"
  }
]

export default function SHEconomyMobileComposer({ isOpen, onClose, onPost }) {
  const { user, profile } = useAuthStore()
  const { createPost, isSubmitting } = useRealtimeMutations()
  const { toast } = useToast()
  
  const [content, setContent] = useState("")
  const [visibility, setVisibility] = useState("public")
  const [showVisibilitySelector, setShowVisibilitySelector] = useState(false)
  
  const textareaRef = useRef(null)

  const selectedVisibility = visibilityOptions.find(option => option.value === visibility) || visibilityOptions[0]

  const handleSubmit = async () => {
    if (!content.trim()) {
      toast({
        title: "Content required",
        description: "Please add some content to your post",
        variant: "destructive"
      })
      return
    }

    try {
      const postData = {
        content: content.trim(),
        visibility,
        postType: "thought",
        tags: extractHashtags(content),
        mentions: extractMentions(content)
      }

      const result = await createPost(postData)
      
      if (result.success) {
        toast({
          title: "Post published!",
          description: "Your post has been shared with your network",
        })
        
        // Reset form
        setContent("")
        setVisibility("public")
        
        if (onPost) {
          onPost(result.data)
        }
        
        onClose()
      } else {
        throw new Error(result.error || "Failed to create post")
      }
    } catch (error) {
      console.error("Error creating post:", error)
      toast({
        title: "Failed to publish",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive"
      })
    }
  }

  const extractHashtags = (text) => {
    const hashtags = text.match(/#[\w]+/g)
    return hashtags ? hashtags.map(tag => tag.substring(1)) : []
  }

  const extractMentions = (text) => {
    const mentions = text.match(/@[\w]+/g)
    return mentions ? mentions.map(mention => mention.substring(1)) : []
  }

  const characterCount = content.length
  const characterLimit = 3000
  const isNearLimit = characterCount > characterLimit * 0.8
  const isOverLimit = characterCount > characterLimit

  if (showVisibilitySelector) {
    return (
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="h-[90vh] p-0">
          {/* Visibility Selector Header */}
          <SheetHeader className="px-4 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowVisibilitySelector(false)}
                className="p-2"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <SheetTitle className="text-lg font-semibold">Who can see this?</SheetTitle>
              <div className="w-8"></div>
            </div>
          </SheetHeader>

          {/* Visibility Options */}
          <div className="p-4 space-y-2">
            {visibilityOptions.map((option) => {
              const Icon = option.icon
              return (
                <button
                  key={option.value}
                  onClick={() => {
                    setVisibility(option.value)
                    setShowVisibilitySelector(false)
                  }}
                  className="w-full flex items-start space-x-4 p-4 rounded-lg hover:bg-gray-50 transition-colors text-left"
                >
                  <div className="flex-shrink-0 w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                    <Icon className="w-6 h-6 text-gray-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-medium text-gray-900">{option.label}</h3>
                      {visibility === option.value && (
                        <Check className="w-5 h-5 text-blue-600" />
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{option.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[90vh] p-0">
        {/* Header */}
        <SheetHeader className="px-4 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <Button 
              variant="ghost" 
              size="sm"
              onClick={onClose}
              className="p-2"
            >
              <X className="w-5 h-5" />
            </Button>
            <SheetTitle className="text-lg font-semibold">Create post</SheetTitle>
            <Button 
              onClick={handleSubmit}
              disabled={isSubmitting || !content.trim() || isOverLimit}
              size="sm"
              className="bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 px-4"
            >
              {isSubmitting ? "Publishing..." : "Post"}
            </Button>
          </div>
        </SheetHeader>

        {/* User Info */}
        <div className="px-4 py-4 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <Avatar className="w-12 h-12">
              <AvatarImage 
                src={profile?.avatar_url || user?.user_metadata?.avatar_url || "/placeholder.svg"} 
                alt={profile?.full_name || user?.user_metadata?.full_name || "User"}
              />
              <AvatarFallback className="bg-gray-200 text-gray-700 font-medium">
                {(profile?.full_name || user?.user_metadata?.full_name || user?.email || "U").charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900">
                {profile?.full_name || user?.user_metadata?.full_name || "User"}
              </h3>
              <button
                onClick={() => setShowVisibilitySelector(true)}
                className="flex items-center space-x-1 text-sm text-gray-600 hover:text-gray-900"
              >
                <selectedVisibility.icon className="w-4 h-4" />
                <span>{selectedVisibility.label}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-4">
          <div className="relative h-full">
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What do you want to talk about?"
              className="w-full h-full resize-none border-0 focus:outline-none text-gray-900 placeholder-gray-500 text-lg"
              style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
              autoFocus
            />
            
            {/* Character Count */}
            {characterCount > 0 && (
              <div className="absolute bottom-4 right-0">
                <Badge 
                  variant={isOverLimit ? "destructive" : isNearLimit ? "secondary" : "outline"}
                  className="text-xs"
                >
                  {characterCount}/{characterLimit}
                </Badge>
              </div>
            )}
          </div>
        </div>

        {/* Media Options */}
        <div className="px-4 py-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-around">
            <Button
              variant="ghost"
              size="sm"
              className="flex flex-col items-center space-y-1 p-4 text-gray-600 hover:text-blue-600 hover:bg-blue-50"
            >
              <Image className="w-6 h-6" />
              <span className="text-xs">Photo</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="flex flex-col items-center space-y-1 p-4 text-gray-600 hover:text-green-600 hover:bg-green-50"
            >
              <Video className="w-6 h-6" />
              <span className="text-xs">Video</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="flex flex-col items-center space-y-1 p-4 text-gray-600 hover:text-purple-600 hover:bg-purple-50"
            >
              <BarChart3 className="w-6 h-6" />
              <span className="text-xs">Poll</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="flex flex-col items-center space-y-1 p-4 text-gray-600 hover:text-orange-600 hover:bg-orange-50"
            >
              <Calendar className="w-6 h-6" />
              <span className="text-xs">Event</span>
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
