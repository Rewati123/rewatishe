'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { MessageCircle, Send, Bot, User, AlertTriangle, CheckCircle, Clock, Phone, PhoneOff, Ticket, ExternalLink, BookOpen } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import useSupportStore from '@/stores/support/support-store'

export default function AISupportChat({ userType = 'customer', context = {} }) {
  const [input, setInput] = useState('')
  const messagesEndRef = useRef(null)
  const { user } = useAuth()

  // Use support store
  const {
    isOpen,
    setOpen,
    messages,
    loading,
    needsHuman,
    ticketId,
    isLiveChatActive,
    currentSessionId,
    sendMessage,
    sendLiveChatMessage,
    escalateToHuman,
    transferToLiveChat,
    endLiveChatSession,
    initializeChat,
    clearMessages
  } = useSupportStore()

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      initializeChat(userType)
    }
  }, [isOpen, userType, messages.length, initializeChat])



  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSendMessage = async () => {
    if (!input.trim()) return

    const messageContent = input
    setInput('')

    try {
      if (isLiveChatActive && ticketId) {
        // Send message via live chat
        await sendLiveChatMessage(messageContent, user?.id, ticketId)
      } else {
        // Send message via AI support
        await sendMessage(messageContent, user?.id, context)
      }
    } catch (error) {
      console.error('Error sending message:', error)
      // Re-add the message to input if it failed
      setInput(messageContent)
    }
  }

  const handleEndLiveChat = async () => {
    if (currentSessionId) {
      await endLiveChatSession(currentSessionId)
    }
  }

  const handleEscalateToHuman = async () => {
    await escalateToHuman(user?.id, context)
  }

  const handleTransferToLiveChat = async () => {
    await transferToLiveChat(user?.id, context)
  }

  if (!isOpen) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <div className="relative">
          <Button
            onClick={() => setOpen(true)}
            className="rounded-full w-14 h-14 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 shadow-lg transition-all duration-200 hover:scale-110"
          >
            <MessageCircle className="w-6 h-6 text-white" />
          </Button>
          {/* Pulsing indicator */}
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white">
            <div className="w-full h-full bg-green-400 rounded-full animate-ping"></div>
          </div>
          {/* Tooltip */}
          <div className="absolute bottom-16 right-0 mb-2 px-3 py-1 bg-gray-800 text-white text-sm rounded-lg opacity-0 hover:opacity-100 transition-opacity duration-200 whitespace-nowrap">
            Need help? Click to chat with AI support!
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-96 max-w-[calc(100vw-2rem)]">
      <Card className="h-[500px] flex flex-col shadow-2xl border-2 border-gray-200 bg-white">
        <CardHeader className="pb-3 bg-gradient-to-r from-pink-500 to-purple-600 text-white rounded-t-lg flex-shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bot className="w-5 h-5" />
              AI Support
              <Badge variant="secondary" className="text-xs">
                {userType}
              </Badge>
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setOpen(false)}
              className="text-white hover:bg-white/20"
            >
              ×
            </Button>
          </div>
        </CardHeader>

        <CardContent className="flex-1 flex flex-col p-0 min-h-0">
          <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
            {messages.map((message, index) => (
              <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`flex items-start gap-2 max-w-[85%] ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    message.role === 'user' 
                      ? 'bg-blue-100' 
                      : message.role === 'system'
                      ? 'bg-yellow-100'
                      : 'bg-gray-100'
                  }`}>
                    {message.role === 'user' ? (
                      <User className="w-4 h-4 text-blue-600" />
                    ) : message.role === 'system' ? (
                      <AlertTriangle className="w-4 h-4 text-yellow-600" />
                    ) : (
                      <Bot className="w-4 h-4 text-gray-600" />
                    )}
                  </div>
                  
                  <div className="flex flex-col">
                    <div className={`p-3 rounded-lg ${
                      message.role === 'user' 
                        ? 'bg-blue-600 text-white' 
                        : message.role === 'system'
                        ? 'bg-yellow-50 text-yellow-800 border border-yellow-200'
                        : message.error
                        ? 'bg-red-50 text-red-800 border border-red-200'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>
                    
                    {message.category && (
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-xs">
                          {message.category.category}
                        </Badge>
                        <Badge variant={message.category.priority === 'high' ? 'destructive' : 'secondary'} className="text-xs">
                          {message.category.priority}
                        </Badge>
                      </div>
                    )}

                    {/* Display suggestions if available */}
                    {message.suggestions && (
                      <div className="mt-3 space-y-2 max-w-full">
                        {message.suggestions.knowledgeBase && message.suggestions.knowledgeBase.length > 0 && (
                          <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                            <div className="flex items-center gap-2 text-sm font-medium text-blue-800 mb-2">
                              <BookOpen className="w-4 h-4" />
                              📚 Helpful Resources
                            </div>
                            {message.suggestions.knowledgeBase.slice(0, 3).map((kb, idx) => (
                              <div key={idx} className="mb-2 last:mb-0">
                                <div className="text-sm font-medium text-blue-700 cursor-pointer hover:underline">
                                  {kb.title}
                                </div>
                                {kb.content && (
                                  <div className="text-xs text-blue-600 mt-1 leading-relaxed" style={{
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden'
                                  }}>
                                    {kb.content.substring(0, 150)}...
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {message.suggestions.relatedProducts && message.suggestions.relatedProducts.length > 0 && (
                          <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                            <div className="text-sm font-medium text-green-800 mb-2">🛍️ You might also like:</div>
                            {message.suggestions.relatedProducts.slice(0, 3).map((product, idx) => (
                              <div key={idx} className="mb-2 last:mb-0">
                                <div className="text-sm font-medium text-green-700">{require('@/lib/utils/text-case').toTitleCaseStrict(product.title || '')}</div>
                                {product.description && (
                                  <div className="text-xs text-green-600 mt-1">{product.description}</div>
                                )}
                                {product.price_range && (
                                  <div className="text-xs text-green-500 mt-1">{product.price_range}</div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {message.suggestions.businessAdvice && message.suggestions.businessAdvice.length > 0 && (
                          <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
                            <div className="text-sm font-medium text-purple-800 mb-2">💡 Business Tips:</div>
                            {message.suggestions.businessAdvice.slice(0, 2).map((advice, idx) => (
                              <div key={idx} className="mb-2 last:mb-0">
                                <div className="text-sm text-purple-700">{advice.advice}</div>
                                {advice.reasoning && (
                                  <div className="text-xs text-purple-600 mt-1">{advice.reasoning}</div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Fallback suggestions for error scenarios */}
                        {message.suggestions.fallbackAdvice && message.suggestions.fallbackAdvice.length > 0 && (
                          <div className="bg-amber-50 p-3 rounded-lg border border-amber-200">
                            <div className="text-sm font-medium text-amber-800 mb-2">📋 Here's how I can help:</div>
                            {message.suggestions.fallbackAdvice.slice(0, 4).map((advice, idx) => (
                              <div key={idx} className="text-sm text-amber-700 mb-1">
                                • {advice}
                              </div>
                            ))}
                          </div>
                        )}

                        {message.suggestions.recentSolutions && message.suggestions.recentSolutions.length > 0 && (
                          <div className="bg-orange-50 p-3 rounded-lg border border-orange-200">
                            <div className="text-sm font-medium text-orange-800 mb-2">🔄 Recent Solutions:</div>
                            {message.suggestions.recentSolutions.slice(0, 2).map((solution, idx) => (
                              <div key={idx} className="mb-2 last:mb-0">
                                <div className="text-sm text-orange-700">
                                  {solution.ai_response.substring(0, 120)}...
                                </div>
                                <Badge variant="outline" className="text-xs mt-1">
                                  {solution.category}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Show escalation options for error fallbacks */}
                    {message.showEscalationOptions && (
                      <div className="mt-3 flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleEscalateToHuman}
                          className="text-xs"
                        >
                          <Ticket className="w-3 h-3 mr-1" />
                          Create Ticket
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleTransferToLiveChat}
                          className="text-xs"
                        >
                          <Phone className="w-3 h-3 mr-1" />
                          Live Chat
                        </Button>
                      </div>
                    )}

                    <span className="text-xs text-gray-500 mt-1">
                      {message.timestamp ? message.timestamp.toLocaleTimeString() : new Date().toLocaleTimeString()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="flex justify-start">
                <div className="flex items-start gap-2">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                    <Bot className="w-4 h-4 text-gray-600" />
                  </div>
                  <div className="bg-gray-100 p-3 rounded-lg">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
          
          {needsHuman && !ticketId && !isLiveChatActive && (
            <div className="p-3 bg-orange-50 border-t border-orange-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-600" />
                  <span className="text-sm text-orange-800">Need human assistance?</span>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleEscalateToHuman}
                  className="bg-orange-600 hover:bg-orange-700 flex-1"
                >
                  <Ticket className="w-3 h-3 mr-1" />
                  Create Ticket
                </Button>
                <Button
                  size="sm"
                  onClick={handleTransferToLiveChat}
                  variant="outline"
                  className="border-orange-600 text-orange-600 hover:bg-orange-50 flex-1"
                >
                  <Phone className="w-3 h-3 mr-1" />
                  Live Chat
                </Button>
              </div>
            </div>
          )}

          {ticketId && (
            <div className="p-3 bg-green-50 border-t border-green-200">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-800">
                  Ticket #{ticketId} created. A human agent will contact you soon.
                </span>
              </div>
            </div>
          )}

          {isLiveChatActive && (
            <div className="p-3 bg-blue-50 border-t border-blue-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-blue-600 animate-pulse" />
                  <span className="text-sm text-blue-800">
                    Live chat active - You're connected to a human agent
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleEndLiveChat}
                  className="border-blue-600 text-blue-600 hover:bg-blue-50"
                >
                  <PhoneOff className="w-3 h-3 mr-1" />
                  End Chat
                </Button>
              </div>
            </div>
          )}
          
          <div className="p-4 border-t bg-gray-50 flex-shrink-0">
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={isLiveChatActive ? "Type message to agent..." : "Type your question..."}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      handleSendMessage()
                    }
                  }}
                  disabled={loading}
                  className="w-full border-2 border-gray-300 focus:border-pink-500 focus:ring-2 focus:ring-pink-200"
                />
                <div className="text-xs text-gray-500 mt-1">
                  {loading ? 'AI is typing...' : 'Press Enter to send'}
                </div>
              </div>
              <Button
                onClick={handleSendMessage}
                disabled={loading || !input.trim()}
                className="bg-pink-600 hover:bg-pink-700 px-4 py-2 h-10"
              >
                {loading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
