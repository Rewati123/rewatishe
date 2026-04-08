"use client"

import { useState, useRef, useEffect } from "react"
import { 
  X, 
  Image, 
  Video, 
  Calendar, 
  BarChart3, 
  FileText,
  Smile,
  Hash,
  AtSign,
  Globe,
  Users,
  Lock,
  Eye,
  ChevronDown,
  Plus,
  Camera,
  Mic,
  MapPin,
  Clock,
  Send,
  Save,
  AlertCircle,
  Lightbulb,
  Award,
  TrendingUp,
  Sparkles
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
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
import { cn } from "@/lib/utils"
import { useAuthStore } from "@/stores/authStore"
import EnhancedCelebrationComposer from "./enhanced-celebration-composer"
import EnhancedCelebrationComposer from "./enhanced-celebration-composer"

const postTypes = [
  {
    id: 'update',
    title: 'Share an update',
    description: 'Share your thoughts with your network',
    icon: '💭',
    color: 'bg-blue-50 border-blue-200 text-blue-700',
    placeholder: 'What do you want to talk about?'
  },
  {
    id: 'celebration',
    title: 'Celebrate an achievement', 
    description: 'Share a win or milestone',
    icon: '🎉',
    color: 'bg-green-50 border-green-200 text-green-700',
    placeholder: 'What are you celebrating?'
  },
  {
    id: 'insight',
    title: 'Share an insight',
    description: 'Share knowledge or expertise',
    icon: '💡',
    color: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    placeholder: 'What insights would you like to share?'
  },
  {
    id: 'question',
    title: 'Ask a question',
    description: 'Get input from your network',
    icon: '❓',
    color: 'bg-purple-50 border-purple-200 text-purple-700',
    placeholder: 'What would you like to ask your network?'
  },
  {
    id: 'article',
    title: 'Write an article',
    description: 'Share long-form content and expertise',
    icon: '📝',
    color: 'bg-orange-50 border-orange-200 text-orange-700',
    placeholder: 'Write your article title and content...'
  }
]

const visibilityOptions = [
  {
    value: 'public',
    label: 'Anyone',
    description: 'Visible to everyone on and off platform',
    icon: Globe,
    iconColor: 'text-blue-600'
  },
  {
    value: 'connections',
    label: 'Connections only',
    description: 'Visible to your 1st-degree connections',
    icon: Users,
    iconColor: 'text-green-600'
  },
  {
    value: 'private',
    label: 'Only me',
    description: 'Only visible to you',
    icon: Lock,
    iconColor: 'text-gray-600'
  }
]

const hashtagSuggestions = [
  '#leadership', '#innovation', '#technology', '#growth', '#teamwork',
  '#productivity', '#strategy', '#success', '#learning', '#networking'
]

const mentionSuggestions = [
  { name: 'Sarah Johnson', title: 'Product Manager', avatar: '/placeholder.svg' },
  { name: 'Michael Chen', title: 'Software Engineer', avatar: '/placeholder.svg' },
  { name: 'Emily Rodriguez', title: 'Marketing Director', avatar: '/placeholder.svg' }
]

export default function ProfessionalPostModal({ isOpen, onClose, onPost, initialPostType = 'update' }) {
  const { user } = useAuthStore()
  const [selectedType, setSelectedType] = useState(postTypes.find(type => type.id === initialPostType) || postTypes[0])
  const [content, setContent] = useState('')
  const [visibility, setVisibility] = useState('public')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [suggestionType, setSuggestionType] = useState(null)
  const [cursorPosition, setCursorPosition] = useState(0)
  const [attachments, setAttachments] = useState([])
  const [poll, setPoll] = useState({ options: ['', ''], duration: '1week' })
  const [showPoll, setShowPoll] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [isPosting, setIsPosting] = useState(false)
  const [isDraft, setIsDraft] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [showCelebrationComposer, setShowCelebrationComposer] = useState(false)
  
  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)

  const characterLimit = 3000
  const remainingCharacters = characterLimit - content.length

  useEffect(() => {
    if (isOpen && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [isOpen])

  // Update selected type when initialPostType changes
  useEffect(() => {
    const newType = postTypes.find(type => type.id === initialPostType)
    if (newType && newType.id !== selectedType.id) {
      setSelectedType(newType)
    }
  }, [initialPostType])

  // Cleanup object URLs when component unmounts or attachments change
  useEffect(() => {
    return () => {
      attachments.forEach(attachment => {
        if (attachment.url && attachment.url.startsWith('blob:')) {
          URL.revokeObjectURL(attachment.url)
        }
      })
    }
  }, [attachments])

  const handleContentChange = (e) => {
    const text = e.target.value
    const cursorPos = e.target.selectionStart
    
    setContent(text)
    setCursorPosition(cursorPos)

    // Check for hashtag or mention triggers
    const textBeforeCursor = text.slice(0, cursorPos)
    const lastHashtag = textBeforeCursor.lastIndexOf('#')
    const lastMention = textBeforeCursor.lastIndexOf('@')
    const lastSpace = Math.max(textBeforeCursor.lastIndexOf(' '), textBeforeCursor.lastIndexOf('\n'))

    if (lastHashtag > lastSpace && lastHashtag > lastMention) {
      setSuggestionType('hashtag')
      setShowSuggestions(true)
    } else if (lastMention > lastSpace && lastMention > lastHashtag) {
      setSuggestionType('mention')
      setShowSuggestions(true)
    } else {
      setShowSuggestions(false)
    }
  }

  const insertSuggestion = (suggestion) => {
    const textBeforeCursor = content.slice(0, cursorPosition)
    const textAfterCursor = content.slice(cursorPosition)
    
    let insertText = ''
    let searchStart = 0
    
    if (suggestionType === 'hashtag') {
      searchStart = textBeforeCursor.lastIndexOf('#')
      insertText = suggestion + ' '
    } else if (suggestionType === 'mention') {
      searchStart = textBeforeCursor.lastIndexOf('@')
      insertText = `@${suggestion.name.replace(' ', '')} `
    }
    
    const newContent = textBeforeCursor.slice(0, searchStart) + insertText + textAfterCursor
    setContent(newContent)
    setShowSuggestions(false)
    
    // Focus back to textarea
    setTimeout(() => {
      if (textareaRef.current) {
        const newCursorPos = searchStart + insertText.length
        textareaRef.current.setSelectionRange(newCursorPos, newCursorPos)
        textareaRef.current.focus()
      }
    }, 0)
  }

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files || [])
    const newAttachments = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      type: file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'document',
      url: URL.createObjectURL(file),
      name: file.name,
      size: file.size
    }))
    setAttachments([...attachments, ...newAttachments])
  }

  const removeAttachment = (id) => {
    setAttachments(attachments.filter(att => att.id !== id))
  }

  const addPollOption = () => {
    if (poll.options.length < 4) {
      setPoll(prev => ({
        ...prev,
        options: [...prev.options, '']
      }))
    }
  }

  const updatePollOption = (index, value) => {
    setPoll(prev => ({
      ...prev,
      options: prev.options.map((opt, i) => i === index ? value : opt)
    }))
  }

  const removePollOption = (index) => {
    if (poll.options.length > 2) {
      setPoll(prev => ({
        ...prev,
        options: prev.options.filter((_, i) => i !== index)
      }))
    }
  }

  const handlePost = async () => {
    if (!content.trim() && attachments.length === 0) return

    setIsPosting(true)
    try {
      // Prepare media files for upload
      const mediaFiles = attachments.map(att => ({
        id: att.id,
        file: att.file || null,
        url: att.url,
        type: att.type,
        name: att.name,
        size: att.size
      }))

      const postData = {
        type: selectedType.id,
        content: content.trim(),
        visibility,
        mediaFiles: mediaFiles.filter(m => m.file), // Only include files that need uploading
        attachments: mediaFiles, // Keep all attachments for reference
        poll: showPoll ? poll : null,
        timestamp: new Date().toISOString()
      }
      
      // Call onPost with a timeout to prevent infinite hangs
      if (onPost) {
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Post creation timed out')), 30000)
        )
        
        await Promise.race([
          onPost(postData),
          timeoutPromise
        ])
      }
      
      handleClose()
    } catch (error) {
      console.error('Error posting:', error)
      const errorMessage = error.message || 'Failed to create post. Please try again.'
      alert(errorMessage)
      setIsPosting(false) // Reset posting state on error so user can retry
    }
  }

  const saveDraft = () => {
    setIsDraft(true)
    // Save to localStorage or backend
    const draftData = {
      type: selectedType.id,
      content,
      visibility,
      attachments,
      poll: showPoll ? poll : null,
      timestamp: new Date().toISOString()
    }
    localStorage.setItem('postDraft', JSON.stringify(draftData))
    
    setTimeout(() => setIsDraft(false), 2000)
  }

  const handleClose = () => {
    // Cleanup object URLs before clearing attachments
    attachments.forEach(attachment => {
      if (attachment.url && attachment.url.startsWith('blob:')) {
        URL.revokeObjectURL(attachment.url)
      }
    })
    
    setContent('')
    setAttachments([])
    setPoll({ options: ['', ''], duration: '1week' })
    setShowPoll(false)
    setShowAdvanced(false)
    setSelectedType(postTypes[0])
    setIsPosting(false)
    setShowPreview(false)
    setShowSuggestions(false)
    onClose()
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  // Show enhanced celebration composer if celebration type is selected
  if (showCelebrationComposer && selectedType.id === 'celebration') {
    return (
      <EnhancedCelebrationComposer
        isOpen={isOpen}
        onClose={() => {
          setShowCelebrationComposer(false)
          onClose()
        }}
        onPost={onPost}
        showBackButton={true}
        onBack={() => {
          setShowCelebrationComposer(false)
          setSelectedType(postTypes[0]) // Reset to default type
        }}
      />
    )
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        <div className="relative">
          {/* Header */}
          <DialogHeader className="p-6 pb-4 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <DialogTitle className="text-xl font-semibold text-gray-900">
                Create a post
              </DialogTitle>
              <div className="flex items-center space-x-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={saveDraft}
                        className="text-gray-500 hover:text-gray-700"
                      >
                        <Save className="w-4 h-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Save as draft</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClose}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {isDraft && (
              <div className="mt-2 flex items-center text-sm text-green-600">
                <Save className="w-4 h-4 mr-1" />
                Draft saved
              </div>
            )}
          </DialogHeader>

          {/* Author Info */}
          <div className="p-6 pb-4">
            <div className="flex items-center space-x-3">
              <Avatar className="w-12 h-12 ring-2 ring-pink-100">
                <AvatarImage src={user?.avatar_url || "/placeholder.svg"} />
                <AvatarFallback className="bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold">
                  {user?.name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1">
                <h3 className="font-semibold text-gray-900">{user?.name || "Your Name"}</h3>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-7 text-xs">
                      <Eye className="w-3 h-3 mr-1" />
                      {visibilityOptions.find(opt => opt.value === visibility)?.label}
                      <ChevronDown className="w-3 h-3 ml-1" />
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
                          <Icon className={cn("w-5 h-5 mt-0.5", option.iconColor)} />
                          <div>
                            <p className="font-medium">{option.label}</p>
                            <p className="text-xs text-gray-500">{option.description}</p>
                          </div>
                        </DropdownMenuItem>
                      )
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>

          {/* Post Type Selection */}
          <div className="px-6 pb-4">
            <div className="grid grid-cols-2 gap-2">
              {postTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => {
                    setSelectedType(type)
                    if (type.id === 'celebration') {
                      setShowCelebrationComposer(true)
                    }
                  }}
                  className={cn(
                    "p-3 rounded-lg border text-left transition-all hover:shadow-sm",
                    selectedType.id === type.id 
                      ? type.color
                      : "bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100"
                  )}
                >
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-lg">{type.icon}</span>
                    <span className="font-medium text-sm">{type.title}</span>
                  </div>
                  <p className="text-xs opacity-75">{type.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Content Area */}
          <div className="px-6 pb-4 relative">
            <div className="relative">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={handleContentChange}
                placeholder={selectedType.placeholder}
                className="w-full min-h-[120px] max-h-[300px] resize-none border-none outline-none text-lg placeholder:text-gray-400 leading-relaxed"
                style={{ 
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                }}
              />
              
              {/* Suggestions Dropdown */}
              {showSuggestions && (
                <Card className="absolute top-full left-0 right-0 mt-2 z-50 shadow-lg border border-gray-200">
                  <CardContent className="p-2 max-h-40 overflow-y-auto">
                    {suggestionType === 'hashtag' && hashtagSuggestions.map((hashtag, index) => (
                      <button
                        key={index}
                        onClick={() => insertSuggestion(hashtag)}
                        className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded-md transition-colors"
                      >
                        <span className="text-blue-600 font-medium">{hashtag}</span>
                      </button>
                    ))}
                    
                    {suggestionType === 'mention' && mentionSuggestions.map((mention, index) => (
                      <button
                        key={index}
                        onClick={() => insertSuggestion(mention)}
                        className="w-full text-left px-3 py-2 hover:bg-gray-100 rounded-md transition-colors flex items-center space-x-2"
                      >
                        <Avatar className="w-6 h-6">
                          <AvatarImage src={mention.avatar} />
                          <AvatarFallback className="text-xs">
                            {mention.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium text-sm">{mention.name}</p>
                          <p className="text-xs text-gray-500">{mention.title}</p>
                        </div>
                      </button>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Character Count */}
            <div className="flex justify-end mt-2">
              <span className={cn(
                "text-xs",
                remainingCharacters < 100 ? "text-red-500" : "text-gray-500"
              )}>
                {remainingCharacters} characters remaining
              </span>
            </div>
          </div>

          {/* Attachments */}
          {attachments.length > 0 && (
            <div className="px-6 pb-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {attachments.map((attachment) => (
                  <div key={attachment.id} className="relative group">
                    {attachment.type === 'image' ? (
                      <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden">
                        <img
                          src={attachment.url}
                          alt="Attachment"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : attachment.type === 'video' ? (
                      <div className="relative aspect-video bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center">
                        <Video className="w-8 h-8 text-gray-500" />
                        <video
                          src={attachment.url}
                          className="absolute inset-0 w-full h-full object-cover"
                          muted
                        />
                      </div>
                    ) : (
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <div className="flex items-center space-x-2">
                          <FileText className="w-5 h-5 text-gray-500" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {attachment.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatFileSize(attachment.size)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <button
                      onClick={() => removeAttachment(attachment.id)}
                      className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-red-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Poll Section */}
          {showPoll && (
            <div className="px-6 pb-4">
              <Card className="border border-gray-200">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900">Create a poll</h4>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowPoll(false)}
                      className="text-gray-500 hover:text-gray-700"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  <div className="space-y-3">
                    {poll.options.map((option, index) => (
                      <div key={index} className="flex items-center space-x-2">
                        <span className="text-sm text-gray-500 w-6">{index + 1}.</span>
                        <input
                          type="text"
                          placeholder={`Option ${index + 1}`}
                          value={option}
                          onChange={(e) => updatePollOption(index, e.target.value)}
                          className="flex-1 px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                        />
                        {poll.options.length > 2 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removePollOption(index)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                  
                  {poll.options.length < 4 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={addPollOption}
                      className="mt-3"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add option
                    </Button>
                  )}
                  
                  <div className="mt-4 pt-3 border-t border-gray-100">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Poll duration
                    </label>
                    <select
                      value={poll.duration}
                      onChange={(e) => setPoll(prev => ({ ...prev, duration: e.target.value }))}
                      className="px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500"
                    >
                      <option value="1day">1 day</option>
                      <option value="3days">3 days</option>
                      <option value="1week">1 week</option>
                      <option value="2weeks">2 weeks</option>
                    </select>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Action Bar */}
          <div className="px-6 py-4 border-t border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  multiple
                  accept="image/*,video/*,.pdf,.doc,.docx,.txt"
                  className="hidden"
                />
                
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                      >
                        <Image className="w-5 h-5" />
                        <span className="hidden sm:inline text-sm">Photo</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Add photos</TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                      >
                        <Video className="w-5 h-5" />
                        <span className="hidden sm:inline text-sm">Video</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Add video</TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowPoll(!showPoll)}
                        className={cn(
                          "flex items-center space-x-2 hover:bg-gray-100",
                          showPoll ? "text-pink-600" : "text-gray-600 hover:text-gray-900"
                        )}
                      >
                        <BarChart3 className="w-5 h-5" />
                        <span className="hidden sm:inline text-sm">Poll</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Create a poll</TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                      >
                        <Calendar className="w-5 h-5" />
                        <span className="hidden sm:inline text-sm">Event</span>
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Create event</TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowAdvanced(!showAdvanced)}
                        className="text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                      >
                        <Smile className="w-5 h-5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Add emoji</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>

              <div className="flex items-center space-x-3">
                {content.trim() && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowPreview(!showPreview)}
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Preview
                  </Button>
                )}
                
                <Button
                  onClick={handlePost}
                  disabled={(!content.trim() && attachments.length === 0) || isPosting}
                  className="bg-pink-600 hover:bg-pink-700 text-white min-w-[80px]"
                >
                  {isPosting ? (
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Posting...</span>
                    </div>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Post
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Advanced Options */}
            {showAdvanced && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  <Button variant="outline" size="sm" className="justify-start">
                    <Hash className="w-4 h-4 mr-2" />
                    Hashtags
                  </Button>
                  <Button variant="outline" size="sm" className="justify-start">
                    <AtSign className="w-4 h-4 mr-2" />
                    Mention
                  </Button>
                  <Button variant="outline" size="sm" className="justify-start">
                    <MapPin className="w-4 h-4 mr-2" />
                    Location
                  </Button>
                  <Button variant="outline" size="sm" className="justify-start">
                    <Clock className="w-4 h-4 mr-2" />
                    Schedule
                  </Button>
                </div>
              </div>
            )}

            {/* Writing Tips */}
            {content.length < 50 && (
              <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-start space-x-2">
                  <Lightbulb className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-blue-900">Writing tip</p>
                    <p className="text-xs text-blue-700 mt-1">
                      Posts with personal stories, insights, or questions tend to get more engagement.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Preview Modal */}
          {showPreview && (
            <div className="absolute inset-0 bg-white z-50 overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold">Preview</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPreview(false)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
                
                {/* Preview Content */}
                <Card className="border border-gray-200">
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-3">
                      <Avatar className="w-12 h-12">
                        <AvatarImage src={user?.avatar_url || "/placeholder.svg"} />
                        <AvatarFallback>
                          {user?.name?.charAt(0) || "U"}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <h4 className="font-semibold text-gray-900">{user?.name || "Your Name"}</h4>
                          <span className="text-gray-500">•</span>
                          <span className="text-sm text-gray-500">now</span>
                        </div>
                        
                        <p className="text-gray-700 leading-relaxed whitespace-pre-wrap mb-4">
                          {content}
                        </p>
                        
                        {attachments.length > 0 && (
                          <div className="grid grid-cols-2 gap-2 mb-4">
                            {attachments.map((attachment) => (
                              <div key={attachment.id} className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                                {attachment.type === 'image' ? (
                                  <img
                                    src={attachment.url}
                                    alt="Preview"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Video className="w-8 h-8 text-gray-500" />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                        
                        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                          <div className="flex items-center space-x-4 text-sm text-gray-500">
                            <span>0 likes</span>
                            <span>0 comments</span>
                            <span>0 shares</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <div className="mt-6 flex justify-end space-x-3">
                  <Button
                    variant="outline"
                    onClick={() => setShowPreview(false)}
                  >
                    Edit Post
                  </Button>
                  <Button
                    onClick={handlePost}
                    className="bg-pink-600 hover:bg-pink-700 text-white"
                  >
                    Publish Post
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
