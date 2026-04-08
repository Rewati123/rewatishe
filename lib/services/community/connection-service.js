import { supabase } from "@/lib/supabase";
import { connectionDeduplicator } from "@/lib/utils/request-deduplication";

/**
 * Connection Service
 * Handles all connection-related operations with Supabase
 */
class ConnectionService {
  constructor() {
    this.supabase = supabase;
  }

  /**
   * Get accepted connections count
   * @returns {Promise<{success: boolean, data?: number, error?: string}>}
   */
  async getAcceptedConnectionsCount(targetUserId = null) {
    try {
      let userId = targetUserId;
      if (!userId) {
        const {
          data: { user },
        } = await this.supabase.auth.getUser();
        if (!user) {
          return { success: false, error: "User not authenticated" };
        }
        userId = user.id;
      }

      const { count, error } = await this.supabase
        .from("connections")
        .select("*", { count: "exact", head: true })
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: count || 0 };
    } catch (error) {
      return { success: false, error: "Failed to get connections count" };
    }
  }

  /**
   * Get all connection history for filtering suggestions
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async getAllConnectionHistory() {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      const { data, error } = await this.supabase
        .from("connections")
        .select("sender_id, receiver_id, status")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (error) {
      return { success: false, error: "Failed to get connection history" };
    }
  }

  /**
   * Send a connection request to another user
   * @param {string} receiverId - ID of the user to connect with
   * @param {string} message - Optional message with the request
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async sendConnectionRequest(receiverId, message = "") {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();

      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      if (user.id === receiverId) {
        return {
          success: false,
          error: "Cannot send connection request to yourself",
        };
      }

      // Check if connection already exists
      const { data: existingConnection, error: checkError } =
        await this.supabase
          .from("connections")
          .select("id, status")
          .or(
            `and(sender_id.eq.${user.id},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${user.id})`
          )
          .single();

      if (checkError && checkError.code !== "PGRST116") {
        return { success: false, error: checkError.message };
      }

      if (existingConnection) {
        let statusMessage;
        if (existingConnection.status === "pending") {
          statusMessage = "Connection request already sent";
        } else if (existingConnection.status === "accepted") {
          statusMessage = "Already connected";
        } else {
          statusMessage = `Connection status: ${existingConnection.status}`;
        }
        return { success: false, error: statusMessage };
      }

      // Create new connection request
      const { data, error } = await this.supabase
        .from("connections")
        .insert({
          sender_id: user.id,
          receiver_id: receiverId,
          status: "pending",
          message: message || null,
        })
        .select()
        .single();

      if (error) {
        return {
          success: false,
          error: error.message || "Failed to create connection",
        };
      }

      return { success: true, data };
    } catch (error) {
      return { success: false, error: "Failed to send connection request" };
    }
  }

  /**
   * Check connection status with another user
   * @param {string} userId - ID of the user to check connection with
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async checkConnectionStatus(userId) {
    try {
      if (!userId) {
        return { success: false, error: "User ID is required" };
      }

      const {
        data: { user },
      } = await this.supabase.auth.getUser();

      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      if (user.id === userId) {
        return { success: true, data: { status: "self" } };
      }

      // Use deduplication for connection status checks
      const cacheKey = `connection-status-${user.id}-${userId}`;
      return await connectionDeduplicator.request(
        cacheKey,
        async () => {
          return this._performConnectionStatusCheck(user.id, userId);
        },
        10000
      ); // Cache for 10 seconds
    } catch (error) {
      return { success: false, error: "Failed to check connection status" };
    }
  }

  async _performConnectionStatusCheck(currentUserId, targetUserId) {
    try {
      // Check if connection exists (either direction)
      let connections = null;
      let error = null;

      try {
        // Method 1: Using or clause
        const result1 = await this.supabase
          .from("connections")
          .select("id, status, sender_id, receiver_id")
          .or(
            `and(sender_id.eq.${currentUserId},receiver_id.eq.${targetUserId}),and(sender_id.eq.${targetUserId},receiver_id.eq.${currentUserId})`
          );

        connections = result1.data;
        error = result1.error;
      } catch (orError) {
        // Method 2: Fallback - two separate queries
        try {
          const [result1, result2] = await Promise.all([
            this.supabase
              .from("connections")
              .select("id, status, sender_id, receiver_id")
              .eq("sender_id", currentUserId)
              .eq("receiver_id", targetUserId),
            this.supabase
              .from("connections")
              .select("id, status, sender_id, receiver_id")
              .eq("sender_id", targetUserId)
              .eq("receiver_id", currentUserId),
          ]);

          connections = [...(result1.data || []), ...(result2.data || [])];
          error = result1.error || result2.error;
        } catch (fallbackError) {
          error = fallbackError;
        }
      }

      if (error) {
        return {
          success: false,
          error: error.message || "Failed to check connection status",
        };
      }

      const connection =
        connections && connections.length > 0 ? connections[0] : null;

      if (!connection) {
        return { success: true, data: { status: "none" } };
      }

      return { success: true, data: { status: connection.status, connection } };
    } catch (error) {
      return { success: false, error: "Failed to check connection status" };
    }
  }

  /**
   * Accept a connection request
   * @param {string} connectionId - ID of the connection to accept
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async acceptConnectionRequest(connectionId) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      const { data, error } = await this.supabase
        .from("connections")
        .update({
          status: "accepted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", connectionId)
        .eq("receiver_id", user.id) // Only receiver can accept
        .select(
          `
          *,
          sender:profiles!connections_sender_id_fkey(
            id, full_name, headline, avatar_url, gender, is_verified
          )
        `
        )
        .filter("sender.gender", "eq", true)
        .filter("sender.is_verified", "eq", true)
        .single();

      if (error) {
        return { success: false, error: error.message };
      }

      if (!data) {
        return {
          success: false,
          error: "Connection request not found or unauthorized",
        };
      }

      return { success: true, data };
    } catch (error) {
      return { success: false, error: "Failed to accept connection request" };
    }
  }

  /**
   * Reject a connection request
   * @param {string} connectionId - ID of the connection to reject
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async rejectConnectionRequest(connectionId) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      const { data, error } = await this.supabase
        .from("connections")
        .update({
          status: "rejected",
          updated_at: new Date().toISOString(),
        })
        .eq("id", connectionId)
        .eq("receiver_id", user.id) // Only receiver can reject
        .select(
          `
          *,
          sender:profiles!connections_sender_id_fkey(
            id, full_name, gender, is_verified
          )
        `
        )
        .filter("sender.gender", "eq", true)
        .filter("sender.is_verified", "eq", true)
        .single();

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data };
    } catch (error) {
      return { success: false, error: "Failed to reject connection request" };
    }
  }

  /**
   * Withdraw a sent connection request
   * @param {string} connectionId - ID of the connection to withdraw
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async withdrawConnectionRequest(connectionId) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      const { error } = await this.supabase
        .from("connections")
        .delete()
        .eq("id", connectionId)
        .eq("sender_id", user.id); // Only sender can withdraw

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: "Failed to withdraw connection request" };
    }
  }

  /**
   * Get all sent requests (including accepted/rejected)
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async getAllSentRequests() {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      const { data, error } = await this.supabase
        .from("connections")
        .select("receiver_id, status")
        .eq("sender_id", user.id);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (error) {
      return { success: false, error: "Failed to get sent requests" };
    }
  }

  /**
   * Remove an existing connection
   * @param {string} connectionId - ID of the connection to remove
   * @returns {Promise<{success: boolean, error?: string}>}
   */
  async removeConnection(connectionId) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      const { error } = await this.supabase
        .from("connections")
        .delete()
        .eq("id", connectionId)
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: "Failed to remove connection" };
    }
  }

  /**
   * Get all connections for the current user
   * @param {string} status - Connection status filter ('accepted', 'pending', 'rejected')
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async getUserConnections(status = "accepted") {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      const { data, error } = await this.supabase.rpc("get_user_connections", {
        target_user_id: user.id,
        connection_status: status,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      // Filter to show only gender=true and is_verified=true profiles
      const filteredData = (data || []).filter(
        (p) => p.gender === true && p.is_verified === true
      );
      return { success: true, data: filteredData };
    } catch (error) {
      return { success: false, error: "Failed to get connections" };
    }
  }

  /**
   * Get pending connection requests (sent and received)
   * @returns {Promise<{success: boolean, data?: {sent: Array, received: Array}, error?: string}>}
   */
  async getPendingRequests() {
    try {
      const {
        data: { user },
        error: authError,
      } = await this.supabase.auth.getUser();

      if (authError || !user) {
        return { success: false, error: "User not authenticated" };
      }

      // Get sent requests with receiver profile details
      const { data: sentRequests, error: sentError } = await this.supabase
        .from("connections")
        .select(
          `
          id,
          sender_id,
          receiver_id,
          status,
          message,
          created_at,
          receiver:receiver_id(id, full_name, avatar_url, headline, username, is_verified, gender)
        `
        )
        .eq("sender_id", user.id)
        .eq("status", "pending")
        .filter("receiver.gender", "eq", true)
        .filter("receiver.is_verified", "eq", true)
        .order("created_at", { ascending: false });

      if (sentError) {
        throw sentError;
      }

      // Get received requests with sender profile details
      const { data: receivedRequests, error: receivedError } =
        await this.supabase
          .from("connections")
          .select(
            `
          id,
          sender_id,
          receiver_id,
          status,
          message,
          created_at,
          sender:sender_id(id, full_name, avatar_url, headline, username, is_verified, gender)
        `
          )
          .eq("receiver_id", user.id)
          .eq("status", "pending")
          .filter("sender.gender", "eq", true)
          .filter("sender.is_verified", "eq", true)
          .order("created_at", { ascending: false });

      if (receivedError) {
        throw receivedError;
      }

      return {
        success: true,
        data: {
          sent: sentRequests || [],
          received: receivedRequests || [],
        },
      };
    } catch (error) {
      console.error("getPendingRequests error:", error);
      return {
        success: false,
        error: error.message || "Failed to get pending requests",
        details: error,
      };
    }
  }
  /**
   * Get connection suggestions for the current user
   * @param {number} limit - Number of suggestions to return
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async getConnectionSuggestions(limit = 10) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      const { data, error } = await this.supabase
        .from("profiles")
        .select(
          "id, full_name, avatar_url, headline, username, is_verified, gender"
        )
        .neq("id", user.id)
        .eq("gender", true)
        .eq("is_verified", true)
        .limit(limit);

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: data || [] };
    } catch (error) {
      return { success: false, error: "Failed to get connection suggestions" };
    }
  }

  /**
   * Get connection status between current user and another user
   * @param {string} userId1 - First user ID
   * @param {string} userId2 - Second user ID
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async getConnectionStatus(userId1, userId2) {
    try {
      const { data, error } = await this.supabase.rpc("get_connection_status", {
        user1_id: userId1,
        user2_id: userId2,
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return {
        success: true,
        data: data && data.length > 0 ? data[0] : null,
      };
    } catch (error) {
      return { success: false, error: "Failed to get connection status" };
    }
  }

  /**
   * Get mutual connections count between current user and another user
   * @param {string} otherUserId - Other user's ID
   * @returns {Promise<{success: boolean, data?: number, error?: string}>}
   */
  async getMutualConnectionsCount(otherUserId) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      const { data, error } = await this.supabase.rpc(
        "get_mutual_connections_count",
        {
          user1_id: user.id,
          user2_id: otherUserId,
        }
      );

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true, data: data || 0 };
    } catch (error) {
      return {
        success: false,
        error: "Failed to get mutual connections count",
      };
    }
  }

  /**
   * Search users for connections
   * @param {string} query - Search query
   * @param {number} limit - Number of results to return
   * @returns {Promise<{success: boolean, data?: Array, error?: string}>}
   */
  async searchUsers(query, limit = 20) {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      if (!query || query.trim().length < 2) {
        return { success: true, data: [] };
      }

      const { data, error } = await this.supabase
        .from("profiles")
        .select("id, full_name, occupation, avatar_url")
        .neq("id", user.id) // Exclude current user
        .or(`full_name.ilike.%${query}%,occupation.ilike.%${query}%`)
        .limit(limit);

      if (error) {
        return { success: false, error: error.message };
      }

      // Get connection status for each user
      const usersWithStatus = await Promise.all(
        (data || []).map(async (searchUser) => {
          const statusResult = await this.getConnectionStatus(
            user.id,
            searchUser.id
          );
          const mutualResult = await this.getMutualConnectionsCount(
            searchUser.id
          );

          return {
            ...searchUser,
            connection_status: statusResult.data?.status || null,
            connection_id: statusResult.data?.connection_id || null,
            is_sender: statusResult.data?.sender_id === user.id,
            mutual_count: mutualResult.data || 0,
          };
        })
      );

      return { success: true, data: usersWithStatus };
    } catch (error) {
      return { success: false, error: "Failed to search users" };
    }
  }

  /**
   * Get connection statistics for the current user
   * @returns {Promise<{success: boolean, data?: object, error?: string}>}
   */
  async getConnectionStats() {
    try {
      const {
        data: { user },
      } = await this.supabase.auth.getUser();
      if (!user) {
        return { success: false, error: "User not authenticated" };
      }

      // Get all connection counts
      const [connectionsResult, pendingResult] = await Promise.all([
        this.getUserConnections("accepted"),
        this.getPendingRequests(),
      ]);

      if (!connectionsResult.success || !pendingResult.success) {
        return {
          success: false,
          error: "Failed to get connection statistics",
        };
      }

      const stats = {
        total_connections: connectionsResult.data?.length || 0,
        pending_sent: pendingResult.data?.sent?.length || 0,
        pending_received: pendingResult.data?.received?.length || 0,
        total_pending:
          (pendingResult.data?.sent?.length || 0) +
          (pendingResult.data?.received?.length || 0),
      };

      return { success: true, data: stats };
    } catch (error) {
      return { success: false, error: "Failed to get connection statistics" };
    }
  }
}

// Export singleton instance
export const connectionService = new ConnectionService();
export default connectionService;
