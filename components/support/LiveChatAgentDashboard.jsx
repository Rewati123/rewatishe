'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { 
  MessageCircle, 
  Send, 
  User, 
  Clock, 
  AlertTriangle, 
  CheckCircle,
  Phone,
  PhoneOff,
  MoreVertical,
  Archive,
  Star,
  Tag
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase'

export default function LiveChatAgentDashboard() {
  const [activeChats, setActiveChats] = useState([])
  const [selectedChat, setSelectedChat] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [agentStatus, setAgentStatus] = useState('available') // available, busy, away
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)
  const realtimeChannelRef = useRef(null)
  const { user } = useAuth()

  useEffect(() => {
    if (user?.id) {
      initializeAgentDashboard()
      setupRealtimeSubscriptions()
    }

    return () => {
      // Cleanup realtime subscriptions
      if (realtimeChannelRef.current) {
        realtimeChannelRef.current.unsubscribe()
      }
    }
  }, [user?.id])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const initializeAgentDashboard = async () => {
    setLoading(true)
    try {
      // Get pending live chat tickets assigned to this agent
      const { data: tickets, error } = await supabase
        .from('support_tickets')
        .select(`
          *,
          user:profiles!support_tickets_user_id_fkey(
            id,
            full_name,
            username,
            avatar_url
          ),
          interaction:support_interactions(
            query,
            ai_response,
            category
          )
        `)
        .eq('assigned_to', user.id)
        .eq('status', 'in_progress')
        .in('category', ['live_chat_transfer', 'escalated'])
        .order('created_at', { ascending: false })

      if (error) throw error

      setActiveChats(tickets || [])
    } catch (error) {
      console.error('Error loading agent dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const setupRealtimeSubscriptions = () => {
    const channel = supabase.channel('agent_dashboard')

    // Listen for new tickets assigned to this agent
    channel.on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'support_tickets',
        filter: `assigned_to=eq.${user.id}`
      },
      (payload) => {
        handleTicketUpdate(payload.new)
      }
    )

    // Listen for new chat messages
    channel.on('broadcast', { event: 'customer_message' }, (payload) => {
      if (selectedChat && payload.ticketId === selectedChat.id) {
        setMessages(prev => [...prev, {
          role: 'customer',
          content: payload.message,
          timestamp: new Date(payload.timestamp),
          userId: payload.userId
        }])
      }
    })

    channel.subscribe()
    realtimeChannelRef.current = channel
  }

  const handleTicketUpdate = (ticket) => {
    setActiveChats(prev => {
      const exists = prev.find(chat => chat.id === ticket.id)
      if (exists) {
        return prev.map(chat => chat.id === ticket.id ? ticket : chat)
      } else {
        return [...prev, ticket]
      }
    })
  }

  const selectChat = async (chat) => {
    setSelectedChat(chat)
    await loadChatMessages(chat.id)
    
    // Mark chat as active and notify customer
    await notifyCustomerAgentJoined(chat)
  }

  const loadChatMessages = async (ticketId) => {
    try {
      // Load chat messages from support interactions or dedicated chat table
      const { data: interaction } = await supabase
        .from('support_interactions')
        .select('*')
        .eq('id', ticketId)
        .single()

      if (interaction) {
        // Start with the original query and AI response
        const initialMessages = [
          {
            role: 'customer',
            content: interaction.query,
            timestamp: new Date(interaction.created_at)
          }
        ]

        if (interaction.ai_response) {
          initialMessages.push({
            role: 'assistant',
            content: interaction.ai_response,
            timestamp: new Date(interaction.created_at)
          })
        }

        setMessages(initialMessages)
      }
    } catch (error) {
      console.error('Error loading chat messages:', error)
    }
  }

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedChat) return

    const message = {
      role: 'agent',
      content: newMessage,
      timestamp: new Date(),
      agentId: user.id,
      agentName: user.full_name || 'Support Agent'
    }

    // Add message to local state
    setMessages(prev => [...prev, message])
    setNewMessage('')

    try {
      // Send message via realtime to customer
      const channel = supabase.channel(`live_chat_${selectedChat.id}`)
      await channel.send({
        type: 'broadcast',
        event: 'agent_message',
        payload: {
          message: message.content,
          agentName: message.agentName,
          agentAvatar: user.avatar_url,
          timestamp: message.timestamp.toISOString(),
          ticketId: selectedChat.id
        }
      })

      // Log message in database for record keeping
      await supabase.from('chat_messages').insert({
        ticket_id: selectedChat.id,
        sender_type: 'agent',
        sender_id: user.id,
        message: message.content,
        created_at: message.timestamp.toISOString()
      })

    } catch (error) {
      console.error('Error sending message:', error)
    }
  }

  const notifyCustomerAgentJoined = async (chat) => {
    try {
      const channel = supabase.channel(`live_chat_${chat.id}`)
      await channel.send({
        type: 'broadcast',
        event: 'agent_joined',
        payload: {
          agentName: user.full_name || 'Support Agent',
          agentAvatar: user.avatar_url,
          ticketId: chat.id,
          timestamp: new Date().toISOString()
        }
      })
    } catch (error) {
      console.error('Error notifying customer:', error)
    }
  }

  const endChat = async (chatId, resolution = '') => {
    try {
      // Update ticket status
      await supabase
        .from('support_tickets')
        .update({
          status: 'resolved',
          resolution: resolution || 'Resolved via live chat',
          resolved_at: new Date().toISOString()
        })
        .eq('id', chatId)

      // Notify customer that chat ended
      const channel = supabase.channel(`live_chat_${chatId}`)
      await channel.send({
        type: 'broadcast',
        event: 'chat_ended',
        payload: {
          summary: resolution || 'Chat ended by agent',
          timestamp: new Date().toISOString()
        }
      })

      // Remove from active chats
      setActiveChats(prev => prev.filter(chat => chat.id !== chatId))
      if (selectedChat?.id === chatId) {
        setSelectedChat(null)
        setMessages([])
      }

    } catch (error) {
      console.error('Error ending chat:', error)
    }
  }

  const updateAgentStatus = async (status) => {
    setAgentStatus(status)
    // In a real implementation, you'd update this in the database
    // and notify the system about agent availability
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar - Active Chats */}
      <div className="w-80 bg-white border-r">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-lg font-semibold">Live Chat Support</h1>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                agentStatus === 'available' ? 'bg-green-500' : 
                agentStatus === 'busy' ? 'bg-yellow-500' : 'bg-red-500'
              }`} />
              <select 
                value={agentStatus} 
                onChange={(e) => updateAgentStatus(e.target.value)}
                className="text-sm border rounded px-2 py-1"
              >
                <option value="available">Available</option>
                <option value="busy">Busy</option>
                <option value="away">Away</option>
              </select>
            </div>
          </div>
          
          <div className="text-sm text-gray-600">
            {activeChats.length} active chat{activeChats.length !== 1 ? 's' : ''}
          </div>
        </div>

        <div className="overflow-y-auto">
          {activeChats.map((chat) => (
            <div
              key={chat.id}
              className={`p-4 border-b cursor-pointer hover:bg-gray-50 ${
                selectedChat?.id === chat.id ? 'bg-blue-50 border-blue-200' : ''
              }`}
              onClick={() => selectChat(chat)}
            >
              <div className="flex items-center gap-3">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={chat.user?.avatar_url} />
                  <AvatarFallback>
                    {chat.user?.full_name?.charAt(0) || chat.user?.username?.charAt(0) || 'U'}
                  </AvatarFallback>
                </Avatar>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium truncate">
                      {chat.user?.full_name || chat.user?.username || 'Anonymous'}
                    </p>
                    <Badge variant={chat.priority === 'high' ? 'destructive' : 'secondary'} className="text-xs">
                      {chat.priority}
                    </Badge>
                  </div>
                  
                  <p className="text-xs text-gray-600 truncate mt-1">
                    {chat.subject}
                  </p>
                  
                  <div className="flex items-center gap-2 mt-2">
                    <Clock className="w-3 h-3 text-gray-400" />
                    <span className="text-xs text-gray-500">
                      {new Date(chat.created_at).toLocaleTimeString()}
                    </span>
                    {chat.category === 'live_chat_transfer' && (
                      <Badge variant="outline" className="text-xs">
                        <Phone className="w-2 h-2 mr-1" />
                        Live
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {activeChats.length === 0 && (
            <div className="p-8 text-center text-gray-500">
              <MessageCircle className="w-12 h-12 mx-auto mb-4 text-gray-300" />
              <p className="text-sm">No active chats</p>
              <p className="text-xs text-gray-400 mt-1">
                New chats will appear here when customers request help
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <div className="p-4 bg-white border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarImage src={selectedChat.user?.avatar_url} />
                    <AvatarFallback>
                      {selectedChat.user?.full_name?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h2 className="font-medium">
                      {selectedChat.user?.full_name || selectedChat.user?.username || 'Anonymous'}
                    </h2>
                    <p className="text-sm text-gray-600">{selectedChat.subject}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => endChat(selectedChat.id)}
                  >
                    <PhoneOff className="w-4 h-4 mr-1" />
                    End Chat
                  </Button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === 'agent' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex items-start gap-2 max-w-[80%] ${
                    message.role === 'agent' ? 'flex-row-reverse' : ''
                  }`}>
                    <Avatar className="w-8 h-8">
                      {message.role === 'agent' ? (
                        <>
                          <AvatarImage src={user.avatar_url} />
                          <AvatarFallback>{user.full_name?.charAt(0) || 'A'}</AvatarFallback>
                        </>
                      ) : (
                        <>
                          <AvatarImage src={selectedChat.user?.avatar_url} />
                          <AvatarFallback>
                            {selectedChat.user?.full_name?.charAt(0) || 'U'}
                          </AvatarFallback>
                        </>
                      )}
                    </Avatar>
                    
                    <div className={`p-3 rounded-lg ${
                      message.role === 'agent' 
                        ? 'bg-blue-600 text-white' 
                        : message.role === 'assistant'
                        ? 'bg-gray-100 text-gray-800'
                        : 'bg-gray-200 text-gray-800'
                    }`}>
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      <span className="text-xs opacity-75 mt-1 block">
                        {message.timestamp?.toLocaleTimeString() || new Date().toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-4 bg-white border-t">
              <div className="flex gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  className="flex-1"
                />
                <Button onClick={sendMessage} disabled={!newMessage.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-600 mb-2">
                Select a chat to start helping
              </h3>
              <p className="text-sm text-gray-500">
                Choose a conversation from the sidebar to begin providing support
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
