"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { chatUnreadService } from "@/lib/services/community/chat-unread-service";
import useAuthStore from "@/stores/authStore";

/**
 * Custom hook for managing real-time chat unread counts
 * @returns {Object} Hook state and methods
 */
export const useChatUnreadCounts = () => {
  const { user, isAuthenticated } = useAuthStore();

  // State
  const [unreadCounts, setUnreadCounts] = useState({});
  const [totalUnread, setTotalUnread] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Refs for cleanup and preventing duplicate subscriptions
  const cleanupRef = useRef(null);
  const isSubscribedRef = useRef(false);

  /**
   * Handle unread count changes from real-time updates
   */
  const handleUnreadCountChange = useCallback((result) => {
    if (process.env.NEXT_PUBLIC_DEBUG === "true") {
      console.log("Unread count changed:", result);
    }

    if (result.success) {
      setUnreadCounts(result.data);
      setTotalUnread(result.totalUnread);
      setLastUpdated(new Date());
      setError(null);
    } else {
      // Don't log CORS errors as errors, just warnings
      if (result.error?.includes("CORS") || result.error?.includes("fetch")) {
        console.warn("Chat service temporarily unavailable:", result.error);
        setError(null); // Don't show CORS errors to user
      } else {
        console.error("Error in unread count update:", result.error);
        setError(result.error);
      }
    }
  }, []);

  /**
   * Fetch initial unread counts
   */
  const fetchUnreadCounts = useCallback(async (userId) => {
    if (!userId) return;

    setIsLoading(true);
    setError(null);

    try {
      const result = await chatUnreadService.getUserUnreadCounts(userId);

      if (result.success) {
        setUnreadCounts(result.data);
        setTotalUnread(result.totalUnread);
        setLastUpdated(new Date());
      } else {
        // Handle CORS errors gracefully
        if (result.error?.includes("CORS") || result.error?.includes("fetch")) {
          console.warn("Chat service temporarily unavailable:", result.error);
          setError(null); // Don't show CORS errors to user
        } else {
          const errorMsg = result.error || "Unknown error";
          if (!errorMsg.includes("stream") && !errorMsg.includes("fetch")) {
            setError(errorMsg);
          }
        }
      }
    } catch (error) {
      const errorMsg = error?.message || "Unknown error";
      if (!errorMsg.includes("stream") && !errorMsg.includes("fetch")) {
        setError(errorMsg);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Set up real-time subscription
   */
  const setupSubscription = useCallback(
    (userId) => {
      if (!userId || isSubscribedRef.current) return;

      if (process.env.NEXT_PUBLIC_DEBUG === "true") {
        console.log(
          "Setting up chat unread count subscription for user:",
          userId
        );
      }

      // Check WebSocket availability
      if (typeof WebSocket === "undefined") {
        console.warn(
          "WebSocket not available in useChatUnreadCounts, skipping real-time updates"
        );
        return;
      }

      // Clean up existing subscription
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }

      try {
        // Set up new subscription
        cleanupRef.current = chatUnreadService.setupUnreadCountSubscription(
          userId,
          handleUnreadCountChange
        );

        isSubscribedRef.current = true;
      } catch (error) {
        console.error("Failed to setup chat unread subscription:", error);
        // The service will fallback to polling automatically
      }
    },
    [handleUnreadCountChange]
  );

  /**
   * Clean up subscription
   */
  const cleanupSubscription = useCallback(() => {
    if (cleanupRef.current) {
      if (process.env.NEXT_PUBLIC_DEBUG === "true") {
        console.log("Cleaning up chat unread count subscription");
      }
      cleanupRef.current();
      cleanupRef.current = null;
    }
    isSubscribedRef.current = false;
  }, []);

  /**
   * Mark conversation as read
   */
  const markConversationAsRead = useCallback(
    async (conversationId) => {
      if (!user?.id || !conversationId) return;

      try {
        const result = await chatUnreadService.markConversationAsRead(
          conversationId,
          user.id
        );

        if (result.success) {
          // Update local state immediately for better UX
          setUnreadCounts((prev) => {
            const updated = { ...prev };
            const conversationUnread = updated[conversationId] || 0;
            delete updated[conversationId]; // Remove from unread counts

            setTotalUnread((prevTotal) =>
              Math.max(0, prevTotal - conversationUnread)
            );
            setLastUpdated(new Date());

            return updated;
          });
        } else {
          console.error("Error marking conversation as read:", result.error);
        }
      } catch (error) {
        console.error("Error marking conversation as read:", error);
      }
    },
    [user?.id]
  );

  /**
   * Get unread count for specific conversation
   */
  const getConversationUnreadCount = useCallback(
    (conversationId) => {
      return unreadCounts[conversationId] || 0;
    },
    [unreadCounts]
  );

  /**
   * Refresh unread counts manually
   */
  const refreshUnreadCounts = useCallback(() => {
    if (user?.id) {
      fetchUnreadCounts(user.id);
    }
  }, [user?.id, fetchUnreadCounts]);

  /**
   * Reset state (useful for logout)
   */
  const resetState = useCallback(() => {
    setUnreadCounts({});
    setTotalUnread(0);
    setIsLoading(false);
    setError(null);
    setLastUpdated(null);
    cleanupSubscription();
  }, [cleanupSubscription]);

  // Effect to handle user authentication changes
  useEffect(() => {
    if (isAuthenticated && user?.id) {
      // Fetch initial counts and set up subscription
      fetchUnreadCounts(user.id);
      setupSubscription(user.id);
    } else {
      // User logged out or not authenticated
      resetState();
    }

    // Cleanup on unmount or user change
    return () => {
      cleanupSubscription();
    };
  }, [
    isAuthenticated,
    user?.id,
    fetchUnreadCounts,
    setupSubscription,
    resetState,
    cleanupSubscription,
  ]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cleanupSubscription();
    };
  }, [cleanupSubscription]);

  return {
    // State
    unreadCounts,
    totalUnread,
    isLoading,
    error,
    lastUpdated,

    // Methods
    markConversationAsRead,
    getConversationUnreadCount,
    refreshUnreadCounts,
    resetState,

    // Computed values
    hasUnreadMessages: totalUnread > 0,
    unreadConversations: Object.keys(unreadCounts).length,

    // For debugging
    isSubscribed: isSubscribedRef.current,
  };
};

/**
 * Lightweight hook for just getting total unread count
 * Useful for navigation badges
 */
export const useTotalChatUnreadCount = () => {
  const { totalUnread, isLoading } = useChatUnreadCounts();

  return {
    totalUnread,
    isLoading,
    hasUnreadMessages: totalUnread > 0,
  };
};

export default useChatUnreadCounts;
