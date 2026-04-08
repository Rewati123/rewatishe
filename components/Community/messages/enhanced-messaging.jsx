"use client"

import { useState, useRef, useEffect } from "react"
import { 
  Search, 
  Send, 
  MoreVertical, 
  Phone, 
  Video, 
  Paperclip, 
  Smile,
  Star,
  Archive,
  Trash2,
  Circle,
  CheckCircle2,
  Image,
  File,
  Download
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

const sampleConversations = [
  {
    id: 1,
    participant: {
      id: 1,
      name: "Sarah Johnson",
      title: "Senior Product Manager",
      avatar: "/placeholder.svg",
      isOnline: true,
      lastSeen: null
    },
    lastMessage: {
      content: "Thanks for the introduction! I'd love to discuss the collaboration opportunity.",
      timestamp: new Date(Date.now() - 5 * 60 * 1000),
      senderId: 1,
      isRead: false
    },
    unreadCount: 2,
    isPinned: true
  },
  {
    id: 2,
    participant: {
      id: 2,
      name: "Michael Chen",
      title: "Full Stack Developer",
      avatar: "/placeholder.svg",
      isOnline: false,
      lastSeen: new Date(Date.now() - 30 * 60 * 1000)
    },
    lastMessage: {
      content: "The code review looks good. Let's merge it tomorrow.",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      senderId: 2,
      isRead: true
    },
    unreadCount: 0,
    isPinned: false
  },
  {
    id: 3,
    participant: {
      id: 3,
      name: "Emily Rodriguez",
      title: "Marketing Director",
      avatar: "/placeholder.svg",
      isOnline: true,
      lastSeen: null
    },
    lastMessage: {
      content: "Perfect! I'll send over the campaign assets by EOD.",
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
      senderId: 3,
      isRead: true
    },
    unreadCount: 0,
    isPinned: false
  }
]

const sampleMessages = [
  {
    id: 1,
    senderId: 1,
    content: "Hi! I saw your post about product management best practices. Really insightful!",
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
    type: "text",
    isRead: true
  },
  {
    id: 2,
    senderId: "me",
    content: "Thank you! I'm always happy to share what I've learned. Are you working in product management too?",
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000 + 5 * 60 * 1000),
    type: "text",
    isRead: true
  },
  {
    id: 3,
    senderId: 1,
    content: "Yes, I'm transitioning into PM from engineering. Your framework for user research really resonated with me.",
    timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000),
    type: "text",
    isRead: true
  },
  {
    id: 4,
    senderId: 1,
    content: "I'd love to learn more about your experience. Would you be open to a quick call this week?",
    timestamp: new Date(Date.now() - 30 * 60 * 1000),
    type: "text",
    isRead: true
  },
  {
    id: 5,
    senderId: "me",
    content: "Absolutely! I love helping people transition into product roles. Let me know what times work for you.",
    timestamp: new Date(Date.now() - 25 * 60 * 1000),
    type: "text",
    isRead: true
  },
  {
    id: 6,
    senderId: 1,
    content: "Thanks for the introduction! I'd love to discuss the collaboration opportunity.",
    timestamp: new Date(Date.now() - 5 * 60 * 1000),
    type: "text",
    isRead: false
  }
]

export default function EnhancedMessaging() {
  const [conversations, setConversations] = useState(sampleConversations)
  const [selectedConversation, setSelectedConversation] = useState(sampleConversations[0])
  const [messages, setMessages] = useState(sampleMessages)
  const [newMessage, setNewMessage] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const messagesEndRef = useRef(null)
  const fileInputRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = () => {
    if (!newMessage.trim()) return

    const message = {
      id: Date.now(),
      senderId: "me",
      content: newMessage,
      timestamp: new Date(),
      type: "text",
      isRead: false
    }

    setMessages(prev => [...prev, message])
    setNewMessage("")

    // Update conversation last message
    setConversations(prev => 
      prev.map(conv => 
        conv.id === selectedConversation.id 
          ? { 
              ...conv, 
              lastMessage: {
                content: newMessage,
                timestamp: new Date(),
                senderId: "me",
                isRead: false
              }
            }
          : conv
      )
    )
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const formatMessageTime = (timestamp) => {
    const now = new Date()
    const messageDate = new Date(timestamp)
    const diffInMinutes = Math.floor((now - messageDate) / (1000 * 60))
    
    if (diffInMinutes < 1) return "Just now"
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`
    return messageDate.toLocaleDateString()
  }

  const filteredConversations = conversations.filter(conv =>
    conv.participant.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="h-[calc(100vh-8rem)] bg-white rounded-lg shadow-lg overflow-hidden flex">
      {/* Conversations List */}
      <div className="w-80 border-r border-gray-200 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Messages</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.map((conversation) => (
            <div
              key={conversation.id}
              onClick={() => setSelectedConversation(conversation)}
              className={cn(
                "p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors",
                selectedConversation?.id === conversation.id && "bg-pink-50 border-pink-200"
              )}
            >
              <div className="flex items-start space-x-3">
                <div className="relative">
                  <Avatar className="w-12 h-12">
                    <AvatarImage src={conversation.participant.avatar} />
                    <AvatarFallback>
                      {conversation.participant.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className={cn(
                    "absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white",
                    conversation.participant.isOnline ? "bg-green-500" : "bg-gray-400"
                  )} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {conversation.participant.name}
                      </h3>
                      {conversation.isPinned && (
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-500">
                        {formatMessageTime(conversation.lastMessage.timestamp)}
                      </span>
                      {conversation.unreadCount > 0 && (
                        <Badge className="bg-pink-600 text-white text-xs min-w-[20px] h-5 flex items-center justify-center rounded-full">
                          {conversation.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-600 truncate">
                    {conversation.participant.title}
                  </p>
                  
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-sm text-gray-700 truncate flex-1">
                      {conversation.lastMessage.senderId === "me" && "You: "}
                      {conversation.lastMessage.content}
                    </p>
                    {conversation.lastMessage.senderId === "me" && (
                      <div className="ml-2">
                        {conversation.lastMessage.isRead ? (
                          <CheckCircle2 className="w-4 h-4 text-blue-500" />
                        ) : (
                          <Circle className="w-4 h-4 text-gray-400" />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      {selectedConversation ? (
        <div className="flex-1 flex flex-col">
          {/* Chat Header */}
          <div className="p-4 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={selectedConversation.participant.avatar} />
                    <AvatarFallback>
                      {selectedConversation.participant.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className={cn(
                    "absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white",
                    selectedConversation.participant.isOnline ? "bg-green-500" : "bg-gray-400"
                  )} />
                </div>
                
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {selectedConversation.participant.name}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {selectedConversation.participant.isOnline 
                      ? "Active now" 
                      : `Active ${formatMessageTime(selectedConversation.participant.lastSeen)}`
                    }
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Button size="sm" variant="outline">
                  <Phone className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="outline">
                  <Video className="w-4 h-4" />
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="outline">
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem>
                      <Star className="w-4 h-4 mr-2" />
                      Pin conversation
                    </DropdownMenuItem>
                    <DropdownMenuItem>
                      <Archive className="w-4 h-4 mr-2" />
                      Archive
                    </DropdownMenuItem>
                    <DropdownMenuItem className="text-red-600">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete conversation
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
            {messages.map((message, index) => {
              const isMe = message.senderId === "me"
              const showAvatar = !isMe && (index === 0 || messages[index - 1]?.senderId !== message.senderId)
              
              return (
                <div
                  key={message.id}
                  className={cn(
                    "flex items-end space-x-2",
                    isMe ? "justify-end" : "justify-start"
                  )}
                >
                  {!isMe && (
                    <Avatar className={cn("w-8 h-8", showAvatar ? "opacity-100" : "opacity-0")}>
                      <AvatarImage src={selectedConversation.participant.avatar} />
                      <AvatarFallback className="text-xs">
                        {selectedConversation.participant.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  
                  <div className={cn(
                    "max-w-xs lg:max-w-md px-4 py-2 rounded-lg",
                    isMe 
                      ? "bg-pink-600 text-white rounded-br-sm" 
                      : "bg-white text-gray-900 rounded-bl-sm shadow-sm border border-gray-200"
                  )}>
                    <p className="text-sm leading-relaxed">{message.content}</p>
                    <p className={cn(
                      "text-xs mt-1",
                      isMe ? "text-pink-100" : "text-gray-500"
                    )}>
                      {formatMessageTime(message.timestamp)}
                    </p>
                  </div>

                  {isMe && (
                    <div className="flex items-center">
                      {message.isRead ? (
                        <CheckCircle2 className="w-4 h-4 text-blue-500" />
                      ) : (
                        <Circle className="w-4 h-4 text-gray-400" />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Message Input */}
          <div className="p-4 border-t border-gray-200 bg-white">
            <div className="flex items-end space-x-2">
              <div className="flex-1">
                <div className="relative">
                  <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type a message..."
                    className="w-full resize-none border border-gray-300 rounded-lg px-4 py-3 pr-20 focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                    rows={1}
                    style={{ minHeight: '44px', maxHeight: '120px' }}
                  />
                  <div className="absolute right-2 bottom-2 flex items-center space-x-1">
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      multiple
                      accept="image/*,video/*,.pdf,.doc,.docx"
                    />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-8 w-8 p-0"
                    >
                      <Paperclip className="w-4 h-4 text-gray-500" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0"
                    >
                      <Smile className="w-4 h-4 text-gray-500" />
                    </Button>
                  </div>
                </div>
              </div>
              
              <Button
                onClick={handleSendMessage}
                disabled={!newMessage.trim()}
                className="bg-pink-600 hover:bg-pink-700 text-white h-11 px-6"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No conversation selected</h3>
            <p className="text-gray-600">Choose a conversation from the list to start messaging</p>
          </div>
        </div>
      )}
    </div>
  )
}
