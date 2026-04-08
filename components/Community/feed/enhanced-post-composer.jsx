"use client"

import { useState, useRef } from "react"
import { 
  Image, 
  Video, 
  FileText, 
  Calendar, 
  BarChart3, 
  Smile,
  MapPin,
  Hash,
  Users,
  Globe,
  Lock,
  Eye
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useAuthStore } from "@/stores/authStore"

// const postTypes = [
//   { id: 'thought', label: 'Share a thought', icon: '💭', color: 'bg-blue-50 text-blue-700' },
//   { id: 'achievement', label: 'Celebrate an achievement', icon: '🎉', color: 'bg-green-50 text-green-700' },
//   { id: 'article', label: 'Write an article', icon: '📝', color: 'bg-purple-50 text-purple-700' },
//   { id: 'poll', label: 'Create a poll', icon: '📊', color: 'bg-orange-50 text-orange-700' },
//   { id: 'event', label: 'Announce an event', icon: '📅', color: 'bg-pink-50 text-pink-700' }
// ]

const visibilityOptions = [
  { value: 'public', label: 'Anyone', icon: Globe, description: 'Visible to everyone on and off SHEconomy' },
  { value: 'connections', label: 'Connections only', icon: Users, description: 'Visible to your 1st-degree connections only' },
  { value: 'private', label: 'Only me', icon: Lock, description: 'Only visible to you' }
]

export default function EnhancedPostComposer({ onPost }) {
  const { user } = useAuthStore()
  const [content, setContent] = useState('')
  const [selectedType, setSelectedType] = useState('thought')
  const [visibility, setVisibility] = useState('public')
  const [showPoll, setShowPoll] = useState(false)
  const [pollOptions, setPollOptions] = useState(['', ''])
  const [attachments, setAttachments] = useState([])
  const [isPosting, setIsPosting] = useState(false)
  const [hashtags, setHashtags] = useState([])
  const [mentions, setMentions] = useState([])
  const fileInputRef = useRef(null)

  const selectedTypeData = postTypes.find(type => type.id === selectedType)

  const handleSubmit = async () => {
    if (!content.trim() && attachments.length === 0) return

    setIsPosting(true)
    try {
      // Post submission logic here
      await new Promise(resolve => setTimeout(resolve, 1000)) // Simulate API call
      
      setContent('')
      setAttachments([])
      setPollOptions(['', ''])
      setHashtags([])
      setMentions([])
      setShowPoll(false)
      
      if (onPost) onPost()
    } catch (error) {
      console.error('Error posting:', error)
    } finally {
      setIsPosting(false)
    }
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
    if (pollOptions.length < 4) {
      setPollOptions([...pollOptions, ''])
    }
  }

  const updatePollOption = (index, value) => {
    const newOptions = [...pollOptions]
    newOptions[index] = value
    setPollOptions(newOptions)
  }

  const removePollOption = (index) => {
    if (pollOptions.length > 2) {
      setPollOptions(pollOptions.filter((_, i) => i !== index))
    }
  }

  const extractHashtags = (text) => {
    const hashtagRegex = /#[\w]+/g
    return text.match(hashtagRegex) || []
  }

  const extractMentions = (text) => {
    const mentionRegex = /@[\w]+/g
    return text.match(mentionRegex) || []
  }

  const handleContentChange = (value) => {
    setContent(value)
    setHashtags(extractHashtags(value))
    setMentions(extractMentions(value))
  }

  return (
    <Card className="mb-6 shadow-lg border-l-4 border-l-pink-500">
      <CardHeader className="pb-3">
        <div className="flex items-center space-x-3">
          <Avatar className="w-12 h-12 ring-2 ring-pink-100">
            <AvatarImage src={user?.avatar_url || "/placeholder.svg"} />
            <AvatarFallback className="bg-gradient-to-r from-pink-500 to-purple-600 text-white font-semibold">
              {user?.name?.charAt(0) || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="w-full border-none shadow-none text-left">
                <SelectValue>
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">{selectedTypeData?.icon}</span>
                    <span className="font-medium">{selectedTypeData?.label}</span>
                  </div>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {postTypes.map((type) => (
                  <SelectItem key={type.id} value={type.id}>
                    <div className="flex items-center space-x-2">
                      <span className="text-lg">{type.icon}</span>
                      <span>{type.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {/* Content Area */}
        <div className="space-y-4">
          <Textarea
            placeholder={`What would you like to ${selectedType === 'thought' ? 'share' : selectedType === 'achievement' ? 'celebrate' : selectedType === 'article' ? 'write about' : selectedType === 'poll' ? 'ask' : 'announce'}?`}
            value={content}
            onChange={(e) => handleContentChange(e.target.value)}
            className="min-h-[120px] border-none resize-none text-lg placeholder:text-gray-400 focus:ring-0 focus:border-none"
          />

          {/* Hashtags and Mentions Preview */}
          {(hashtags.length > 0 || mentions.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {hashtags.map((tag, index) => (
                <Badge key={`hashtag-${index}`} variant="secondary" className="bg-blue-100 text-blue-700">
                  {tag}
                </Badge>
              ))}
              {mentions.map((mention, index) => (
                <Badge key={`mention-${index}`} variant="secondary" className="bg-green-100 text-green-700">
                  {mention}
                </Badge>
              ))}
            </div>
          )}

          {/* Poll Section */}
          {(selectedType === 'poll' || showPoll) && (
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-medium text-gray-900">Poll Options</h4>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPoll(false)}
                  className="text-gray-500"
                >
                  Remove Poll
                </Button>
              </div>
              <div className="space-y-2">
                {pollOptions.map((option, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <span className="text-sm text-gray-500 w-6">{index + 1}.</span>
                    <input
                      type="text"
                      placeholder={`Option ${index + 1}`}
                      value={option}
                      onChange={(e) => updatePollOption(index, e.target.value)}
                      className="flex-1 px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500"
                    />
                    {pollOptions.length > 2 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePollOption(index)}
                        className="text-red-500 hover:text-red-700"
                      >
                        ×
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              {pollOptions.length < 4 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={addPollOption}
                  className="mt-2"
                >
                  Add Option
                </Button>
              )}
            </div>
          )}

          {/* Attachments Preview */}
          {attachments.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {attachments.map((attachment) => (
                <div key={attachment.id} className="relative group">
                  {attachment.type === 'image' ? (
                    <img
                      src={attachment.url}
                      alt="Attachment"
                      className="w-full h-32 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-full h-32 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Video className="w-8 h-8 text-gray-500" />
                    </div>
                  )}
                  <button
                    onClick={() => removeAttachment(attachment.id)}
                    className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-100">
          <div className="flex items-center space-x-2">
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
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
            >
              <Image className="w-4 h-4" />
              <span className="hidden sm:inline">Photo</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
            >
              <Video className="w-4 h-4" />
              <span className="hidden sm:inline">Video</span>
            </Button>

            {selectedType !== 'poll' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowPoll(true)}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
              >
                <BarChart3 className="w-4 h-4" />
                <span className="hidden sm:inline">Poll</span>
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
            >
              <Calendar className="w-4 h-4" />
              <span className="hidden sm:inline">Event</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900"
            >
              <Smile className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center space-x-3">
            {/* Visibility Selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="flex items-center space-x-2">
                  {React.createElement(visibilityOptions.find(opt => opt.value === visibility)?.icon || Globe, { className: "w-4 h-4" })}
                  <span className="hidden sm:inline">
                    {visibilityOptions.find(opt => opt.value === visibility)?.label}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                {visibilityOptions.map((option) => (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => setVisibility(option.value)}
                    className="flex items-start space-x-3 p-3"
                  >
                    <option.icon className="w-5 h-5 mt-0.5 text-gray-500" />
                    <div>
                      <p className="font-medium">{option.label}</p>
                      <p className="text-xs text-gray-500">{option.description}</p>
                    </div>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Post Button */}
            <Button
              onClick={handleSubmit}
              disabled={(!content.trim() && attachments.length === 0) || isPosting}
              className="bg-pink-600 hover:bg-pink-700 text-white px-6"
            >
              {isPosting ? (
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Posting...</span>
                </div>
              ) : (
                'Post'
              )}
            </Button>
          </div>
        </div>

        {/* Character Count */}
        <div className="flex justify-end mt-2">
          <span className={`text-xs ${content.length > 2000 ? 'text-red-500' : 'text-gray-500'}`}>
            {content.length}/3000
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
