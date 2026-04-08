"use client"

import { useState, useRef, useCallback } from "react"
import { 
  ArrowLeft,
  Check,
  Image, 
  Video, 
  MapPin,
  ShoppingBag,
  AtSign,
  Hash,
  Sparkles,
  Globe, 
  Users, 
  Lock,
  Plus,
  Trash2,
  Upload,
  BarChart3,
  FileText,
  Calendar
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import useAuthStore from "@/stores/authStore"
import { useRealtimeMutations } from "@/hooks/useRealtimeData"
import { useToast } from "@/hooks/use-toast"
import mediaUploadService from "@/lib/services/media-upload-service"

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

const postTypes = [
  { id: "thought", label: "💭 Thought", placeholder: "What's on your mind?" },
  { id: "achievement", label: "🌟 Achievement", placeholder: "Share your win..." },
  { id: "insight", label: "💡 Insight", placeholder: "Share your expertise..." },
  { id: "question", label: "❓ Question", placeholder: "Ask your network..." },
  { id: "poll", label: "📊 Poll", placeholder: "Create a poll..." },
  { id: "article", label: "📄 Article", placeholder: "Write an article..." }
]

const aiSuggestions = [
  "Share a recent project milestone",
  "Ask for industry insights",
  "Celebrate a team achievement",
  "Share a valuable tip",
  "Ask for tool recommendations"
]

const quickActions = [
  { icon: Image, label: "Photo", type: "image", color: "text-blue-600" },
  { icon: Video, label: "Video", type: "video", color: "text-green-600" },
  { icon: MapPin, label: "Location", type: "location", color: "text-red-600" },
  { icon: ShoppingBag, label: "Product", type: "product", color: "text-purple-600" },
  { icon: AtSign, label: "Mention", type: "mention", color: "text-orange-600" },
  { icon: Hash, label: "Hashtag", type: "hashtag", color: "text-cyan-600" }
]

export default function EnhancedSHEconomyMobileComposer({ isOpen, onClose, onPost, initialPostType = "thought" }) {
  const { user, profile } = useAuthStore()
  const { createPost, createPostWithPoll, isSubmitting } = useRealtimeMutations()
  const { toast } = useToast()
  
  const [content, setContent] = useState("")
  const [selectedPostType, setSelectedPostType] = useState("thought")
  const [visibility, setVisibility] = useState("public")
  const [showVisibilitySelector, setShowVisibilitySelector] = useState(false)
  const [showPostTypeSelector, setShowPostTypeSelector] = useState(false)
  const [showAISuggestions, setShowAISuggestions] = useState(false)

  // Mention tracking
  const [mentions, setMentions] = useState([])
  const [hashtags, setHashtags] = useState([])
  const [showMentionDropdown, setShowMentionDropdown] = useState(false)
  const [mentionQuery, setMentionQuery] = useState("")
  const [mentionResults, setMentionResults] = useState([])
  const [mentionLoading, setMentionLoading] = useState(false)
  const [mentionIndex, setMentionIndex] = useState(0)
  const mentionSearchRef = useRef(null)

  // Media and attachments
  const [mediaFiles, setMediaFiles] = useState([])
  const [selectedLocation, setSelectedLocation] = useState(null)
  const [selectedProducts, setSelectedProducts] = useState([])
  const [uploadingMedia, setUploadingMedia] = useState(false)
  
  // Poll state
  const [pollData, setPollData] = useState({
    question: "",
    options: ["", ""],
    duration: "1day",
    allowMultiple: false
  })
  
  // Article state  
  const [articleData, setArticleData] = useState({
    title: "",
    content: ""
  })
  
  const fileInputRef = useRef(null)
  const videoInputRef = useRef(null)
  const textareaRef = useRef(null)

  const selectedVisibility = visibilityOptions.find(option => option.value === visibility) || visibilityOptions[0]
  const selectedType = postTypes.find(type => type.id === selectedPostType) || postTypes[0]

  const retryFailedUpload = useCallback(async (fileId) => {
    const fileToRetry = mediaFiles.find(f => f.id === fileId)
    if (!fileToRetry || !fileToRetry.error) return
    
    // Reset file state to uploading
    setMediaFiles(prev => prev.map(item =>
      item.id === fileId
        ? { ...item, uploading: true, error: null, progress: 0 }
        : item
    ))
    
    try {
      const result = await mediaUploadService.uploadFile(
        fileToRetry.file,
        fileToRetry.type,
        (progress) => {
          setMediaFiles(prev => prev.map(item =>
            item.id === fileId
              ? { ...item, progress }
              : item
          ))
        },
        'posts'
      )

      if (result && result.url) {
        setMediaFiles(prev => prev.map(item =>
          item.id === fileId
            ? {
                ...item,
                uploaded: true,
                uploading: false,
                url: result.url,
                path: result.path,
                bucket: result.bucket,
                error: null
              }
            : item
        ))
        
        toast({
          title: "Upload successful",
          description: "File uploaded successfully after retry",
        })
      }
    } catch (error) {
      let userMessage = error.message
      if (error.message.includes('timeout')) {
        userMessage = 'Upload timed out. Please check your connection and try again.'
      } else if (error.message.includes('Internal Server Error')) {
        userMessage = 'Server error. Please try again in a moment.'
      }
      
      setMediaFiles(prev => prev.map(item =>
        item.id === fileId
          ? { ...item, uploading: false, error: userMessage }
          : item
      ))
      
      toast({
        title: "Upload failed",
        description: userMessage,
        variant: "destructive",
      })
    }
  }, [mediaFiles, toast])

  const handleFileUpload = useCallback(async (files, type = "image") => {
    setUploadingMedia(true)
    try {
      const fileArray = Array.from(files)
      const newFiles = fileArray.map(file => ({
        id: Math.random().toString(36).substr(2, 9),
        file,
        type,
        preview: type === "image" ? URL.createObjectURL(file) : null,
        uploaded: false,
        uploading: true,
        progress: 0
      }))

      setMediaFiles(prev => [...prev, ...newFiles])

      // Upload files to Supabase storage
      const uploadPromises = newFiles.map(async (fileData) => {
        try {
          const result = await mediaUploadService.uploadFile(
            fileData.file,
            type,
            (progress) => {
              setMediaFiles(prev => prev.map(item =>
                item.id === fileData.id
                  ? { ...item, progress }
                  : item
              ))
            },
            'posts'
          )

          if (result && result.url) {
            setMediaFiles(prev => prev.map(item =>
              item.id === fileData.id
                ? {
                    ...item,
                    uploaded: true,
                    uploading: false,
                    url: result.url,
                    path: result.path,
                    bucket: result.bucket
                  }
                : item
            ))
          } else {
            throw new Error('Upload succeeded but no URL returned')
          }

          return { success: true, id: fileData.id }
        } catch (error) {
          // File upload failed - error handled in UI
          
          // Provide user-friendly error messages
          let userMessage = error.message
          if (error.message.includes('timeout')) {
            userMessage = 'Upload timed out. Please check your connection and try again.'
          } else if (error.message.includes('Internal Server Error')) {
            userMessage = 'Server error. Please try again in a moment.'
          } else if (error.message.includes('failed after')) {
            userMessage = 'Upload failed after multiple attempts. Please check your connection.'
          }
          
          setMediaFiles(prev => prev.map(item =>
            item.id === fileData.id
              ? {
                  ...item,
                  uploaded: false,
                  uploading: false,
                  error: userMessage
                }
              : item
          ))

          return { success: false, id: fileData.id, error: userMessage }
        }
      })

      const results = await Promise.all(uploadPromises)
      const failedUploads = results.filter(result => !result.success)
      const successfulUploads = results.filter(result => result.success)

      setUploadingMedia(false)

      if (successfulUploads.length > 0) {
        toast({
          title: "Upload successful",
          description: `${successfulUploads.length} file(s) uploaded successfully`,
        })
      }
      
      if (failedUploads.length > 0) {
        toast({
          title: "Some uploads failed",
          description: `${failedUploads.length} file(s) failed to upload. Tap 'Retry' on failed files.`,
          variant: "destructive",
        })
      }
    } catch (error) {
      setUploadingMedia(false)
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive"
      })
    }
  }, [toast])

  const removeMediaFile = useCallback(async (fileId) => {
    setMediaFiles(prev => {
      const file = prev.find(f => f.id === fileId)

      if (file?.preview) {
        URL.revokeObjectURL(file.preview)
      }

      if (file?.uploaded && file?.path && file?.bucket) {
        mediaUploadService.deleteFile(file.path, file.bucket).catch(error => {
          // File deletion failed - not critical
        })
      }

      return prev.filter(f => f.id !== fileId)
    })
  }, [])

  // Handle content changes with mention/hashtag detection
  const handleContentChange = (e) => {
    const text = e.target.value
    setContent(text)
    extractMentionsAndHashtags(text)
    detectMentionAtCaret(text, textareaRef.current?.selectionStart)
  }

  const extractMentionsAndHashtags = useCallback((text) => {
    const mentionMatches = text.match(/@[\w]+/g) || []
    const hashtagMatches = text.match(/#[\w]+/g) || []
    setMentions(mentionMatches.map(m => m.substring(1)))
    setHashtags(hashtagMatches.map(h => h.substring(1)))
  }, [])

  const detectMentionAtCaret = (text, pos) => {
    if (!pos) return
    // Find start of current token
    let i = pos - 1
    while (i >= 0) {
      const ch = text[i]
      if (ch === '@') break
      if (/\s|\n/.test(ch)) { i = -1; break }
      i--
    }
    if (i >= 0 && text[i] === '@') {
      const q = text.substring(i + 1, pos)
      setMentionQuery(q)
      setShowMentionDropdown(true)
      performMentionSearch(q)
    } else {
      setShowMentionDropdown(false)
      setMentionQuery('')
    }
  }

  const performMentionSearch = (q) => {
    if (mentionSearchRef.current) clearTimeout(mentionSearchRef.current)
    setMentionLoading(true)

    mentionSearchRef.current = setTimeout(async () => {
      try {
        if (!q || q.length < 2) {
          setMentionResults([])
          setMentionLoading(false)
          return
        }

        const response = await fetch(`/api/mentions?q=${encodeURIComponent(q)}`)
        const data = await response.json()

        const results = (data.users || []).map(user => ({
          id: user.id,
          username: user.username,
          full_name: user.name,
          avatar_url: user.avatar
        }))

        setMentionResults(results)
      } catch (err) {
        console.error('Mention search error', err)
        setMentionResults([])
      } finally {
        setMentionLoading(false)
      }
    }, 300)
  }

  const insertMentionAtCaret = (displayName) => {
    const ta = textareaRef.current
    if (!ta) return
    const pos = ta.selectionStart
    const text = ta.value
    // Find '@' start
    let i = pos - 1
    while (i >= 0) {
      const ch = text[i]
      if (ch === '@') break
      if (/\s|\n/.test(ch)) { i = -1; break }
      i--
    }
    if (i < 0) {
      const newText = text.substring(0, pos) + `@${displayName} ` + text.substring(pos)
      setContent(newText)
      setTimeout(() => {
        ta.selectionStart = ta.selectionEnd = pos + displayName.length + 2
        ta.focus()
      }, 0)
    } else {
      const before = text.substring(0, i)
      const after = text.substring(pos)
      const newText = before + `@${displayName} ` + after
      setContent(newText)
      setShowMentionDropdown(false)
      setTimeout(() => {
        ta.focus()
      }, 0)
    }
  }

  const handleQuickAction = (type) => {
    switch (type) {
      case "image":
        fileInputRef.current?.click()
        break
      case "video":
        videoInputRef.current?.click()
        break
      case "location":
        setSelectedLocation({ id: 1, name: "Current Location", type: "current" })
        break
      case "product":
        setSelectedProducts(prev => [...prev, { id: Date.now(), name: "Sample Product", category: "Service", price: "$99" }])
        break
      case "mention":
        setContent(prev => prev + "@")
        textareaRef.current?.focus()
        setShowMentionDropdown(true)
        break
      case "hashtag":
        setContent(prev => prev + "#")
        textareaRef.current?.focus()
        break
    }
  }

  const applyAISuggestion = (suggestion) => {
    setContent(suggestion)
    setShowAISuggestions(false)
  }

  const addPollOption = () => {
    if (pollData.options.length < 4) {
      setPollData(prev => ({
        ...prev,
        options: [...prev.options, ""]
      }))
    }
  }

  const removePollOption = (index) => {
    if (pollData.options.length > 2) {
      setPollData(prev => ({
        ...prev,
        options: prev.options.filter((_, i) => i !== index)
      }))
    }
  }

  const updatePollOption = (index, value) => {
    setPollData(prev => ({
      ...prev,
      options: prev.options.map((option, i) => i === index ? value : option)
    }))
  }

  const extractHashtags = (text) => {
    const hashtags = text.match(/#[\w]+/g)
    return hashtags ? hashtags.map(tag => tag.substring(1)) : []
  }

  const extractMentions = (text) => {
    const mentions = text.match(/@[\w]+/g)
    return mentions ? mentions.map(mention => mention.substring(1)) : []
  }

  const handleSubmit = async () => {
    if (!content.trim() && selectedPostType !== "poll") {
      toast({
        title: "Content required",
        description: "Please add some content to your post",
        variant: "destructive"
      })
      return
    }

    try {
      // Ensure we have a logged-in user id before sending to the DB
      if (!user || !user.id) {
        toast({
          title: "Not authenticated",
          description: "Could not determine your user id. Please sign in and try again.",
          variant: "destructive"
        })
        return
      }
      let result

  if (selectedPostType === "poll") {
        if (!pollData.question.trim() || pollData.options.some(opt => !opt.trim())) {
          toast({
            title: "Poll incomplete",
            description: "Please add a question and fill all poll options",
            variant: "destructive"
          })
          return
        }

        result = await createPostWithPoll({
          user_id: user.id,
          content: content.trim(),
          visibility,
          postType: selectedPostType
        }, pollData)
      } else {
        const uploadedFiles = mediaFiles.filter(f => f.uploaded && f.url)
        const imageUrls = uploadedFiles.filter(f => f.type === 'image').map(f => f.url)
        const videoUrls = uploadedFiles.filter(f => f.type === 'video').map(f => f.url)
        const mediaUrls = uploadedFiles.filter(f => f.type !== 'image' && f.type !== 'video').map(f => f.url)

        const postData = {
          user_id: user.id,
          content: content.trim(),
          visibility,
          postType: selectedPostType,
          imageUrls,
          videoUrls,
          mediaUrls,
          mediaFiles: uploadedFiles,
          tags: extractHashtags(content),
          mentions: extractMentions(content),
          location: selectedLocation,
          products: selectedProducts,
          articleData: selectedPostType === "article" ? articleData : null
        }

        result = await createPost(postData)
      }
      
      if (result.success) {
        toast({
          title: "Post published!",
          description: "Your post has been shared with your network",
        })
        
        // Reset form
        resetForm()
        
        if (onPost) {
          onPost(result.data)
        }
        
        onClose()
      } else {
        throw new Error(result.error || "Failed to create post")
      }
    } catch (error) {
      // Error creating post - handled by toast notification
      toast({
        title: "Failed to publish",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive"
      })
    }
  }

  const resetForm = () => {
    setContent("")
    setSelectedPostType("thought")
    setVisibility("public")
    setMediaFiles([])
    setPollData({ question: "", options: ["", ""], duration: "1day", allowMultiple: false })
    setArticleData({ title: "", content: "" })
    setSelectedLocation(null)
    setSelectedProducts([])
    setShowVisibilitySelector(false)
    setShowPostTypeSelector(false)
    setShowAISuggestions(false)
  }

  const characterCount = content.length
  const characterLimit = 3000
  const isNearLimit = characterCount > characterLimit * 0.8
  const isOverLimit = characterCount > characterLimit

  if (showAISuggestions) {
    return (
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="h-screen w-full inset-0">
          <SheetHeader className="flex flex-row items-center justify-between border-b pb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAISuggestions(false)}
              className="text-gray-600"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <SheetTitle className="text-lg font-semibold">✨ Write with AI</SheetTitle>
            <div className="w-8"></div>
          </SheetHeader>

          <div className="py-6 space-y-3">
            <p className="text-sm text-gray-600 px-4">Get inspired with AI-powered suggestions:</p>
            {aiSuggestions.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => applyAISuggestion(suggestion)}
                className="w-full text-left px-4 py-3 rounded-lg border border-gray-200 hover:border-blue-400 hover:bg-blue-50 transition-colors"
              >
                <div className="flex items-start space-x-3">
                  <Sparkles className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{suggestion}</p>
                    <p className="text-xs text-gray-500 mt-1">Click to use this suggestion</p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  if (showVisibilitySelector) {
    return (
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="h-screen w-full inset-0">
          <SheetHeader className="flex flex-row items-center justify-between border-b pb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowVisibilitySelector(false)}
              className="text-gray-600"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <SheetTitle className="text-lg font-semibold">Who can see this?</SheetTitle>
            <div className="w-8"></div>
          </SheetHeader>
          
          <div className="py-6 space-y-4">
            {visibilityOptions.map((option) => {
              const Icon = option.icon
              return (
                <button
                  key={option.value}
                  onClick={() => {
                    setVisibility(option.value)
                    setShowVisibilitySelector(false)
                  }}
                  className={`w-full flex items-start space-x-4 p-4 rounded-lg border-2 transition-colors ${
                    visibility === option.value
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <Icon className="w-6 h-6 mt-1 text-gray-600" />
                  <div className="text-left">
                    <h3 className="font-medium text-gray-900">{option.label}</h3>
                    <p className="text-sm text-gray-600 mt-1">{option.description}</p>
                  </div>
                  {visibility === option.value && (
                    <Check className="w-5 h-5 text-blue-600 ml-auto" />
                  )}
                </button>
              )
            })}
          </div>
        </SheetContent>
      </Sheet>
    )
  }

  if (showPostTypeSelector) {
    return (
      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="h-screen w-full inset-0">
          <SheetHeader className="flex flex-row items-center justify-between border-b pb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowPostTypeSelector(false)}
              className="text-gray-600"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <SheetTitle className="text-lg font-semibold">Post Type</SheetTitle>
            <div className="w-8"></div>
          </SheetHeader>
          
          <div className="py-6 space-y-3">
            {postTypes.map((type) => (
              <button
                key={type.id}
                onClick={() => {
                  setSelectedPostType(type.id)
                  setShowPostTypeSelector(false)
                }}
                className={`w-full flex items-center space-x-4 p-4 rounded-lg border-2 transition-colors ${
                  selectedPostType === type.id
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 hover:border-gray-300"
                }`}
              >
                <span className="text-2xl">{type.label.split(" ")[0]}</span>
                <div className="text-left flex-1">
                  <h3 className="font-medium text-gray-900">{type.label.split(" ").slice(1).join(" ")}</h3>
                  <p className="text-sm text-gray-600">{type.placeholder}</p>
                </div>
                {selectedPostType === type.id && (
                  <Check className="w-5 h-5 text-blue-600" />
                )}
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    )
  }


  return (
    <>
      <input
        type="file"
        ref={fileInputRef}
        onChange={(e) => handleFileUpload(e.target.files, "image")}
        accept="image/*"
        multiple
        className="hidden"
      />
      <input
        type="file"
        ref={videoInputRef}
        onChange={(e) => handleFileUpload(e.target.files, "video")}
        accept="video/*"
        className="hidden"
      />

      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent side="bottom" className="h-screen w-full flex flex-col inset-0">
          {/* Header - Fixed */}
          <SheetHeader className="flex-shrink-0 flex flex-row items-center justify-between border-b pb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-gray-600 flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <SheetTitle className="text-lg font-semibold truncate">Create post</SheetTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAISuggestions(true)}
              className="text-purple-600 flex-shrink-0"
            >
              <Sparkles className="w-5 h-5" />
            </Button>
          </SheetHeader>
          
          {/* User Info - Fixed */}
          <div className="flex-shrink-0 flex items-center space-x-3 py-4 border-b border-gray-100">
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
                className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800"
              >
                <selectedVisibility.icon className="w-4 h-4" />
                <span>{selectedVisibility.label}</span>
              </button>
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowPostTypeSelector(true)}
              className="text-xs flex-shrink-0"
            >
              {selectedType.label}
            </Button>
          </div>

          {/* Content Area - Scrollable */}
          <div className="flex-1 overflow-y-auto overscroll-contain space-y-4">
            {selectedPostType === "poll" ? (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="poll-question-mobile">Poll Question</Label>
                  <Input
                    id="poll-question-mobile"
                    value={pollData.question}
                    onChange={(e) => setPollData(prev => ({ ...prev, question: e.target.value }))}
                    placeholder="Ask a question..."
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <Label>Poll Options</Label>
                  <div className="space-y-2 mt-2">
                    {pollData.options.map((option, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <Input
                          value={option}
                          onChange={(e) => updatePollOption(index, e.target.value)}
                          placeholder={`Option ${index + 1}`}
                          className="flex-1"
                        />
                        {pollData.options.length > 2 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removePollOption(index)}
                            className="text-red-500"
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
                      className="mt-2 text-blue-600"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add option
                    </Button>
                  )}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="poll-multiple-mobile"
                      checked={pollData.allowMultiple}
                      onCheckedChange={(checked) => setPollData(prev => ({ ...prev, allowMultiple: checked }))}
                    />
                    <Label htmlFor="poll-multiple-mobile" className="text-sm">Multiple choice</Label>
                  </div>
                  
                  <Select value={pollData.duration} onValueChange={(value) => setPollData(prev => ({ ...prev, duration: value }))}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1day">1d</SelectItem>
                      <SelectItem value="3days">3d</SelectItem>
                      <SelectItem value="1week">1w</SelectItem>
                      <SelectItem value="2weeks">2w</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : selectedPostType === "article" ? (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="article-title-mobile">Article Title</Label>
                  <Input
                    id="article-title-mobile"
                    value={articleData.title}
                    onChange={(e) => setArticleData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Give your article a title..."
                    className="mt-1"
                  />
                </div>
                
                <div>
                  <Label htmlFor="article-content-mobile">Content</Label>
                  <textarea
                    id="article-content-mobile"
                    value={articleData.content}
                    onChange={(e) => setArticleData(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="Write your article content..."
                    className="w-full min-h-[200px] p-3 border border-gray-300 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900 placeholder-gray-500 mt-1"
                  />
                </div>
              </div>
            ) : (
              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={content}
                  onChange={handleContentChange}
                  onSelect={(e) => detectMentionAtCaret(content, e.currentTarget.selectionStart)}
                  placeholder={selectedType.placeholder}
                  className={`w-full ${mediaFiles.length > 0 ? 'min-h-[120px]' : 'min-h-[200px]'} p-4 border-0 resize-none focus:outline-none text-gray-900 placeholder-gray-500 text-lg`}
                  style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
                />

                <div className="absolute bottom-2 right-2">
                  <Badge
                    variant={isOverLimit ? "destructive" : isNearLimit ? "secondary" : "outline"}
                    className="text-xs"
                  >
                    {characterCount}/{characterLimit}
                  </Badge>
                </div>

                {/* Mention Dropdown */}
                {showMentionDropdown && mentionResults.length > 0 && (
                  <div className="absolute bottom-full mb-2 left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                    {mentionLoading && (
                      <div className="px-4 py-3 text-sm text-gray-500">Searching...</div>
                    )}
                    {mentionResults.map((result, idx) => (
                      <button
                        key={result.id}
                        onClick={() => insertMentionAtCaret(result.full_name || result.username)}
                        className={`w-full text-left px-4 py-3 flex items-center space-x-2 hover:bg-gray-50 transition-colors ${
                          idx === mentionIndex ? 'bg-blue-50' : ''
                        }`}
                      >
                        <Avatar className="w-7 h-7 flex-shrink-0">
                          <AvatarImage src={result.avatar_url} />
                          <AvatarFallback className="text-xs">{(result.full_name || result.username || '?')[0]}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 truncate">{result.full_name || result.username}</div>
                          <div className="text-xs text-gray-500 truncate">@{result.username}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Media Preview */}
            {mediaFiles.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 font-medium">
                    {mediaFiles.length} {mediaFiles.length === 1 ? 'file' : 'files'} attached
                  </span>
                  {mediaFiles.length > 2 && (
                    <span className="text-xs text-gray-400">Scroll to see more →</span>
                  )}
                </div>

                {/* Grid for 1-3 images */}
                {mediaFiles.length <= 3 && (
                  <div className={`grid gap-2 ${mediaFiles.length === 1 ? 'grid-cols-1 max-w-xs mx-auto' : 'grid-cols-2'}`}>
                    {mediaFiles.map((file) => (
                      <div key={file.id} className="relative group">
                        <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden">
                          {file.type === "image" && file.preview ? (
                            <img
                              src={file.preview}
                              alt="Upload preview"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Video className="w-6 h-6 text-gray-400" />
                            </div>
                          )}
                        </div>

                        {file.uploading && (
                          <div className="absolute inset-0 bg-black bg-opacity-60 flex flex-col items-center justify-center rounded-lg">
                            <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mb-1"></div>
                            <div className="text-white text-xs">{file.progress}%</div>
                          </div>
                        )}

                        {file.error && (
                          <div className="absolute inset-0 bg-red-500 bg-opacity-60 flex flex-col items-center justify-center rounded-lg">
                            <div className="text-white text-xs text-center px-1 mb-2">Failed</div>
                            <Button
                              size="sm"
                              variant="secondary"
                              className="h-6 px-2 text-xs"
                              onClick={() => retryFailedUpload(file.id)}
                            >
                              Retry
                            </Button>
                          </div>
                        )}

                        {file.uploaded && (
                          <div className="absolute top-1 left-1">
                            <div className="bg-green-500 rounded-full p-1">
                              <Check className="w-2 h-2 text-white" />
                            </div>
                          </div>
                        )}

                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => removeMediaFile(file.id)}
                          className="absolute top-1 right-1 w-7 h-7 p-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity active:scale-95"
                          disabled={file.uploading}
                          aria-label="Remove attachment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Horizontal scroll for 4+ images */}
                {mediaFiles.length > 3 && (
                  <div className="relative -mx-4 px-4">
                    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory touch-pan-x">
                      {mediaFiles.map((file, index) => (
                        <div key={file.id} className="relative group flex-shrink-0 w-[140px] snap-start">
                          <div className="h-[140px] bg-gray-100 rounded-lg overflow-hidden">
                            {file.type === "image" && file.preview ? (
                              <img
                                src={file.preview}
                                alt={`Upload preview ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Video className="w-6 h-6 text-gray-400" />
                              </div>
                            )}
                          </div>

                          {file.uploading && (
                            <div className="absolute inset-0 bg-black bg-opacity-60 flex flex-col items-center justify-center rounded-lg">
                              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin mb-1"></div>
                              <div className="text-white text-xs">{file.progress}%</div>
                            </div>
                          )}

                          {file.error && (
                            <div className="absolute inset-0 bg-red-500 bg-opacity-60 flex flex-col items-center justify-center rounded-lg">
                              <div className="text-white text-xs text-center px-1 mb-2">Failed</div>
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-6 px-2 text-xs"
                                onClick={() => retryFailedUpload(file.id)}
                              >
                                Retry
                              </Button>
                            </div>
                          )}

                          {file.uploaded && (
                            <div className="absolute top-1 left-1">
                              <div className="bg-green-500 rounded-full p-1">
                                <Check className="w-2 h-2 text-white" />
                              </div>
                            </div>
                          )}

                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => removeMediaFile(file.id)}
                            className="absolute top-1 right-1 w-7 h-7 p-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity active:scale-95"
                            disabled={file.uploading}
                            aria-label={`Remove attachment ${index + 1}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Selected Attachments */}
            {selectedLocation && (
              <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  <span className="text-sm text-blue-900">{selectedLocation.name}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedLocation(null)}
                  className="text-blue-600 w-6 h-6 p-0"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            )}

            {selectedProducts.map((product) => (
              <div key={product.id} className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <ShoppingBag className="w-4 h-4 text-green-600" />
                  <div>
                    <span className="text-sm font-medium text-green-900">{product.name}</span>
                    <div className="text-xs text-green-700">{product.category} • {product.price}</div>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedProducts(prev => prev.filter(p => p.id !== product.id))}
                  className="text-green-600 w-6 h-6 p-0"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            ))}

            {/* Hashtags Display */}
            {hashtags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {hashtags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="text-cyan-700 bg-cyan-100">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}

            {/* Mentions Display */}
            {mentions.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {mentions.map((mention) => (
                  <Badge key={mention} variant="secondary" className="text-orange-700 bg-orange-100">
                    @{mention}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions - Fixed */}
          <div className="flex-shrink-0 border-t pt-3 pb-2 bg-white">
            <div className="flex gap-1 overflow-x-auto scrollbar-hide pb-2 mb-3">
              {quickActions.map((action) => {
                const Icon = action.icon
                return (
                  <Button
                    key={action.type}
                    variant="ghost"
                    size="sm"
                    onClick={() => handleQuickAction(action.type)}
                    disabled={uploadingMedia && (action.type === "image" || action.type === "video")}
                    className={`flex-shrink-0 flex flex-col items-center space-y-1 h-auto py-2 px-3 ${action.color}`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[10px] whitespace-nowrap">{action.label}</span>
                  </Button>
                )
              })}
            </div>

            {/* Post Button */}
            <Button 
              onClick={handleSubmit}
              disabled={isSubmitting || (!content.trim() && selectedPostType !== "poll") || isOverLimit}
              className="w-full bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 h-11"
            >
              {isSubmitting ? "Publishing..." : "Post"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
