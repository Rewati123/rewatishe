import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";
import { supabase } from "@/lib/supabase";

/**
 * Realtime Follow Store
 * Manages follow/connection system with Zustand and real-time updates via Supabase
 */
export const useFollowStore = create(
  subscribeWithSelector((set, get) => ({
    // State
    following: [],
    followers: [],
    followRequests: {
      sent: [],
      received: [],
    },
    suggestions: [],
    searchResults: [],
    followingCount: 0,
    followersCount: 0,
    pendingRequestsCount: 0,
    loading: false,
    error: null,
    isRealTimeConnected: false,
    lastSync: null,
    userId: null,

    // Search and filter state
    searchQuery: "",
    sortBy: "recent", // recent, name, mutual_connections
    filterBy: "all", // all, verified, business

    // Real-time subscription
    subscription: null,

    // Actions
    setLoading: (loading) => set({ loading }),
    setError: (error) => set({ error }),
    clearError: () => set({ error: null }),
    setSearchQuery: (query) => set({ searchQuery: query }),
    setSortBy: (sortBy) => set({ sortBy }),
    setFilterBy: (filterBy) => set({ filterBy }),

    /**
     * Initialize follow system for user with realtime
     */
    initializeFollow: async (userId) => {
      if (!userId) {
        return;
      }

      const state = get();
      if (state.loading) return;

      set({ loading: true, error: null, userId });

      try {
        // Fetch all follow data in parallel
        await Promise.allSettled([
          get().fetchFollowing(userId),
          get().fetchFollowers(userId),
          get().fetchFollowRequests(userId),
          get().fetchSuggestions(userId),
        ]);

        // Subscribe to real-time updates
        get().subscribeToRealTime(userId);

        set({ lastSync: new Date() });
      } catch (error) {
        set({ error: error.message });
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Fetch users that current user is following
     */
    fetchFollowing: async (userId) => {
      try {
        const { data: followingData, error } = await supabase
          .from("connections")
          .select(
            `
            id,
            receiver_id,
            status,
            created_at,
            receiver:profiles!connections_receiver_id_fkey (
              id,
              username,
              full_name,
              avatar_url,
              occupation,
              is_verified,
              location
            )
          `
          )
          .eq("sender_id", userId)
          .eq("status", "accepted")
          .order("created_at", { ascending: false });

        if (error) throw error;

        const following =
          followingData?.map((item) => ({
            connection_id: item.id,
            user: item.receiver,
            followed_at: item.created_at,
          })) || [];

        set({
          following,
          followingCount: following.length,
        });

        return following;
      } catch (error) {
        throw error;
      }
    },

    /**
     * Fetch users following current user
     */
    fetchFollowers: async (userId) => {
      try {
        const { data: followersData, error } = await supabase
          .from("connections")
          .select(
            `
            id,
            sender_id,
            status,
            created_at,
            sender:profiles!connections_sender_id_fkey (
              id,
              username,
              full_name,
              avatar_url,
              occupation,
              is_verified,
              location,
              follower_count,
              following_count
            )
          `
          )
          .eq("receiver_id", userId)
          .eq("status", "accepted")
          .order("created_at", { ascending: false });

        if (error) throw error;

        const followers =
          followersData?.map((item) => ({
            connection_id: item.id,
            user: item.sender,
            followed_at: item.created_at,
          })) || [];

        set({
          followers,
          followersCount: followers.length,
        });

        return followers;
      } catch (error) {
        // console.error('Error fetching followers:', error)
        throw error;
      }
    },

    /**
     * Fetch follow requests
     */
    fetchFollowRequests: async (userId) => {
      try {
        // Fetch sent requests
        const { data: sentRequests, error: sentError } = await supabase
          .from("connections")
          .select(
            `
            id,
            receiver_id,
            created_at,
            message,
            receiver:profiles!connections_receiver_id_fkey (
              id,
              username,
              full_name,
              avatar_url,
              occupation,
              is_verified
            )
          `
          )
          .eq("sender_id", userId)
          .eq("status", "pending")
          .order("created_at", { ascending: false });

        if (sentError) throw sentError;

        // Fetch received requests
        const { data: receivedRequests, error: receivedError } = await supabase
          .from("connections")
          .select(
            `
            id,
            sender_id,
            created_at,
            message,
            sender:profiles!connections_sender_id_fkey (
              id,
              username,
              full_name,
              avatar_url,
              occupation,
              is_verified
            )
          `
          )
          .eq("receiver_id", userId)
          .eq("status", "pending")
          .order("created_at", { ascending: false });

        if (receivedError) throw receivedError;

        const followRequests = {
          sent:
            sentRequests?.map((item) => ({
              connection_id: item.id,
              user: item.receiver,
              requested_at: item.created_at,
              message: item.message,
            })) || [],
          received:
            receivedRequests?.map((item) => ({
              connection_id: item.id,
              user: item.sender,
              requested_at: item.created_at,
              message: item.message,
            })) || [],
        };

        const pendingRequestsCount =
          followRequests.sent.length + followRequests.received.length;

        set({
          followRequests,
          pendingRequestsCount,
        });

        return followRequests;
      } catch (error) {
        throw error;
      }
    },

    /**
     * Fetch follow suggestions
     */
    fetchSuggestions: async (userId, limit = 20) => {
      try {
        // Get users not already connected and not self
        const { data: suggestions, error } = await supabase
          .from("profiles")
          .select(
            `
            id,
            username,
            full_name,
            avatar_url,
            occupation,
            is_verified,
            location
          `
          )
          .neq("id", userId)
          .limit(limit);

        if (error) throw error;

        // Filter out already connected users
        const state = get();
        const connectedUserIds = new Set([
          ...state.following.map((f) => f.user.id),
          ...state.followers.map((f) => f.user.id),
          ...state.followRequests.sent.map((r) => r.user.id),
          ...state.followRequests.received.map((r) => r.user.id),
        ]);

        const filteredSuggestions =
          suggestions?.filter((user) => !connectedUserIds.has(user.id)) || [];

        set({
          suggestions: filteredSuggestions,
        });

        return filteredSuggestions;
      } catch (error) {
        throw error;
      }
    },

    /**
     * Send follow request
     */
    sendFollowRequest: async (receiverId, message = "") => {
      const state = get();
      if (!state.userId) {
        throw new Error("User not authenticated");
      }

      set({ loading: true, error: null });

      try {
        // Check if already connected or request exists
        const { data: existing, error: checkError } = await supabase
          .from("connections")
          .select("id, status")
          .eq("sender_id", state.userId)
          .eq("receiver_id", receiverId)
          .single();

        if (existing && !checkError) {
          if (existing.status === "accepted") {
            throw new Error("Already following this user");
          }
          if (existing.status === "pending") {
            throw new Error("Follow request already sent");
          }
        }

        // Send follow request
        const { data: newRequest, error: insertError } = await supabase
          .from("connections")
          .insert([
            {
              sender_id: state.userId,
              receiver_id: receiverId,
              status: "pending",
              message,
              created_at: new Date().toISOString(),
            },
          ])
          .select(
            `
            id,
            receiver_id,
            created_at,
            message,
            receiver:profiles!connections_receiver_id_fkey (
              id,
              username,
              full_name,
              avatar_url,
              occupation,
              is_verified
            )
          `
          )
          .single();

        if (insertError) throw insertError;

        return { success: true, data: newRequest };
      } catch (error) {
        set({ error: error.message });
        return { success: false, error: error.message };
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Accept follow request
     */
    acceptFollowRequest: async (connectionId) => {
      const state = get();
      if (!state.userId) {
        throw new Error("User not authenticated");
      }

      set({ loading: true, error: null });

      try {
        const { data: acceptedConnection, error } = await supabase
          .from("connections")
          .update({
            status: "accepted",
            updated_at: new Date().toISOString(),
          })
          .eq("id", connectionId)
          .eq("receiver_id", state.userId) // Ensure user can only accept their own requests
          .select(
            `
            id,
            sender_id,
            created_at,
            sender:profiles!connections_sender_id_fkey (
              id,
              username,
              full_name,
              avatar_url,
              occupation,
              is_verified
            )
          `
          )
          .single();

        if (error) throw error;

        return { success: true, data: acceptedConnection };
      } catch (error) {
        set({ error: error.message });
        return { success: false, error: error.message };
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Reject/decline follow request
     */
    rejectFollowRequest: async (connectionId) => {
      const state = get();
      if (!state.userId) {
        throw new Error("User not authenticated");
      }

      set({ loading: true, error: null });

      try {
        const { error } = await supabase
          .from("connections")
          .delete()
          .eq("id", connectionId)
          .eq("receiver_id", state.userId); // Ensure user can only reject their own requests

        if (error) throw error;

        return { success: true };
      } catch (error) {
        set({ error: error.message });
        return { success: false, error: error.message };
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Withdraw sent follow request
     */
    withdrawFollowRequest: async (connectionId) => {
      const state = get();
      if (!state.userId) {
        throw new Error("User not authenticated");
      }

      set({ loading: true, error: null });

      try {
        const { error } = await supabase
          .from("connections")
          .delete()
          .eq("id", connectionId)
          .eq("sender_id", state.userId); // Ensure user can only withdraw their own requests

        if (error) throw error;

        return { success: true };
      } catch (error) {
        set({ error: error.message });
        return { success: false, error: error.message };
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Unfollow user
     */
    unfollowUser: async (connectionId) => {
      const state = get();
      if (!state.userId) {
        throw new Error("User not authenticated");
      }

      set({ loading: true, error: null });

      try {
        const { error } = await supabase
          .from("connections")
          .delete()
          .eq("id", connectionId)
          .eq("sender_id", state.userId); // Ensure user can only unfollow their own connections

        if (error) throw error;

        return { success: true };
      } catch (error) {
        set({ error: error.message });
        return { success: false, error: error.message };
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Remove follower
     */
    removeFollower: async (connectionId) => {
      const state = get();
      if (!state.userId) {
        throw new Error("User not authenticated");
      }

      set({ loading: true, error: null });

      try {
        const { error } = await supabase
          .from("connections")
          .delete()
          .eq("id", connectionId)
          .eq("receiver_id", state.userId); // Ensure user can only remove their own followers

        if (error) throw error;

        return { success: true };
      } catch (error) {
        set({ error: error.message });
        return { success: false, error: error.message };
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Search users
     */
    searchUsers: async (query, limit = 20) => {
      if (!query || query.trim().length < 2) {
        set({ searchResults: [] });
        return { success: true, data: [] };
      }

      const state = get();
      set({ loading: true, error: null });

      try {
        const searchTerm = `%${query.trim()}%`;

        const { data: results, error } = await supabase
          .from("profiles")
          .select(
            `
            id,
            username,
            full_name,
            avatar_url,
            occupation,
            is_verified,
            location
          `
          )
          .or(`username.ilike.${searchTerm},full_name.ilike.${searchTerm}`)
          .neq("id", state.userId)
          .limit(limit);

        if (error) throw error;

        // Add connection status to search results
        const enrichedResults =
          results?.map((user) => {
            const isFollowing = state.following.some(
              (f) => f.user.id === user.id
            );
            const isFollower = state.followers.some(
              (f) => f.user.id === user.id
            );
            const hasSentRequest = state.followRequests.sent.some(
              (r) => r.user.id === user.id
            );
            const hasReceivedRequest = state.followRequests.received.some(
              (r) => r.user.id === user.id
            );

            return {
              ...user,
              connection_status: isFollowing
                ? "following"
                : hasSentRequest
                ? "pending_sent"
                : hasReceivedRequest
                ? "pending_received"
                : "none",
              is_mutual: isFollowing && isFollower,
            };
          }) || [];

        set({ searchResults: enrichedResults });
        return { success: true, data: enrichedResults };
      } catch (error) {
        set({ error: error.message });
        return { success: false, error: error.message };
      } finally {
        set({ loading: false });
      }
    },

    /**
     * Subscribe to real-time follow updates
     */
    subscribeToRealTime: (userId) => {
      if (!userId) return;

      try {
        // Unsubscribe from existing subscription
        get().unsubscribeFromRealTime();

        // Subscribe to connections changes for this user
        const subscription = supabase
          .channel(`follow_realtime_${userId}`)
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "connections",
              filter: `sender_id=eq.${userId}`,
            },
            (payload) => {
              get().handleRealtimeUpdate(payload, "sent");
            }
          )
          .on(
            "postgres_changes",
            {
              event: "*",
              schema: "public",
              table: "connections",
              filter: `receiver_id=eq.${userId}`,
            },
            (payload) => {
              get().handleRealtimeUpdate(payload, "received");
            }
          )
          .subscribe();

        set({ subscription, isRealTimeConnected: true });
      } catch (error) {
        set({ error: error.message });
      }
    },

    /**
     * Handle realtime updates
     */
    handleRealtimeUpdate: async (payload, direction) => {
      const { eventType, new: newRecord, old: oldRecord } = payload;
      const state = get();

      try {
        switch (eventType) {
          case "INSERT":
            if (newRecord) {
              // Fetch complete record with user details
              await get().refreshFollowData();
            }
            break;

          case "UPDATE":
            if (newRecord) {
              // Handle status changes (pending -> accepted)
              await get().refreshFollowData();
            }
            break;

          case "DELETE":
            if (oldRecord) {
              // Remove from local state
              await get().refreshFollowData();
            }
            break;
        }

        set({ lastSync: new Date() });
      } catch (error) {
      }
    },

    /**
     * Unsubscribe from real-time updates
     */
    unsubscribeFromRealTime: () => {
      const state = get();
      if (state.subscription) {
        supabase.removeChannel(state.subscription);
        set({ subscription: null, isRealTimeConnected: false });
      }
    },

    /**
     * Check follow status with specific user
     */
    getFollowStatus: (userId) => {
      const state = get();

      const isFollowing = state.following.some((f) => f.user.id === userId);
      const isFollower = state.followers.some((f) => f.user.id === userId);
      const hasSentRequest = state.followRequests.sent.some(
        (r) => r.user.id === userId
      );
      const hasReceivedRequest = state.followRequests.received.some(
        (r) => r.user.id === userId
      );

      return {
        isFollowing,
        isFollower,
        isMutual: isFollowing && isFollower,
        hasSentRequest,
        hasReceivedRequest,
        status: isFollowing
          ? "following"
          : hasSentRequest
          ? "pending_sent"
          : hasReceivedRequest
          ? "pending_received"
          : "none",
      };
    },

    /**
     * Get follow statistics
     */
    getFollowStats: () => {
      const state = get();

      return {
        followingCount: state.followingCount,
        followersCount: state.followersCount,
        pendingRequestsCount: state.pendingRequestsCount,
        mutualConnectionsCount: state.following.filter((f) =>
          state.followers.some((follower) => follower.user.id === f.user.id)
        ).length,
        suggestionsCount: state.suggestions.length,
        lastUpdated: state.lastSync,
      };
    },

    /**
     * Get filtered and sorted results
     */
    getFilteredResults: (type = "following") => {
      const state = get();
      let items = [];

      switch (type) {
        case "following":
          items = [...state.following];
          break;
        case "followers":
          items = [...state.followers];
          break;
        case "suggestions":
          items = state.suggestions.map((user) => ({ user }));
          break;
        default:
          return [];
      }

      // Apply search filter
      if (state.searchQuery) {
        const query = state.searchQuery.toLowerCase();
        items = items.filter(
          (item) =>
            item.user?.full_name?.toLowerCase().includes(query) ||
            item.user?.username?.toLowerCase().includes(query) ||
            item.user?.occupation?.toLowerCase().includes(query)
        );
      }

      // Apply filters
      if (state.filterBy === "verified") {
        items = items.filter((item) => item.user?.is_verified);
      }

      // Apply sorting
      switch (state.sortBy) {
        case "name":
          items.sort((a, b) =>
            (a.user?.full_name || "").localeCompare(b.user?.full_name || "")
          );
          break;
        case "mutual_connections":
          // Sort by connection date since we don't have follower count
          items.sort(
            (a, b) =>
              new Date(b.followed_at || b.requested_at) -
              new Date(a.followed_at || a.requested_at)
          );
          break;
        case "recent":
        default:
          items.sort(
            (a, b) =>
              new Date(b.followed_at || b.requested_at || 0) -
              new Date(a.followed_at || a.requested_at || 0)
          );
          break;
      }

      return items;
    },

    /**
     * Refresh all follow data
     */
    refreshFollowData: async () => {
      const state = get();
      if (!state.userId) return;

      try {
        await Promise.allSettled([
          get().fetchFollowing(state.userId),
          get().fetchFollowers(state.userId),
          get().fetchFollowRequests(state.userId),
        ]);
      } catch (error) {
      }
    },

    /**
     * Reset follow store
     */
    resetFollow: () => {
      get().unsubscribeFromRealTime();
      set({
        following: [],
        followers: [],
        followRequests: { sent: [], received: [] },
        suggestions: [],
        searchResults: [],
        followingCount: 0,
        followersCount: 0,
        pendingRequestsCount: 0,
        loading: false,
        error: null,
        isRealTimeConnected: false,
        lastSync: null,
        userId: null,
        searchQuery: "",
        sortBy: "recent",
        filterBy: "all",
        subscription: null,
      });
    },
  }))
);

export default useFollowStore;
