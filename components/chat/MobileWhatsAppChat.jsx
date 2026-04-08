"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import useChatStore from '@/stores/chat-store';
import useAuthStore from '@/stores/authStore';
import { usePresence } from '@/hooks/usePresence';
import { useChatUnreadCounts } from '@/hooks/useChatUnreadCounts';
import { supabase } from '@/lib/supabase';
import RoomClient from '@/lib/mediasoup/RoomClient';

// Import new modular components
import ChatSidebar from './ChatSidebar';
import ChatHeader from './ChatHeader';
import MessageArea from './MessageArea';
import MessageInput from './MessageInput';
import StartNewChatModal from './StartNewChatModal';
import StatusFeed from './StatusFeed';
import AIReplySuggestions from './ai-reply-suggestions';
import AddMemberToCallModal from './AddMemberToCallModal';
import { UserPlus } from 'lucide-react';

// Call components removed; web calls are being migrated to mediasoup separately

// Import shadcn AlertDialog
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

// Import WhatsApp styles
import './whatsapp-chat.css';

export default function MobileWhatsAppChat() {
  const { user, profile } = useAuthStore();
  const searchParams = useSearchParams();
  
  const {
    conversations,
    currentConversation,
    messages,
    messageText,
    isLoading,
    typingUsers,
    setMessageText,
    setCurrentConversation,
    setCurrentUserId,
    fetchConversations,
    fetchMessages,
    sendMessage,
    setupRealtimeSubscriptions,
    markAsRead,
    uploadFile,
    setTyping,
    clearAllTyping,
    clearMessages,
    subscribeToConversationMessages,
    unsubscribeFromConversationMessages,
    fetchMessageReactions,
    formatLastSeen,
    createOrGetConversation,
    deleteConversation,
  } = useChatStore();

  // Initialize presence tracking
  usePresence();

  // Initialize unread count tracking
  const {
    totalUnread,
    markConversationAsRead,
    getConversationUnreadCount: getUnreadFromHook,
    hasUnreadMessages
  } = useChatUnreadCounts();

  const [mounted, setMounted] = useState(false);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('chats');
  const [showChatView, setShowChatView] = useState(false);
  const [showReplySuggestions, setShowReplySuggestions] = useState(false);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showConnectionErrorDialog, setShowConnectionErrorDialog] = useState(false);
  const [connectionErrorType, setConnectionErrorType] = useState('timeout'); // 'timeout' or 'suspended'
  const [currentCall, setCurrentCall] = useState(null);
  const [callStatus, setCallStatus] = useState('idle');
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callParticipants, setCallParticipants] = useState([]);
  const [isCallMinimized, setIsCallMinimized] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const isVideoCall = currentCall?.callType === 'video';
  const remoteVideoEntries = useMemo(
    () =>
      Array.from(remoteStreams.entries()).filter(
        ([, streams]) => streams && streams.video
      ),
    [remoteStreams]
  );
  const globalCallChannelRef = useRef(null);
  const callChannelRef = useRef(null);
  const roomClientRef = useRef(null);

  const typingTimeoutRef = useRef(null);
  const lastMessageCountRef = useRef(0);
  const subscriptionCleanupRef = useRef(null);
  const isInitializedRef = useRef(false);
  const userIdRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const lastVisibilityChangeRef = useRef(Date.now());
  const connectionSuspendedRef = useRef(false);
  const lastReconnectAttemptRef = useRef(0);
  const inputDebounceRef = useRef(null);
  const healthCheckIntervalRef = useRef(null);
  const isReconnectingRef = useRef(false);

  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`global-calls-${user.id}`, {
        config: { broadcast: { self: false } },
      })
      .on('broadcast', { event: 'incoming-call' }, (payload) => {
        const data = payload.payload;
        if (!data) return;
        if (callStatus !== 'idle') return;
        setCurrentCall({
          conversationId: data.conversationId,
          participantId: data.senderId,
          participantName: data.callerName,
          participantAvatar: data.callerAvatar,
          callType: data.callType,
        });
        setIsCallMinimized(false);
        setCallStatus('incoming');
      })
      .subscribe();

    globalCallChannelRef.current = channel;

    return () => {
      if (globalCallChannelRef.current) {
        supabase.removeChannel(globalCallChannelRef.current);
        globalCallChannelRef.current = null;
      }
    };
  }, [user?.id, callStatus]);

  useEffect(() => {
    if (!user?.id || !currentCall?.conversationId) return;

    const channel = supabase
      .channel(`call-${currentCall.conversationId}`, {
        config: { broadcast: { self: false } },
      })
      .on('broadcast', { event: 'call-control' }, (payload) => {
        const data = payload.payload;
        if (!data || data.senderId === user.id) return;

        if (data.signal === 'call-answer') {
          setCallStatus('connected');
          setIsCallMinimized(false);
        } else if (
          data.signal === 'call-end' ||
          data.signal === 'call-reject' ||
          data.signal === 'call-busy'
        ) {
          // RoomClient logic removed
          setCurrentCall(null);
          setCallStatus('idle');
          setLocalStream(null);
          setRemoteStreams(new Map());
          setCallParticipants([]);
          setIsMicMuted(false);
          setIsVideoOff(false);
        }
      })
      .subscribe();

    callChannelRef.current = channel;

    return () => {
      if (callChannelRef.current) {
        supabase.removeChannel(callChannelRef.current);
        callChannelRef.current = null;
      }
    };
  }, [user?.id, currentCall?.conversationId]);

  // Helper function to check connection health
  const checkConnectionHealth = useCallback(async () => {
    if (!user || !mounted) return true;
    
    try {
      const { supabase } = await import('@/lib/supabase');
      
      // Quick session check first (faster than DB query)
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        console.warn('⚠️ No active session found');
        return false;
      }
      
      // Try a lightweight DB query with shorter timeout
      const healthCheck = await Promise.race([
        supabase.from('profiles').select('id').limit(1),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Health check timeout')), 3000)
        )
      ]);
      
      return true;
    } catch (error) {
      // Don't log error on timeout during normal operations
      if (error?.message !== 'Health check timeout') {
        console.warn('⚠️ Health check failed:', error?.message);
      }
      return false;
    }
  }, [user, mounted]);

  // Improved reconnect function with better error handling
  const forceReconnect = useCallback(async () => {
    if (!user || !currentConversation || isReconnectingRef.current) {
      return;
    }
    
    isReconnectingRef.current = true;
    
    try {
      console.log('🔄 Starting reconnection process...');
      
      // Clear any pending timeouts
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }

      const { supabase } = await import('@/lib/supabase');
      
      // Refresh auth session with timeout (non-blocking)
      try {
        await Promise.race([
          supabase.auth.refreshSession(),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Auth refresh timeout')), 3000)
          )
        ]);
        console.log('✅ Auth session refreshed');
      } catch (authError) {
        // Don't log warning for timeout - it's expected in some cases
        if (authError?.message !== 'Auth refresh timeout') {
          console.warn('⚠️ Auth refresh failed:', authError?.message);
        }
      }
      
      // Remove all existing channels
      const channels = supabase.getChannels();
      if (channels.length > 0) {
        console.log(`🧹 Removing ${channels.length} existing channels`);
        await Promise.all(
          channels.map(channel => 
            supabase.removeChannel(channel).catch(e => console.warn('Channel removal error:', e))
          )
        );
      }
      
      // Wait for cleanup
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Clear existing messages and typing indicators
      clearMessages();
      clearAllTyping();

      // Re-subscribe to conversation messages
      console.log('📡 Re-subscribing to conversation messages');
      subscribeToConversationMessages(currentConversation.id);

      // Wait longer for WebSocket to stabilize
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Retry fetching messages with fixed delay
      let lastError = null;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          if (attempt > 1) {
            const delay = 3000; // Fixed 3 second delay
            console.log(`⏳ Retry attempt ${attempt}, waiting ${delay}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
          
          console.log(`📥 Fetching messages (attempt ${attempt}/2)...`);
          const result = await fetchMessages(currentConversation.id);
          
          if (result?.error) {
            lastError = result.error;
            if (attempt === 2) throw new Error(result.error);
            continue;
          }
          
          console.log('✅ Messages fetched successfully');
          connectionSuspendedRef.current = false;
          
          // Mark as read
          await markAsRead(currentConversation.id, user.id);
          await markConversationAsRead(currentConversation.id);
          
          return true;
        } catch (error) {
          lastError = error;
          console.error(`❌ Fetch attempt ${attempt} failed:`, error?.message);
          if (attempt === 2) break;
        }
      }
      
      // All retries failed
      throw new Error(lastError?.message || 'Failed to fetch messages after retries');
      
    } catch (error) {
      console.error('❌ Reconnection failed:', error);
      connectionSuspendedRef.current = false;
      useChatStore.setState({ isLoading: false, messages: [] });
      
      // Determine error type
      const errorMsg = error?.message?.toLowerCase() || '';
      if (errorMsg.includes('timeout') || errorMsg.includes('health check')) {
        setConnectionErrorType('timeout');
      } else {
        setConnectionErrorType('suspended');
      }
      
      setShowConnectionErrorDialog(true);
      return false;
    } finally {
      isReconnectingRef.current = false;
    }
  }, [
    user, 
    currentConversation, 
    clearMessages, 
    clearAllTyping, 
    subscribeToConversationMessages, 
    fetchMessages, 
    markAsRead, 
    markConversationAsRead,
    checkConnectionHealth
  ]);

  // Deduplicate messages
  const uniqueMessages = useMemo(() => {
    if (!currentConversation) {
      return [];
    }
    
    const seen = new Set();
    const out = [];
    (messages || []).forEach((m) => {
      if (m.conversation_id !== currentConversation.id) {
        return;
      }
      
      const k = `${m.id}-${m.created_at || ''}-${m.sender_id || ''}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push(m);
      }
    });
    
    return out;
  }, [messages, currentConversation]);

  // Filter messages when searching
  const filteredMessages = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) return uniqueMessages;
    return uniqueMessages.filter((m) => 
      ((m.content || '') + '').toLowerCase().includes(q)
    );
  }, [uniqueMessages, searchQuery]);

  // Prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Handle tab visibility changes with improved reconnection logic
  useEffect(() => {
    if (!mounted) return;

    const handleVisibilityChange = async () => {
      const now = Date.now();
      const timeSinceLastChange = now - lastVisibilityChangeRef.current;
      
      if (document.visibilityState === 'visible') {
        console.log('👀 Tab became visible');
        
        // If tab was hidden for more than 2 seconds
        if (timeSinceLastChange > 2000) {
          const timeSinceLastReconnect = now - lastReconnectAttemptRef.current;
          
          // Only reconnect if we have a conversation, haven't reconnected recently, and not already reconnecting
          if (currentConversation && timeSinceLastReconnect > 10000 && !isReconnectingRef.current && !connectionSuspendedRef.current) {
            lastReconnectAttemptRef.current = now;
            connectionSuspendedRef.current = true;
            console.log('🔄 Initiating reconnection after tab suspension');
            await forceReconnect();
          }
        } else if (currentConversation && messages.length === 0 && !isLoading && !isReconnectingRef.current) {
          // Quick refresh if messages are empty and not already loading
          console.log('📥 Quick message refresh');
          try {
            await fetchMessages(currentConversation.id);
          } catch (error) {
            console.error('Quick refresh failed:', error);
          }
        }
        
        connectionSuspendedRef.current = false;
      } else {
        console.log('🙈 Tab became hidden');
      }
      
      lastVisibilityChangeRef.current = now;
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Periodic health check when tab is visible (only if there are connection issues)
    healthCheckIntervalRef.current = setInterval(async () => {
      if (document.visibilityState === 'visible' && currentConversation && !isLoading) {
        const isHealthy = await checkConnectionHealth();
        if (!isHealthy && !connectionSuspendedRef.current && !isReconnectingRef.current) {
          console.warn('⚠️ Periodic health check failed, attempting reconnect');
          connectionSuspendedRef.current = true;
          await forceReconnect();
        }
      }
    }, 60000); // Check every 60 seconds
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (healthCheckIntervalRef.current) {
        clearInterval(healthCheckIntervalRef.current);
      }
    };
  }, [
    mounted, 
    currentConversation, 
    messages.length, 
    isLoading, 
    forceReconnect, 
    fetchMessages,
    checkConnectionHealth
  ]);

  // Ensure messageText is always treated as a string
  const safeMessageText = typeof messageText === 'string' ? messageText : String(messageText || '');

  // Initial setup - ONLY ONCE
  useEffect(() => {
    if (!user || !mounted) return;
    
    const userChanged = userIdRef.current !== user.id;
    
    if (userChanged || !isInitializedRef.current) {
      console.log('🚀 Initializing chat for user:', user.id);
      userIdRef.current = user.id;
      isInitializedRef.current = true;
      
      if (userChanged && subscriptionCleanupRef.current) {
        try { unsubscribeFromConversationMessages(); } catch (e) {}
        subscriptionCleanupRef.current();
        subscriptionCleanupRef.current = null;
      }
      
      setCurrentUserId(user.id);
      fetchConversations(user.id);
      subscriptionCleanupRef.current = setupRealtimeSubscriptions(user.id);
      
      // WebRTC initialization removed; mediasoup is used for calls instead
    }
    
    return () => {
      if (!mounted) {
        console.log('🧹 Cleaning up chat');
        isInitializedRef.current = false;
        userIdRef.current = null;
        clearAllTyping();
        try { unsubscribeFromConversationMessages(); } catch (e) {}
        if (subscriptionCleanupRef.current) {
          subscriptionCleanupRef.current();
          subscriptionCleanupRef.current = null;
        }
        if (inputDebounceRef.current) {
          clearTimeout(inputDebounceRef.current);
        }
        if (healthCheckIntervalRef.current) {
          clearInterval(healthCheckIntervalRef.current);
        }
      }
    };
  }, [user?.id, mounted]);

  // Handle URL parameters for direct chat navigation
// MobileWhatsAppChat.js mein ye useEffect replace karo (line ~180-220)

// Handle URL parameters for direct chat navigation
useEffect(() => {
  const handleDirectChat = async () => {
    if (!user || !mounted || !searchParams) {
      console.log('❌ Conditions not met:', { user: !!user, mounted, hasParams: !!searchParams });
      return;
    }
    
    const targetUserId = searchParams.get('user');
    const targetUserName = searchParams.get('name');
    const prefillParam = searchParams.get('prefill');
    
    // 🔥 IMPORTANT: Sabse pehle prefill ko log karo
    console.log('🔍 STEP 1 - Raw URL params:', { 
      targetUserId, 
      targetUserName, 
      prefill: prefillParam,
      allParams: Object.fromEntries(searchParams.entries())
    });
    
    if (prefillParam) {
      console.log('📝 STEP 2 - Prefill found, decoding...');
      try {
        const decodedMessage = decodeURIComponent(prefillParam);
        console.log('✅ STEP 3 - Decoded message:', decodedMessage);
        
        // 🔥 DIRECTLY SET KARO - WITHOUT ANY CONDITIONS
        setMessageText(decodedMessage);
        console.log('✅ STEP 4 - setMessageText called with:', decodedMessage);
        
        // Check karo ki set hua ya nahi
        setTimeout(() => {
          const currentMessage = useChatStore.getState().messageText;
          console.log('⏱️ STEP 5 - Current messageText in store:', currentMessage);
        }, 500);
        
      } catch (e) {
        console.error('❌ Decode error:', e);
        setMessageText(prefillParam);
      }
    } else {
      console.log('⚠️ No prefill param found in URL');
    }
    
    if (targetUserId && targetUserName) {
      try {
        clearMessages();
        
        const conversation = await createOrGetConversation(user.id, targetUserId, targetUserName);
        
        if (conversation) {
          console.log('✅ Conversation created/found:', conversation.id);
          
          setCurrentConversation(conversation);
          setShowChatView(true);
          
          // Messages fetch karo
          await fetchMessages(conversation.id);
          await markAsRead(conversation.id, user.id);
        }
      } catch (error) {
        console.error('❌ Direct chat navigation failed:', error);
      }
    }
  };
  
  handleDirectChat();
}, [user, mounted, searchParams]);
  // Auto-scroll when new messages arrive
  useEffect(() => {
    if (uniqueMessages.length === 0) return;

    const isNewMessage = uniqueMessages.length > lastMessageCountRef.current;
    
    if (isNewMessage && autoScrollEnabled) {
      setTimeout(() => {
        setAutoScrollEnabled(true);
      }, 100);
    }

    lastMessageCountRef.current = uniqueMessages.length;
  }, [uniqueMessages, autoScrollEnabled]);

  // Handle scroll detection
  const handleScroll = useCallback((isNearBottom) => {
    setAutoScrollEnabled(isNearBottom);
  }, []);

  // Auto-scroll to bottom when opening a conversation
  useEffect(() => {
    if (currentConversation && showChatView) {
      setTimeout(() => {
        setAutoScrollEnabled(true);
      }, 300);
    }
  }, [currentConversation, showChatView]);

  // Subscribe to conversation messages
  useEffect(() => {
    if (!currentConversation || !user) {
      return;
    }
    
    try {
      console.log('📡 Subscribing to conversation:', currentConversation.id);
      subscribeToConversationMessages(currentConversation.id);
    } catch (e) {
      console.error('Subscription error:', e);
    }

    return () => {
      try {
        unsubscribeFromConversationMessages();
      } catch (e) {
        console.error('Unsubscribe error:', e);
      }
    };
  }, [currentConversation?.id, user?.id]);

  const handleSendMessage = () => {
    if (!safeMessageText.trim() || !currentConversation || !user?.id) {
      return;
    }

    try {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      
      setTyping(currentConversation.id, user.id, false);
      setAutoScrollEnabled(true);
      
      sendMessage(safeMessageText, currentConversation.id, user.id);
      setMessageText('');
    } catch (error) {
      console.error('Send message error:', error);
    }
  };

  const handleTyping = useCallback((text) => {
    setMessageText(text);
    
    if (currentConversation && user) {
      if (inputDebounceRef.current) {
        clearTimeout(inputDebounceRef.current);
      }
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      
      inputDebounceRef.current = setTimeout(() => {
        if (text.trim().length > 0) {
          setTyping(currentConversation.id, user.id, true);
          
          typingTimeoutRef.current = setTimeout(() => {
            setTyping(currentConversation.id, user.id, false);
          }, 2000);
        } else {
          setTyping(currentConversation.id, user.id, false);
        }
      }, 100);
    }
  }, [currentConversation, user, setTyping, setMessageText]);

  const handleFileUpload = async (file, messageType = 'document') => {
    if (!currentConversation || !user?.id) return;

    setIsUploading(true);
    try {
      const mediaData = await uploadFile(file, currentConversation?.id);
      if (mediaData) {
        setAutoScrollEnabled(true);
        await sendMessage('', currentConversation.id, user.id, messageType, mediaData);
      }
    } catch (error) {
      console.error('File upload error:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const handleEmojiSelect = (emoji) => {
    const newText = (typeof messageText === 'string' ? messageText : String(messageText || '')) + emoji;
    setMessageText(newText);
    handleTyping(newText);
  };

  const handleVoiceMessage = async (audioFile) => {
    if (!currentConversation || !user?.id) return;

    setIsUploading(true);
    try {
      const mediaData = await uploadFile(audioFile, currentConversation?.id);
      if (mediaData) {
        setAutoScrollEnabled(true);
        await sendMessage('🎤 Voice message', currentConversation.id, user.id, 'audio', mediaData);
      }
    } catch (error) {
      console.error('Voice message error:', error);
    } finally {
      setIsUploading(false);
    }
  };

  const initializeRoomClient = useCallback(async (roomId, callType) => {
    if (roomClientRef.current) return;

    try {
      console.log('Initializing RoomClient for room:', roomId);
      const client = new RoomClient({
        roomId,
        peerId: user.id,
        displayName: profile?.full_name || 'User',
        produce: true,
        consume: true,
      });

      client.on('micEnabled', ({ track }) => {
        setLocalStream(prev => ({ ...prev || {}, audio: track }));
        setIsMicMuted(false);
      });
      client.on('micDisabled', () => {
        setLocalStream(prev => ({ ...prev || {}, audio: null }));
        setIsMicMuted(true);
      });
      client.on('webcamEnabled', ({ track }) => {
        setLocalStream(prev => ({ ...prev || {}, video: track }));
        setIsVideoOff(false);
      });
      client.on('webcamDisabled', () => {
        setLocalStream(prev => ({ ...prev || {}, video: null }));
        setIsVideoOff(true);
      });
      
      client.on('newConsumer', ({ peerId, kind, track }) => {
        console.log('New consumer:', kind, 'from', peerId);
        setRemoteStreams(prev => {
          const next = new Map(prev);
          const current = next.get(peerId) || {};
          next.set(peerId, { ...current, [kind]: track });
          return next;
        });
      });

      roomClientRef.current = client;
      await client.join();
      
      await client.enableMic();
      if (callType === 'video') {
         await client.enableWebcam();
      }

    } catch (error) {
      console.error('Failed to create room client:', error);
    }
  }, [user, profile]);

  const startCall = useCallback(
    async (
      conversationId,
      participantId,
      callType,
      participantName,
      participantAvatar
    ) => {
      console.log('Starting call:', { conversationId, participantId, callType });
      
      setCurrentCall({
        conversationId,
        participantId,
        participantName,
        participantAvatar,
        callType,
        isInitiator: true,
      });
      setCallStatus('outgoing');
      setIsCallMinimized(false);

      // Send signal
      const channel = supabase.channel(`global-calls-${participantId}`);
      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await channel.send({
            type: 'broadcast',
            event: 'incoming-call',
            payload: {
              conversationId,
              senderId: user.id,
              callerName: profile?.full_name || 'User',
              callerAvatar: profile?.avatar_url,
              callType,
            },
          });
          supabase.removeChannel(channel);
        }
      });

      await initializeRoomClient(conversationId, callType);
    },
    [user, profile, initializeRoomClient]
  );

  const endCall = useCallback(async () => {
    console.log('Ending call');
    
    if (currentCall) {
       const channel = callChannelRef.current || supabase.channel(`call-${currentCall.conversationId}`);
       await channel.send({
         type: 'broadcast',
         event: 'call-control',
         payload: {
           signal: 'call-end',
           senderId: user.id,
         },
       });
    }

    if (roomClientRef.current) {
      roomClientRef.current.close();
      roomClientRef.current = null;
    }
    
    setCallStatus('idle');
    setIsCallMinimized(false);
    setLocalStream(null);
    setRemoteStreams(new Map());
    setCurrentCall(null);
  }, [currentCall, user]);

  const answerCall = useCallback(async () => {
    console.log('Answering call');
    if (!currentCall) return;

    setCallStatus('connected');

    const channel = callChannelRef.current || supabase.channel(`call-${currentCall.conversationId}`);
    await channel.send({
      type: 'broadcast',
      event: 'call-control',
      payload: {
        signal: 'call-answer',
        senderId: user.id,
      },
    });

    await initializeRoomClient(currentCall.conversationId, currentCall.callType);
  }, [currentCall, user, initializeRoomClient]);

  const rejectCall = useCallback(async () => {
    console.log('Rejecting call');
    if (!currentCall) return;

    const channel = callChannelRef.current || supabase.channel(`call-${currentCall.conversationId}`);
    await channel.send({
      type: 'broadcast',
      event: 'call-control',
      payload: {
        signal: 'call-reject',
        senderId: user.id,
      },
    });

    setCurrentCall(null);
    setCallStatus('idle');
    setIsCallMinimized(false);
  }, [currentCall, user]);

  const toggleMic = useCallback(async () => {
    if (roomClientRef.current) {
      if (isMicMuted) {
        await roomClientRef.current.enableMic();
      } else {
        await roomClientRef.current.disableMic();
      }
    }
  }, [isMicMuted]);

  const toggleVideo = useCallback(async () => {
    if (roomClientRef.current) {
      if (isVideoOff) {
        await roomClientRef.current.enableWebcam();
      } else {
        await roomClientRef.current.disableWebcam();
      }
    }
  }, [isVideoOff]);

  const handleVoiceCall = async () => {
    if (currentConversation && user) {
      try {
        console.log('Initiating voice call to:', currentConversation.other_participant?.full_name);
        await startCall(
          currentConversation.id,
          currentConversation.other_participant?.id,
          'audio',
          currentConversation.other_participant?.full_name,
          currentConversation.other_participant?.avatar_url
        );
      } catch (error) {
        console.error('Voice call error:', error);
      }
    }
  };

  const handleVideoCall = async () => {
    if (currentConversation && user) {
      try {
        console.log('Initiating video call to:', currentConversation.other_participant?.full_name);
        await startCall(
          currentConversation.id,
          currentConversation.other_participant?.id,
          'video',
          currentConversation.other_participant?.full_name,
          currentConversation.other_participant?.avatar_url
        );
      } catch (error) {
        console.error('Video call error:', error);
      }
    }
  };

  const handleAddMemberToCall = async (newParticipant) => {
    if (!currentCall || !user) return;
    
    console.log('Adding member to call:', newParticipant.full_name);
    
    // Send incoming-call signal to new participant
    const channel = supabase.channel(`global-calls-${newParticipant.id}`);
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.send({
          type: 'broadcast',
          event: 'incoming-call',
          payload: {
            conversationId: currentCall.conversationId,
            senderId: user.id,
            callerName: profile?.full_name || 'User',
            callerAvatar: profile?.avatar_url,
            callType: currentCall.callType,
          },
        });
        supabase.removeChannel(channel);
      }
    });
    
    alert(`Invitation sent to ${newParticipant.full_name}`);
    setShowAddMemberModal(false);
  };

  const handleConversationClick = async (conversation) => {
    if (currentConversation?.id === conversation.id) {
      setShowChatView(true);
      return;
    }
    
    console.log('💬 Opening conversation:', conversation.id);
    clearMessages();
    clearAllTyping();
    
    setCurrentConversation(conversation);
    setShowChatView(true);
    
    // Safety timeout to prevent infinite loading (30s to allow for the 25s fetch timeout)
    const loadingTimeoutId = setTimeout(() => {
      const currentState = useChatStore.getState();
      if (currentState.isLoading && currentState.currentConversation?.id === conversation.id) {
        console.warn('⚠️ Loading timeout reached after 30s, stopping...');
        useChatStore.setState({ isLoading: false });
        setConnectionErrorType('timeout');
        setShowConnectionErrorDialog(true);
      }
    }, 30000);
    
    try {
      // Check if connection is suspended or already reconnecting
      if (connectionSuspendedRef.current || isReconnectingRef.current) {
        console.log('⚠️ Connection suspended or already reconnecting, forcing reconnect');
        if (!isReconnectingRef.current) {
          const reconnected = await forceReconnect();
          clearTimeout(loadingTimeoutId);
          if (!reconnected) {
            return;
          }
          return;
        } else {
          console.log('⏳ Reconnection already in progress, waiting...');
          clearTimeout(loadingTimeoutId);
          useChatStore.setState({ isLoading: false });
          return;
        }
      }
      
      const result = await fetchMessages(conversation.id);
      clearTimeout(loadingTimeoutId);
      
      if (result?.error) {
        console.error('❌ Connection error:', result.error);
        useChatStore.setState({ isLoading: false, messages: [] });
        setConnectionErrorType('timeout');
        setShowConnectionErrorDialog(true);
        return;
      }

      connectionSuspendedRef.current = false;
      console.log('✅ Messages loaded successfully');

      await markAsRead(conversation.id, user.id);
      await markConversationAsRead(conversation.id);

      const currentMessages = useChatStore.getState().messages;
      const messageIds = currentMessages.map(m => m.id);
      if (messageIds.length > 0) {
        fetchMessageReactions(messageIds);
      }

      setAutoScrollEnabled(true);
    } catch (error) {
      console.error('❌ Conversation click error:', error);
      clearTimeout(loadingTimeoutId);
      useChatStore.setState({ isLoading: false, messages: [] });
      setConnectionErrorType('timeout');
      setShowConnectionErrorDialog(true);
    }
  };

  const handleBackToConversations = () => {
    clearAllTyping();
    clearMessages();
    setShowChatView(false);
    setCurrentConversation(null);
    setSearchQuery('');
  };

  const handleManualScrollToBottom = () => {
    setAutoScrollEnabled(true);
  };

  const handleRetryMessages = async () => {
    if (!currentConversation) return;
    
    console.log('🔄 Retrying message fetch...');
    setShowConnectionErrorDialog(false);
    
    try {
      useChatStore.setState({ isLoading: true, messages: [] });
      
      await new Promise(resolve => setTimeout(resolve, 500));
      
      clearMessages();
      const result = await fetchMessages(currentConversation.id);
      
      if (result?.error) {
        useChatStore.setState({ isLoading: false, messages: [] });
        if (result.error.includes('timeout') || result.error.includes('suspended')) {
          setConnectionErrorType('timeout');
          setShowConnectionErrorDialog(true);
        }
      } else {
        console.log('✅ Retry successful');
      }
    } catch (error) {
      console.error('❌ Retry failed:', error);
      useChatStore.setState({ isLoading: false, messages: [] });
      setConnectionErrorType('timeout');
      setShowConnectionErrorDialog(true);
    }
  };

  const handleDeleteConversation = async (conversationId) => {
    try {
      await deleteConversation(conversationId);
      
      if (currentConversation?.id === conversationId) {
        setCurrentConversation(null);
        setShowChatView(false);
      }
    } catch (error) {
      console.error('Delete conversation error:', error);
    }
  };

  const handleRefreshPage = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  if (!mounted) {
    return (
      <div className="h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <h3 className="text-xl font-medium text-gray-900 mb-2">SHEChat</h3>
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-100 flex whatsapp-container">
      {/* Desktop Layout */}
      <div className="hidden lg:flex w-full h-full">
        <div className="w-80 flex-shrink-0">
          <ChatSidebar
            conversations={conversations}
            currentConversation={currentConversation}
            onConversationClick={handleConversationClick}
            totalUnread={totalUnread}
            user={user}
            profile={profile}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onNewChat={() => setShowNewChatModal(true)}
            onDeleteConversation={handleDeleteConversation}
          />
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-shrink-0">
            <ChatHeader
              currentConversation={currentConversation}
              formatLastSeen={formatLastSeen}
              onSearch={(q) => setSearchQuery(q || '')}
              matchCount={filteredMessages.length}
              searchActive={Boolean(searchQuery)}
              onVoiceCall={handleVoiceCall}
              onVideoCall={handleVideoCall}
            />
          </div>

          {currentConversation ? (
            <>
              <MessageArea
                key={currentConversation?.id}
                messages={filteredMessages}
                user={user}
                typingUsers={typingUsers}
                autoScrollEnabled={autoScrollEnabled}
                onScroll={handleScroll}
                onScrollToBottom={handleManualScrollToBottom}
                isLoading={isLoading}
                onRetry={handleRetryMessages}
              />

              <div className="flex-shrink-0 relative">
                <MessageInput
                  messageText={safeMessageText}
                  onMessageChange={handleTyping}
                  onSendMessage={handleSendMessage}
                  onFileUpload={handleFileUpload}
                  onVoiceMessage={handleVoiceMessage}
                  onEmojiSelect={handleEmojiSelect}
                  isUploading={isUploading}
                  autoFocus={Boolean(searchParams?.get('prefill'))}
                />
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 mx-auto mb-4 bg-gray-200 rounded-full flex items-center justify-center">
                  <svg className="w-10 h-10 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                  </svg>
                </div>
                <h3 className="text-2xl font-light text-gray-900 mb-2">SheChat</h3>
                <p className="text-gray-500 max-w-sm">
                  Send and receive messages without keeping your phone online.<br/>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Layout */}
      <div className="lg:hidden w-full h-full relative overflow-hidden">
        <div className={`absolute inset-0 bg-white transition-transform duration-300 ${
          showChatView ? '-translate-x-full' : 'translate-x-0'
        }`}>
          <ChatSidebar
            conversations={conversations}
            currentConversation={currentConversation}
            onConversationClick={handleConversationClick}
            totalUnread={totalUnread}
            user={user}
            profile={profile}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onNewChat={() => setShowNewChatModal(true)}
            onDeleteConversation={handleDeleteConversation}
          />
        </div>

        <div className={`absolute inset-0 bg-white transition-transform duration-300 flex flex-col ${
          showChatView ? 'translate-x-0' : 'translate-x-full'
        }`}>
          {currentConversation && (
            <>
              <div className="flex-shrink-0">
                <ChatHeader
                  currentConversation={currentConversation}
                  onBack={handleBackToConversations}
                  showBackButton={true}
                  formatLastSeen={formatLastSeen}
                  onSearch={(q) => setSearchQuery(q || '')}
                  matchCount={filteredMessages.length}
                  searchActive={Boolean(searchQuery)}
                  onVoiceCall={handleVoiceCall}
                  onVideoCall={handleVideoCall}
                  user={user}
                />
              </div>

              <MessageArea
                key={currentConversation?.id}
                messages={uniqueMessages}
                user={user}
                typingUsers={typingUsers}
                autoScrollEnabled={autoScrollEnabled}
                onScroll={handleScroll}
                onScrollToBottom={handleManualScrollToBottom}
                isLoading={isLoading}
                onRetry={handleRetryMessages}
              />

              <div className="flex-shrink-0 relative">
                <MessageInput
                  messageText={safeMessageText}
                  onMessageChange={handleTyping}
                  onSendMessage={handleSendMessage}
                  onFileUpload={handleFileUpload}
                  onVoiceMessage={handleVoiceMessage}
                  onEmojiSelect={handleEmojiSelect}
                  isUploading={isUploading}
                  autoFocus={Boolean(searchParams?.get('prefill'))}
                />

                {showReplySuggestions && uniqueMessages.length > 0 && !safeMessageText.trim() && (
                  <div className="absolute bottom-full left-0 right-0 p-3">
                    <AIReplySuggestions
                      messageContent={uniqueMessages[uniqueMessages.length - 1]?.content || ''}
                      conversationContext={uniqueMessages.slice(-3).map(m => m.content).join(' ')}
                      show={true}
                      onSuggestionSelect={(suggestion) => {
                        setMessageText(suggestion);
                        setShowReplySuggestions(false);
                      }}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {Array.from(remoteStreams.entries()).map(([peerId, streams]) => {
        if (!streams.audio) return null;
        return (
          <audio
            key={peerId}
            ref={(el) => {
              if (!el || !streams.audio) return;
              const track = streams.audio;
              const stream = new MediaStream([track]);
              if (el.srcObject !== stream) {
                el.srcObject = stream;
              }
              el.play().catch(() => {});
            }}
            autoPlay
            playsInline
            className="hidden"
          />
        );
      })}

      {currentCall && callStatus !== 'idle' && !isCallMinimized && (
        <>
          {isVideoCall && callStatus === 'connected' ? (
            <div className="fixed inset-0 z-[9999] bg-black flex flex-col w-full h-[100dvh]">
              <div className="relative flex-1 bg-black">
                {remoteVideoEntries.length > 0 ? (
                  remoteVideoEntries.map(([peerId, streams]) => {
                    const track = streams.video;
                    if (!track) return null;
                    return (
                      <video
                        key={peerId}
                        ref={(el) => {
                          if (!el || !track) return;
                          const stream = new MediaStream([track]);
                          if (el.srcObject !== stream) {
                            el.srcObject = stream;
                          }
                          el.play().catch(() => {});
                        }}
                        autoPlay
                        playsInline
                        className="w-full h-full object-cover"
                      />
                    );
                  })
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gray-900">
                    <div className="text-gray-300 text-sm">
                      Waiting for video...
                    </div>
                  </div>
                )}

                {localStream?.video && (
                  <div className="absolute top-4 right-4 w-28 h-40 md:w-32 md:h-48 rounded-xl overflow-hidden border border-white/40 bg-black/60">
                    <video
                      ref={(el) => {
                        if (!el || !localStream.video) return;
                        const stream = new MediaStream([localStream.video]);
                        if (el.srcObject !== stream) {
                          el.srcObject = stream;
                        }
                        el.muted = true;
                        el.play().catch(() => {});
                      }}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setIsCallMinimized(true)}
                  className="absolute top-4 left-4 h-8 px-3 rounded-full bg-black/60 text-xs font-medium text-gray-100"
                >
                  Minimize
                </button>
              </div>

              <div className="h-24 bg-black/80 flex items-center justify-center gap-6 px-6">
                <div className="flex flex-col items-center text-white">
                  <div className="text-sm font-medium">
                    {currentCall.participantName || 'Unknown'}
                  </div>
                  <div className="text-xs text-gray-300">
                    Connected
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setShowAddMemberModal(true)}
                    className="h-12 w-12 rounded-full flex items-center justify-center bg-gray-600 hover:bg-gray-500 transition-colors"
                    title="Add Member"
                  >
                    <UserPlus size={20} className="text-white" />
                  </button>
                  <button
                    onClick={toggleMic}
                    className={`h-12 w-12 rounded-full flex items-center justify-center text-sm font-medium ${
                      isMicMuted ? 'bg-gray-700' : 'bg-gray-600'
                    }`}
                  >
                    {isMicMuted ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    onClick={toggleVideo}
                    className={`h-12 w-12 rounded-full flex items-center justify-center text-sm font-medium ${
                      isVideoOff ? 'bg-gray-700' : 'bg-gray-600'
                    }`}
                  >
                    {isVideoOff ? 'Video on' : 'Video off'}
                  </button>
                  <button
                    onClick={endCall}
                    className="h-12 w-12 rounded-full bg-red-500 text-sm font-medium flex items-center justify-center"
                  >
                    End
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="fixed inset-0 z-[9999] w-full h-[100dvh] flex items-center justify-center bg-black/80 backdrop-blur-sm">
              <div className="bg-gray-900 text-white rounded-3xl shadow-2xl px-6 py-6 w-full max-w-sm sm:max-w-md flex flex-col items-center gap-4 relative">
                <button
                  type="button"
                  onClick={() => setIsCallMinimized(true)}
                  className="absolute top-3 right-3 h-7 px-3 rounded-full bg-gray-800 text-[11px] font-medium text-gray-200"
                >
                  Minimize
                </button>

                {currentCall.participantAvatar ? (
                  <img
                    src={currentCall.participantAvatar}
                    alt={currentCall.participantName || 'Avatar'}
                    className="w-20 h-20 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gray-700 flex items-center justify-center">
                    <span className="text-xl font-semibold">
                      {(currentCall.participantName || 'U').charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}

                <div className="text-center">
                  <div className="text-lg font-semibold">
                    {currentCall.participantName || 'Unknown'}
                  </div>
                  <div className="mt-1 text-sm text-gray-300">
                    {callStatus === 'outgoing'
                      ? 'Calling...'
                      : callStatus === 'incoming'
                      ? currentCall.callType === 'video'
                        ? 'Incoming video call'
                        : 'Incoming voice call'
                      : 'Connected'}
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                  {callStatus === 'incoming' && (
                    <button
                      onClick={answerCall}
                      className="h-11 px-6 rounded-full bg-green-500 text-sm font-medium"
                    >
                      Answer
                    </button>
                  )}
                  <button
                    onClick={callStatus === 'incoming' ? rejectCall : endCall}
                    className="h-11 px-6 rounded-full bg-red-500 text-sm font-medium"
                  >
                    End
                  </button>
                  {callStatus === 'connected' && (
                    <>
                      <button
                        onClick={() => setShowAddMemberModal(true)}
                        className="h-11 px-5 rounded-full bg-gray-600 text-white flex items-center justify-center gap-2 hover:bg-gray-500 transition-colors"
                      >
                        <UserPlus size={18} />
                        <span>Add</span>
                      </button>
                      <button
                        onClick={toggleMic}
                        className={`h-11 px-5 rounded-full text-sm font-medium ${
                          isMicMuted ? 'bg-gray-700' : 'bg-gray-600'
                        }`}
                      >
                        {isMicMuted ? 'Unmute' : 'Mute'}
                      </button>
                      {currentCall.callType === 'video' && (
                        <button
                          onClick={toggleVideo}
                          className={`h-11 px-5 rounded-full text-sm font-medium ${
                            isVideoOff ? 'bg-gray-700' : 'bg-gray-600'
                          }`}
                        >
                          {isVideoOff ? 'Video on' : 'Video off'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {currentCall && callStatus !== 'idle' && isCallMinimized && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 z-50">
          <div className="bg-gray-900 text-white rounded-2xl shadow-lg px-4 py-3 flex items-center justify-between">
            <div>
              <div className="text-sm font-medium">
                {currentCall.participantName || 'Call'}
              </div>
              <div className="text-xs text-gray-300">
                {callStatus === 'outgoing'
                  ? 'Calling...'
                  : callStatus === 'incoming'
                  ? currentCall.callType === 'video'
                    ? 'Incoming video call'
                    : 'Incoming voice call'
                  : currentCall.callType === 'video'
                  ? 'Connected'
                  : 'Connected'}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsCallMinimized(false)}
                className="px-3 py-1 rounded-full bg-gray-700 text-xs font-medium"
              >
                Expand
              </button>
              <button
                onClick={callStatus === 'incoming' ? rejectCall : endCall}
                className="px-3 py-1 rounded-full bg-red-500 text-xs font-medium"
              >
                End
              </button>
            </div>
          </div>
        </div>
      )}

      <StartNewChatModal
        isOpen={showNewChatModal}
        onClose={() => setShowNewChatModal(false)}
      />

      <AddMemberToCallModal
        isOpen={showAddMemberModal}
        onClose={() => setShowAddMemberModal(false)}
        onAddMember={handleAddMemberToCall}
        currentParticipants={[
          { id: user?.id },
          { id: currentCall?.participantId },
          ...callParticipants
        ]}
      />

      {/* Enhanced Connection Error Dialog with Retry */}
      <AlertDialog open={showConnectionErrorDialog} onOpenChange={setShowConnectionErrorDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {connectionErrorType === 'timeout' ? '⚠️ Connection Timeout' : '🔌 Connection Lost'}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2">
                {connectionErrorType === 'timeout' ? (
                  <>
                    <div>The chat connection timed out. This usually happens when:</div>
                    <ul className="list-disc list-inside space-y-1 text-sm">
                      <li>Your internet connection is slow or unstable</li>
                      <li>The server is taking too long to respond</li>
                      <li>Your browser tab was suspended</li>
                    </ul>
                  </>
                ) : (
                  <>
                    <div>Chat connection was lost after browser tab suspension.</div>
                    <div className="text-sm">The browser automatically suspends inactive tabs to save resources.</div>
                  </>
                )}
                <div className="text-sm font-medium mt-3">You can try to reconnect or refresh the page.</div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogAction onClick={handleRefreshPage}>
              🔃 Refresh Page
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
