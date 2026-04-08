"use client";

import { supabase } from "@/lib/supabase";

class ComprehensiveRealtimeService {
  constructor() {
    this.subscriptions = new Map();
    this.listeners = new Map();
    this.isInitialized = false;
  }

  // Initialize all realtime subscriptions
  async initialize() {
    if (this.isInitialized) return;

    try {
      await this.setupAllSubscriptions();
      this.isInitialized = true;
      // console.log('✅ Comprehensive realtime service initialized')
    } catch (error) {
      console.error(
        "❌ Failed to initialize comprehensive realtime service:",
        error
      );
    }
  }

  // Setup subscriptions for all tables
  async setupAllSubscriptions() {
    const tables = [
      // Chat System
      "messages",
      "message_reactions",
      "message_reads",
      "message_status",
      "conversations",
      "conversation_participants",
      "typing_indicators",

      // Community System
      "posts",
      "post_reactions",
      "comments",
      "comment_likes",
      "polls",
      "poll_options",
      "poll_votes",
      "notifications",
      "connections",
      "follows",
      "reposts",

      // User System
      "profiles",
      "addresses",
      "user_preferences",

      // Commerce System
      "shops",
      "listings",
      "orders",
      "order_items",
      "cart_items",
      "wishlist_items",
      "shop_reviews",
      "listing_reviews",
      "categories",
      "taxes",
      "delivery_zones",
      "shipping_rates",

      // Payment System
      "payments",
      "refunds",
      "vendor_payouts",
      "payment_methods",

      // Support System
      "support_tickets",
      "support_messages",
      "live_chat_sessions",

      // Analytics & AI
      "ai_rankings",
      "user_interactions",
      "product_views",
      "search_queries",
      "sales_analytics",

      // System Tables
      "slides",
      "vendor_oauth_tokens",
      "app_settings",
      "featured_products",
      "featured_shops",
    ];

    // Subscribe to all tables
    tables.forEach((table) => this.subscribeToTable(table));
  }

  // Subscribe to a specific table with comprehensive event handling
  subscribeToTable(tableName, options = {}) {
    try {
      const { filter, userId } = options;

      let channelName = `realtime-${tableName}`;
      if (userId) {
        channelName += `-${userId}`;
      }

      const channel = supabase
        .channel(channelName)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: tableName,
            filter,
          },
          (payload) => {
            this.handleTableChange(tableName, payload);
          }
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            //console.log(`✅ Subscribed to ${tableName}`)
          }
        });

      this.subscriptions.set(channelName, channel);
      return channel;
    } catch (error) {
      console.error(`❌ Failed to subscribe to ${tableName}:`, error);
    }
  }

  // Handle table changes and broadcast to listeners
  handleTableChange(tableName, payload) {
    const { eventType, new: newRecord, old: oldRecord } = payload;

    // Broadcast to global listeners
    this.broadcastUpdate(tableName, payload);

    // Handle specific table logic
    switch (tableName) {
      case "messages":
        this.handleMessageChange(payload);
        break;
      case "message_reactions":
        this.handleMessageReactionChange(payload);
        break;
      case "message_reads":
        this.handleMessageReadChange(payload);
        break;
      case "message_status":
        this.handleMessageStatusChange(payload);
        break;
      case "conversations":
        this.handleConversationChange(payload);
        break;
      case "posts":
        this.handlePostChange(payload);
        break;
      case "notifications":
        this.handleNotificationChange(payload);
        break;
      case "orders":
        this.handleOrderChange(payload);
        break;
      case "profiles":
        this.handleProfileChange(payload);
        break;
      default:
        // Generic handling for other tables
        break;
    }
  }

  // Specific handlers for different table changes
  handleMessageChange(payload) {
    const { eventType, new: message } = payload;

    if (eventType === "INSERT") {
      // New message received
      this.broadcastUpdate("new-message", { message });
      this.updateUnreadCounts(message.conversation_id);
    }
  }

  handleMessageReactionChange(payload) {
    const { eventType, new: reaction, old: oldReaction } = payload;

    this.broadcastUpdate("message-reaction-changed", {
      eventType,
      reaction: reaction || oldReaction,
    });
  }

  handleMessageReadChange(payload) {
    const { eventType, new: readStatus } = payload;

    if (eventType === "INSERT" || eventType === "UPDATE") {
      this.broadcastUpdate("message-read-updated", { readStatus });
      this.updateUnreadCounts(readStatus.conversation_id);
    }
  }

  handleMessageStatusChange(payload) {
    const { eventType, new: status } = payload;

    this.broadcastUpdate("message-status-changed", { status });
  }

  handleConversationChange(payload) {
    const { eventType, new: conversation } = payload;

    this.broadcastUpdate("conversation-updated", { conversation });
  }

  handlePostChange(payload) {
    const { eventType, new: post } = payload;

    if (eventType === "INSERT") {
      this.broadcastUpdate("new-post", { post });
    }
  }

  handleNotificationChange(payload) {
    const { eventType, new: notification } = payload;

    if (eventType === "INSERT") {
      this.broadcastUpdate("new-notification", { notification });
    }
  }

  handleOrderChange(payload) {
    const { eventType, new: order } = payload;

    this.broadcastUpdate("order-updated", { order, eventType });
  }

  handleProfileChange(payload) {
    const { eventType, new: profile } = payload;

    this.broadcastUpdate("profile-updated", { profile });
  }

  // Update unread counts for conversations
  async updateUnreadCounts(conversationId) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // Get unread count for this conversation using proper operator syntax
      const { data: messages } = await this.getRealtimeData("messages", {
        filter: {
          conversation_id: conversationId,
          "sender_id.neq": user.id,
        },
      });

      const { data: readMessages } = await this.getRealtimeData(
        "message_reads",
        {
          filter: {
            conversation_id: conversationId,
            user_id: user.id,
          },
        }
      );

      const unreadCount = (messages?.length || 0) - (readMessages?.length || 0);

      this.broadcastUpdate("unread-count-updated", {
        conversationId,
        unreadCount: Math.max(0, unreadCount),
      });
    } catch (error) {
      console.error("Error updating unread counts:", error);
    }
  }

  // Broadcast updates to listeners
  broadcastUpdate(eventName, data) {
    // Dispatch custom events
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(`realtime-${eventName}`, {
          detail: data,
        })
      );
    }

    // Call registered listeners
    const listeners = this.listeners.get(eventName) || [];
    listeners.forEach((callback) => {
      try {
        callback(data);
      } catch (error) {
        console.error(`Error in listener for ${eventName}:`, error);
      }
    });
  }

  // Register event listeners
  addEventListener(eventName, callback) {
    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, []);
    }
    this.listeners.get(eventName).push(callback);

    // Return unsubscribe function
    return () => {
      const listeners = this.listeners.get(eventName) || [];
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    };
  }

  // Remove event listeners
  removeEventListener(eventName, callback) {
    const listeners = this.listeners.get(eventName) || [];
    const index = listeners.indexOf(callback);
    if (index > -1) {
      listeners.splice(index, 1);
    }
  }

  // Subscribe to user-specific data
  subscribeToUserData(userId) {
    if (!userId) return;

    // User-specific subscriptions
    this.subscribeToTable("messages", {
      filter: `sender_id=eq.${userId}`,
    });

    this.subscribeToTable("notifications", {
      filter: `user_id=eq.${userId}`,
    });

    this.subscribeToTable("orders", {
      filter: `user_id=eq.${userId}`,
    });

    this.subscribeToTable("conversation_participants", {
      filter: `user_id=eq.${userId}`,
    });

    this.subscribeToTable("message_reads", {
      filter: `user_id=eq.${userId}`,
    });

    this.subscribeToTable("follows", {
      filter: `follower_id=eq.${userId},following_id=eq.${userId}`,
    });
  }

  // Get realtime data with subscription
  async getRealtimeData(tableName, query = {}) {
    try {
      const { select = "*", filter, orderBy, limit } = query;

      let queryBuilder = supabase.from(tableName).select(select);

      if (filter) {
        Object.entries(filter).forEach(([key, value]) => {
          // Handle different Supabase operators
          if (key.includes(".neq")) {
            const fieldName = key.replace(".neq", "");
            queryBuilder = queryBuilder.neq(fieldName, value);
          } else if (key.includes(".gt")) {
            const fieldName = key.replace(".gt", "");
            queryBuilder = queryBuilder.gt(fieldName, value);
          } else if (key.includes(".lt")) {
            const fieldName = key.replace(".lt", "");
            queryBuilder = queryBuilder.lt(fieldName, value);
          } else if (key.includes(".gte")) {
            const fieldName = key.replace(".gte", "");
            queryBuilder = queryBuilder.gte(fieldName, value);
          } else if (key.includes(".lte")) {
            const fieldName = key.replace(".lte", "");
            queryBuilder = queryBuilder.lte(fieldName, value);
          } else if (key.includes(".like")) {
            const fieldName = key.replace(".like", "");
            queryBuilder = queryBuilder.like(fieldName, value);
          } else if (key.includes(".ilike")) {
            const fieldName = key.replace(".ilike", "");
            queryBuilder = queryBuilder.ilike(fieldName, value);
          } else if (key.includes(".in")) {
            const fieldName = key.replace(".in", "");
            queryBuilder = queryBuilder.in(fieldName, value);
          } else if (key.includes(".not.is.null")) {
            const fieldName = key.replace(".not.is.null", "");
            queryBuilder = queryBuilder.not(fieldName, "is", null);
          } else if (key.includes(".is.null")) {
            const fieldName = key.replace(".is.null", "");
            queryBuilder = queryBuilder.is(fieldName, null);
          } else {
            // Default to equality
            queryBuilder = queryBuilder.eq(key, value);
          }
        });
      }

      if (orderBy) {
        queryBuilder = queryBuilder.order(orderBy.column, {
          ascending: orderBy.ascending || false,
        });
      }

      if (limit) {
        queryBuilder = queryBuilder.limit(limit);
      }

      const { data, error } = await queryBuilder;

      if (error) {
        // Only log non-auth errors in development
        if (
          process.env.NODE_ENV === "development" &&
          !error.message?.includes("JWT") &&
          !error.message?.includes("auth")
        ) {
          console.warn(`Supabase query error for ${tableName}:`, error);
        }
        return { data: [], error: null };
      }

      return { data: data || [], error: null };
    } catch (error) {
      // Only log unexpected errors in development
      if (process.env.NODE_ENV === "development") {
        console.warn(
          `Unexpected error in getRealtimeData for ${tableName}:`,
          error
        );
      }
      return { data: [], error: null };
    }
  }

  // Chat-specific methods
  async getMessages(conversationId, limit = 50) {
    return this.getRealtimeData("messages", {
      select: `
        *,
        profiles:sender_id (
          id,
          full_name,
          avatar_url
        ),
        message_reactions (
          id,
          emoji,
          user_id
        ),
        message_status (
          user_id,
          status,
          timestamp
        )
      `,
      filter: { conversation_id: conversationId },
      orderBy: { column: "created_at", ascending: true },
      limit,
    });
  }

  async getConversations(userId) {
    return this.getRealtimeData("conversations", {
      select: `
        *,
        conversation_participants!inner (
          user_id,
          profiles (
            id,
            full_name,
            avatar_url,
            is_online,
            last_seen
          )
        ),
        messages (
          id,
          content,
          created_at,
          sender_id
        )
      `,
      filter: { "conversation_participants.user_id": userId },
      orderBy: { column: "updated_at", ascending: false },
    });
  }

  // Post-specific methods
  async getPosts(userId = null, limit = 20) {
    const query = {
      select: `
        *,
        profiles:user_id (
          id,
          full_name,
          avatar_url,
          headline
        ),
        post_reactions (
          id,
          reaction_type,
          user_id
        ),
        comments (
          id,
          content,
          user_id,
          created_at
        )
      `,
      orderBy: { column: "created_at", ascending: false },
      limit,
    };

    if (userId) {
      query.filter = { user_id: userId };
    }

    return this.getRealtimeData("posts", query);
  }

  // Notification methods
  async getNotifications(userId, limit = 50) {
    return this.getRealtimeData("notifications", {
      filter: { user_id: userId },
      orderBy: { column: "created_at", ascending: false },
      limit,
    });
  }

  // Order methods
  async getOrders(userId, limit = 20) {
    return this.getRealtimeData("orders", {
      select: `
        *,
        order_items (
          *,
          listings (
            title,
            price,
            image_urls
          )
        )
      `,
      filter: { user_id: userId },
      orderBy: { column: "created_at", ascending: false },
      limit,
    });
  }

  // Profile methods
  async getProfile(userId) {
    const { data, error } = await this.getRealtimeData("profiles", {
      filter: { id: userId },
    });

    return { data: data?.[0] || null, error };
  }

  // Post creation methods
  async createPost(postData) {
    try {
      // Map camelCase to snake_case for database
      const dbData = {
        user_id: postData.userId || postData.user_id,
        content: postData.content,
        image_urls: postData.imageUrls || postData.image_urls || [],
        video_urls: postData.videoUrls || postData.video_urls || [],
        media_urls: postData.mediaUrls || postData.media_urls || [],
        visibility: postData.visibility || "public",
        post_type: postData.postType || postData.post_type || "post",
        allow_comments:
          postData.allowComments !== undefined ? postData.allowComments : true,
        allow_reactions:
          postData.allowReactions !== undefined
            ? postData.allowReactions
            : true,
        tags: postData.tags || [],
        mentions: postData.mentions || [],
        metadata: postData.metadata || {},
        link_preview_data: postData.linkPreview || postData.link_preview_data,
      };

      const { data, error } = await supabase
        .from("posts")
        .insert(dbData)
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async createPostWithPoll(postData, pollData) {
    try {
      // Map camelCase to snake_case for database
      const dbPostData = {
        user_id: postData.userId || postData.user_id,
        content: postData.content,
        image_urls: postData.imageUrls || postData.image_urls || [],
        video_urls: postData.videoUrls || postData.video_urls || [],
        media_urls: postData.mediaUrls || postData.media_urls || [],
        visibility: postData.visibility || "public",
        post_type: "poll",
        allow_comments:
          postData.allowComments !== undefined ? postData.allowComments : true,
        allow_reactions:
          postData.allowReactions !== undefined
            ? postData.allowReactions
            : true,
        tags: postData.tags || [],
        mentions: postData.mentions || [],
        metadata: postData.metadata || {},
        link_preview_data: postData.linkPreview || postData.link_preview_data,
      };

      // Create post first
      const { data: post, error: postError } = await supabase
        .from("posts")
        .insert(dbPostData)
        .select()
        .single();

      if (postError) throw postError;

      // Create poll
      const { data: poll, error: pollError } = await supabase
        .from("polls")
        .insert({
          ...pollData,
          post_id: post.id,
        })
        .select()
        .single();

      if (pollError) throw pollError;

      // Create poll options
      if (pollData.options && pollData.options.length > 0) {
        const optionsData = pollData.options.map((option, index) => ({
          poll_id: poll.id,
          option_text: option.text || option,
          position: index + 1,
          vote_count: 0,
        }));

        const { error: optionsError } = await supabase
          .from("poll_options")
          .insert(optionsData);

        if (optionsError) throw optionsError;
      }

      return { success: true, data: { post, poll } };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async togglePostReaction(postId, reactionType) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      // Check if reaction exists
      const { data: existingReaction } = await supabase
        .from("post_reactions")
        .select("id")
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .eq("reaction_type", reactionType)
        .single();

      if (existingReaction) {
        // Remove reaction
        const { error } = await supabase
          .from("post_reactions")
          .delete()
          .eq("id", existingReaction.id);

        if (error) throw error;
        return { success: true, action: "removed" };
      } else {
        // Add reaction
        const { error } = await supabase.from("post_reactions").insert({
          post_id: postId,
          user_id: user.id,
          reaction_type: reactionType,
        });

        if (error) throw error;
        return { success: true, action: "added" };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async hidePost(postId, reasons) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("User not authenticated");

      const { error } = await supabase.from("hidden_posts").insert({
        post_id: postId,
        user_id: user.id,
        reasons: reasons,
      });

      if (error) throw error;
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Cleanup all subscriptions
  cleanup() {
    this.subscriptions.forEach((channel, channelName) => {
      try {
        supabase.removeChannel(channel);
        // console.log(`✅ Unsubscribed from ${channelName}`)
      } catch (error) {
        console.error(`❌ Failed to unsubscribe from ${channelName}:`, error);
      }
    });

    this.subscriptions.clear();
    this.listeners.clear();
    this.isInitialized = false;
    // console.log('✅ Comprehensive realtime service cleaned up')
  }

  // Get subscription status
  getSubscriptionStatus() {
    const status = {};
    this.subscriptions.forEach((channel, channelName) => {
      status[channelName] = channel.state;
    });
    return status;
  }

  // Reconnect all subscriptions
  async reconnect() {
    // console.log('🔄 Reconnecting realtime subscriptions...')
    this.cleanup();
    await this.initialize();
  }
}

// Create singleton instance
const comprehensiveRealtimeService = new ComprehensiveRealtimeService();

export default comprehensiveRealtimeService;
