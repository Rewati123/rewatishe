"use client";

import { supabase } from "@/lib/supabase";

// Use the main supabase client for consistency

/**
 * Chat Unread Count Service
 * Handles fetching and managing unread message counts
 */
class ChatUnreadService {
  /**
   * Get unread message count for all conversations of a user
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Result with unread counts by conversation
   */
  async getUserUnreadCounts(userId) {
    try {
      if (!userId) {
        throw new Error("User ID is required");
      }

      // Get all conversations the user participates in
      const { data: participantData, error: participantError } = await supabase
        .from("conversation_participants")
        .select("conversation_id")
        .eq("user_id", userId);

      if (participantError) {
        // Handle CORS errors gracefully
        if (
          participantError.message?.includes("CORS") ||
          participantError.message?.includes("fetch")
        ) {
          console.warn("CORS error in chat service, returning empty counts");
          return {
            success: true,
            data: {},
            totalUnread: 0,
            message: "Chat service temporarily unavailable",
          };
        }
        // Handle missing table gracefully
        if (
          participantError.code === "42P01" ||
          (participantError.message?.includes("relation") &&
            participantError.message?.includes("does not exist"))
        ) {
          console.warn("Chat tables not available, returning empty counts");
          return {
            success: true,
            data: {},
            totalUnread: 0,
            message: "Chat system not initialized",
          };
        }
        throw participantError;
      }

      if (!participantData || participantData.length === 0) {
        return {
          success: true,
          data: {},
          totalUnread: 0,
          message: "No conversations found",
        };
      }

      const conversationIds = (participantData || []).map(
        (p) => p.conversation_id
      );

      // Get unread counts for each conversation
      const unreadCounts = {};
      let totalUnread = 0;

      for (const conversationId of conversationIds) {
        const count = await this.getConversationUnreadCount(
          conversationId,
          userId
        );
        if (count > 0) {
          unreadCounts[conversationId] = count;
          totalUnread += count;
        }
      }

      return {
        success: true,
        data: unreadCounts,
        totalUnread,
        message: "Unread counts fetched successfully",
      };
    } catch (error) {
      const errorMsg = error?.message || "Unknown error";

      // Handle CORS errors gracefully
      if (
        errorMsg.includes("CORS") ||
        errorMsg.includes("fetch") ||
        errorMsg.includes("stream")
      ) {
        return {
          success: true,
          data: {},
          totalUnread: 0,
          message: "Chat service temporarily unavailable",
        };
      }

      return {
        success: true,
        error: null,
        data: {},
        totalUnread: 0,
      };
    }
  }

  /**
   * Get unread message count for a specific conversation
   * @param {string} conversationId - Conversation ID
   * @param {string} userId - User ID
   * @returns {Promise<number>} Unread count
   */
  async getConversationUnreadCount(conversationId, userId) {
    try {
      if (!conversationId || !userId) {
        throw new Error("Conversation ID and User ID are required");
      }

      // Get the timestamp of the last read message for this user in this conversation
      const { data: lastReadData, error: lastReadError } = await supabase
        .from("message_reads")
        .select("read_at")
        .eq("conversation_id", conversationId)
        .eq("user_id", userId)
        .order("read_at", { ascending: false })
        .limit(1);

      if (lastReadError && lastReadError.code !== "PGRST116") {
        // Ignore "no rows" error
        console.error(
          "Error fetching last read timestamp:",
          lastReadError?.message || lastReadError
        );
      }

      const lastReadAt =
        lastReadData && lastReadData.length > 0
          ? lastReadData[0].read_at
          : null;

      // Count messages in conversation that are after the last read timestamp
      // and not sent by the current user
      let query = supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("conversation_id", conversationId)
        .neq("sender_id", userId); // Don't count own messages as unread

      if (lastReadAt) {
        query = query.gt("created_at", lastReadAt);
      }

      const { count, error } = await query;

      if (error) {
        // Handle missing table gracefully
        if (
          error.code === "42P01" ||
          (error.message?.includes("relation") &&
            error.message?.includes("does not exist"))
        ) {
          console.warn(
            "Messages table not available, returning 0 unread count"
          );
          return 0;
        }
        throw error;
      }

      return count || 0;
    } catch (error) {
      console.error("Error fetching conversation unread count:", error);
      return 0;
    }
  }

  /**
   * Get total unread message count for a user across all conversations
   * @param {string} userId - User ID
   * @returns {Promise<number>} Total unread count
   */
  async getTotalUnreadCount(userId) {
    try {
      const result = await this.getUserUnreadCounts(userId);
      return result.totalUnread || 0;
    } catch (error) {
      console.error("Error fetching total unread count:", error);
      return 0;
    }
  }

  /**
   * Mark all messages in a conversation as read
   * @param {string} conversationId - Conversation ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Result object
   */
  async markConversationAsRead(conversationId, userId) {
    try {
      if (!conversationId || !userId) {
        throw new Error("Conversation ID and User ID are required");
      }

      // Insert or update the message_reads table
      const { error } = await supabase.from("message_reads").upsert(
        {
          conversation_id: conversationId,
          user_id: userId,
          read_at: new Date().toISOString(),
        },
        {
          onConflict: "conversation_id,user_id",
        }
      );

      if (error) throw error;

      return {
        success: true,
        message: "Conversation marked as read",
      };
    } catch (error) {
      console.error("Error marking conversation as read:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Mark specific messages as read
   * @param {Array} messageIds - Array of message IDs
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Result object
   */
  async markMessagesAsRead(messageIds, userId) {
    try {
      if (!messageIds || messageIds.length === 0 || !userId) {
        return { success: true, message: "No messages to mark as read" };
      }

      // Update message_status table for each message
      const statusUpdates = messageIds.map((messageId) => ({
        message_id: messageId,
        user_id: userId,
        status: "read",
        timestamp: new Date().toISOString(),
      }));

      const { error } = await supabase
        .from("message_status")
        .upsert(statusUpdates, {
          onConflict: "message_id,user_id",
        });

      if (error) throw error;

      return {
        success: true,
        message: "Messages marked as read",
      };
    } catch (error) {
      console.error("Error marking messages as read:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Set up real-time subscription for unread count changes
   * @param {string} userId - User ID
   * @param {Function} onUnreadCountChange - Callback function
   * @returns {Function} Cleanup function
   */
  setupUnreadCountSubscription(userId, onUnreadCountChange) {
    if (!userId || typeof onUnreadCountChange !== "function") {
      console.error("Invalid parameters for unread count subscription");
      return () => {};
    }

    // Check for WebSocket availability
    if (typeof WebSocket === "undefined") {
      console.warn(
        "WebSocket not available, falling back to polling for unread counts"
      );
      // Set up polling fallback
      const pollInterval = setInterval(async () => {
        try {
          const updatedCounts = await this.getUserUnreadCounts(userId);
          onUnreadCountChange(updatedCounts);
        } catch (error) {
          console.warn("Polling error for unread counts:", error);
        }
      }, 10000); // Poll every 10 seconds

      return () => clearInterval(pollInterval);
    }

    try {
      // Subscribe to new messages
      const messageSubscription = supabase
        .channel("unread-messages")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
          },
          async (payload) => {
            const newMessage = payload.new;

            // Check if this message affects the current user's unread count
            const { data: isParticipant } = await supabase
              .from("conversation_participants")
              .select("user_id")
              .eq("conversation_id", newMessage.conversation_id)
              .eq("user_id", userId)
              .single();

            if (isParticipant && newMessage.sender_id !== userId) {
              // This is a new message in a conversation the user participates in
              // and it's not from the user themselves
              const updatedCounts = await this.getUserUnreadCounts(userId);
              onUnreadCountChange(updatedCounts);
            }
          }
        )
        .subscribe();

      // Subscribe to message reads
      const readSubscription = supabase
        .channel("message-reads")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "message_reads",
            filter: `user_id=eq.${userId}`,
          },
          async () => {
            // User read status changed, update counts
            const updatedCounts = await this.getUserUnreadCounts(userId);
            onUnreadCountChange(updatedCounts);
          }
        )
        .subscribe();

      // Return cleanup function
      return () => {
        messageSubscription.unsubscribe();
        readSubscription.unsubscribe();
      };
    } catch (error) {
      console.error("Error setting up WebSocket subscription:", error);
      // Fallback to polling if WebSocket setup fails
      const pollInterval = setInterval(async () => {
        try {
          const updatedCounts = await this.getUserUnreadCounts(userId);
          onUnreadCountChange(updatedCounts);
        } catch (pollError) {
          console.warn("Polling error for unread counts:", pollError);
        }
      }, 15000); // Poll every 15 seconds as fallback

      return () => clearInterval(pollInterval);
    }
  }
  /**
   * Get conversations with unread counts for a user
   * @param {string} userId - User ID
   * @returns {Promise<Array>} Conversations with unread counts
   */
  async getConversationsWithUnreadCounts(userId) {
    try {
      if (!userId) {
        throw new Error("User ID is required");
      }

      // Get conversation IDs where user is a participant
      const { data: participantData, error: participantError } = await supabase
        .from("conversation_participants")
        .select("conversation_id")
        .eq("user_id", userId);

      if (participantError) throw participantError;

      if (!participantData || participantData.length === 0) {
        return [];
      }

      const conversationIds = participantData.map((p) => p.conversation_id);

      // Get conversations with participants and last message info
      const { data: conversations, error: conversationsError } = await supabase
        .from("conversations")
        .select(
          `
          *,
          participants:conversation_participants(
            user_id,
            profiles(
              id,
              full_name,
              avatar_url,
              is_online,
              last_seen
            )
          )
        `
        )
        .in("id", conversationIds)
        .order("updated_at", { ascending: false });

      if (conversationsError) throw conversationsError;

      // Add unread counts, last message, and process other participant info
      const conversationsWithUnread = await Promise.all(
        (conversations || []).map(async (conversation) => {
          const unreadCount = await this.getConversationUnreadCount(
            conversation.id,
            userId
          );

          // Robust way to find the other participant
          // Ensure we filter out the current user properly and handle edge cases
          let otherParticipant = null;

          if (
            conversation.participants &&
            Array.isArray(conversation.participants)
          ) {
            // Filter out current user and take the first remaining participant
            const otherParticipants = conversation.participants.filter(
              (p) => p && p.user_id && p.user_id !== userId
            );

            if (otherParticipants.length > 0) {
              otherParticipant = otherParticipants[0];
            }
          }

          // If no other participant found, it might be a group chat or self-chat
          // In that case, use the conversation title or fallback
          let displayName = null;
          let displayAvatar = null;

          if (otherParticipant && otherParticipant.profiles) {
            displayName = otherParticipant.profiles.full_name;
            displayAvatar = otherParticipant.profiles.avatar_url;
          }

          // Get the actual last message for this conversation
          const { data: lastMessage } = await supabase
            .from("messages")
            .select("content, created_at, message_type, sender_id")
            .eq("conversation_id", conversation.id)
            .order("created_at", { ascending: false })
            .limit(1)
            .single();

          return {
            ...conversation,
            unread_count: unreadCount,
            other_participant: otherParticipant?.profiles || null,
            display_name: displayName || conversation.title || "Unknown Chat",
            display_avatar: displayAvatar,
            last_message: lastMessage?.content || null,
            last_message_content: lastMessage?.content || null,
            last_message_at: lastMessage?.created_at || conversation.updated_at,
            last_message_type: lastMessage?.message_type || "text",
          };
        })
      );

      return conversationsWithUnread;
    } catch (error) {
      return [];
    }
  }
}

// Export singleton instance
export const chatUnreadService = new ChatUnreadService();
export default chatUnreadService;
