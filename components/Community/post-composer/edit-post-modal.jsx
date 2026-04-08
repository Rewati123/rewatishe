"use client"

import { useState, useRef, useCallback, useEffect } from "react"
import { getCachedUrlPreview } from "@/lib/utils/url-preview-utils"
import VideoEmbedPlayer from "@/components/ui/video-embed-player"
import { 
  Image, 
  Video, 
  Globe, 
  Users, 
  Lock,
  Smile,
  AtSign,
  Hash,
  MapPin,
  ShoppingBag,
  Brain,
  Trash2,
  Check,
  Briefcase,
  AlertCircle,
  ChevronDown,
  Plus,
  Clock,
  BarChart3,
  Calendar,
  X,
  Sliders,
  PartyPopper,
  Sparkles,
  FileText,
  Pencil,
  Eye
} from "lucide-react"
import EventCreator from "@/components/Community/feed/post-composer/event-creator"
import EmojiPicker from 'emoji-picker-react'
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import useAuthStore from "@/stores/authStore"
import useFeedStore from "@/stores/community/feed-store"
import { useToast } from "@/hooks/use-toast"
import feedService from "@/lib/services/community/feed-service"
import { useRouter } from "next/navigation"

const postTypes = [
  { id: "thought", label: "Thought", icon: Brain, color: "bg-blue-50 border-blue-200" },
  { id: "poll", label: "Poll", icon: BarChart3, color: "bg-purple-50 border-purple-200" },
  { id: "event", label: "Event", icon: Calendar, color: "bg-green-50 border-green-200" },
  { id: "product", label: "Product", icon: ShoppingBag, color: "bg-orange-50 border-orange-200" },
  { id: "service", label: "Service", icon: Briefcase, color: "bg-teal-50 border-teal-200" },
  { id: "celebration", label: "Celebration", icon: PartyPopper, color: "bg-pink-50 border-pink-200" },
  { id: "article", label: "Article", icon: FileText, color: "bg-indigo-50 border-indigo-200" },
]

const visibilityOptions = [
  { value: "public", label: "Anyone", icon: Globe, description: "Anyone on or off Sheconomy" },
  { value: "connections", label: "Connections only", icon: Users, description: "Connections on Sheconomy" },
  { value: "private", label: "Only me", icon: Lock, description: "Only you can see this" },
]

/**
 * Edit Post Modal Component
 * Full-featured post editor with all options from create modal
 */
export default function EditPostModal({ isOpen, onClose, post, onPostUpdated }) {
  const { user, profile } = useAuthStore()
  const { updatePostInStore } = useFeedStore()
  const { toast } = useToast()
  const router = useRouter()

  // State Management
  const [content, setContent] = useState(post?.content || "")
  const [selectedPostType, setSelectedPostType] = useState(post?.post_type || "thought")
  const [visibility, setVisibility] = useState(post?.visibility || "public")
  const [linkPreview, setLinkPreview] = useState(post?.link_preview_data || null)
  
  // Media State
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [imageUrls, setImageUrls] = useState(post?.image_urls || [])
  const [videoUrls, setVideoUrls] = useState(post?.video_urls || [])
  const [mediaUrls, setMediaUrls] = useState([])
  
  // Poll State
  const [pollData, setPollData] = useState({
    question: post?.poll?.question || "",
    options: post?.poll?.poll_options?.map(opt => opt.text) || ["", ""],
    duration: post?.poll?.duration || "1week"
  })
  
  // Event State
  const [eventDetails, setEventDetails] = useState(post?.event_details || {
    title: "",
    date: "",
    time: "",
    location: "",
    description: ""
  })
  
  // Product/Service State
  const [selectedProducts, setSelectedProducts] = useState(post?.products || [])
  const [selectedServices, setSelectedServices] = useState(post?.services || [])
  const [selectedLocation, setSelectedLocation] = useState(post?.location || null)
  const [selectedOccasion, setSelectedOccasion] = useState(post?.occasion || null)
  
  // Hashtags and Mentions
  const [hashtags, setHashtags] = useState(post?.tags || [])
  const [mentions, setMentions] = useState(post?.mentions || [])
  
  // UI State
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // MENTION FUNCTIONALITY STATE
  const [showMentionDropdown, setShowMentionDropdown] = useState(false)
  const [mentionQuery, setMentionQuery] = useState('')
  const [mentionResults, setMentionResults] = useState([])
  const [mentionLoading, setMentionLoading] = useState(false)
  const [mentionIndex, setMentionIndex] = useState(0)
  const [mentionStartPosition, setMentionStartPosition] = useState(0) // NEW: Track @ position
  
  // Refs
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)
  const emojiPickerRef = useRef(null)
  const mentionSearchRef = useRef(null)

  // Initialize content with post data
  useEffect(() => {
    if (post && isOpen) {
      setContent(post.content || "")
      setSelectedPostType(post.post_type || "thought")
      setVisibility(post.visibility || "public")
      setLinkPreview(post.link_preview_data || null)
      setImageUrls(post.image_urls || [])
      setVideoUrls(post.video_urls || [])
      
      if (post.poll) {
        setPollData({
          question: post.poll.question || "",
          options: post.poll.poll_options?.map(opt => opt.text) || ["", ""],
          duration: post.poll.duration || "1week"
        })
      }
      
      if (post.event_details) {
        setEventDetails(post.event_details)
      }
    }
  }, [post, isOpen])

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto"
      textareaRef.current.style.height = textareaRef.current.scrollHeight + "px"
    }
  }, [content])

  // URL Preview Detection (with debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      const urlRegex = /(https?:\/\/[^\s]+)/g
      const urls = content.match(urlRegex)
      
      if (urls && urls.length > 0) {
        const url = urls[0]
        if (!linkPreview || linkPreview.url !== url) {
          const preview = getCachedUrlPreview(url)
          setLinkPreview(preview)
        }
      } else if (linkPreview) {
        setLinkPreview(null)
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [content, linkPreview])

  // Close emoji picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
        setShowEmojiPicker(false)
      }
    }

    if (showEmojiPicker) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [showEmojiPicker])

  // MENTION SEARCH FUNCTION
  const performMentionSearch = async (query) => {
    if (!query || query.length < 2) {
      setMentionResults([])
      setMentionLoading(false)
      return
    }

    setMentionLoading(true)
    
    try {
      // Use the mentions API
      const response = await fetch(`/api/mentions?q=${encodeURIComponent(query)}`)
      const data = await response.json()
      
      // Transform API response to match expected format
      const results = (data.users || []).map(user => ({
        id: user.id,
        username: user.username,
        full_name: user.name,
        avatar_url: user.avatar
      }))
      
      setMentionResults(results)
    } catch (error) {
      console.error('Mention search error:', error)
      // Fallback to dummy data
      setMentionResults([
        {
          id: "1",
          full_name: "John Doe",
          username: "johndoe",
          avatar_url: "/placeholder.svg"
        },
        {
          id: "2",
          full_name: "Jane Smith", 
          username: "janesmith",
          avatar_url: "/placeholder.svg"
        }
      ])
    } finally {
      setMentionLoading(false)
    }
  }

  // DETECT MENTION AT CARET - UPDATED
  const detectMentionAtCaret = () => {
    const ta = textareaRef.current
    if (!ta) return
    
    const pos = ta.selectionStart
    const text = ta.value
    
    // find start of current token
    let i = pos - 1
    while (i >= 0) {
      const ch = text[i]
      if (ch === '@') { 
        break 
      }
      if (/\s|\n/.test(ch)) { 
        i = -1; 
        break 
      }
      i--
    }
    
    if (i >= 0 && text[i] === '@') {
      const q = text.substring(i + 1, pos)
      setMentionQuery(q)
      setMentionStartPosition(i) // Store the @ position
      setShowMentionDropdown(true)
      performMentionSearch(q)
    } else {
      setShowMentionDropdown(false)
      setMentionQuery('')
      setMentionStartPosition(0)
    }
  }

  // HANDLE MENTION SELECT - UPDATED
  const handleMentionSelect = (user) => {
    const displayName = user.full_name || user.username || user.id
    const mentionText = `@${displayName} `
    
    // Get current content and cursor position
    const currentContent = content
    const cursorPosition = textareaRef.current?.selectionStart || currentContent.length
    
    // Calculate the text to replace (from @ position to current cursor)
    const textBeforeMention = currentContent.substring(0, mentionStartPosition)
    const textAfterMention = currentContent.substring(cursorPosition)
    
    // Create new content by replacing the mention query with the selected username
    const newContent = textBeforeMention + mentionText + textAfterMention
    setContent(newContent)
    setShowMentionDropdown(false)
    setMentionQuery('')
    setMentionStartPosition(0)
    
    // Set cursor position after the mention
    setTimeout(() => {
      if (textareaRef.current) {
        const newPosition = textBeforeMention.length + mentionText.length
        textareaRef.current.setSelectionRange(newPosition, newPosition)
        textareaRef.current.focus()
      }
    }, 0)
  }

  // HANDLE VIEW PROFILE
  const handleViewProfile = (userId) => {
    // Close the mention dropdown
    setShowMentionDropdown(false)
    setMentionQuery('')
    setMentionStartPosition(0)
    
    // Close the edit post modal
    onClose()
    
    // Navigate to the user's profile page
    router.push(`/profile/${userId}`)
  }

  // TEXTAREA KEY DOWN HANDLER
  const handleTextareaKeyDown = (e) => {
    if (showMentionDropdown) {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setMentionIndex(i => Math.min(i + 1, (mentionResults.length || 1) - 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setMentionIndex(i => Math.max(i - 1, 0))
      } else if (e.key === 'Enter') {
        e.preventDefault()
        if (mentionResults && mentionResults.length > 0) {
          const chosen = mentionResults[mentionIndex] || mentionResults[0]
          if (chosen) handleMentionSelect(chosen)
        }
      } else if (e.key === 'Escape') {
        setShowMentionDropdown(false)
        setMentionQuery('')
        setMentionStartPosition(0)
      }
    }
  }

  // Handle emoji selection
  const onEmojiClick = (emojiData) => {
    const emoji = emojiData.emoji
    const cursorPosition = textareaRef.current?.selectionStart || content.length
    const newContent = content.slice(0, cursorPosition) + emoji + content.slice(cursorPosition)
    setContent(newContent)
    setShowEmojiPicker(false)
    
    setTimeout(() => {
      if (textareaRef.current) {
        const newPosition = cursorPosition + emoji.length
        textareaRef.current.setSelectionRange(newPosition, newPosition)
        textareaRef.current.focus()
      }
    }, 0)
  }

  // Handle media upload
  const handleMediaUpload = async (event) => {
    const files = Array.from(event.target.files)
    if (files.length === 0) return

    try {
      const newUploadedFiles = []
      const newImageUrls = [...imageUrls]
      const newVideoUrls = [...videoUrls]

      for (const file of files) {
        const isImage = file.type.startsWith("image/")
        const isVideo = file.type.startsWith("video/")

        if (isImage || isVideo) {
          const mediaFile = {
            id: Math.random().toString(36).substring(7),
            file,
            preview: URL.createObjectURL(file),
            type: isImage ? "image" : "video",
          }
          newUploadedFiles.push(mediaFile)

          // Add to preview arrays
          if (isImage) {
            newImageUrls.push(mediaFile.preview)
          } else {
            newVideoUrls.push(mediaFile.preview)
          }
        }
      }

      setUploadedFiles(prev => [...prev, ...newUploadedFiles])
      setImageUrls(newImageUrls)
      setVideoUrls(newVideoUrls)

      toast({
        title: "Media added",
        description: `${files.length} file(s) added to your post`,
      })
    } catch (error) {
      console.error("Media upload error:", error)
      toast({
        title: "Upload failed",
        description: "Could not add media files",
        variant: "destructive",
      })
    }
  }

  // Remove media
  const removeMedia = (index, type) => {
    if (type === "image") {
      setImageUrls(prev => prev.filter((_, i) => i !== index))
    } else {
      setVideoUrls(prev => prev.filter((_, i) => i !== index))
    }
    setUploadedFiles(prev => prev.filter((file, i) => {
      if (file.type === type) {
        const typeIndex = type === "image" 
          ? imageUrls.indexOf(file.preview)
          : videoUrls.indexOf(file.preview)
        return typeIndex !== index
      }
      return true
    }))
  }

  // Poll handlers
  const handlePollOptionChange = (index, value) => {
    setPollData(prev => ({
      ...prev,
      options: prev.options.map((opt, i) => (i === index ? value : opt)),
    }))
  }

  const addPollOption = () => {
    if (pollData.options.length < 4) {
      setPollData(prev => ({
        ...prev,
        options: [...prev.options, ""],
      }))
    }
  }

  const removePollOption = (index) => {
    if (pollData.options.length > 2) {
      setPollData(prev => ({
        ...prev,
        options: prev.options.filter((_, i) => i !== index),
      }))
    }
  }

  // Extract hashtags and mentions
  const extractHashtagsAndMentions = (text) => {
    const hashtagRegex = /#(\w+)/g
    const mentionRegex = /@(\w+)/g
    
    const extractedHashtags = [...text.matchAll(hashtagRegex)].map(match => match[1])
    const extractedMentions = [...text.matchAll(mentionRegex)].map(match => match[1])
    
    setHashtags(extractedHashtags)
    setMentions(extractedMentions)
  }

  // Handle content change
  const handleContentChange = (e) => {
    const newContent = e.target.value
    setContent(newContent)
    extractHashtagsAndMentions(newContent)
    detectMentionAtCaret()
  }

  // Reset form
  const resetForm = () => {
    setContent("")
    setUploadedFiles([])
    setImageUrls([])
    setVideoUrls([])
    setLinkPreview(null)
    setPollData({ question: "", options: ["", ""], duration: "1week" })
    setEventDetails({ title: "", date: "", time: "", location: "", description: "" })
    setSelectedProducts([])
    setSelectedServices([])
    setSelectedLocation(null)
    setSelectedOccasion(null)
    setHashtags([])
    setMentions([])
  }

  // Handle post update submission
  const handleUpdatePost = async () => {
    if (!content.trim() && imageUrls.length === 0 && videoUrls.length === 0) {
      toast({
        title: "Content required",
        description: "Please add some content to your post",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      // Upload new media files if any
      const finalImageUrls = [...(post?.image_urls || [])]
      const finalVideoUrls = [...(post?.video_urls || [])]

      for (const mediaFile of uploadedFiles) {
        if (mediaFile.file) {
          const result = mediaFile.type === "image" 
            ? await feedService.uploadPostImage(mediaFile.file, user.id)
            : await feedService.uploadPostVideo(mediaFile.file, user.id)
          if (result.success) {
            if (mediaFile.type === "image") {
              finalImageUrls.push(result.url)
            } else {
              finalVideoUrls.push(result.url)
            }
          }
        }
      }

      // Prepare update data - start with essential fields only
      const updateData = {
        content: content.trim(),
        visibility,
        post_type: selectedPostType,
      }

      // Add optional fields only if they have values
      if (finalImageUrls.length > 0) {
        updateData.image_urls = finalImageUrls
      }
      
      if (finalVideoUrls.length > 0) {
        updateData.video_urls = finalVideoUrls
      }
      
      if (linkPreview) {
        updateData.link_preview_data = {
          url: linkPreview.url,
          title: linkPreview.title,
          description: linkPreview.description,
          image: linkPreview.image,
          domain: linkPreview.domain,
          type: linkPreview.type,
          embedUrl: linkPreview.embedUrl,
          embedType: linkPreview.embedType,
          videoId: linkPreview.videoId,
        }
      }
      
      if (hashtags.length > 0) {
        updateData.tags = hashtags
      }
      
      if (mentions.length > 0) {
        updateData.mentions = mentions
      }
      
      if (selectedLocation) {
        updateData.location = selectedLocation
      }
      
      if (selectedProducts.length > 0) {
        updateData.products = selectedProducts
      }
      
      if (selectedServices.length > 0) {
        updateData.services = selectedServices
      }
      
      if (selectedOccasion) {
        updateData.occasion = selectedOccasion
      }
      
      if (selectedPostType === "event" && eventDetails) {
        updateData.event_details = eventDetails
      }

      // Update post
      const result = await feedService.updatePost(post.id, updateData)

      if (result.success) {
        // Update the post in the store
        updatePostInStore(post.id, result.data)
        
        toast({
          title: "Post updated!",
          description: "Your post has been updated successfully",
        })

        // Notify parent component
        if (onPostUpdated) {
          onPostUpdated(result.data)
        }

        resetForm()
        onClose()
      } else {
        throw new Error(result.error || "Failed to update post")
      }
    } catch (error) {
      console.error("Update post error:", error)
      toast({
        title: "Update failed",
        description: error.message || "Could not update post. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedVisibility = visibilityOptions.find(opt => opt.value === visibility) || visibilityOptions[0]
  const VisibilityIcon = selectedVisibility.icon

  if (!isOpen || !post) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl w-[95vw] h-[95vh] flex flex-col p-0 overflow-hidden">
        {/* Fixed Header */}
        <DialogHeader className="px-6 pt-6 pb-4 border-b bg-white z-10 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Pencil className="w-5 h-5 text-blue-600" />
              <DialogTitle className="text-lg font-semibold">Edit Post</DialogTitle>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-6 py-4">
            {/* User Info */}
            <div className="flex items-start gap-3 mb-4">
              <Avatar className="w-12 h-12">
                <AvatarImage src={profile?.avatar_url || user?.avatar_url} />
                <AvatarFallback className="bg-gradient-to-br from-pink-500 to-purple-600 text-white">
                  {profile?.full_name?.charAt(0) || user?.email?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">
                  {profile?.full_name || user?.user_metadata?.full_name || "User"}
                </h3>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-7 px-2 text-xs">
                      <VisibilityIcon className="w-3 h-3 mr-1" />
                      {selectedVisibility.label}
                      <ChevronDown className="w-3 h-3 ml-1" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    {visibilityOptions.map(option => {
                      const Icon = option.icon
                      return (
                        <DropdownMenuItem
                          key={option.value}
                          onClick={() => setVisibility(option.value)}
                          className="flex items-start gap-2"
                        >
                          <Icon className="w-4 h-4 mt-0.5" />
                          <div>
                            <div className="font-medium">{option.label}</div>
                            <div className="text-xs text-gray-500">{option.description}</div>
                          </div>
                          {visibility === option.value && <Check className="w-4 h-4 ml-auto" />}
                        </DropdownMenuItem>
                      )
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            {/* Post Type Selector */}
            <div className="mb-4">
              <div className="flex flex-wrap gap-2">
                {postTypes.map(type => {
                  const Icon = type.icon
                  return (
                    <Button
                      key={type.id}
                      variant={selectedPostType === type.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => setSelectedPostType(type.id)}
                      className={`${
                        selectedPostType === type.id
                          ? "bg-blue-600 text-white hover:bg-blue-700"
                          : "text-gray-600"
                      }`}
                    >
                      <Icon className="w-4 h-4 mr-1" />
                      {type.label}
                    </Button>
                  )
                })}
              </div>
            </div>

            {/* Content Textarea with Mention Dropdown */}
            <div className="mb-4 relative">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={handleContentChange}
                onKeyDown={handleTextareaKeyDown}
                onClick={detectMentionAtCaret}
                onKeyUp={detectMentionAtCaret}
                onFocus={detectMentionAtCaret}
                placeholder="What's on your mind?"
                className="w-full min-h-[120px] px-0 py-2 border-none resize-none focus:outline-none text-lg placeholder:text-gray-400"
                style={{ maxHeight: "400px", overflow: "auto" }}
              />
              
              {/* MENTION DROPDOWN WITH VIEW PROFILE OPTION */}
              {showMentionDropdown && (
                <div className="absolute left-0 top-full mt-2 z-50 w-80 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden">
                  <div className="p-3 text-sm font-medium text-gray-700 bg-gray-50 border-b">
                    Mention People
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {mentionLoading ? (
                      <div className="flex items-center justify-center p-4">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                        <span className="ml-3 text-gray-600">Searching...</span>
                      </div>
                    ) : mentionResults.length === 0 ? (
                      <div className="p-4 text-center text-gray-500">
                        <Users className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                        <p>No people found</p>
                        <p className="text-sm mt-1">Try a different name</p>
                      </div>
                    ) : (
                      mentionResults.map((user, index) => {
                        const displayName = user.full_name || user.username || "User"
                        return (
                          <div
                            key={user.id}
                            className={`w-full text-left p-3 hover:bg-blue-50 flex items-center gap-3 border-b border-gray-100 last:border-b-0 ${
                              index === mentionIndex ? 'bg-blue-50' : ''
                            }`}
                          >
                            <Avatar className="w-8 h-8">
                              <AvatarImage src={user.avatar_url || user.avatar} />
                              <AvatarFallback className="bg-blue-100 text-blue-600">
                                {displayName.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">{displayName}</div>
                              <div className="text-sm text-gray-500">@{user.username}</div>
                            </div>

                            {/* View Profile Button */}
                            <button
                              onClick={() => handleViewProfile(user.id)}
                              className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 hover:text-blue-800 hover:bg-blue-100 rounded-md transition-colors"
                              title="View Profile"
                            >
                              <Eye className="w-3 h-3" />
                              <span>View</span>
                            </button>

                            {/* Mention Button */}
                            <button
                              onClick={() => handleMentionSelect(user)}
                              className="px-3 py-1 text-xs bg-blue-600 text-white hover:bg-blue-700 rounded-md transition-colors"
                            >
                              Mention
                            </button>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
              )}
              
              <div className="text-xs text-gray-500 text-right">
                {content.length} / 3000 characters
              </div>
            </div>

            {/* Rest of the component remains the same... */}
            {/* Event Creator (for event posts) */}
            {selectedPostType === "event" && (
              <div className="mb-4">
                <EventCreator
                  eventDetails={eventDetails}
                  setEventDetails={setEventDetails}
                />
              </div>
            )}

            {/* Poll Creator (for poll posts) */}
            {selectedPostType === "poll" && (
              <Card className="mb-4 border-purple-200 bg-purple-50">
                <CardContent className="p-4">
                  <Label className="text-sm font-medium mb-2 block">Poll Question</Label>
                  <Input
                    value={pollData.question}
                    onChange={(e) => setPollData(prev => ({ ...prev, question: e.target.value }))}
                    placeholder="Ask a question..."
                    className="mb-3"
                  />
                  
                  <Label className="text-sm font-medium mb-2 block">Options</Label>
                  <div className="space-y-2 mb-3">
                    {pollData.options.map((option, index) => (
                      <div key={index} className="flex gap-2">
                        <Input
                          value={option}
                          onChange={(e) => handlePollOptionChange(index, e.target.value)}
                          placeholder={`Option ${index + 1}`}
                          className="flex-1"
                        />
                        {pollData.options.length > 2 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removePollOption(index)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>

                  {pollData.options.length < 4 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addPollOption}
                      className="w-full mb-3"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add Option
                    </Button>
                  )}

                  <Label className="text-sm font-medium mb-2 block">Poll Duration</Label>
                  <select
                    value={pollData.duration}
                    onChange={(e) => setPollData(prev => ({ ...prev, duration: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-md"
                  >
                    <option value="1day">1 Day</option>
                    <option value="3days">3 Days</option>
                    <option value="1week">1 Week</option>
                    <option value="2weeks">2 Weeks</option>
                    <option value="1month">1 Month</option>
                  </select>
                </CardContent>
              </Card>
            )}

            {/* Media Preview */}
            {(imageUrls.length > 0 || videoUrls.length > 0) && (
              <div className="mb-4">
                <div className="grid grid-cols-2 gap-2">
                  {imageUrls.map((url, index) => (
                    <div key={`img-${index}`} className="relative group">
                      <img
                        src={url}
                        alt={`Upload ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg"
                      />
                      <Button
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 p-0"
                        onClick={() => removeMedia(index, "image")}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                  {videoUrls.map((url, index) => (
                    <div key={`vid-${index}`} className="relative group">
                      <video
                        src={url}
                        className="w-full h-32 object-cover rounded-lg"
                        controls
                      />
                      <Button
                        variant="destructive"
                        size="sm"
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6 p-0"
                        onClick={() => removeMedia(index, "video")}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Link Preview */}
            {linkPreview && (
              <div className="mb-4">
                {linkPreview.type === 'video' && linkPreview.embedUrl ? (
                  <div className="relative">
                    <button
                      onClick={() => setLinkPreview(null)}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 hover:bg-black/70 text-white z-20 transition-colors"
                      aria-label="Remove preview"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <VideoEmbedPlayer preview={linkPreview} />
                  </div>
                ) : (
                  <div className="border rounded-lg overflow-hidden bg-gray-50 relative">
                    <button
                      onClick={() => setLinkPreview(null)}
                      className="absolute top-2 right-2 p-1 rounded-full bg-gray-200 hover:bg-gray-300 z-10"
                      aria-label="Remove preview"
                    >
                      ✕
                    </button>

                    {linkPreview.image && (
                      <div className="w-full h-56 bg-gray-100 overflow-hidden">
                        <img 
                          src={linkPreview.image} 
                          alt="Preview" 
                          className="w-full h-full object-cover"
                          onError={(e) => { e.currentTarget.style.display = 'none' }}
                        />
                      </div>
                    )}
                    <div className="p-3">
                      <p className="text-xs text-gray-500 mb-1">{linkPreview.domain}</p>
                      <h4 className="font-medium text-sm line-clamp-2">{linkPreview.title}</h4>
                      {linkPreview.description && (
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2">{linkPreview.description}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Hashtags & Mentions Display */}
            {(hashtags.length > 0 || mentions.length > 0) && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                {hashtags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    <span className="text-xs font-medium text-gray-600">Hashtags:</span>
                    {hashtags.map((tag, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                )}
                {mentions.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    <span className="text-xs font-medium text-gray-600">Mentions:</span>
                    {mentions.map((mention, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        @{mention}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Fixed Footer with Action Bar */}
        <div className="border-t bg-white px-6 py-4 flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleMediaUpload}
                multiple
                accept="image/*,video/*"
                className="hidden"
              />
              
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    >
                      <Image className="w-5 h-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Add media</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <div className="relative" ref={emojiPickerRef}>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                        className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                      >
                        <Smile className="w-5 h-5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Add emoji</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                
                {showEmojiPicker && (
                  <div className="absolute bottom-full left-0 mb-2 z-50">
                    <EmojiPicker onEmojiClick={onEmojiClick} />
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpdatePost}
                disabled={isSubmitting || (!content.trim() && imageUrls.length === 0 && videoUrls.length === 0)}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isSubmitting ? "Updating..." : "Update Post"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}