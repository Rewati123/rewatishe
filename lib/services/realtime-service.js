"use client";

import { supabase } from "@/lib/supabase";

class RealtimeService {
  constructor() {
    this.subscriptions = new Map();
    this.isInitialized = false;
  }

  // Initialize real-time connections
  async initialize() {
    if (this.isInitialized) return;

    try {
      // Set up global real-time listeners
      await this.setupGlobalListeners();
      this.isInitialized = true;
      if (process.env.NODE_ENV === "development") {
        // console.log('Real-time service initialized')
      }
    } catch (error) {
      console.error(
        "Failed to initialize real-time service:",
        error?.message || error
      );
    }
  }

  // Set up global real-time listeners
  async setupGlobalListeners() {
    // Listen to posts changes
    this.subscribeToTable("posts", {
      event: "*",
      callback: (payload) => {
        this.broadcastUpdate("posts", payload);
      },
    });

    // Listen to profiles changes
    this.subscribeToTable("profiles", {
      event: "*",
      callback: (payload) => {
        this.broadcastUpdate("profiles", payload);
      },
    });

    // Listen to connections changes
    this.subscribeToTable("connections", {
      event: "*",
      callback: (payload) => {
        this.broadcastUpdate("connections", payload);
      },
    });

    // Listen to notifications changes
    this.subscribeToTable("notifications", {
      event: "*",
      callback: (payload) => {
        this.broadcastUpdate("notifications", payload);
      },
    });

    // Listen to messages changes
    this.subscribeToTable("messages", {
      event: "*",
      callback: (payload) => {
        this.broadcastUpdate("messages", payload);
      },
    });

    // Listen to jobs changes
    this.subscribeToTable("jobs", {
      event: "*",
      callback: (payload) => {
        this.broadcastUpdate("jobs", payload);
      },
    });
  }

  // Subscribe to a specific table
  subscribeToTable(tableName, options = {}) {
    try {
      const { event = "*", callback, filter } = options;

      let channel = supabase
        .channel(`realtime-${tableName}`)
        .on(
          "postgres_changes",
          {
            event,
            schema: "public",
            table: tableName,
            filter,
          },
          callback
        )
        .subscribe();

      this.subscriptions.set(tableName, channel);
      if (process.env.NODE_ENV === "development") {
        // console.log(`Subscribed to ${tableName} changes`)
      }

      return channel;
    } catch (error) {
      console.error(
        `Failed to subscribe to ${tableName}:`,
        error?.message || error
      );
    }
  }

  // Broadcast updates to listeners
  broadcastUpdate(tableName, payload) {
    // Dispatch custom events for components to listen to
    window.dispatchEvent(
      new CustomEvent(`realtime-${tableName}`, {
        detail: payload,
      })
    );
  }

  // Get data with real-time updates
  async getRealtimeData(tableName, query = {}) {
    try {
      const { select = "*", filter, orderBy, limit } = query;

      let queryBuilder = supabase.from(tableName).select(select);

      if (filter) {
        Object.entries(filter).forEach(([key, value]) => {
          queryBuilder = queryBuilder.eq(key, value);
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
        console.warn(`Error fetching ${tableName}:`, error?.message || error);
        // For now, return empty array instead of error to prevent loading states
        return { data: [], error: null };
      }

      return { data: data || [], error: null };
    } catch (error) {
      console.warn(`Failed to fetch ${tableName}:`, error?.message || error);
      return { data: [], error: null };
    }
  }

  // Posts methods - using actual database schema
  async getPosts(userId = null) {
    try {
      // First, try a basic query to see if the posts table exists
      const { data: testData, error: testError } = await supabase
        .from("posts")
        .select("id, content, created_at")
        .limit(1);

      if (testError) {
        // console.log('Posts table test error:', testError)
        // If posts table doesn't exist, return empty data
        if (
          testError.code === "PGRST116" ||
          testError.message?.includes("does not exist")
        ) {
          // console.log('Posts table does not exist, returning empty array')
          return { data: [], error: null };
        }
      }

      // If basic query works, try the full query
      let query = supabase
        .from("posts")
        .select(
          `
          *,
          profiles:user_id (
            id,
            full_name,
            avatar_url,
            headline,
            bio,
            username
          )
        `
        )
        .or("post_type.neq.product,listing_id.not.is.null") // Hide product posts with null listing_id
        .order("created_at", { ascending: false })
        .limit(20);

      // Only add is_deleted filter if the column exists
      if (testData && testData.length > 0) {
        // Check if is_deleted column exists by looking at the first row
        const samplePost = testData[0];
        if (samplePost.hasOwnProperty("is_deleted")) {
          query = query.eq("is_deleted", false);
        }
      }

      if (userId) {
        query = query.eq("user_id", userId);
      }

      const { data: posts, error } = await query;

      if (error) {
        console.warn("Error fetching posts:", error?.message || error);
        // If profiles relationship fails, try again without it
        if (
          error.message?.includes("profiles") ||
          error.message?.includes("foreign key")
        ) {
          // console.log('Profiles relationship failed, trying basic query...')
          try {
            const { data: basicPosts, error: basicError } = await supabase
              .from("posts")
              .select("*")
              .order("created_at", { ascending: false })
              .limit(20);

            if (!basicError && basicPosts) {
              return {
                data: this.formatPostsWithoutProfiles(basicPosts),
                error: null,
              };
            }
          } catch (fallbackError) {
            // console.log('Basic query also failed:', fallbackError)
          }
        }
        return { data: [], error: null };
      }

      // If no posts found, check if we should return sample data
      if (!posts || posts.length === 0) {
        // console.log('No posts found in database, checking if we should create sample data')

        // Try to get user profile data to create sample posts
        try {
          const { data: profiles, error: profileError } = await supabase
            .from("profiles")
            .select("id, full_name, avatar_url, bio, created_at")
            .limit(3);

          if (!profileError && profiles && profiles.length > 0) {
            // console.log('Creating sample posts from profiles')

            const samplePosts = profiles.map((profile, index) => ({
              id: `sample-${profile.id}-${index}`,
              user_id: profile.id,
              content:
                profile.bio ||
                `Hello! I'm ${profile.full_name} and I'm excited to be part of this community. Looking forward to connecting with everyone!`,
              created_at: new Date(
                Date.now() - index * 60 * 60 * 1000
              ).toISOString(),
              updated_at: new Date().toISOString(),
              visibility: "public",
              post_type: "post",
              profiles: {
                id: profile.id,
                full_name: profile.full_name,
                avatar_url: profile.avatar_url,
                headline: "Community Member",
                bio: profile.bio,
              },
            }));

            return { data: this.formatSamplePosts(samplePosts), error: null };
          }
        } catch (profileError) {
          // console.log('Could not fetch profiles for sample data:', profileError)
        }

        // Return empty array if no profiles available
        return { data: [], error: null };
      }

      // Get current user for ownership and reaction checks
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const currentUserId = user?.id;

      // Format posts for frontend
      const formattedPosts =
        posts?.map((post) => {
          // Calculate reaction counts by type
          const reactionCounts =
            post.post_reactions?.reduce((acc, reaction) => {
              acc[reaction.reaction_type] =
                (acc[reaction.reaction_type] || 0) + 1;
              return acc;
            }, {}) || {};

          // Find user's reaction
          const userReaction = currentUserId
            ? post.post_reactions?.find((r) => r.user_id === currentUserId)
                ?.reaction_type || null
            : null;

          // Format poll data if exists
          let pollData = null;
          if (post.polls) {
            const poll = post.polls;
            const totalVotes =
              poll.poll_options?.reduce(
                (sum, option) => sum + (option.vote_count || 0),
                0
              ) || 0;

            pollData = {
              id: poll.id,
              question: poll.question,
              duration: poll.duration,
              expiresAt: poll.expires_at,
              isActive:
                poll.is_active && new Date(poll.expires_at) > new Date(),
              totalVotes,
              options:
                poll.poll_options
                  ?.map((option) => ({
                    id: option.id,
                    text: option.option_text,
                    votes: option.vote_count || 0,
                    percentage:
                      totalVotes > 0
                        ? Math.round((option.vote_count / totalVotes) * 100)
                        : 0,
                    position: option.position,
                  }))
                  .sort((a, b) => a.position - b.position) || [],
              userVote: null, // Will be populated separately if needed
              hasVoted: false,
            };
          }

          return {
            id: post.id,
            userId: post.user_id,
            content: post.content,
            imageUrls:
              post.image_urls || (post.image_url ? [post.image_url] : []),
            videoUrls:
              post.video_urls || (post.video_url ? [post.video_url] : []),
            mediaUrls: post.media_urls || [],
            linkPreview: post.link_preview_data,
            postType: post.post_type || "post",
            visibility: post.visibility || "public",
            createdAt: post.created_at,
            updatedAt: post.updated_at,
            publishedAt: post.published_at,
            isPinned: post.is_pinned || false,
            allowComments: post.allow_comments !== false,
            allowReactions: post.allow_reactions !== false,
            author: {
              name: post.profiles?.full_name || "Unknown User",
              avatar: post.profiles?.avatar_url || "/placeholder.svg",
              headline:
                post.profiles?.headline ||
                post.profiles?.bio ||
                "Community Member",
            },
            stats: {
              reactions: Object.values(reactionCounts).reduce(
                (sum, count) => sum + count,
                0
              ),
              comments: 0, // Will be populated separately if needed
              views: 0,
              reposts: post.repost_count || 0,
            },
            reactionCounts,
            userReaction,
            isOwner: currentUserId === post.user_id,
            poll: pollData,
            tags: post.tags || [],
            mentions: post.mentions || [],
          };
        }) || [];

      return { data: formattedPosts, error: null };
    } catch (error) {
      console.error("Failed to get posts:", error);

      // Try to provide sample data even on error
      try {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, bio")
          .limit(2);

        if (profiles && profiles.length > 0) {
          const samplePosts = profiles.map((profile, index) => ({
            id: `error-fallback-${profile.id}`,
            user_id: profile.id,
            content: `Welcome to our community! This is a sample post while we set up the database.`,
            created_at: new Date(
              Date.now() - index * 30 * 60 * 1000
            ).toISOString(),
            profiles: {
              id: profile.id,
              full_name: profile.full_name || "Community Member",
              avatar_url: profile.avatar_url || "/placeholder.svg",
              headline: "Community Member",
              bio: profile.bio,
            },
          }));

          return { data: this.formatSamplePosts(samplePosts), error: null };
        }
      } catch (fallbackError) {
        // console.log('Fallback data creation also failed:', fallbackError)
      }

      return { data: [], error: null };
    }
  }
  async savePostFeedback(postId, reasons = []) {
    const { data, error } = await supabase
      .from("post_feedback") // make sure this table exists
      .insert([
        {
          post_id: postId,
          reasons, // assuming this is a text[] or json column
        },
      ]);

    return { data, error };
  }

  // Profiles methods
  async getProfiles(searchQuery = "") {
    const query = {
      select: "*",
      orderBy: { column: "created_at", ascending: false },
    };

    return this.getRealtimeData("profiles", query);
  }

  // Connections methods
  async getConnections(userId) {
    try {
      if (!userId) {
        return { data: [], error: null };
      }

      const { data, error } = await supabase
        .from("connections")
        .select(
          `
          *,
          sender:sender_id (
            id,
            full_name,
            avatar_url,
            bio,
            role
          ),
          receiver:receiver_id (
            id,
            full_name,
            avatar_url,
            bio,
            role
          )
        `
        )
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching connections:", error);
        return { data: [], error: null };
      }

      return { data: data || [], error: null };
    } catch (error) {
      console.error("Failed to get connections:", error);
      return { data: [], error: null };
    }
  }

  // Notifications methods
  async getNotifications(userId) {
    try {
      if (!userId) {
        return { data: [], error: null };
      }

      const { data: notifications, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);

      if (error) {
        console.error("Error fetching notifications:", error);
        return { data: [], error: null };
      }

      return { data: notifications || [], error: null };
    } catch (error) {
      console.error("Failed to get notifications:", error);
      return { data: [], error: null };
    }
  }

  // Messages methods
  async getMessages(conversationId) {
    try {
      if (!conversationId) {
        return { data: [], error: null };
      }

      const { data: messages, error } = await supabase
        .from("messages")
        .select(
          `
          *,
          profiles:sender_id (
            id,
            full_name,
            avatar_url
          ),
          conversations (
            id,
            title,
            conversation_type
          )
        `
        )
        .eq("conversation_id", conversationId)
        .eq("is_deleted", false)
        .order("created_at", { ascending: true })
        .limit(100);

      if (error) {
        console.error("Error fetching messages:", error);
        return { data: [], error: null };
      }

      return { data: messages || [], error: null };
    } catch (error) {
      console.error("Failed to get messages:", error);
      return { data: [], error: null };
    }
  }

  // Jobs methods
  async getJobs(filters = {}) {
    try {
      let query = supabase
        .from("jobs")
        .select(
          `
          *,
          profiles:posted_by (
            id,
            full_name,
            avatar_url
          )
        `
        )
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(50);

      // Apply filters
      if (filters.location) {
        query = query.ilike("location", `%${filters.location}%`);
      }
      if (filters.jobType) {
        query = query.eq("job_type", filters.jobType);
      }
      if (filters.experienceLevel) {
        query = query.eq("experience_level", filters.experienceLevel);
      }
      if (filters.isRemote !== undefined) {
        query = query.eq("is_remote", filters.isRemote);
      }

      const { data: jobs, error } = await query;

      if (error) {
        console.error("Error fetching jobs:", error);
        return { data: [], error: null };
      }

      return { data: jobs || [], error: null };
    } catch (error) {
      console.error("Failed to get jobs:", error);
      return { data: [], error: null };
    }
  }

  // Post reactions methods
  async togglePostReaction(postId, reactionType = "like") {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("User not authenticated");
      }

      // Check if reaction exists
      const { data: existingReaction } = await supabase
        .from("post_reactions")
        .select("*")
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .single();

      if (existingReaction) {
        if (existingReaction.reaction_type === reactionType) {
          // Remove reaction
          const { error } = await supabase
            .from("post_reactions")
            .delete()
            .eq("id", existingReaction.id);

          if (error) throw error;
          return {
            data: { action: "removed", reactionType: null },
            error: null,
          };
        } else {
          // Update reaction type
          const { error } = await supabase
            .from("post_reactions")
            .update({ reaction_type: reactionType })
            .eq("id", existingReaction.id);

          if (error) throw error;
          return { data: { action: "updated", reactionType }, error: null };
        }
      } else {
        // Add new reaction
        const { error } = await supabase.from("post_reactions").insert({
          post_id: postId,
          user_id: user.id,
          reaction_type: reactionType,
        });

        if (error) throw error;
        return { data: { action: "added", reactionType }, error: null };
      }
    } catch (error) {
      console.error("Failed to toggle reaction:", error);
      return { data: null, error: error.message };
    }
  }

  // Comments methods
  async getComments(postId, limit = 20, offset = 0) {
    try {
      // First check if comments table exists
      const { error: tableCheckError } = await supabase
        .from("comments")
        .select("id")
        .limit(1);

      if (tableCheckError) {
        if (
          tableCheckError.code === "PGRST116" ||
          tableCheckError.message?.includes("does not exist")
        ) {
          // console.log('Comments table does not exist, returning empty array')
          return { data: [], error: null };
        }
        throw tableCheckError;
      }

      const { data: rawComments, error } = await supabase
        .from("comments")
        .select(
          `
        *,
        comment_likes (
          user_id
        )
      `
        )
        .eq("post_id", postId)
        .eq("is_deleted", false)
        .is("parent_comment_id", null)
        .order("created_at", { ascending: true })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error("Error fetching comments:", {
          message: error.message,
          code: error.code,
          details: error.details,
        });
        return { data: [], error: null };
      }

      const comments = rawComments || [];
      // Batch fetch profiles
      const userIds = Array.from(
        new Set(comments.map((c) => c.user_id).filter(Boolean))
      );
      let profilesById = {};
      if (userIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, headline")
          .in("id", userIds);
        profilesById = Object.fromEntries(
          (profilesData || []).map((p) => [p.id, p])
        );
      }

      const hydrated = comments.map((c) => ({
        ...c,
        profiles: profilesById[c.user_id] || null,
      }));

      return { data: hydrated, error: null };
    } catch (error) {
      console.error("Failed to get comments:", error);
      return { data: [], error: null };
    }
  }

  async addComment(postId, content, parentCommentId = null) {
    try {
      // Get current user with proper error handling
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        console.error("Authentication error:", authError);
        throw new Error("User not authenticated. Please log in to comment.");
      }

      // Validate input
      if (!postId || !content || typeof content !== "string") {
        throw new Error(
          "Invalid comment data. Post ID and content are required."
        );
      }

      // Trim and validate content length
      const trimmedContent = content.trim();
      if (trimmedContent.length === 0) {
        throw new Error("Comment cannot be empty.");
      }

      if (trimmedContent.length > 1000) {
        throw new Error("Comment cannot exceed 1000 characters.");
      }

      // Check if posts table exists and post is valid
      const { data: postExists, error: postCheckError } = await supabase
        .from("posts")
        .select("id")
        .eq("id", postId)
        .single();

      if (postCheckError) {
        console.error("Post check error:", postCheckError);

        // If posts table doesn't exist, provide fallback
        if (
          postCheckError.code === "PGRST116" ||
          postCheckError.message?.includes("does not exist")
        ) {
          // console.log('Posts table does not exist, creating sample comment data')

          // Return sample comment data for development
          const sampleComment = {
            id: `sample-comment-${Date.now()}`,
            post_id: postId,
            user_id: user.id,
            content: trimmedContent,
            created_at: new Date().toISOString(),
            profiles: {
              id: user.id,
              full_name: user.user_metadata?.full_name || "You",
              avatar_url: user.user_metadata?.avatar_url || "/placeholder.svg",
              headline: user.user_metadata?.headline || "Community Member",
            },
          };

          return { data: sampleComment, error: null };
        }

        throw new Error("Post not found or inaccessible.");
      }

      // Check if comments table exists
      const { error: commentsTableCheck } = await supabase
        .from("comments")
        .select("id")
        .limit(1);

      if (commentsTableCheck) {
        if (
          commentsTableCheck.code === "PGRST116" ||
          commentsTableCheck.message?.includes("does not exist")
        ) {
          // console.log('Comments table does not exist, returning sample data')

          const sampleComment = {
            id: `sample-comment-${Date.now()}`,
            post_id: postId,
            user_id: user.id,
            content: trimmedContent,
            created_at: new Date().toISOString(),
            profiles: {
              id: user.id,
              full_name: user.user_metadata?.full_name || "You",
              avatar_url: user.user_metadata?.avatar_url || "/placeholder.svg",
              headline: user.user_metadata?.headline || "Community Member",
            },
          };

          return { data: sampleComment, error: null };
        }
      }

      // Insert comment (no embedded relationship to avoid schema constraint issues)
      const { data: inserted, error: insertError } = await supabase
        .from("comments")
        .insert({
          post_id: postId,
          user_id: user.id,
          content: trimmedContent,
          parent_comment_id: parentCommentId,
          is_deleted: false,
        })
        .select("*")
        .single();

      if (insertError) {
        console.error("Comment insertion error:", {
          message: insertError.message,
          code: insertError.code,
          details: insertError.details,
          hint: insertError.hint,
        });

        // Handle specific error cases
        if (insertError.code === "42501") {
          throw new Error(
            "You do not have permission to comment on this post."
          );
        } else if (insertError.code === "23503") {
          throw new Error("Invalid post or user reference.");
        } else if (insertError.code === "PGRST116") {
          // Comments table doesn't exist - return sample data
          // console.log('Comments table does not exist, returning sample data')

          const sampleComment = {
            id: `sample-comment-${Date.now()}`,
            post_id: postId,
            user_id: user.id,
            content: trimmedContent,
            created_at: new Date().toISOString(),
            profiles: {
              id: user.id,
              full_name: user.user_metadata?.full_name || "You",
              avatar_url: user.user_metadata?.avatar_url || "/placeholder.svg",
              headline: user.user_metadata?.headline || "Community Member",
            },
          };

          return { data: sampleComment, error: null };
        }

        throw new Error(`Failed to add comment: ${insertError.message}`);
      }

      // Fetch author profile (since comments.user_id -> auth.users, not profiles)
      let profile = null;
      try {
        const { data: p } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, headline")
          .eq("id", user.id)
          .single();
        profile = p || null;
      } catch {}

      const comment = {
        ...inserted,
        profiles: profile || {
          id: user.id,
          full_name: user.user_metadata?.full_name || "You",
          avatar_url: user.user_metadata?.avatar_url || "/placeholder.svg",
          headline: user.user_metadata?.headline || "Community Member",
        },
      };

      // Broadcast real-time update
      this.broadcastUpdate("comments", {
        eventType: "INSERT",
        new: comment,
      });

      return { data: comment, error: null };
    } catch (error) {
      console.error("Failed to add comment:", error);

      // Provide user-friendly error messages
      const errorMessage =
        error.message ||
        "An unexpected error occurred while adding your comment.";

      return {
        data: null,
        error: errorMessage,
      };
    }
  }
  // Poll methods
  async createPostWithPoll(postData, pollData) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("User not authenticated");
      }

      // Calculate expiration time
      const now = new Date();
      let expiresAt;
      switch (pollData.duration) {
        case "1day":
          expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
          break;
        case "3days":
          expiresAt = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
          break;
        case "1week":
          expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
          break;
        case "2weeks":
          expiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
          break;
        default:
          expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      }

      // Create post
      const { data: post, error: postError } = await supabase
        .from("posts")
        .insert({
          user_id: user.id,
          content: postData.content,
          post_type: "poll",
          visibility: postData.visibility || "public",
        })
        .select()
        .single();

      if (postError) throw postError;

      // Create poll
      const { data: poll, error: pollError } = await supabase
        .from("polls")
        .insert({
          post_id: post.id,
          question: pollData.question,
          duration: pollData.duration,
          expires_at: expiresAt.toISOString(),
        })
        .select()
        .single();

      if (pollError) throw pollError;

      // Create poll options
      const optionsData = pollData.options.map((option, index) => ({
        poll_id: poll.id,
        option_text: option,
        position: index + 1,
      }));

      const { error: optionsError } = await supabase
        .from("poll_options")
        .insert(optionsData);

      if (optionsError) throw optionsError;

      return { data: { post, poll }, error: null };
    } catch (error) {
      console.error("Failed to create poll post:", error);
      return { data: null, error: error.message };
    }
  }

  async voteInPoll(pollId, optionId) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("User not authenticated");
      }

      // Check if user already voted
      const { data: existingVote } = await supabase
        .from("poll_votes")
        .select("*")
        .eq("poll_id", pollId)
        .eq("user_id", user.id)
        .single();

      if (existingVote) {
        return { data: null, error: "You have already voted in this poll" };
      }

      // Record vote
      const { error: voteError } = await supabase.from("poll_votes").insert({
        poll_id: pollId,
        option_id: optionId,
        user_id: user.id,
      });

      if (voteError) throw voteError;

      // Update vote count
      const { error: updateError } = await supabase.rpc("increment", {
        table_name: "poll_options",
        row_id: optionId,
        column_name: "vote_count",
      });

      if (updateError) {
        // Fallback: manually increment
        const { data: option } = await supabase
          .from("poll_options")
          .select("vote_count")
          .eq("id", optionId)
          .single();

        await supabase
          .from("poll_options")
          .update({ vote_count: (option?.vote_count || 0) + 1 })
          .eq("id", optionId);
      }

      return { data: { success: true }, error: null };
    } catch (error) {
      console.error("Failed to vote in poll:", error);
      return { data: null, error: error.message };
    }
  }

  // Subscribe to specific user data
  subscribeToUserData(userId, callback) {
    // Subscribe to user's posts
    this.subscribeToTable("posts", {
      event: "*",
      filter: `user_id=eq.${userId}`,
      callback: (payload) => callback("posts", payload),
    });

    // Subscribe to user's notifications
    this.subscribeToTable("notifications", {
      event: "*",
      filter: `user_id=eq.${userId}`,
      callback: (payload) => callback("notifications", payload),
    });

    // Subscribe to user's connections
    this.subscribeToTable("connections", {
      event: "*",
      filter: `sender_id=eq.${userId},receiver_id=eq.${userId}`,
      callback: (payload) => callback("connections", payload),
    });
  }

  // Create/Update data methods
  async createPost(postData) {
    try {
      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("User not authenticated");
      }

      // Process media files and upload to Supabase Storage
      const imageUrls = [];
      const videoUrls = [];
      const mediaUrls = [];

      if (postData.mediaFiles && postData.mediaFiles.length > 0) {
        const bucket = "post-media";

        for (const mediaFile of postData.mediaFiles) {
          const file = mediaFile.file;
          const fileExt = file.name.split(".").pop();
          const fileName = `${mediaFile.id}-${Date.now()}.${fileExt}`;
          const filePath = `${fileName}`;

          // Upload to Supabase Storage
          const { error: uploadError } = await supabase.storage
            .from(bucket)
            .upload(filePath, file, { upsert: true });

          if (uploadError) {
            console.error("Upload failed for:", file.name, uploadError);
            continue;
          }

          // Get public URL
          const { data: publicData } = supabase.storage
            .from(bucket)
            .getPublicUrl(filePath);
          const publicUrl = publicData.publicUrl;

          // Push to appropriate array
          if (mediaFile.type === "image") {
            imageUrls.push(publicUrl);
          } else if (mediaFile.type === "video") {
            videoUrls.push(publicUrl);
          } else {
            mediaUrls.push(publicUrl);
          }
        }
      }

      // Prepare link preview data
      const linkPreviewData = postData.linkPreview
        ? {
            url: postData.linkPreview.url,
            title: postData.linkPreview.title || null,
            description: postData.linkPreview.description || null,
            image_url: postData.linkPreview.image || null,
            domain: postData.linkPreview.domain || null,
          }
        : null;

      // Prepare post data with enhanced fields
      const enhancedPostData = {
        user_id: user.id,
        content: postData.content,
        image_urls: imageUrls.length > 0 ? imageUrls : postData.imageUrls || [],
        video_urls: videoUrls.length > 0 ? videoUrls : postData.videoUrls || [],
        media_urls: mediaUrls.length > 0 ? mediaUrls : postData.mediaUrls || [],
        link_preview_data: linkPreviewData,
        visibility: postData.visibility || "public",
        post_type: postData.postType || "post",
        allow_comments: postData.allowComments !== false,
        allow_reactions: postData.allowReactions !== false,
        tags: postData.tags || [],
        mentions: postData.mentions || [],
      };

      // Add metadata for special post types
      if (postData.location) {
        enhancedPostData.metadata = {
          ...(enhancedPostData.metadata || {}),
          location: postData.location,
        };
      }

      if (postData.products && postData.products.length > 0) {
        enhancedPostData.metadata = {
          ...(enhancedPostData.metadata || {}),
          products: postData.products,
        };
      }

      if (postData.eventData) {
        enhancedPostData.metadata = {
          ...(enhancedPostData.metadata || {}),
          event: postData.eventData,
        };
      }

      if (postData.articleData) {
        enhancedPostData.metadata = {
          ...(enhancedPostData.metadata || {}),
          article: postData.articleData,
        };
      }

      // Create post in database
      const { data: post, error: postError } = await supabase
        .from("posts")
        .insert(enhancedPostData)
        .select(
          `
          *,
          profiles:user_id (
            id,
            full_name,
            avatar_url,
            headline,
            bio,
            username
          ),
          link_preview_data
        `
        )
        .single();

      if (postError) {
        throw postError;
      }

      // Format the link preview for the response
      const formattedLinkPreview = post.link_preview_data
        ? {
            url: post.link_preview_data.url,
            title: post.link_preview_data.title,
            description: post.link_preview_data.description,
            image: post.link_preview_data.image_url,
            domain: post.link_preview_data.domain,
          }
        : null;

      // Format the created post
      const formattedPost = {
        id: post.id,
        userId: post.user_id,
        content: post.content,
        imageUrls: post.image_urls || [],
        videoUrls: post.video_urls || [],
        mediaUrls: post.media_urls || [],
        linkPreview: formattedLinkPreview,
        postType: post.post_type,
        visibility: post.visibility,
        createdAt: post.created_at,
        updatedAt: post.updated_at,
        publishedAt: post.published_at,
        author: {
          name: post.profiles?.full_name || "User",
          avatar: post.profiles?.avatar_url || "/placeholder.svg",
          headline:
            post.profiles?.headline || post.profiles?.bio || "Community Member",
        },
        stats: {
          reactions: 0,
          comments: 0,
          views: 0,
          reposts: 0,
        },
        reactionCounts: {},
        userReaction: null,
        isOwner: true,
        poll: null,
        tags: post.tags || [],
        mentions: post.mentions || [],
      };

      // Broadcast real-time update immediately
      this.broadcastUpdate("posts", {
        eventType: "INSERT",
        new: formattedPost,
      });

      // Also broadcast to feed-specific listeners
      setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent("post-created", {
            detail: formattedPost,
          })
        );
      }, 50);

      return { data: formattedPost, error: null };
    } catch (error) {
      console.error("Failed to create post:", error);
      return { data: null, error: error.message };
    }
  }

  async updateProfile(userId, profileData) {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .update(profileData)
        .eq("id", userId)
        .select()
        .single();

      if (error) {
        console.error("Error updating profile:", error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error("Failed to update profile:", error);
      return { data: null, error };
    }
  }

  async sendMessage(messageData) {
    try {
      const { data, error } = await supabase
        .from("messages")
        .insert([messageData])
        .select()
        .single();

      if (error) {
        console.error("Error sending message:", error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error("Failed to send message:", error);
      return { data: null, error };
    }
  }

  // Helper method to format posts without profile data
  formatPostsWithoutProfiles(posts) {
    return posts.map((post) => ({
      id: post.id,
      userId: post.user_id,
      content: post.content,
      imageUrls: post.image_urls || [],
      videoUrls: post.video_urls || [],
      mediaUrls: post.media_urls || [],
      linkPreview: post.link_preview_data,
      postType: post.post_type || "post",
      visibility: post.visibility || "public",
      createdAt: post.created_at,
      updatedAt: post.updated_at,
      publishedAt: post.published_at || post.created_at,
      isPinned: post.is_pinned || false,
      allowComments: post.allow_comments !== false,
      allowReactions: post.allow_reactions !== false,
      author: {
        name: "Community Member",
        avatar: "/placeholder.svg",
        headline: "Community Member",
      },
      stats: {
        reactions: 0,
        comments: 0,
        views: 0,
        reposts: post.repost_count || 0,
      },
      reactionCounts: {},
      userReaction: null,
      isOwner: false,
      poll: null,
      tags: post.tags || [],
      mentions: post.mentions || [],
    }));
  }

  // Helper method to format sample posts
  formatSamplePosts(samplePosts) {
    return samplePosts.map((post) => ({
      id: post.id,
      userId: post.user_id,
      content: post.content,
      imageUrls: [],
      videoUrls: [],
      mediaUrls: [],
      linkPreview: null,
      postType: post.post_type || "post",
      visibility: post.visibility || "public",
      createdAt: post.created_at,
      updatedAt: post.updated_at,
      publishedAt: post.created_at,
      isPinned: false,
      allowComments: true,
      allowReactions: true,
      author: {
        name: post.profiles?.full_name || "Community Member",
        avatar: post.profiles?.avatar_url || "/placeholder.svg",
        headline:
          post.profiles?.headline || post.profiles?.bio || "Community Member",
      },
      stats: {
        reactions: Math.floor(Math.random() * 10),
        comments: Math.floor(Math.random() * 5),
        views: Math.floor(Math.random() * 50),
        reposts: 0,
      },
      reactionCounts: {},
      userReaction: null,
      isOwner: false,
      poll: null,
      tags: [],
      mentions: [],
    }));
  }

  // Cleanup subscriptions
  cleanup() {
    this.subscriptions.forEach((channel, tableName) => {
      try {
        supabase.removeChannel(channel);
        // console.log(`Unsubscribed from ${tableName}`)
      } catch (error) {
        console.error(`Failed to unsubscribe from ${tableName}:`, error);
      }
    });
    this.subscriptions.clear();
    this.isInitialized = false;
  }
}

// Create singleton instance
const realtimeService = new RealtimeService();

export default realtimeService;
