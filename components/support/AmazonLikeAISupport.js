'use client'

import { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, X, Minimize2, Maximize2, Phone, Mail, MessageSquare, Search, Clock, Star, Video, History, Settings, Home, ArrowRight, CheckCircle, AlertCircle } from 'lucide-react'
import useAuthStore from '@/stores/authStore'

export default function AmazonLikeAISupport({ isOpen, onClose }) {
  const { user } = useAuthStore()
  const [activeTab, setActiveTab] = useState('chat')
  const [isMinimized, setIsMinimized] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [showCallbackForm, setShowCallbackForm] = useState(false)
  const [showGuideLibrary, setShowGuideLibrary] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [conversationHistory, setConversationHistory] = useState([])
  const [rating, setRating] = useState(0)
  const [selectedChannel, setSelectedChannel] = useState('chat')
  const [handoffActive, setHandoffActive] = useState(false)
  const [department, setDepartment] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const messagesEndRef = useRef(null)

  const SUPPORT_CHANNELS = [
    { id: 'chat', label: 'Chat', icon: MessageSquare, color: 'bg-blue-500' },
    { id: 'phone', label: 'Phone', icon: Phone, color: 'bg-green-500' },
    { id: 'email', label: 'Email', icon: Mail, color: 'bg-purple-500' }
  ]

  const DEPARTMENTS = [
    { id: 'orders', label: 'Orders & Tracking', emoji: '📦' },
    { id: 'returns', label: 'Returns & Refunds', emoji: '↩️' },
    { id: 'payments', label: 'Payments', emoji: '💳' },
    { id: 'products', label: 'Product Info', emoji: '🛍️' },
    { id: 'account', label: 'Account Issues', emoji: '👤' },
    { id: 'shipping', label: 'Shipping', emoji: '🚚' }
  ]

  const QUICK_TOPICS = [
    { title: 'Order Status', icon: '📦', dept: 'orders' },
    { title: 'Return Item', icon: '↩️', dept: 'returns' },
    { title: 'Track Package', icon: '🚚', dept: 'shipping' },
    { title: 'Payment Issues', icon: '💳', dept: 'payments' },
    { title: 'Product Questions', icon: '🛍️', dept: 'products' },
    { title: 'Account Help', icon: '👤', dept: 'account' }
  ]

  const SAMPLE_GUIDES = [
    { id: 1, title: 'How to Place an Order', video: 'https://youtube.com/embed/dQw4w9WgXcQ', steps: 5 },
    { id: 2, title: 'Track Your Package', video: 'https://youtube.com/embed/dQw4w9WgXcQ', steps: 3 },
    { id: 3, title: 'Return an Item', video: 'https://youtube.com/embed/dQw4w9WgXcQ', steps: 4 },
    { id: 4, title: 'Update Payment Method', video: 'https://youtube.com/embed/dQw4w9WgXcQ', steps: 3 },
    { id: 5, title: 'Change Shipping Address', video: 'https://youtube.com/embed/dQw4w9WgXcQ', steps: 4 }
  ]

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      initializeChat()
    }
  }, [isOpen])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const initializeChat = () => {
    const welcome = {
      id: 1,
      type: 'bot',
      content: '👋 Welcome to SHEconomy Support! How can I help you today?',
      timestamp: new Date(),
      suggestions: QUICK_TOPICS.slice(0, 4)
    }
    setMessages([welcome])
  }

  const sendMessage = async (content = input) => {
    if (!content.trim()) return

    const userMsg = {
      id: Date.now(),
      type: 'user',
      content,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          userType: 'customer',
          userId: user?.id,
          department: department?.id,
          context: { selectedOrder, selectedChannel }
        })
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status} ${response.statusText}`)
      }

      const data = await response.json()

      if (!data || typeof data.response !== 'string') {
        throw new Error('Invalid response format from server')
      }

      const botMsg = {
        id: Date.now() + 1,
        type: 'bot',
        content: data.response,
        timestamp: new Date(),
        suggestions: data.suggestions?.relatedProducts?.slice(0, 3) || []
      }
      setMessages(prev => [...prev, botMsg])
    } catch (error) {
      console.error('Chat error:', error)
      const errorMsg = {
        id: Date.now() + 1,
        type: 'bot',
        content: 'Sorry, I encountered an error. Please try again or contact our support team.',
        timestamp: new Date(),
        isError: true
      }
      setMessages(prev => [...prev, errorMsg])
    } finally {
      setIsLoading(false)
    }
  }

  const handleQuickTopic = (topic) => {
    setDepartment(DEPARTMENTS.find(d => d.id === topic.dept))
    sendMessage(`I need help with: ${topic.title}`)
  }

  const scheduleCallback = async (phone, preferredTime) => {
    try {
      const response = await fetch('/api/support/schedule-callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          phone,
          preferredTime,
          department: department?.id
        })
      })

      if (!response.ok) {
        throw new Error(`Callback API error: ${response.status}`)
      }

      const data = await response.json()

      if (data.success) {
        const msg = {
          id: Date.now(),
          type: 'bot',
          content: `✅ Callback scheduled for ${preferredTime}. We'll call you at ${phone}`,
          timestamp: new Date()
        }
        setMessages(prev => [...prev, msg])
        setShowCallbackForm(false)
      } else {
        throw new Error(data.error || 'Failed to schedule callback')
      }
    } catch (error) {
      console.error('Callback error:', error)
      const errorMsg = {
        id: Date.now(),
        type: 'bot',
        content: 'Could not schedule callback. Please try again.',
        timestamp: new Date(),
        isError: true
      }
      setMessages(prev => [...prev, errorMsg])
    }
  }

  const loadConversationHistory = async () => {
    try {
      const response = await fetch(`/api/support/conversation-history?userId=${user?.id}`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' }
      })

      if (!response.ok) {
        throw new Error(`History API error: ${response.status}`)
      }

      const data = await response.json()

      if (data.success) {
        setConversationHistory(data.conversations || [])
        setShowHistory(true)
      } else {
        throw new Error(data.error || 'Failed to load history')
      }
    } catch (error) {
      console.error('History error:', error)
      setConversationHistory([])
      setShowHistory(true)
    }
  }

  const submitRating = async (stars, feedback) => {
    try {
      const response = await fetch('/api/support/satisfaction-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id,
          rating: stars,
          feedback,
          department: department?.id
        })
      })

      if (!response.ok) {
        throw new Error(`Rating API error: ${response.status}`)
      }

      const data = await response.json()

      if (data.success) {
        const msg = {
          id: Date.now(),
          type: 'bot',
          content: '💝 Thank you for your feedback! It helps us improve our service.',
          timestamp: new Date()
        }
        setMessages(prev => [...prev, msg])
        setRating(0)
      } else {
        throw new Error(data.error || 'Failed to submit rating')
      }
    } catch (error) {
      console.error('Rating error:', error)
      const errorMsg = {
        id: Date.now(),
        type: 'bot',
        content: 'Could not submit feedback. Please try again.',
        timestamp: new Date(),
        isError: true
      }
      setMessages(prev => [...prev, errorMsg])
    }
  }

  const requestLiveAgent = () => {
    setHandoffActive(true)
    const msg = {
      id: Date.now(),
      type: 'bot',
      content: '🤝 Connecting you to a live agent. Please wait...',
      timestamp: new Date()
    }
    setMessages(prev => [...prev, msg])
  }

  if (!isOpen) return null

  return (
    <div className={`fixed inset-0 md:inset-auto md:bottom-4 md:right-4 z-50 transition-all ${
      isMinimized ? 'md:w-80 md:h-16' : 'w-screen h-screen md:w-[500px] md:h-[700px]'
    } bg-white rounded-lg shadow-2xl flex flex-col`}>
      
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-t-lg">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5" />
          <div>
            <h3 className="font-semibold text-sm">SHEconomy Support</h3>
            <p className="text-xs opacity-90">Always here to help</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setIsMinimized(!isMinimized)} className="p-1 hover:bg-white/20 rounded">
            {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
          </button>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Tabs */}
          <div className="flex border-b bg-gray-50">
            {[
              { id: 'chat', label: 'Chat', icon: MessageSquare },
              { id: 'guides', label: 'Guides', icon: Video },
              { id: 'history', label: 'History', icon: History },
              { id: 'settings', label: 'Settings', icon: Settings }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 p-2 text-xs font-medium flex items-center justify-center gap-1 ${
                  activeTab === tab.id
                    ? 'text-pink-600 border-b-2 border-pink-600'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === 'chat' && (
              <>
                {/* Quick Topics */}
                {messages.length <= 1 && (
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    {QUICK_TOPICS.map((topic, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleQuickTopic(topic)}
                        className="p-3 bg-gradient-to-br from-pink-50 to-purple-50 border border-pink-200 rounded-lg hover:shadow-md transition-all text-left"
                      >
                        <div className="text-xl mb-1">{topic.icon}</div>
                        <div className="text-xs font-medium text-gray-800">{topic.title}</div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Messages */}
                <div className="space-y-4">
                  {messages.map(msg => (
                    <div key={msg.id} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-xs rounded-lg p-3 ${
                        msg.type === 'user'
                          ? 'bg-pink-500 text-white'
                          : msg.isError
                          ? 'bg-red-50 border border-red-200 text-gray-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        <p className="text-sm">{msg.content}</p>
                        {msg.suggestions && msg.suggestions.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {msg.suggestions.map((sugg, idx) => (
                              <button
                                key={idx}
                                onClick={() => sendMessage(sugg.title || sugg.label)}
                                className="block w-full text-left text-xs bg-white/30 hover:bg-white/50 p-1 rounded"
                              >
                                {sugg.icon && <span>{sugg.icon} </span>}
                                {sugg.title || sugg.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-start">
                      <div className="bg-gray-100 rounded-lg p-3">
                        <div className="flex gap-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </>
            )}

            {activeTab === 'guides' && (
              <div className="space-y-3">
                {SAMPLE_GUIDES.map(guide => (
                  <div key={guide.id} className="p-3 border rounded-lg hover:shadow-md cursor-pointer">
                    <div className="flex items-start gap-3">
                      <Video className="w-4 h-4 mt-1 text-pink-500 flex-shrink-0" />
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-800">{guide.title}</h4>
                        <p className="text-xs text-gray-500">{guide.steps} steps • Video guide</p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'history' && (
              <div className="space-y-2">
                {conversationHistory.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    <History className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    <p>No previous conversations</p>
                  </div>
                ) : (
                  conversationHistory.map((conv, idx) => (
                    <div key={idx} className="p-2 border rounded text-xs hover:bg-gray-50 cursor-pointer">
                      <div className="font-medium text-gray-800">{conv.topic}</div>
                      <div className="text-gray-500">{new Date(conv.date).toLocaleDateString()}</div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium mb-2">Support Channel</h4>
                  <div className="flex gap-2">
                    {SUPPORT_CHANNELS.map(ch => (
                      <button
                        key={ch.id}
                        onClick={() => setSelectedChannel(ch.id)}
                        className={`flex items-center gap-1 px-3 py-2 rounded text-xs font-medium transition-all ${
                          selectedChannel === ch.id
                            ? `${ch.color} text-white`
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        <ch.icon className="w-4 h-4" />
                        {ch.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium mb-2">Quick Actions</h4>
                  <button
                    onClick={() => setShowCallbackForm(true)}
                    className="w-full p-2 bg-green-50 text-green-700 rounded text-xs font-medium hover:bg-green-100"
                  >
                    📞 Request Callback
                  </button>
                  <button
                    onClick={requestLiveAgent}
                    className="w-full p-2 mt-2 bg-blue-50 text-blue-700 rounded text-xs font-medium hover:bg-blue-100"
                  >
                    🤝 Talk to Agent
                  </button>
                </div>

                <div>
                  <h4 className="text-sm font-medium mb-2">Rate Your Experience</h4>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        onClick={() => setRating(star)}
                        className="text-xl hover:scale-110 transition-transform"
                      >
                        {star <= rating ? '⭐' : '☆'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          {activeTab === 'chat' && (
            <div className="p-4 border-t bg-white rounded-b-lg">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type your message..."
                  className="flex-1 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
                <button
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || isLoading}
                  className="px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 disabled:opacity-50 text-sm"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
