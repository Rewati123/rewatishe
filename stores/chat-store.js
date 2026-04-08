"use client";

import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import { chatUnreadService } from "@/lib/services/community/chat-unread-service";

const useChatStore = create((set, get) => ({
  // State
  conversations: [],
  currentConversation: null,
  messages: [],
  messageText: "",
  isLoading: false,
  isTyping: false,
  typingUsers: [],
  onlineUsers: [],
  presenceChannel: null,
  messageReactions: {},
  unreadCounts: {},
  totalUnreadCount: 0,
  currentUserId: null,
  messagesSubscription: null,
  messageReadsSubscription: null,
  conversationsSubscription: null,

  // Actions
  setMessageText: (text) => set({ messageText: text }),

  setCurrentConversation: (conversation) =>
    set({ currentConversation: conversation }),

  setCurrentUserId: (userId) => set({ currentUserId: userId }),

  // Clear messages (useful when switching conversations)
  clearMessages: () => set({ messages: [], isLoading: true }),

  // Fetch conversations with unread counts
  fetchConversations: async (userId) => {
    if (!userId) return;

    try {
      // Use the new service to get conversations with unread counts
      const conversationsWithUnread =
        await chatUnreadService.getConversationsWithUnreadCounts(userId);

      // Also update the unread counts in state
      const unreadCounts = {};
      let totalUnread = 0;

      conversationsWithUnread.forEach((conv) => {
        if (conv.unread_count > 0) {
          unreadCounts[conv.id] = conv.unread_count;
          totalUnread += conv.unread_count;
        }
      });

      set({
        conversations: conversationsWithUnread,
        unreadCounts,
        totalUnreadCount: totalUnread,
      });
    } catch (error) {
      console.error("Error fetching conversations:", {
        message: error?.message || "Unknown error",
        details: error?.details || "No details available",
        hint: error?.hint || "No hint available",
        code: error?.code || "No error code",
        supabaseError: error,
      });
      set({ conversations: [], unreadCounts: {}, totalUnreadCount: 0 });
    }
  },

  // Fetch messages for a conversation
  fetchMessages: async (conversationId) => {
    if (!conversationId) return;

    const startTime = Date.now();
    set({ isLoading: true });

    // Add timeout protection to prevent infinite loading
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => {
        const elapsed = Date.now() - startTime;
        reject(new Error(`Message fetch timeout after ${elapsed}ms`));
      }, 25000)
    );

    try {
      // Import supabase fresh to avoid stale connection
      const { supabase } = await import("@/lib/supabase");

      // Fetch recent messages only (last 100) to improve performance
      // User can load more if needed
      const fetchPromise = supabase
        .from("messages")
        .select(
          `
          *,
          sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url)
        `
        )
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: false })
        .limit(100);

      const { data, error } = await Promise.race([
        fetchPromise,
        timeoutPromise,
      ]);

      if (error) throw error;

      // Reverse the array since we fetched in descending order
      const sortedData = (data || []).reverse();

      // Refresh signed URLs for media files
      const messagesWithRefreshedUrls = await get().refreshMessageMediaUrls(
        sortedData
      );

      // Apply existing read receipts
      try {
        const stateNow = get();
        const { supabase } = await import("@/lib/supabase");
        const { data: reads } = await supabase
          .from("message_reads")
          .select("user_id, read_at")
          .eq("conversation_id", conversationId);

        let latestReadByOther = null;
        if (reads && reads.length > 0) {
          reads.forEach((r) => {
            if (r.user_id !== stateNow.currentUserId && r.read_at) {
              const d = new Date(r.read_at);
              if (!latestReadByOther || d > latestReadByOther)
                latestReadByOther = d;
            }
          });
        }

        if (latestReadByOther) {
          for (let i = 0; i < messagesWithRefreshedUrls.length; i++) {
            const m = messagesWithRefreshedUrls[i];
            try {
              if (
                m.sender_id === stateNow.currentUserId &&
                m.created_at &&
                new Date(m.created_at) <= latestReadByOther
              ) {
                messagesWithRefreshedUrls[i] = { ...m, status: "read" };
              }
            } catch (e) {}
          }
        }
      } catch (e) {
        console.warn("Failed to apply read receipts:", e);
      }

      set({ messages: messagesWithRefreshedUrls, isLoading: false });
      const elapsed = Date.now() - startTime;
      if (process.env.NODE_ENV === "development") {
        console.log(`✅ Messages fetched in ${elapsed}ms`);
      }
      return { success: true };
    } catch (error) {
      const elapsed = Date.now() - startTime;
      console.error(
        `Error fetching messages after ${elapsed}ms:`,
        error?.message || error
      );

      // Always reset loading state on error
      set({ messages: [], isLoading: false });

      // Provide more specific error info
      if (error.message?.includes("timeout")) {
        return { error: "Connection timeout - please try again" };
      }

      return { error: error?.message || "Failed to fetch messages" };
    }
  },

  // Send message
  sendMessage: async (
    content,
    conversationId,
    senderId,
    messageType = "text",
    mediaData = null
  ) => {
    if ((!content?.trim() && !mediaData) || !conversationId || !senderId)
      return;

    try {
      // Determine the correct message type based on media
      let finalMessageType = messageType;

      if (mediaData) {
        // Use 'image' for images, 'file' for everything else
        finalMessageType = mediaData.type === "image" ? "image" : "file";
      }

      const messageData = {
        conversation_id: conversationId,
        sender_id: senderId,
        content: content?.trim() || "",
        message_type: finalMessageType, // This will be 'text', 'image', or 'file'
        status: "sent",
      };

      if (mediaData) {
        messageData.media_url = mediaData.url;
        messageData.media_type = mediaData.type; // This can be 'image', 'video', 'audio', 'document'
        messageData.file_name = mediaData.fileName;
        messageData.file_size = mediaData.fileSize;
        messageData.file_path = mediaData.filePath;
      }

      const { data, error } = await supabase
        .from("messages")
        .insert(messageData)
        .select(
          `
        *,
        sender:profiles(id, full_name, avatar_url)
      `
        )
        .single();

      if (error) throw error;

      // Add message to current messages
      set((state) => ({
        messages: [...state.messages, data],
        messageText: "",
      }));

      // Update conversation's last message
      await supabase
        .from("conversations")
        .update({
          updated_at: new Date().toISOString(),
          last_message_id: data.id,
        })
        .eq("id", conversationId);
    } catch (error) {
      console.error("Error sending message:", error);
    }
  },

  // Create or get conversation
  createConversation: async (participantIds, title = null) => {
    try {
      console.log(
        "Creating conversation with participants:",
        participantIds,
        "title:",
        title
      );

      // First create conversation
      const { data: conversation, error: convError } = await supabase
        .from("conversations")
        .insert({
          title,
          conversation_type: participantIds.length > 2 ? "group" : "direct",
        })
        .select()
        .single();

      if (convError) {
        console.error("Conversation creation error:", convError);
        throw convError;
      }

      console.log("Conversation created:", conversation);

      // Add participants
      const participants = participantIds.map((userId) => ({
        conversation_id: conversation.id,
        user_id: userId,
      }));

      console.log("Adding participants:", participants);

      const { error: partError } = await supabase
        .from("conversation_participants")
        .insert(participants);

      if (partError) {
        console.error("Participants creation error:", partError);
        throw partError;
      }

      console.log("Participants added successfully");
      return conversation;
    } catch (error) {
      console.error(
        "Error creating conversation:",
        JSON.stringify(error, null, 2)
      );
      console.error("Error type:", typeof error);
      console.error("Error keys:", Object.keys(error));
      if (error.message) console.error("Message:", error.message);
      if (error.code) console.error("Code:", error.code);
      return null;
    }
  },

  // Start chat with user
  startChatWithUser: async (currentUserId, targetUserId, targetUserName) => {
    try {
      // Check if conversation already exists
      const { data: existing } = await supabase
        .from("conversation_participants")
        .select("conversation_id")
        .in("user_id", [currentUserId, targetUserId]);

      if (existing && existing.length >= 2) {
        // Find common conversation
        const conversationCounts = {};
        existing.forEach((p) => {
          conversationCounts[p.conversation_id] =
            (conversationCounts[p.conversation_id] || 0) + 1;
        });

        const existingConvId = Object.keys(conversationCounts).find(
          (id) => conversationCounts[id] === 2
        );

        if (existingConvId) {
          // Fetch existing conversation
          const { data: conv } = await supabase
            .from("conversations")
            .select("*")
            .eq("id", existingConvId)
            .single();

          set({ currentConversation: conv });
          get().fetchMessages(existingConvId);
          return conv;
        }
      }

      // Create new conversation
      const newConv = await get().createConversation(
        [currentUserId, targetUserId],
        targetUserName
      );
      if (newConv) {
        set({ currentConversation: newConv });
        get().fetchMessages(newConv.id);
      }
      return newConv;
    } catch (error) {
      console.error("Error starting chat:", error);
      return null;
    }
  },

  // Create or get existing conversation (for direct navigation)
  createOrGetConversation: async (
    currentUserId,
    targetUserId,
    targetUserName
  ) => {
    try {
      // Check if conversation already exists between these two users
      const { data: existingParticipants } = await supabase
        .from("conversation_participants")
        .select("conversation_id")
        .in("user_id", [currentUserId, targetUserId]);

      if (existingParticipants && existingParticipants.length >= 2) {
        // Find conversation that has both users
        const conversationCounts = {};
        existingParticipants.forEach((p) => {
          conversationCounts[p.conversation_id] =
            (conversationCounts[p.conversation_id] || 0) + 1;
        });

        const existingConvId = Object.keys(conversationCounts).find(
          (id) => conversationCounts[id] === 2
        );

        if (existingConvId) {
          // Fetch the full conversation with participant details
          const { data: conversation } = await supabase
            .from("conversations")
            .select(
              `
              *,
              participants:conversation_participants(
                user_id,
                profiles:user_id(
                  id,
                  full_name,
                  avatar_url,
                  is_online,
                  last_seen
                )
              )
            `
            )
            .eq("id", existingConvId)
            .single();

          if (conversation) {
            // Add other_participant for compatibility
            const otherParticipant = conversation.participants?.find(
              (p) => p.profiles?.id !== currentUserId
            )?.profiles;

            return {
              ...conversation,
              other_participant: otherParticipant,
            };
          }
        }
      }

      // Create new conversation if none exists
      const newConversation = await get().createConversation(
        [currentUserId, targetUserId],
        targetUserName
      );

      if (newConversation) {
        // Fetch the created conversation with participant details
        const { data: fullConversation } = await supabase
          .from("conversations")
          .select(
            `
            *,
            participants:conversation_participants(
              user_id,
              profiles:user_id(
                id,
                full_name,
                avatar_url,
                is_online,
                last_seen
              )
            )
          `
          )
          .eq("id", newConversation.id)
          .single();

        if (fullConversation) {
          const otherParticipant = fullConversation.participants?.find(
            (p) => p.profiles?.id !== currentUserId
          )?.profiles;

          return {
            ...fullConversation,
            other_participant: otherParticipant,
          };
        }
      }

      return null;
    } catch (error) {
      console.error("Error creating or getting conversation:", error);
      return null;
    }
  },

  // Setup comprehensive real-time subscriptions
  setupRealtimeSubscriptions: (userId) => {
    if (!userId) return () => {};

    // Set current user ID
    set({ currentUserId: userId });

    // Subscribe to messages
    const messagesChannel = supabase
      .channel(`messages_global_${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        (payload) => {
          get().handleMessagesUpdate(payload);
        }
      )
      .subscribe();

    // Subscribe to conversations updates
    const conversationsChannel = supabase
      .channel(`conversations_${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversations" },
        (payload) => {
          get().handleConversationsUpdate(payload);
        }
      )
      .subscribe();

    // Subscribe to typing indicators
    const typingChannel = supabase
      .channel(`typing_${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "typing_indicators" },
        (payload) => {
          get().handleTypingUpdate(payload);
        }
      )
      .subscribe();

    return () => {
      if (messagesChannel) messagesChannel.unsubscribe();
      if (conversationsChannel) conversationsChannel.unsubscribe();
      if (typingChannel) typingChannel.unsubscribe();
    };
  },

  // Subscribe to a specific conversation's messages
  subscribeToConversationMessages: (conversationId) => {
    if (!conversationId) return;
    try {
      const state = get();

      // Clean up existing subscriptions
      if (state.messagesSubscription) {
        try {
          supabase.removeChannel(state.messagesSubscription);
        } catch (e) {
          console.warn("Failed to remove messages subscription:", e);
        }
      }
      if (state.messageReadsSubscription) {
        try {
          supabase.removeChannel(state.messageReadsSubscription);
        } catch (e) {
          console.warn("Failed to remove reads subscription:", e);
        }
      }

      // Subscribe to messages with connection status handling
      const messagesSubscription = supabase
        .channel(`messages_realtime_${conversationId}`, {
          config: {
            broadcast: { self: false },
            presence: { key: "" },
          },
        })
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "messages",
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            get().handleMessagesUpdate(payload);
          }
        )
        .subscribe((status) => {
          if (status === "CHANNEL_ERROR") {
            console.error("Realtime channel error, attempting to reconnect...");
            // Attempt to resubscribe after a brief delay
            setTimeout(() => {
              const currentState = get();
              if (currentState.currentConversation?.id === conversationId) {
                get().subscribeToConversationMessages(conversationId);
              }
            }, 2000);
          }
        });

      // Subscribe to message_reads for this conversation so we can reflect read receipts
      const readSubscription = supabase
        .channel(`message_reads_realtime_${conversationId}`, {
          config: {
            broadcast: { self: false },
            presence: { key: "" },
          },
        })
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "message_reads",
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            try {
              const { new: newRecord } = payload;
              if (!newRecord) return;
              const stateNow = get();
              const readAt = newRecord.read_at;
              const readerId = newRecord.user_id;

              // If someone else (not current user) marked this conversation read,
              // mark our sent messages up to that timestamp as 'read' so status icon updates.
              if (readerId && readerId !== stateNow.currentUserId) {
                const updated = stateNow.messages.map((m) => {
                  try {
                    if (
                      m.sender_id === stateNow.currentUserId &&
                      readAt &&
                      new Date(m.created_at) <= new Date(readAt)
                    ) {
                      return { ...m, status: "read" };
                    }
                  } catch (e) {
                    // ignore parse errors
                  }
                  return m;
                });
                set({ messages: updated });
              }
            } catch (e) {
              console.error("Error handling message_reads realtime update", e);
            }
          }
        )
        .subscribe();

      set({ messagesSubscription });
      set({ messageReadsSubscription: readSubscription });
    } catch (e) {
      console.error("Error subscribing to conversation messages:", e);
      // Reset loading state if subscription fails
      set({ isLoading: false });
    }
  },

  // Handle messages realtime updates
  handleMessagesUpdate: async (payload) => {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    const state = get();
    try {
      switch (eventType) {
        case "INSERT": {
          if (newRecord) {
            // Get complete message with sender info
            const { data: completeMessage } = await supabase
              .from("messages")
              .select(
                `
                *,
                sender:profiles!messages_sender_id_fkey (id, full_name, avatar_url)
              `
              )
              .eq("id", newRecord.id)
              .single();

            if (completeMessage) {
              // Update messages if it's for current conversation
              if (newRecord.conversation_id === state.currentConversation?.id) {
                // Check if message already exists to prevent duplicates
                const messageExists = state.messages.some(
                  (m) => m.id === completeMessage.id
                );
                if (!messageExists) {
                  set({ messages: [...state.messages, completeMessage] });
                }
              }

              // Update conversation list with latest message
              const updatedConversations = state.conversations.map((conv) => {
                if (conv.id === newRecord.conversation_id) {
                  return {
                    ...conv,
                    last_message: completeMessage.content || "Media",
                    last_message_at: completeMessage.created_at,
                    updated_at: completeMessage.created_at,
                    // Increment unread count if not current conversation and not own message
                    unread_count:
                      newRecord.conversation_id !==
                        state.currentConversation?.id &&
                      newRecord.sender_id !== state.currentUserId
                        ? (conv.unread_count || 0) + 1
                        : conv.unread_count || 0,
                  };
                }
                return conv;
              });

              // Update unread counts
              const newUnreadCounts = { ...state.unreadCounts };
              let newTotalUnread = state.totalUnreadCount;

              if (
                newRecord.conversation_id !== state.currentConversation?.id &&
                newRecord.sender_id !== state.currentUserId
              ) {
                const currentUnread =
                  newUnreadCounts[newRecord.conversation_id] || 0;
                newUnreadCounts[newRecord.conversation_id] = currentUnread + 1;
                newTotalUnread += 1;
              }

              set({
                conversations: updatedConversations,
                unreadCounts: newUnreadCounts,
                totalUnreadCount: newTotalUnread,
              });
            }
          }
          break;
        }
        case "UPDATE": {
          if (
            newRecord &&
            newRecord.conversation_id === state.currentConversation?.id
          ) {
            const updated = state.messages.map((m) =>
              m.id === newRecord.id ? { ...m, ...newRecord } : m
            );
            set({ messages: updated });
          }
          break;
        }
        case "DELETE": {
          if (
            oldRecord &&
            oldRecord.conversation_id === state.currentConversation?.id
          ) {
            const updated = state.messages.filter((m) => m.id !== oldRecord.id);
            set({ messages: updated });
          }
          break;
        }
      }
    } catch (e) {
      console.error("Error handling message update:", e);
    }
  },

  // Handle conversations realtime updates
  handleConversationsUpdate: async (payload) => {
    const { eventType, new: newRecord } = payload;
    const state = get();

    try {
      if (eventType === "UPDATE" && newRecord) {
        // Update conversation in list
        const updatedConversations = state.conversations.map((conv) =>
          conv.id === newRecord.id ? { ...conv, ...newRecord } : conv
        );
        set({ conversations: updatedConversations });
      }
    } catch (error) {
      console.error("Error handling conversation update:", error);
    }
  },

  // Handle typing indicators realtime updates
  handleTypingUpdate: async (payload) => {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    const state = get();

    try {
      if (eventType === "INSERT" || eventType === "UPDATE") {
        if (
          newRecord &&
          newRecord.conversation_id === state.currentConversation?.id &&
          newRecord.user_id !== state.currentUserId
        ) {
          // Get user info for typing indicator
          const { data: user } = await supabase
            .from("profiles")
            .select("id, full_name")
            .eq("id", newRecord.user_id)
            .single();

          if (user && newRecord.is_typing) {
            const existingTyping = state.typingUsers.find(
              (u) => u.id === user.id
            );
            if (!existingTyping) {
              set({ typingUsers: [...state.typingUsers, user] });

              // Auto-remove typing indicator after 5 seconds if no update
              setTimeout(() => {
                const currentState = get();
                const stillTyping = currentState.typingUsers.find(
                  (u) => u.id === user.id
                );
                if (stillTyping) {
                  set({
                    typingUsers: currentState.typingUsers.filter(
                      (u) => u.id !== user.id
                    ),
                  });
                }
              }, 5000);
            }
          } else if (user && !newRecord.is_typing) {
            // Explicitly remove user from typing when is_typing is false
            set({
              typingUsers: state.typingUsers.filter((u) => u.id !== user.id),
            });
          }
        }
      } else if (eventType === "DELETE" && oldRecord) {
        // Remove user from typing when record is deleted
        set({
          typingUsers: state.typingUsers.filter(
            (u) => u.id !== oldRecord.user_id
          ),
        });
      }
    } catch (error) {
      console.error("Error handling typing update:", error);
    }
  },

  // Clear typing indicators for a specific user
  clearTypingUser: (userId) => {
    const state = get();
    set({
      typingUsers: state.typingUsers.filter((u) => u.id !== userId),
    });
  },

  // Clear all typing indicators
  clearAllTyping: () => {
    set({ typingUsers: [] });
  },

  // Mark messages as read
  markAsRead: async (conversationId, userId) => {
    try {
      const result = await chatUnreadService.markConversationAsRead(
        conversationId,
        userId
      );

      if (result.success) {
        // Update local state immediately for better UX
        const currentUnread = get().unreadCounts[conversationId] || 0;

        set((state) => ({
          unreadCounts: {
            ...state.unreadCounts,
            [conversationId]: 0,
          },
          totalUnreadCount: Math.max(0, state.totalUnreadCount - currentUnread),
          conversations: state.conversations.map((conv) =>
            conv.id === conversationId ? { ...conv, unread_count: 0 } : conv
          ),
        }));
      }
    } catch (error) {
      console.error("Error marking as read:", error);
    }
  },

  // Fetch available users for new chat
  fetchAvailableUsers: async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, role")
        .in("role", ["C", "V"])
        .eq("gender", true)
        .eq("is_verified", true)
        .order("full_name");

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error("Error fetching available users:", error);
      return [];
    }
  },

  // Mark message as read
  markMessageAsRead: async (messageId, userId) => {
    try {
      await supabase.from("message_status").upsert(
        {
          message_id: messageId,
          user_id: userId,
          status: "read",
          timestamp: new Date().toISOString(),
        },
        {
          onConflict: "message_id,user_id",
        }
      );
    } catch (error) {
      console.error("Error marking message as read:", error);
    }
  },

  // Set typing indicator
  setTyping: async (conversationId, userId, isTyping) => {
    try {
      if (isTyping) {
        // Insert/update typing indicator
        await supabase.from("typing_indicators").upsert(
          {
            conversation_id: conversationId,
            user_id: userId,
            is_typing: true,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "conversation_id,user_id",
          }
        );
      } else {
        // First try to update is_typing to false, then delete
        await supabase.from("typing_indicators").upsert(
          {
            conversation_id: conversationId,
            user_id: userId,
            is_typing: false,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "conversation_id,user_id",
          }
        );

        // Then delete the record after a brief delay to ensure the update propagates
        setTimeout(async () => {
          try {
            await supabase
              .from("typing_indicators")
              .delete()
              .eq("conversation_id", conversationId)
              .eq("user_id", userId);
          } catch (error) {
            console.error("Error deleting typing indicator:", error);
          }
        }, 100);

        // Also clear locally immediately for better UX
        const state = get();
        if (userId === state.currentUserId) {
          // Clear typing indicators for other users too when current user stops typing
          state.clearAllTyping();
        }
      }
    } catch (error) {
      console.error("Error setting typing indicator:", error);
    }
  },

  // Upload file with conversation-specific path for RLS
  uploadFile: async (file, conversationId, folder = "chat-media") => {
    try {
      if (!conversationId) {
        throw new Error("Conversation ID is required for file upload");
      }

      const fileExt = file.name.split(".").pop();
      const fileName = `${Date.now()}.${fileExt}`;
      // Include conversation ID in path for RLS: chat-media/{conversation_id}/filename
      const filePath = `${folder}/${conversationId}/${fileName}`;

      const { data, error } = await supabase.storage
        .from("chat-files")
        .upload(filePath, file);

      if (error) throw error;

      // For private bucket, we need to get a signed URL instead of public URL
      const { data: signedUrlData, error: urlError } = await supabase.storage
        .from("chat-files")
        .createSignedUrl(filePath, 60 * 60 * 24 * 7); // 7 days expiry

      if (urlError) throw urlError;

      // Determine the correct media type for the database
      let mediaType;
      if (file.type.startsWith("image/")) {
        mediaType = "image";
      } else if (file.type.startsWith("video/")) {
        mediaType = "video";
      } else if (file.type.startsWith("audio/")) {
        mediaType = "audio";
      } else {
        mediaType = "document";
      }

      return {
        url: signedUrlData.signedUrl,
        filePath: filePath,
        fileName: file.name,
        fileSize: file.size,
        type: mediaType, // This goes to media_type column
      };
    } catch (error) {
      console.error("Error uploading file:", error);
      return null;
    }
  },
  // Get signed URL for existing file
  getFileSignedUrl: async (filePath, expiresIn = 60 * 60 * 24) => {
    try {
      const { data, error } = await supabase.storage
        .from("chat-files")
        .createSignedUrl(filePath, expiresIn);

      if (error) throw error;
      return data.signedUrl;
    } catch (error) {
      console.error("Error getting signed URL:", error);
      return null;
    }
  },

  // Delete file from storage
  deleteFile: async (filePath) => {
    try {
      const { error } = await supabase.storage
        .from("chat-files")
        .remove([filePath]);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error("Error deleting file:", error);
      return false;
    }
  },

  // Refresh signed URLs for messages with media files
  refreshMessageMediaUrls: async (messages) => {
    try {
      const updatedMessages = await Promise.all(
        messages.map(async (message) => {
          if (message.file_path && message.media_url) {
            // Check if URL is expired or about to expire (simple check)
            const newSignedUrl = await get().getFileSignedUrl(
              message.file_path
            );
            if (newSignedUrl) {
              return {
                ...message,
                media_url: newSignedUrl,
              };
            }
          }
          return message;
        })
      );
      return updatedMessages;
    } catch (error) {
      console.error("Error refreshing media URLs:", error);
      return messages; // Return original messages if refresh fails
    }
  },

  // Get user presence status
  getUserPresenceStatus: (userId, lastSeen) => {
    if (!lastSeen) return "offline";

    const now = new Date();
    const lastSeenDate = new Date(lastSeen);
    const diffInMinutes = (now - lastSeenDate) / (1000 * 60);

    if (diffInMinutes < 5) return "online";
    if (diffInMinutes < 60) return "recently_online";
    return "offline";
  },

  // Format last seen time
  formatLastSeen: (lastSeen) => {
    if (!lastSeen) return "Never";

    const now = new Date();
    const lastSeenDate = new Date(lastSeen);
    const diffInMinutes = (now - lastSeenDate) / (1000 * 60);

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${Math.floor(diffInMinutes)} minutes ago`;
    if (diffInMinutes < 1440)
      return `${Math.floor(diffInMinutes / 60)} hours ago`;

    return lastSeenDate.toLocaleDateString();
  },

  // Add message reaction
  addMessageReaction: async (messageId, emoji, userId) => {
    try {
      const { data, error } = await supabase
        .from("message_reactions")
        .insert({
          message_id: messageId,
          user_id: userId,
          emoji: emoji,
        })
        .select()
        .single();

      if (error) throw error;

      // Update local state
      set((state) => ({
        messageReactions: {
          ...state.messageReactions,
          [messageId]: [...(state.messageReactions[messageId] || []), data],
        },
      }));

      return data;
    } catch (error) {
      console.error("Error adding reaction:", error);
      return null;
    }
  },

  // Remove message reaction
  removeMessageReaction: async (messageId, emoji, userId) => {
    try {
      const { error } = await supabase
        .from("message_reactions")
        .delete()
        .eq("message_id", messageId)
        .eq("user_id", userId)
        .eq("emoji", emoji);

      if (error) throw error;

      // Update local state
      set((state) => ({
        messageReactions: {
          ...state.messageReactions,
          [messageId]: (state.messageReactions[messageId] || []).filter(
            (r) => !(r.user_id === userId && r.emoji === emoji)
          ),
        },
      }));
    } catch (error) {
      console.error("Error removing reaction:", error);
    }
  },

  // Fetch message reactions
  fetchMessageReactions: async (messageIds) => {
    try {
      const { data, error } = await supabase
        .from("message_reactions")
        .select(
          `
          *,
          profiles(id, full_name)
        `
        )
        .in("message_id", messageIds);

      if (error) throw error;

      // Group by message_id
      const grouped = {};
      data?.forEach((reaction) => {
        if (!grouped[reaction.message_id]) {
          grouped[reaction.message_id] = [];
        }
        grouped[reaction.message_id].push(reaction);
      });

      set({ messageReactions: grouped });
    } catch (error) {
      console.error("Error fetching reactions:", error);
    }
  },

  // Update unread count
  updateUnreadCount: (conversationId, count) => {
    set((state) => ({
      unreadCounts: {
        ...state.unreadCounts,
        [conversationId]: count,
      },
    }));
  },

  // Get total unread count
  getTotalUnreadCount: () => {
    return get().totalUnreadCount;
  },

  // Get unread count for specific conversation
  getConversationUnreadCount: (conversationId) => {
    return get().unreadCounts[conversationId] || 0;
  },

  // Update unread counts (for real-time updates)
  updateUnreadCounts: (unreadCounts, totalUnread) => {
    set((state) => ({
      unreadCounts,
      totalUnreadCount: totalUnread,
      conversations: state.conversations.map((conv) => ({
        ...conv,
        unread_count: unreadCounts[conv.id] || 0,
      })),
    }));
  },

  // Refresh unread counts from service
  refreshUnreadCounts: async (userId) => {
    if (!userId) return;

    try {
      const result = await chatUnreadService.getUserUnreadCounts(userId);
      if (result.success) {
        get().updateUnreadCounts(result.data, result.totalUnread);
      }
    } catch (error) {
      console.error("Error refreshing unread counts:", error);
    }
  },

  // Reset unread counts (useful for logout)
  resetUnreadCounts: () => {
    set({
      unreadCounts: {},
      totalUnreadCount: 0,
      conversations: get().conversations.map((conv) => ({
        ...conv,
        unread_count: 0,
      })),
    });
  },

  // Unsubscribe from per-conversation realtime channels
  unsubscribeFromConversationMessages: () => {
    try {
      const state = get();
      if (state.messagesSubscription) {
        supabase.removeChannel(state.messagesSubscription);
      }
      if (state.messageReadsSubscription) {
        supabase.removeChannel(state.messageReadsSubscription);
      }
      set({ messagesSubscription: null, messageReadsSubscription: null });
    } catch (e) {
      // ignore
    }
  },

  // Delete entire conversation (only for participants)
  deleteConversation: async (conversationId) => {
    try {
      if (!conversationId) {
        throw new Error("Conversation ID is required");
      }

      const state = get();
      const userId = state.currentUserId;

      if (!userId) {
        throw new Error("User must be logged in to delete conversations");
      }

      // Check if user is a participant in this conversation
      const { data: participant, error: participantError } = await supabase
        .from("conversation_participants")
        .select("id")
        .eq("conversation_id", conversationId)
        .eq("user_id", userId)
        .single();

      if (participantError && participantError.code !== "PGRST116") {
        throw participantError;
      }

      if (!participant) {
        throw new Error("You can only delete conversations you participate in");
      }

      // Remove the user from the conversation (this effectively "deletes" it for them)
      const { error: deleteError } = await supabase
        .from("conversation_participants")
        .delete()
        .eq("conversation_id", conversationId)
        .eq("user_id", userId);

      if (deleteError) throw deleteError;

      // Update local state immediately
      set((state) => ({
        conversations: state.conversations.filter(
          (conv) => conv.id !== conversationId
        ),
        currentConversation:
          state.currentConversation?.id === conversationId
            ? null
            : state.currentConversation,
        messages:
          state.currentConversation?.id === conversationId
            ? []
            : state.messages,
        unreadCounts: {
          ...state.unreadCounts,
          [conversationId]: undefined,
        },
        totalUnreadCount: Math.max(
          0,
          state.totalUnreadCount - (state.unreadCounts[conversationId] || 0)
        ),
      }));

      // Unsubscribe from channels if this was the active conversation
      if (state.currentConversation?.id === conversationId) {
        get().unsubscribeFromConversationMessages();
      }

      return { success: true, message: "Conversation deleted successfully" };
    } catch (error) {
      console.error("Error deleting conversation:", error);
      return { success: false, error: error.message };
    }
  },

  // Remove a participant from conversation (only conversation creator can do this)
  removeParticipant: async (conversationId, participantUserId) => {
    try {
      if (!conversationId || !participantUserId) {
        throw new Error("Conversation ID and participant user ID are required");
      }

      const state = get();
      const currentUserId = state.currentUserId;

      if (!currentUserId) {
        throw new Error("User must be logged in to remove participants");
      }

      // Prevent removing yourself (use deleteConversation for that)
      if (participantUserId === currentUserId) {
        throw new Error("Use delete conversation to leave the chat");
      }

      // Get conversation info to check if current user can remove participants
      const { data: conversation, error: convError } = await supabase
        .from("conversations")
        .select("id, conversation_type")
        .eq("id", conversationId)
        .single();

      if (convError) throw convError;

      // Check if current user is a participant
      const { data: currentUserParticipant, error: currentParticipantError } =
        await supabase
          .from("conversation_participants")
          .select("id")
          .eq("conversation_id", conversationId)
          .eq("user_id", currentUserId)
          .single();

      if (
        currentParticipantError &&
        currentParticipantError.code !== "PGRST116"
      ) {
        throw currentParticipantError;
      }

      if (!currentUserParticipant) {
        throw new Error("You must be a participant to remove others");
      }

      // Remove the participant
      const { error: removeError } = await supabase
        .from("conversation_participants")
        .delete()
        .eq("conversation_id", conversationId)
        .eq("user_id", participantUserId);

      if (removeError) throw removeError;

      // Refresh conversation data to update participant list
      const { data: updatedConversation, error: fetchError } = await supabase
        .from("conversations")
        .select(
          `
          *,
          participants:conversation_participants(
            user_id,
            profiles:user_id(
              id,
              full_name,
              avatar_url,
              is_online,
              last_seen
            )
          )
        `
        )
        .eq("id", conversationId)
        .single();

      if (fetchError) {
        console.error("Error fetching updated conversation:", fetchError);
      } else {
        // Update the conversation in local state
        set((state) => ({
          conversations: state.conversations.map((conv) =>
            conv.id === conversationId
              ? { ...conv, participants: updatedConversation.participants }
              : conv
          ),
          currentConversation:
            state.currentConversation?.id === conversationId
              ? {
                  ...state.currentConversation,
                  participants: updatedConversation.participants,
                }
              : state.currentConversation,
        }));
      }

      return { success: true, message: "Participant removed successfully" };
    } catch (error) {
      console.error("Error removing participant:", error);
      return { success: false, error: error.message };
    }
  },
}));

export default useChatStore;
