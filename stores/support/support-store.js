import { create } from 'zustand'

const useSupportStore = create((set, get) => ({
  // State
  isOpen: false,
  messages: [],
  loading: false,
  userType: 'customer',
  needsHuman: false,
  ticketId: null,
  currentInteractionId: null,
  isLiveChatActive: false,
  realtimeChannel: null,
  suggestions: {},
  currentSessionId: null,
  
  // Actions
  setOpen: (isOpen) => set({ isOpen }),
  setUserType: (userType) => set({ userType }),
  setLoading: (loading) => set({ loading }),
  setNeedsHuman: (needsHuman) => set({ needsHuman }),
  
  addMessage: (message) => set(state => ({
    messages: [...state.messages, { ...message, timestamp: new Date() }]
  })),
  
  clearMessages: () => set({ messages: [] }),
  
  sendMessage: async (content, userId, context = {}) => {
    const state = get()

    // Add user message
    state.addMessage({ role: 'user', content })
    state.setLoading(true)

    console.log('Sending message to AI support:', { content, userId, userType: state.userType })

    try {
      const response = await fetch('/api/ai/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: content,
          userType: state.userType,
          userId,
          context
        })
      })

      console.log('Response status:', response.status)

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      console.log('AI Support response:', data)

      if (data.success) {
        // Store interaction ID for potential escalation
        if (data.interactionId) {
          state.setCurrentInteractionId(data.interactionId)
        }

        // Add AI response message with suggestions
        state.addMessage({
          role: 'assistant',
          content: data.response,
          category: data.category,
          needsHuman: data.needsHuman,
          suggestions: data.suggestions || null,
          isErrorFallback: data.isErrorFallback || false
        })

        // Store suggestions for easy access
        if (data.suggestions) {
          set(prevState => ({
            suggestions: { ...prevState.suggestions, latest: data.suggestions }
          }))
        }

        // Set needs human flag
        if (data.needsHuman) {
          state.setNeedsHuman(true)
        }

        // Show additional help options for error fallbacks
        if (data.isErrorFallback) {
          state.addMessage({
            role: 'system',
            content: 'I encountered an issue, but I found some helpful resources above. Would you like to speak with a human agent instead?',
            showEscalationOptions: true
          })
          state.setNeedsHuman(true)
        }
      } else {
        // Handle API errors - but still might have suggestions from fallback
        state.addMessage({
          role: 'assistant',
          content: data.response || 'I apologize, but I encountered an error. Please try again or contact human support.',
          error: true,
          needsHuman: true,
          suggestions: data.suggestions || null,
          isErrorFallback: data.isErrorFallback || false
        })
        state.setNeedsHuman(true)
      }
    } catch (error) {
      console.error('Support message error:', error)

      // Network error fallback
      state.addMessage({
        role: 'assistant',
        content: 'I apologize, but I encountered a connection error. However, I can still help you with basic questions. Please check your internet connection or try refreshing the page.',
        error: true,
        needsHuman: true,
        suggestions: {
          fallbackAdvice: [
            'Check your internet connection',
            'Try refreshing the page',
            'Contact human support for immediate assistance',
            'Try typing your question again'
          ]
        }
      })
      state.setNeedsHuman(true)
    } finally {
      state.setLoading(false)
    }
  },
  
  escalateToHuman: async (userId, context = {}) => {
    const state = get()

    try {
      state.setLoading(true)

      // Get the last interaction for context
      const lastMessage = state.messages[state.messages.length - 1]
      const userQuery = state.messages.find(m => m.role === 'user')?.content || 'Support needed'

      // Create support ticket
      const response = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interactionId: state.currentInteractionId,
          subject: `${state.userType} Support Request`,
          description: userQuery,
          category: lastMessage?.category?.category || 'general',
          priority: lastMessage?.category?.priority || 'medium',
          userType: state.userType,
          userId,
          context
        })
      })

      const data = await response.json()

      if (data.success) {
        state.setTicketId(data.ticket.id)
        state.addMessage({
          role: 'system',
          content: `Your conversation has been escalated to a human support agent. Ticket #${data.ticket.id} has been created. ${data.message}`,
          ticketId: data.ticket.id
        })

        // Subscribe to ticket updates
        state.subscribeToTicketUpdates(data.ticket.id, userId)
      } else {
        throw new Error(data.error)
      }
    } catch (error) {
      console.error('Error escalating to human:', error)
      state.addMessage({
        role: 'system',
        content: 'Sorry, there was an error escalating your request. Please try contacting support directly.',
        error: true
      })
    } finally {
      state.setLoading(false)
    }
  },

  transferToLiveChat: async (userId, context = {}) => {
    const state = get()

    try {
      state.setLoading(true)

      // First create a ticket for the transfer
      const userQuery = state.messages.find(m => m.role === 'user')?.content || 'Live chat requested'

      const ticketResponse = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interactionId: state.currentInteractionId,
          subject: `Live Chat Transfer Request`,
          description: userQuery,
          category: 'live_chat_transfer',
          priority: 'high',
          userType: state.userType,
          userId,
          context: { ...context, transferType: 'live_chat' }
        })
      })

      const ticketData = await ticketResponse.json()

      if (ticketData.success) {
        state.setTicketId(ticketData.ticket.id)

        // Start live chat session
        const chatResponse = await fetch('/api/support/live-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'start_session',
            ticketId: ticketData.ticket.id,
            userId,
            category: 'live_chat_transfer',
            priority: 'high'
          })
        })

        const chatData = await chatResponse.json()

        if (chatData.success) {
          state.addMessage({
            role: 'system',
            content: chatData.assignedAgent
              ? 'Connected to live chat! An agent will be with you shortly.'
              : 'You are in the live chat queue. An agent will join as soon as one becomes available.',
            ticketId: ticketData.ticket.id,
            sessionId: chatData.session.id
          })

          // Setup live chat session
          state.setupLiveChatSession(ticketData.ticket.id, userId, chatData.session.id)
        } else {
          throw new Error(chatData.error)
        }
      } else {
        throw new Error(ticketData.error)
      }
    } catch (error) {
      console.error('Error transferring to live chat:', error)
      state.addMessage({
        role: 'system',
        content: 'Sorry, live chat is currently unavailable. Your request has been logged and someone will contact you soon.',
        error: true
      })
    } finally {
      state.setLoading(false)
    }
  },

  subscribeToTicketUpdates: (ticketId, userId) => {
    const state = get()

    // Subscribe to ticket updates via Supabase realtime
    if (typeof window !== 'undefined' && window.supabase) {
      const channel = window.supabase.channel(`user_${userId}`)

      channel.on('broadcast', { event: 'ticket_updated' }, (payload) => {
        if (payload.ticketId === ticketId) {
          state.addMessage({
            role: 'system',
            content: `Ticket update: Status changed to "${payload.status}". ${payload.resolution || ''}`,
            ticketUpdate: payload
          })
        }
      })

      channel.subscribe()
      set({ realtimeChannel: channel })
    }
  },

  setupLiveChatSession: (ticketId, userId, sessionId = null) => {
    const state = get()

    // Setup realtime subscription for live chat messages
    if (typeof window !== 'undefined' && window.supabase) {
      const channel = window.supabase.channel(`live_chat_${ticketId}`)

      // Listen for agent messages
      channel.on('broadcast', { event: 'agent_message' }, (payload) => {
        state.addMessage({
          role: 'agent',
          content: payload.message,
          agentName: payload.agentName,
          agentAvatar: payload.agentAvatar,
          timestamp: new Date(payload.timestamp)
        })
      })

      // Listen for agent joining
      channel.on('broadcast', { event: 'agent_joined' }, (payload) => {
        state.addMessage({
          role: 'system',
          content: `${payload.agentName} has joined the chat and will assist you.`,
          agentInfo: payload
        })
        set({ isLiveChatActive: true })
      })

      // Listen for chat ending
      channel.on('broadcast', { event: 'chat_ended' }, (payload) => {
        state.addMessage({
          role: 'system',
          content: 'The live chat session has ended. Thank you for contacting support!',
          chatSummary: payload.summary
        })
        set({ isLiveChatActive: false })
      })

      // Listen for chat messages from database
      channel.on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `ticket_id=eq.${ticketId}`
        },
        (payload) => {
          const message = payload.new
          if (message.sender_type === 'agent' && message.sender_id !== userId) {
            state.addMessage({
              role: 'agent',
              content: message.message,
              timestamp: new Date(message.created_at),
              messageId: message.id
            })
          }
        }
      )

      channel.subscribe()
      set({
        realtimeChannel: channel,
        isLiveChatActive: sessionId ? true : false,
        currentSessionId: sessionId
      })
    }
  },

  sendLiveChatMessage: async (content, userId, ticketId) => {
    const state = get()

    try {
      // Add message to local state immediately
      state.addMessage({
        role: 'user',
        content,
        timestamp: new Date(),
        sending: true
      })

      // Send message via realtime channel for instant delivery
      if (state.realtimeChannel) {
        await state.realtimeChannel.send({
          type: 'broadcast',
          event: 'customer_message',
          payload: {
            message: content,
            userId: userId,
            ticketId: ticketId,
            timestamp: new Date().toISOString()
          }
        })
      }

      // Also store in database for persistence
      if (typeof window !== 'undefined' && window.supabase) {
        await window.supabase
          .from('chat_messages')
          .insert({
            ticket_id: ticketId,
            sender_type: 'customer',
            sender_id: userId,
            message: content
          })
      }

    } catch (error) {
      console.error('Error sending live chat message:', error)
      // Update the message to show error state
      set(state => ({
        messages: state.messages.map(msg =>
          msg.sending && msg.content === content
            ? { ...msg, sending: false, error: true }
            : msg
        )
      }))
    }
  },

  endLiveChatSession: async (sessionId, rating = null, feedback = null) => {
    const state = get()

    try {
      const response = await fetch('/api/support/live-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'end_session',
          sessionId: sessionId,
          rating: rating,
          feedback: feedback
        })
      })

      const data = await response.json()

      if (data.success) {
        state.addMessage({
          role: 'system',
          content: 'You have ended the chat session. Thank you for your feedback!'
        })
        set({
          isLiveChatActive: false,
          currentSessionId: null
        })
      }

    } catch (error) {
      console.error('Error ending chat session:', error)
    }
  },

  setTicketId: (ticketId) => set({ ticketId }),
  setCurrentInteractionId: (interactionId) => set({ currentInteractionId: interactionId }),
  
  initializeChat: (userType) => {
    console.log('Initializing chat for user type:', userType)

    const welcomeMessages = {
      customer: "Hi! I'm your AI customer support assistant. I can help with orders, payments, returns, and account issues. What can I help you with today?",
      vendor: "Hi! I'm your AI business assistant. I can help with inventory, orders, marketing, and growing your business. What can I help you with today?",
      admin: "Hello! I'm your AI admin assistant. I can help with platform management, analytics, and operational questions. How can I assist you?"
    }

    const welcomeSuggestions = {
      customer: {
        fallbackAdvice: [
          "Ask about order status and tracking",
          "Get help with payments and refunds",
          "Learn about returns and exchanges",
          "Find information about account settings"
        ]
      },
      vendor: {
        fallbackAdvice: [
          "Get tips for increasing sales",
          "Learn about inventory management",
          "Ask about marketing strategies",
          "Get help with order fulfillment"
        ]
      },
      admin: {
        fallbackAdvice: [
          "Review platform analytics",
          "Manage user accounts and issues",
          "Get help with system operations",
          "Access reporting and metrics"
        ]
      }
    }

    set({
      userType,
      messages: [{
        role: 'assistant',
        content: welcomeMessages[userType] || welcomeMessages.customer,
        timestamp: new Date(),
        suggestions: welcomeSuggestions[userType] || welcomeSuggestions.customer
      }],
      needsHuman: false
    })

    console.log('Chat initialized successfully')
  },

}))

export default useSupportStore
