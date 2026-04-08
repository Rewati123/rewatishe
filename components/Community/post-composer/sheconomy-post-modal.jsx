"use client"

import { useState, useRef } from "react"
import {
  Image,
  Video,
  Calendar,
  BarChart3,
  Globe,
  Users,
  Lock,
  Smile,
  AtSign,
  Hash,
  MapPin,
  Briefcase,
  Star,
  Eye,
  ChevronDown,
  Plus
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import MentionInput from "@/components/ui/mention-input"
import useAuthStore from "@/stores/authStore"
import { useRealtimeMutations } from "@/hooks/useRealtimeData"
import { useToast } from "@/hooks/use-toast"

const visibilityOptions = [
  {
    value: "public",
    icon: Globe,
    label: "Anyone",
    description: "Visible to anyone on or off LinkedIn"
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

const postTypes = [
  {
    id: "thought",
    icon: Smile,
    label: "Share a thought",
    placeholder: "What's on your mind?"
  },
  {
    id: "achievement",
    icon: Star,
    label: "Celebrate an achievement",
    placeholder: "Share your recent win or milestone..."
  },
  {
    id: "insight",
    icon: Briefcase,
    label: "Share an insight",
    placeholder: "What professional insight would you like to share?"
  },
  {
    id: "question",
    icon: Eye,
    label: "Ask a question",
    placeholder: "What would you like to know from your network?"
  }
]

export default function LinkedInPostModal({ isOpen, onClose, onPost }) {
  const { user, profile } = useAuthStore()
  const { createPost, isSubmitting } = useRealtimeMutations()
  const { toast } = useToast()
  
  const [content, setContent] = useState("")
  const [visibility, setVisibility] = useState("public")
  const [selectedPostType, setSelectedPostType] = useState("thought")
  const [attachments, setAttachments] = useState([])
  const [showAdvanced, setShowAdvanced] = useState(false)
  
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)

  const selectedType = postTypes.find(type => type.id === selectedPostType) || postTypes[0]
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
        postType: selectedPostType,
        attachments,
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
        setAttachments([])
        setSelectedPostType("thought")
        setVisibility("public")
        setShowAdvanced(false)
        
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

  const addAttachment = (type) => {
    // Implement file upload logic here
    console.log("Adding attachment:", type)
  }

  const characterCount = content.length
  const characterLimit = 3000
  const isNearLimit = characterCount > characterLimit * 0.8
  const isOverLimit = characterCount > characterLimit

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0 h-screen md:h-auto md:max-h-[90vh] md:rounded-lg rounded-none">
        {/* Header */}
        <DialogHeader className="px-6 py-4 border-b border-gray-200">
          <DialogTitle className="sr-only">Create a new post</DialogTitle>
          <div className="flex items-center justify-between">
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
              
              <div>
                <h3 className="font-semibold text-gray-900">
                  {profile?.full_name || user?.user_metadata?.full_name || "User"}
                </h3>
                <p className="text-sm text-gray-600">
                  {profile?.headline || "Professional"}
                </p>
              </div>
            </div>
          </div>

          {/* Post Type Selector */}
          <div className="mt-4">
            <div className="flex flex-wrap gap-2">
              {postTypes.map((type) => {
                const Icon = type.icon
                return (
                  <Button
                    key={type.id}
                    variant={selectedPostType === type.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedPostType(type.id)}
                    className={`flex items-center space-x-2 ${
                      selectedPostType === type.id 
                        ? "bg-blue-600 text-white" 
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm">{type.label}</span>
                  </Button>
                )
              })}
            </div>
          </div>
        </DialogHeader>

        {/* Content */}
        <div className="px-6 py-4">
          {/* Text Area */}
          <div className="relative">
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={selectedType.placeholder}
              className="w-full min-h-[200px] p-4 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500"
              style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
            />
            
            {/* Character Count */}
            <div className="absolute bottom-4 right-4">
              <Badge 
                variant={isOverLimit ? "destructive" : isNearLimit ? "secondary" : "outline"}
                className="text-xs"
              >
                {characterCount}/{characterLimit}
              </Badge>
            </div>
          </div>

          {/* Content Enhancements */}
          <div className="flex items-center justify-between mt-4 p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => addAttachment("image")}
                className="flex items-center space-x-2 text-gray-600 hover:text-blue-600"
              >
                <Image className="w-5 h-5" />
                <span className="text-sm">Photo</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => addAttachment("video")}
                className="flex items-center space-x-2 text-gray-600 hover:text-green-600"
              >
                <Video className="w-5 h-5" />
                <span className="text-sm">Video</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => addAttachment("poll")}
                className="flex items-center space-x-2 text-gray-600 hover:text-purple-600"
              >
                <BarChart3 className="w-5 h-5" />
                <span className="text-sm">Poll</span>
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => addAttachment("event")}
                className="flex items-center space-x-2 text-gray-600 hover:text-orange-600"
              >
                <Calendar className="w-5 h-5" />
                <span className="text-sm">Event</span>
              </Button>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center space-x-2 text-gray-600"
            >
              <Plus className="w-4 h-4" />
              <span className="text-sm">More</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? "rotate-180" : ""}`} />
            </Button>
          </div>

          {/* Advanced Options */}
          {showAdvanced && (
            <div className="mt-4 p-4 border border-gray-200 rounded-lg space-y-4">
              <div className="flex items-center space-x-4">
                <Button variant="ghost" size="sm" className="flex items-center space-x-2 text-gray-600">
                  <AtSign className="w-4 h-4" />
                  <span className="text-sm">Mention someone</span>
                </Button>

                <Button variant="ghost" size="sm" className="flex items-center space-x-2 text-gray-600">
                  <Hash className="w-4 h-4" />
                  <span className="text-sm">Add hashtags</span>
                </Button>

                <Button variant="ghost" size="sm" className="flex items-center space-x-2 text-gray-600">
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm">Add location</span>
                </Button>
              </div>

              <Separator />

              <div className="text-sm text-gray-600">
                <p className="font-medium mb-2">Tips for a great post:</p>
                <ul className="list-disc list-inside space-y-1 text-xs">
                  <li>Share authentic experiences and insights</li>
                  <li>Ask questions to encourage engagement</li>
                  <li>Use relevant hashtags to reach your audience</li>
                  <li>Tag relevant connections when appropriate</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div className="flex items-center justify-between">
            {/* Visibility Selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="flex items-center space-x-2">
                  <selectedVisibility.icon className="w-4 h-4" />
                  <span className="text-sm">{selectedVisibility.label}</span>
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                {visibilityOptions.map((option) => {
                  const Icon = option.icon
                  return (
                    <DropdownMenuItem
                      key={option.value}
                      onClick={() => setVisibility(option.value)}
                      className="flex items-start space-x-3 p-3"
                    >
                      <Icon className="w-5 h-5 mt-0.5 text-gray-600" />
                      <div>
                        <p className="font-medium text-gray-900">{option.label}</p>
                        <p className="text-sm text-gray-600">{option.description}</p>
                      </div>
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Action Buttons */}
            <div className="flex items-center space-x-3">
              <Button 
                variant="outline" 
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSubmit}
                disabled={isSubmitting || !content.trim() || isOverLimit}
                className="bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isSubmitting ? "Publishing..." : "Post"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
