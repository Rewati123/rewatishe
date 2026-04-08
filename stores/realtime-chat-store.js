import { create } from "zustand"
import { subscribeWithSelector } from "zustand/middleware"
import { supabase } from "@/lib/supabase"

/**
 * Realtime Chat Store
 * Manages chat state with Zustand and real-time updates via Supabase
 */
export const useChatStore = create(
  subscribeWithSelector((set, get) => ({
    // State
    conversations: [],
    currentConversation: null,
    messages: [],
    participants: [],
    unreadCount: 0,
    loading: false,
    error: null,
    isRealTimeConnected: false,
    lastSync: null,
    userId: null,
    isTyping: false,
    typingUsers: [],
    
    // Message composition
    messageText: "",
    attachments: [],
    replyToMessage: null,
    
    // Real-time subscriptions
    conversationsSubscription: null,
    messagesSubscription: null,
    typingSubscription: null,

    // Actions
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),
    setMessageText: (text) => set({ messageText: text }),
    setReplyToMessage: (message) => set({ replyToMessage: message }),
    setAttachments: (attachments) => set({ attachments }),

    /**
     * Initialize chat for user with realtime
     */
    initializeChat: async (userId) => {
      if (!userId) {
        return
      }

      const state = get()
      if (state.loading) return

      set({ loading: true, error: null, userId })

      try {
        // Fetch user conversations
        await get().fetchConversations(userId)
        
        // Subscribe to real-time updates
        get().subscribeToRealTime(userId)
        
        set({ lastSync: new Date() })
      } catch (error) {
        set({ error: error.message })
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Fetch user conversations
     */
    fetchConversations: async (userId) => {
      try {
        const { data: conversations, error } = await supabase
          .from('conversations')
          .select(`
            id,
            title,
            conversation_type,
            created_at,
            updated_at,
            last_message_id,
            conversation_participants!inner (
              user_id,
              joined_at,
              profiles (
                id,
                username,
                full_name,
                avatar_url
              )
            ),
            messages (
              id,
              content,
              message_type,
              created_at,
              sender:profiles!messages_sender_id_fkey (
                id,
                username,
                full_name,
                avatar_url
              )
            )
          `)
          .eq('conversation_participants.user_id', userId)
          .order('updated_at', { ascending: false })

        if (error) throw error

        // Process conversations to get latest message
        const processedConversations = (conversations || []).map((conv) => {
          // Get latest message
          const latestMessage = conv.messages?.[0] || null

          return {
            ...conv,
            name: conv.title, // Map title to name for component consistency
            type: conv.conversation_type, // Map conversation_type to type
            latestMessage
          }
        })

        set({
          conversations: processedConversations,
          unreadCount: 0 // Simplified - no unread tracking for now
        })


        return processedConversations

      } catch (error) {
        throw error
      }
    },

    /**
     * Start new conversation
     */
    createConversation: async (participantIds, title = null, type = 'direct') => {
      const state = get()
      if (!state.userId) {
        throw new Error('User not authenticated')
      }

      set({ loading: true, error: null })

      try {
        // Create conversation
        const { data: conversation, error: convError } = await supabase
          .from('conversations')
          .insert([
            {
              title: title || (type === 'direct' ? null : 'New Group'),
              type,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              last_message_at: new Date().toISOString()
            }
          ])
          .select()
          .single()

        if (convError) throw convError

        // Add participants including current user
        const allParticipantIds = [state.userId, ...(participantIds || []).filter(id => id !== state.userId)]
        const participants = (allParticipantIds || []).map(userId => ({
          conversation_id: conversation.id,
          user_id: userId,
          role: userId === state.userId ? 'admin' : 'member',
          joined_at: new Date().toISOString()
        }))

        const { error: participantsError } = await supabase
          .from('conversation_participants')
          .insert(participants)

        if (participantsError) throw participantsError

        
        // Fetch the complete conversation data
        await get().fetchConversations(state.userId)
        
        return { success: true, data: conversation }

      } catch (error) {
        set({ error: error.message })
        return { success: false, error: error.message }
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Open conversation and load messages
     */
    openConversation: async (conversationId) => {
      const state = get()
      if (!state.userId) {
        throw new Error('User not authenticated')
      }

      set({ loading: true, error: null })

      try {
        // Fetch conversation details
        const { data: conversation, error: convError } = await supabase
          .from('conversations')
          .select(`
            id,
            title,
            type,
            created_at,
            updated_at,
            last_message_at,
            conversation_participants (
              user_id,
              joined_at,
              role,
              profiles (
                id,
                username,
                full_name,
                avatar_url
              )
            )
          `)
          .eq('id', conversationId)
          .single()

        if (convError) throw convError

        // Fetch messages for this conversation
        const { data: messages, error: messagesError } = await supabase
          .from('messages')
          .select(`
            id,
            conversation_id,
            sender_id,
            content,
            message_type,
            reply_to_id,
            attachments,
            created_at,
            updated_at,
            read_at,
            sender:profiles!messages_sender_id_fkey (
              id,
              username,
              full_name,
              avatar_url
            ),
            reply_to:messages!messages_reply_to_id_fkey (
              id,
              content,
              sender_id,
              sender:profiles!messages_sender_id_fkey (
                username,
                full_name
              )
            )
          `)
          .eq('conversation_id', conversationId)
          .order('created_at', { ascending: true })

        if (messagesError) throw messagesError

        // Mark messages as read
        await supabase
          .from('messages')
          .update({ read_at: new Date().toISOString() })
          .eq('conversation_id', conversationId)
          .neq('sender_id', state.userId)
          .is('read_at', null)

        set({
          currentConversation: conversation,
          messages: messages || [],
          participants: conversation.conversation_participants || []
        })

        // Subscribe to messages for this conversation
        get().subscribeToMessages(conversationId)

        return { success: true }

      } catch (error) {
        set({ error: error.message })
        return { success: false, error: error.message }
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Send message
     */
    sendMessage: async (content, messageType = 'text', attachments = null) => {
      const state = get()
      if (!state.userId || !state.currentConversation) {
        throw new Error('No active conversation')
      }

      if (!content.trim() && !attachments) {
        return { success: false, error: 'Message cannot be empty' }
      }

      set({ loading: true, error: null })

      try {
        const messageData = {
          conversation_id: state.currentConversation.id,
          sender_id: state.userId,
          content: content.trim(),
          message_type: messageType,
          reply_to_id: state.replyToMessage?.id || null,
          attachments: attachments || state.attachments,
          created_at: new Date().toISOString()
        }

        const { data: newMessage, error } = await supabase
          .from('messages')
          .insert([messageData])
          .select(`
            id,
            conversation_id,
            sender_id,
            content,
            message_type,
            reply_to_id,
            attachments,
            created_at,
            updated_at,
            read_at,
            sender:profiles!messages_sender_id_fkey (
              id,
              username,
              full_name,
              avatar_url
            ),
            reply_to:messages!messages_reply_to_id_fkey (
              id,
              content,
              sender_id,
              sender:profiles!messages_sender_id_fkey (
                username,
                full_name
              )
            )
          `)
          .single()

        if (error) throw error

        // Update conversation last message time
        await supabase
          .from('conversations')
          .update({ 
            last_message_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .eq('id', state.currentConversation.id)

        // Clear composition state
        set({
          messageText: "",
          attachments: [],
          replyToMessage: null
        })

        return { success: true, data: newMessage }

      } catch (error) {
        set({ error: error.message })
        return { success: false, error: error.message }
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Send typing indicator
     */
    sendTypingIndicator: async (isTyping) => {
      const state = get()
      if (!state.userId || !state.currentConversation) return

      try {
        const channel = supabase.channel(`typing_${state.currentConversation.id}`)
        
        if (isTyping) {
          await channel.send({
            type: 'broadcast',
            event: 'typing',
            payload: {
              user_id: state.userId,
              conversation_id: state.currentConversation.id,
              is_typing: true
            }
          })
        } else {
          await channel.send({
            type: 'broadcast',
            event: 'typing',
            payload: {
              user_id: state.userId,
              conversation_id: state.currentConversation.id,
              is_typing: false
            }
          })
        }

        set({ isTyping })

      } catch (error) {
      }
    },

    /**
     * Edit message
     */
    editMessage: async (messageId, newContent) => {
      const state = get()
      if (!state.userId) {
        throw new Error('User not authenticated')
      }

      set({ loading: true, error: null })

      try {
        const { data: updatedMessage, error } = await supabase
          .from('messages')
          .update({
            content: newContent.trim(),
            updated_at: new Date().toISOString()
          })
          .eq('id', messageId)
          .eq('sender_id', state.userId) // Only allow editing own messages
          .select(`
            id,
            conversation_id,
            sender_id,
            content,
            message_type,
            reply_to_id,
            attachments,
            created_at,
            updated_at,
            read_at,
            sender:profiles!messages_sender_id_fkey (
              id,
              username,
              full_name,
              avatar_url
            )
          `)
          .single()

        if (error) throw error

        return { success: true, data: updatedMessage }

      } catch (error) {
        set({ error: error.message })
        return { success: false, error: error.message }
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Delete message
     */
    deleteMessage: async (messageId) => {
      const state = get()
      if (!state.userId) {
        throw new Error('User not authenticated')
      }

      set({ loading: true, error: null })

      try {
        const { error } = await supabase
          .from('messages')
          .delete()
          .eq('id', messageId)
          .eq('sender_id', state.userId) // Only allow deleting own messages

        if (error) throw error

        return { success: true }

      } catch (error) {
        set({ error: error.message })
        return { success: false, error: error.message }
      } finally {
        set({ loading: false })
      }
    },

    /**
     * Subscribe to real-time conversations
     */
    subscribeToRealTime: (userId) => {
      if (!userId) return

      try {
        // Unsubscribe from existing subscriptions
        get().unsubscribeFromRealTime()

        // Subscribe to conversation changes
        const conversationsSubscription = supabase
          .channel(`conversations_realtime_${userId}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'conversations'
            },
            (payload) => {
              get().handleConversationsUpdate(payload)
            }
          )
          .subscribe()

        set({ 
          conversationsSubscription, 
          isRealTimeConnected: true 
        })
        

      } catch (error) {
        set({ error: error.message })
      }
    },

    /**
     * Subscribe to messages for current conversation
     */
    subscribeToMessages: (conversationId) => {
      if (!conversationId) return

      try {
        // Unsubscribe from existing message subscription
        const state = get()
        if (state.messagesSubscription) {
          supabase.removeChannel(state.messagesSubscription)
        }

        // Subscribe to message changes for this conversation
        const messagesSubscription = supabase
          .channel(`messages_realtime_${conversationId}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'messages',
              filter: `conversation_id=eq.${conversationId}`
            },
            (payload) => {
              get().handleMessagesUpdate(payload)
            }
          )
          .on(
            'broadcast',
            { event: 'typing' },
            (payload) => {
              get().handleTypingUpdate(payload)
            }
          )
          .subscribe()

        set({ messagesSubscription })

      } catch (error) {
      }
    },

    /**
     * Handle conversations realtime updates
     */
    handleConversationsUpdate: async (payload) => {
      const { eventType, new: newRecord, old: oldRecord } = payload
      const state = get()

      try {
        switch (eventType) {
          case 'INSERT':
            // New conversation - refresh conversations list
            if (state.userId) {
              await get().fetchConversations(state.userId)
            }
            break

          case 'UPDATE':
            // Updated conversation
            if (newRecord) {
              const updatedConversations = state.conversations.map(conv =>
                conv.id === newRecord.id ? { ...conv, ...newRecord } : conv
              )
              set({ conversations: updatedConversations })
            }
            break

          case 'DELETE':
            // Deleted conversation
            if (oldRecord) {
              const updatedConversations = state.conversations.filter(
                conv => conv.id !== oldRecord.id
              )
              set({ conversations: updatedConversations })
              
              // If current conversation was deleted, clear it
              if (state.currentConversation?.id === oldRecord.id) {
                set({ currentConversation: null, messages: [], participants: [] })
              }
            }
            break
        }
      } catch (error) {
      }
    },

    /**
     * Handle messages realtime updates
     */
    handleMessagesUpdate: async (payload) => {
      const { eventType, new: newRecord, old: oldRecord } = payload
      const state = get()

      try {
        switch (eventType) {
          case 'INSERT':
            if (newRecord && newRecord.conversation_id === state.currentConversation?.id) {
              // Fetch complete message data
              const { data: completeMessage, error } = await supabase
                .from('messages')
                .select(`
                  id,
                  conversation_id,
                  sender_id,
                  content,
                  message_type,
                  reply_to_id,
                  attachments,
                  created_at,
                  updated_at,
                  read_at,
                  sender:profiles!messages_sender_id_fkey (
                    id,
                    username,
                    full_name,
                    avatar_url
                  ),
                  reply_to:messages!messages_reply_to_id_fkey (
                    id,
                    content,
                    sender_id,
                    sender:profiles!messages_sender_id_fkey (
                      username,
                      full_name
                    )
                  )
                `)
                .eq('id', newRecord.id)
                .single()

              if (!error && completeMessage) {
                const updatedMessages = [...state.messages, completeMessage]
                set({ messages: updatedMessages, lastSync: new Date() })

                // Mark as read if not from current user
                if (completeMessage.sender_id !== state.userId) {
                  setTimeout(() => {
                    supabase
                      .from('messages')
                      .update({ read_at: new Date().toISOString() })
                      .eq('id', completeMessage.id)
                  }, 1000)
                }
              }
            }
            break

          case 'UPDATE':
            if (newRecord && newRecord.conversation_id === state.currentConversation?.id) {
              const updatedMessages = state.messages.map(msg =>
                msg.id === newRecord.id ? { ...msg, ...newRecord } : msg
              )
              set({ messages: updatedMessages, lastSync: new Date() })
            }
            break

          case 'DELETE':
            if (oldRecord && oldRecord.conversation_id === state.currentConversation?.id) {
              const updatedMessages = state.messages.filter(msg => msg.id !== oldRecord.id)
              set({ messages: updatedMessages, lastSync: new Date() })
            }
            break
        }
      } catch (error) {
      }
    },

    /**
     * Handle typing indicator updates
     */
    handleTypingUpdate: (payload) => {
      const { user_id, is_typing } = payload.payload
      const state = get()

      if (user_id === state.userId) return // Ignore own typing

      let updatedTypingUsers = [...state.typingUsers]
      
      if (is_typing) {
        if (!updatedTypingUsers.includes(user_id)) {
          updatedTypingUsers.push(user_id)
        }
      } else {
        updatedTypingUsers = updatedTypingUsers.filter(id => id !== user_id)
      }

      set({ typingUsers: updatedTypingUsers })

      // Clear typing indicator after 3 seconds
      if (is_typing) {
        setTimeout(() => {
          const currentTypingUsers = get().typingUsers
          const filteredUsers = currentTypingUsers.filter(id => id !== user_id)
          set({ typingUsers: filteredUsers })
        }, 3000)
      }
    },

    /**
     * Unsubscribe from real-time updates
     */
    unsubscribeFromRealTime: () => {
      const state = get()
      
      if (state.conversationsSubscription) {
        supabase.removeChannel(state.conversationsSubscription)
      }
      
      if (state.messagesSubscription) {
        supabase.removeChannel(state.messagesSubscription)
      }

      set({ 
        conversationsSubscription: null,
        messagesSubscription: null,
        isRealTimeConnected: false 
      })
      
    },

    /**
     * Get conversation by ID
     */
    getConversationById: (conversationId) => {
      const state = get()
      return state.conversations.find(conv => conv.id === conversationId)
    },

    /**
     * Get unread messages count for conversation
     */
    getUnreadCount: (conversationId = null) => {
      const state = get()
      if (conversationId) {
        const conversation = state.conversations.find(conv => conv.id === conversationId)
        return conversation?.unreadCount || 0
      }
      return state.unreadCount
    },

    /**
     * Search conversations and messages
     */
    searchChats: (query) => {
      const state = get()
      if (!query.trim()) return state.conversations

      const searchTerm = query.toLowerCase()
      return state.conversations.filter(conv =>
        conv.title?.toLowerCase().includes(searchTerm) ||
        conv.latestMessage?.content?.toLowerCase().includes(searchTerm) ||
        conv.conversation_participants?.some(p => 
          p.profiles?.username?.toLowerCase().includes(searchTerm) ||
          p.profiles?.full_name?.toLowerCase().includes(searchTerm)
        )
      )
    },

    /**
     * Refresh chat data
     */
    refreshChat: async () => {
      const state = get()
      if (!state.userId) return
      
      await get().fetchConversations(state.userId)
    },

    /**
     * Reset chat store
     */
    resetChat: () => {
      get().unsubscribeFromRealTime()
      set({
        conversations: [],
        currentConversation: null,
        messages: [],
        participants: [],
        unreadCount: 0,
        loading: false,
        error: null,
        isRealTimeConnected: false,
        lastSync: null,
        userId: null,
        isTyping: false,
        typingUsers: [],
        messageText: "",
        attachments: [],
        replyToMessage: null,
        conversationsSubscription: null,
        messagesSubscription: null
      })
    }
  }))
)

export default useChatStore
