import { create } from "zustand"
import { devtools } from "zustand/middleware"
import { connectionService } from "@/lib/services/community/connection-service"
import useAuthStore from "@/stores/authStore";
/**
 * Connection Store
 * Manages connection state using Zustand
 */
const useConnectionStore = create(
  devtools(
    (set, get) => ({
      // State
      connections: [],
      pendingRequests: {
        sent: [],
        received: [],
      },
      suggestions: [],
      searchResults: [],
      connectionStats: {
        total_connections: 0,
        pending_sent: 0,
        pending_received: 0,
        total_pending: 0,
      },

      // Loading states
      loading: {
        connections: false,
        pendingRequests: false,
        suggestions: false,
        search: false,
        stats: false,
        sendRequest: false,
        acceptRequest: false,
        rejectRequest: false,
        withdrawRequest: false,
        removeConnection: false,
      },

      // Error states
      errors: {
        connections: null,
        pendingRequests: null,
        suggestions: null,
        search: null,
        stats: null,
        sendRequest: null,
        acceptRequest: null,
        rejectRequest: null,
        withdrawRequest: null,
        removeConnection: null,
      },

      // Search state
      searchQuery: "",
      activeTab: "connections", // 'connections', 'pending', 'suggestions'

      // Actions

      /**
       * Set active tab
       */
      setActiveTab: (tab) => {
        set({ activeTab: tab })
      },

      /**
       * Set search query
       */
      setSearchQuery: (query) => {
        set({ searchQuery: query })
      },

      /**
       * Clear all errors
       */
      clearErrors: () => {
        set({
          errors: {
            connections: null,
            pendingRequests: null,
            suggestions: null,
            search: null,
            stats: null,
            sendRequest: null,
            acceptRequest: null,
            rejectRequest: null,
            withdrawRequest: null,
            removeConnection: null,
          },
        })
      },

      /**
       * Load user connections
       */
      loadConnections: async () => {
        set((state) => ({
          loading: { ...state.loading, connections: true },
          errors: { ...state.errors, connections: null },
        }))

        try {
          const result = await connectionService.getUserConnections("accepted")

          if (result.success) {
            set((state) => ({
              connections: result.data,
              loading: { ...state.loading, connections: false },
            }))
          } else {
            set((state) => ({
              loading: { ...state.loading, connections: false },
              errors: { ...state.errors, connections: result.error },
            }))
          }
        } catch (error) {
          console.error("Error loading connections:", error)
          set((state) => ({
            loading: { ...state.loading, connections: false },
            errors: { ...state.errors, connections: "Failed to load connections" },
          }))
        }
      },


  fetchConnections: async () => {
    const { profile } = useAuthStore.getState()
    if (!profile?.id) return

    set({ loading: true })
    try {
      const result = await connectionService.supabase
        .from("connections")
        .select(`
          *,
          sender:profiles!connections_sender_id_fkey(id, full_name, avatar_url, occupation),
          receiver:profiles!connections_receiver_id_fkey(id, full_name, avatar_url, occupation)
        `)
        .eq("status", "accepted")
        .or(`sender_id.eq.${profile.id},receiver_id.eq.${profile.id}`)

      if (result.data) {
        const formatted = result.data.map((conn) => {
          const otherUser =
            conn.sender_id === profile.id ? conn.receiver : conn.sender
          return {
            user_id: otherUser.id,
            full_name: otherUser.full_name,
            avatar_url: otherUser.avatar_url,
            headline: otherUser.occupation,
            connected_at: conn.created_at,
          }
        })

        set({
          connections: formatted,
          filteredConnections: formatted,
        })
      }
    } catch (e) {
      console.error("Error fetching connections", e)
    } finally {
      set({ loading: false })
    }
  },





      /**
       * Load pending requests
       */
      loadPendingRequests: async () => {
        set((state) => ({
          loading: { ...state.loading, pendingRequests: true },
          errors: { ...state.errors, pendingRequests: null },
        }))

        try {
          const result = await connectionService.getPendingRequests()

          if (result.success) {
            set((state) => ({
              pendingRequests: result.data,
              loading: { ...state.loading, pendingRequests: false },
            }))
          } else {
            set((state) => ({
              loading: { ...state.loading, pendingRequests: false },
              errors: { ...state.errors, pendingRequests: result.error },
            }))
          }
        } catch (error) {
          console.error("Error loading pending requests:", error)
          set((state) => ({
            loading: { ...state.loading, pendingRequests: false },
            errors: { ...state.errors, pendingRequests: "Failed to load pending requests" },
          }))
        }
      },

      /**
       * Load connection suggestions
       */
loadSuggestions: async (limit = 10) => {
  set((state) => ({
    loading: { ...state.loading, suggestions: true },
    errors: { ...state.errors, suggestions: null },
  }))

  try {
    const [suggestionsResult, sentResult] = await Promise.all([
      connectionService.getConnectionSuggestions(limit),
      connectionService.getAllSentRequests()
    ])

    if (suggestionsResult.success && sentResult.success) {
      const sentUserIds = sentResult.data.map(req => req.receiver_id)
      
      // Filter out users who have been contacted (sent request to)
      const filteredSuggestions = suggestionsResult.data.filter(
        suggestion => !sentUserIds.includes(suggestion.user_id)
      )

      set((state) => ({
        suggestions: filteredSuggestions,
        loading: { ...state.loading, suggestions: false },
      }))
    } else {
      set((state) => ({
        loading: { ...state.loading, suggestions: false },
        errors: { ...state.errors, suggestions: "Failed to load suggestions" },
      }))
    }
  } catch (error) {
    console.error("Error loading suggestions:", error)
    set((state) => ({
      loading: { ...state.loading, suggestions: false },
      errors: { ...state.errors, suggestions: "Failed to load suggestions" },
    }))
  }
},


      /**
       * Search users
       */
      searchUsers: async (query) => {
        if (!query || query.trim().length < 2) {
          set({ searchResults: [] })
          return
        }

        set((state) => ({
          loading: { ...state.loading, search: true },
          errors: { ...state.errors, search: null },
        }))

        try {
          const result = await connectionService.searchUsers(query)

          if (result.success) {
            set((state) => ({
              searchResults: result.data,
              loading: { ...state.loading, search: false },
            }))
          } else {
            set((state) => ({
              loading: { ...state.loading, search: false },
              errors: { ...state.errors, search: result.error },
            }))
          }
        } catch (error) {
          console.error("Error searching users:", error)
          set((state) => ({
            loading: { ...state.loading, search: false },
            errors: { ...state.errors, search: "Failed to search users" },
          }))
        }
      },

      /**
       * Send connection request
       */
      sendConnectionRequest: async (receiverId, message = "") => {
        set((state) => ({
          loading: { ...state.loading, sendRequest: true },
          errors: { ...state.errors, sendRequest: null },
        }))

        try {
          const result = await connectionService.sendConnectionRequest(receiverId, message)

          if (result.success) {
            // Update suggestions to remove the user we just sent a request to
            set((state) => ({
              suggestions: state.suggestions.filter((user) => user.user_id !== receiverId),
              searchResults: state.searchResults.map((user) =>
                user.id === receiverId ? { ...user, connection_status: "pending", is_sender: true } : user,
              ),
              loading: { ...state.loading, sendRequest: false },
            }))

            // Reload pending requests to show the new sent request
            get().loadPendingRequests()
            get().loadConnectionStats()

            return { success: true, data: result.data }
          } else {
            set((state) => ({
              loading: { ...state.loading, sendRequest: false },
              errors: { ...state.errors, sendRequest: result.error },
            }))
            return { success: false, error: result.error }
          }
        } catch (error) {
          console.error("Error sending connection request:", error)
          set((state) => ({
            loading: { ...state.loading, sendRequest: false },
            errors: { ...state.errors, sendRequest: "Failed to send connection request" },
          }))
          return { success: false, error: "Failed to send connection request" }
        }
      },

      /**
       * Accept connection request
       */
      acceptConnectionRequest: async (connectionId) => {
        set((state) => ({
          loading: { ...state.loading, acceptRequest: true },
          errors: { ...state.errors, acceptRequest: null },
        }))

        try {
          const result = await connectionService.acceptConnectionRequest(connectionId)

          if (result.success) {
            // Remove from pending requests and add to connections
            set((state) => ({
              pendingRequests: {
                ...state.pendingRequests,
                received: state.pendingRequests.received.filter((req) => req.id !== connectionId),
              },
              loading: { ...state.loading, acceptRequest: false },
            }))

            // Reload connections and stats
            get().loadConnections()
            get().loadConnectionStats()

            return { success: true, data: result.data }
          } else {
            set((state) => ({
              loading: { ...state.loading, acceptRequest: false },
              errors: { ...state.errors, acceptRequest: result.error },
            }))
            return { success: false, error: result.error }
          }
        } catch (error) {
          console.error("Error accepting connection request:", error)
          set((state) => ({
            loading: { ...state.loading, acceptRequest: false },
            errors: { ...state.errors, acceptRequest: "Failed to accept connection request" },
          }))
          return { success: false, error: "Failed to accept connection request" }
        }
      },

      /**
       * Reject connection request
       */
      rejectConnectionRequest: async (connectionId) => {
        set((state) => ({
          loading: { ...state.loading, rejectRequest: true },
          errors: { ...state.errors, rejectRequest: null },
        }))

        try {
          const result = await connectionService.rejectConnectionRequest(connectionId)

          if (result.success) {
            // Remove from pending requests
            set((state) => ({
              pendingRequests: {
                ...state.pendingRequests,
                received: state.pendingRequests.received.filter((req) => req.id !== connectionId),
              },
              loading: { ...state.loading, rejectRequest: false },
            }))

            get().loadConnectionStats()

            return { success: true }
          } else {
            set((state) => ({
              loading: { ...state.loading, rejectRequest: false },
              errors: { ...state.errors, rejectRequest: result.error },
            }))
            return { success: false, error: result.error }
          }
        } catch (error) {
          console.error("Error rejecting connection request:", error)
          set((state) => ({
            loading: { ...state.loading, rejectRequest: false },
            errors: { ...state.errors, rejectRequest: "Failed to reject connection request" },
          }))
          return { success: false, error: "Failed to reject connection request" }
        }
      },

      /**
       * Withdraw connection request
       */
      withdrawConnectionRequest: async (connectionId) => {
        set((state) => ({
          loading: { ...state.loading, withdrawRequest: true },
          errors: { ...state.errors, withdrawRequest: null },
        }))

        try {
          const result = await connectionService.withdrawConnectionRequest(connectionId)

          if (result.success) {
            // Remove from sent requests
            set((state) => ({
              pendingRequests: {
                ...state.pendingRequests,
                sent: state.pendingRequests.sent.filter((req) => req.id !== connectionId),
              },
              loading: { ...state.loading, withdrawRequest: false },
            }))

            get().loadConnectionStats()

            return { success: true }
          } else {
            set((state) => ({
              loading: { ...state.loading, withdrawRequest: false },
              errors: { ...state.errors, withdrawRequest: result.error },
            }))
            return { success: false, error: result.error }
          }
        } catch (error) {
          console.error("Error withdrawing connection request:", error)
          set((state) => ({
            loading: { ...state.loading, withdrawRequest: false },
            errors: { ...state.errors, withdrawRequest: "Failed to withdraw connection request" },
          }))
          return { success: false, error: "Failed to withdraw connection request" }
        }
      },

      /**
       * Remove connection
       */
      removeConnection: async (connectionId) => {
        set((state) => ({
          loading: { ...state.loading, removeConnection: true },
          errors: { ...state.errors, removeConnection: null },
        }))

        try {
          const result = await connectionService.removeConnection(connectionId)

          if (result.success) {
            // Remove from connections
            set((state) => ({
              connections: state.connections.filter((conn) => conn.connection_id !== connectionId),
              loading: { ...state.loading, removeConnection: false },
            }))

            get().loadConnectionStats()

            return { success: true }
          } else {
            set((state) => ({
              loading: { ...state.loading, removeConnection: false },
              errors: { ...state.errors, removeConnection: result.error },
            }))
            return { success: false, error: result.error }
          }
        } catch (error) {
          console.error("Error removing connection:", error)
          set((state) => ({
            loading: { ...state.loading, removeConnection: false },
            errors: { ...state.errors, removeConnection: "Failed to remove connection" },
          }))
          return { success: false, error: "Failed to remove connection" }
        }
      },

      /**
       * Load connection statistics
       */
      loadConnectionStats: async () => {
        set((state) => ({
          loading: { ...state.loading, stats: true },
          errors: { ...state.errors, stats: null },
        }))

        try {
          const result = await connectionService.getConnectionStats()

          if (result.success) {
            set((state) => ({
              connectionStats: result.data,
              loading: { ...state.loading, stats: false },
            }))
          } else {
            set((state) => ({
              loading: { ...state.loading, stats: false },
              errors: { ...state.errors, stats: result.error },
            }))
          }
        } catch (error) {
          console.error("Error loading connection stats:", error)
          set((state) => ({
            loading: { ...state.loading, stats: false },
            errors: { ...state.errors, stats: "Failed to load connection statistics" },
          }))
        }
      },

      /**
       * Initialize connection data
       */
      initializeConnections: async () => {
        await Promise.all([
          get().loadConnections(),
          get().loadPendingRequests(),
          get().loadSuggestions(),
          get().loadConnectionStats(),
        ])
      },

      /**
       * Reset store state
       */
      resetStore: () => {
        set({
          connections: [],
          pendingRequests: { sent: [], received: [] },
          suggestions: [],
          searchResults: [],
          connectionStats: {
            total_connections: 0,
            pending_sent: 0,
            pending_received: 0,
            total_pending: 0,
          },
          loading: {
            connections: false,
            pendingRequests: false,
            suggestions: false,
            search: false,
            stats: false,
            sendRequest: false,
            acceptRequest: false,
            rejectRequest: false,
            withdrawRequest: false,
            removeConnection: false,
          },
          errors: {
            connections: null,
            pendingRequests: null,
            suggestions: null,
            search: null,
            stats: null,
            sendRequest: null,
            acceptRequest: null,
            rejectRequest: null,
            withdrawRequest: null,
            removeConnection: null,
          },
          searchQuery: "",
          activeTab: "connections",
        })
      },
    }),
    {
      name: "connection-store",
      partialize: (state) => ({
        activeTab: state.activeTab,
        searchQuery: state.searchQuery,
      }),
    },
  ),
)

export default useConnectionStore
