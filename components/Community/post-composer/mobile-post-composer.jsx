"use client"

import { useState, useRef, useEffect } from "react"
import { 
  X, 
  ArrowLeft,
  Image, 
  Video, 
  BarChart3,
  Camera,
  Smile,
  Hash,
  AtSign,
  MapPin,
  Globe,
  Users,
  Lock,
  ChevronDown,
  Send,
  Plus,
  Mic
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
import MentionInput from "@/components/ui/mention-input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { useRealtimeMutations } from "@/hooks/useRealtimeData"
import { useAuthStore } from "@/stores/authStore"

const postTypes = [
  { id: 'update', title: 'Share update', icon: '💭', color: 'bg-blue-500' },
  { id: 'celebration', title: 'Celebrate', icon: '🎉', color: 'bg-green-500' },
  { id: 'insight', title: 'Share insight', icon: '💡', color: 'bg-yellow-500' },
  { id: 'question', title: 'Ask question', icon: '❓', color: 'bg-purple-500' }
]

const visibilityOptions = [
  { value: 'public', label: 'Anyone', icon: Globe },
  { value: 'connections', label: 'Connections', icon: Users },
  { value: 'private', label: 'Only me', icon: Lock }
]

export default function MobilePostComposer({ isOpen, onClose, onPost }) {
  const { user } = useAuthStore()
  const [selectedType, setSelectedType] = useState(postTypes[0])
  const [content, setContent] = useState('')
  const [visibility, setVisibility] = useState('public')
  const [attachments, setAttachments] = useState([])
  const [showPoll, setShowPoll] = useState(false)
  const [poll, setPoll] = useState({ options: ['', ''], duration: '1week' })
  const [isPosting, setIsPosting] = useState(false)
  const [showTypeSelector, setShowTypeSelector] = useState(false)

  const textareaRef = useRef(null)
  const fileInputRef = useRef(null)

  const characterLimit = 3000
  const remainingCharacters = characterLimit - content.length

  useEffect(() => {
    if (isOpen && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [isOpen])

  const handlePost = async () => {
    if (!content.trim() && attachments.length === 0) return

    setIsPosting(true)
    try {
      const postData = {
        type: selectedType.id,
        content,
        visibility,
        attachments,
        poll: showPoll ? poll : null,
        timestamp: new Date().toISOString()
      }

      await new Promise(resolve => setTimeout(resolve, 1500))
      
      if (onPost) onPost(postData)
      handleClose()
    } catch (error) {
      console.error('Error posting:', error)
    } finally {
      setIsPosting(false)
    }
  }

  const handleClose = () => {
    setContent('')
    setAttachments([])
    setPoll({ options: ['', ''], duration: '1week' })
    setShowPoll(false)
    setSelectedType(postTypes[0])
    onClose()
  }

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files || [])
    const newAttachments = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      type: file.type.startsWith('image/') ? 'image' : 'video',
      url: URL.createObjectURL(file)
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

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[100vh] p-0 rounded-t-xl">
        <div className="flex flex-col h-full">
          {/* Header */}
          <SheetHeader className="p-4 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClose}
                  className="h-8 w-8 p-0"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <SheetTitle className="text-lg font-semibold">Create post</SheetTitle>
              </div>

              <Button
                onClick={handlePost}
                disabled={(!content.trim() && attachments.length === 0) || isPosting}
                className="bg-pink-600 hover:bg-pink-700 text-white px-6 rounded-full"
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
          </SheetHeader>

          {/* Content */}
          <div className="flex-1 overflow-y-auto bg-white">
            {/* Author Info */}
            <div className="p-4 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                <Avatar className="w-12 h-12">
                  <AvatarImage src={user?.avatar_url || "/placeholder.svg"} />
                  <AvatarFallback className="bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold">
                    {user?.name?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{user?.name || "Your Name"}</h3>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="h-7 text-xs mt-1">
                        {visibilityOptions.find(opt => opt.value === visibility)?.label}
                        <ChevronDown className="w-3 h-3 ml-1" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      {visibilityOptions.map((option) => {
                        const Icon = option.icon
                        return (
                          <DropdownMenuItem
                            key={option.value}
                            onClick={() => setVisibility(option.value)}
                          >
                            <Icon className="w-4 h-4 mr-2" />
                            {option.label}
                          </DropdownMenuItem>
                        )
                      })}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>

            {/* Post Type Selector */}
            <div className="p-4 border-b border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-700">What do you want to share?</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowTypeSelector(!showTypeSelector)}
                >
                  <ChevronDown className={cn(
                    "w-4 h-4 transition-transform",
                    showTypeSelector && "rotate-180"
                  )} />
                </Button>
              </div>

              <div className={cn(
                "transition-all duration-200 overflow-hidden",
                showTypeSelector ? "max-h-40" : "max-h-12"
              )}>
                <div className="grid grid-cols-2 gap-2">
                  {postTypes.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => {
                        setSelectedType(type)
                        setShowTypeSelector(false)
                      }}
                      className={cn(
                        "p-3 rounded-lg border text-left transition-all",
                        selectedType.id === type.id 
                          ? "border-pink-300 bg-pink-50 text-pink-700"
                          : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                      )}
                    >
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">{type.icon}</span>
                        <span className="font-medium text-sm">{type.title}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Content Area */}
            <div className="p-4">
              <textarea
                ref={textareaRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={`What's on your mind?`}
                className="w-full min-h-[200px] resize-none border-none outline-none text-lg placeholder:text-gray-400 leading-relaxed bg-transparent"
                style={{ 
                  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                }}
              />

              {/* Character Count */}
              <div className="flex justify-end mt-2">
                <span className={cn(
                  "text-xs",
                  remainingCharacters < 100 ? "text-red-500" : "text-gray-500"
                )}>
                  {remainingCharacters}
                </span>
              </div>
            </div>

            {/* Attachments */}
            {attachments.length > 0 && (
              <div className="p-4 border-t border-gray-100">
                <div className="grid grid-cols-2 gap-3">
                  {attachments.map((attachment) => (
                    <div key={attachment.id} className="relative group">
                      {attachment.type === 'image' ? (
                        <img
                          src={attachment.url}
                          alt="Attachment"
                          className="w-full aspect-square object-cover rounded-lg"
                        />
                      ) : (
                        <div className="w-full aspect-square bg-gray-100 rounded-lg flex items-center justify-center">
                          <Video className="w-8 h-8 text-gray-500" />
                        </div>
                      )}
                      <button
                        onClick={() => removeAttachment(attachment.id)}
                        className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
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
              <div className="p-4 border-t border-gray-100">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium text-gray-900">Poll</h4>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowPoll(false)}
                      className="h-6 w-6 p-0"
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
                          className="flex-1 px-3 py-2 border border-gray-200 rounded-md text-sm"
                        />
                        {poll.options.length > 2 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removePollOption(index)}
                            className="h-8 w-8 p-0 text-red-500"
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
                      className="mt-3 w-full"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add option
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Bottom Action Bar */}
          <div className="p-4 border-t border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  multiple
                  accept="image/*,video/*"
                  className="hidden"
                />
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2"
                >
                  <Image className="w-6 h-6 text-gray-600" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  className="p-2"
                >
                  <Camera className="w-6 h-6 text-gray-600" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPoll(!showPoll)}
                  className={cn(
                    "p-2",
                    showPoll ? "text-pink-600" : "text-gray-600"
                  )}
                >
                  <BarChart3 className="w-6 h-6" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  className="p-2"
                >
                  <Smile className="w-6 h-6 text-gray-600" />
                </Button>

                <Button
                  variant="ghost"
                  size="sm"
                  className="p-2"
                >
                  <Hash className="w-6 h-6 text-gray-600" />
                </Button>
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="p-2"
              >
                <Mic className="w-6 h-6 text-gray-600" />
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
