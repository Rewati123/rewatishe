"use client";

import { create } from 'zustand';
import { supabase } from '@/lib/supabase';

const useAIChatStore = create((set, get) => ({
  // State
  sessions: [],
  currentSession: null,
  messages: [],
  isLoading: false,
  isTyping: false,
  error: null,

  // Actions
  setCurrentSession: (session) => set({ currentSession: session }),
  
  setError: (error) => set({ error }),
  
  clearError: () => set({ error: null }),

  // Fetch AI sessions
  fetchSessions: async (userId) => {
    if (!userId) return;
    
    try {
      set({ isLoading: true, error: null });
      
      const { data, error } = await supabase
        .rpc('get_ai_sessions_with_stats', { user_uuid: userId });

      if (error) throw error;
      
      set({ 
        sessions: data || [], 
        isLoading: false 
      });
    } catch (error) {
      console.error('Error fetching AI sessions:', error);
      set({ 
        sessions: [], 
        isLoading: false, 
        error: error.message 
      });
    }
  },

  // Fetch messages for a session
  fetchMessages: async (sessionId) => {
    if (!sessionId) return;
    
    try {
      set({ isLoading: true, error: null });
      
      const { data, error } = await supabase
        .from('ai_messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      
      set({ 
        messages: data || [], 
        isLoading: false 
      });
    } catch (error) {
      console.error('Error fetching AI messages:', error);
      set({ 
        messages: [], 
        isLoading: false, 
        error: error.message 
      });
    }
  },

  // Send message to AI
  sendMessage: async (message, sessionId = null, model = 'gpt-3.5-turbo') => {
    if (!message?.trim()) return;

    const { user } = await supabase.auth.getUser();
    if (!user.data?.user) {
      set({ error: 'User not authenticated' });
      return;
    }

    try {
      set({ isTyping: true, error: null });

      // Call Edge Function
      const { data: authData } = await supabase.auth.getSession();
      
      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ai-chat`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authData.session?.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId,
          message,
          model
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send message');
      }

      const result = await response.json();
      
      // If this was a new session, update current session
      if (!sessionId) {
        set({ currentSession: { id: result.sessionId } });
        // Refresh sessions list
        get().fetchSessions(user.data.user.id);
      }

      // Add messages to current conversation
      if (get().currentSession?.id === result.sessionId) {
        // Refresh messages for this session
        await get().fetchMessages(result.sessionId);
      }

      set({ isTyping: false });
      return result;

    } catch (error) {
      console.error('Error sending AI message:', error);
      set({ 
        isTyping: false, 
        error: error.message 
      });
      return null;
    }
  },

  // Create new session
  createSession: async (title = 'New Chat', model = 'gpt-3.5-turbo', systemPrompt = null) => {
    const { user } = await supabase.auth.getUser();
    if (!user.data?.user) {
      set({ error: 'User not authenticated' });
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('ai_sessions')
        .insert({
          user_id: user.data.user.id,
          title,
          model,
          system_prompt: systemPrompt || 'You are a helpful AI assistant designed to help women entrepreneurs and business owners. Provide supportive, practical advice while being encouraging and empowering.'
        })
        .select()
        .single();

      if (error) throw error;

      // Add to sessions list
      set(state => ({
        sessions: [data, ...state.sessions],
        currentSession: data
      }));

      return data;
    } catch (error) {
      console.error('Error creating AI session:', error);
      set({ error: error.message });
      return null;
    }
  },

  // Update session title
  updateSessionTitle: async (sessionId, title) => {
    try {
      const { error } = await supabase
        .from('ai_sessions')
        .update({ title })
        .eq('id', sessionId);

      if (error) throw error;

      // Update in local state
      set(state => ({
        sessions: state.sessions.map(session => 
          session.id === sessionId 
            ? { ...session, title }
            : session
        ),
        currentSession: state.currentSession?.id === sessionId
          ? { ...state.currentSession, title }
          : state.currentSession
      }));

    } catch (error) {
      console.error('Error updating session title:', error);
      set({ error: error.message });
    }
  },

  // Delete session
  deleteSession: async (sessionId) => {
    try {
      const { error } = await supabase
        .from('ai_sessions')
        .update({ is_active: false })
        .eq('id', sessionId);

      if (error) throw error;

      // Remove from local state
      set(state => ({
        sessions: state.sessions.filter(session => session.id !== sessionId),
        currentSession: state.currentSession?.id === sessionId 
          ? null 
          : state.currentSession,
        messages: state.currentSession?.id === sessionId 
          ? [] 
          : state.messages
      }));

    } catch (error) {
      console.error('Error deleting session:', error);
      set({ error: error.message });
    }
  },

  // Setup real-time subscriptions for AI chat
  setupRealtimeSubscriptions: (userId) => {
    // Subscribe to new AI messages
    const messageSubscription = supabase
      .channel('ai_messages')
      .on('postgres_changes', 
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'ai_messages',
          filter: `session_id=eq.${get().currentSession?.id}`
        },
        (payload) => {
          const newMessage = payload.new;
          const currentSession = get().currentSession;
          
          if (currentSession && newMessage.session_id === currentSession.id) {
            set(state => ({
              messages: [...state.messages, newMessage],
              isTyping: false
            }));
          }
        }
      )
      .subscribe();

    return () => {
      messageSubscription.unsubscribe();
    };
  },

  // Clear current session and messages
  clearCurrentSession: () => {
    set({
      currentSession: null,
      messages: [],
      error: null
    });
  },

  // Get session stats
  getSessionStats: () => {
    const { sessions } = get();
    const totalSessions = sessions.length;
    const totalTokens = sessions.reduce((sum, session) => sum + (session.total_tokens || 0), 0);
    const totalCost = sessions.reduce((sum, session) => sum + (parseFloat(session.total_cost) || 0), 0);
    
    return {
      totalSessions,
      totalTokens,
      totalCost: totalCost.toFixed(4)
    };
  }
}));

export default useAIChatStore;
