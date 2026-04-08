/**
 * =====================================================================================
 * REACT HOOK FOR IN-APP NOTIFICATIONS
 * =====================================================================================
 * Custom React hook to easily integrate in-app notifications into React components
 * Author: Bhavesh Sharma
 * Date: 2025-09-30
 * =====================================================================================
 */

"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import useAuthStore from "@/stores/authStore";
import { getInAppNotificationService } from "@/lib/services/client/notification/InAppNotificationService";
import { connectionService } from "@/lib/services/community/connection-service";

export const useInAppNotifications = () => {
  const { user, isAuthenticated, hasInitialized, isInitializing } =
    useAuthStore();
  const notificationService = useRef(null);
  const initializationAttempted = useRef(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  // Event handlers (moved above useEffect to fix dependency issues)
  const handleNotificationsLoaded = useCallback((loadedNotifications) => {
    setNotifications(loadedNotifications);
    setUnreadCount(loadedNotifications.filter((n) => !n.read_at).length);
  }, []);

  const handleNewNotification = useCallback((notification) => {
    setNotifications((prev) => [notification, ...prev.slice(0, 99)]); // Keep max 100
    setUnreadCount((prev) => prev + 1);
  }, []);

  const handleNotificationRead = useCallback((notificationId) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notificationId
          ? { ...n, read_at: new Date().toISOString() }
          : n,
      ),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNotificationClicked = useCallback((notificationId) => {
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notificationId
          ? {
              ...n,
              read_at: new Date().toISOString(),
              clicked_at: new Date().toISOString(),
              action_taken: "clicked",
            }
          : n,
      ),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  const handleNotificationDismissed = useCallback((notificationId) => {
    setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
  }, []);

  const handleAllNotificationsRead = useCallback(() => {
    setNotifications((prev) =>
      prev.map((n) => ({
        ...n,
        read_at: n.read_at || new Date().toISOString(),
      })),
    );
    setUnreadCount(0);
  }, []);

  // Initialize the notification service
  useEffect(() => {
    // Add a small delay to ensure auth state is fully settled
    const initializeWithDelay = async () => {
      // Guard against multiple initialization attempts
      if (initializationAttempted.current) {
        console.log("🔄 Notification service initialization already attempted");
        return;
      }

      // Wait for auth to be fully initialized and stable
      if (
        !user ||
        !isAuthenticated ||
        !user.id ||
        !supabase ||
        notificationService.current ||
        !hasInitialized ||
        isInitializing
      ) {
        console.log("⏳ Waiting for auth to be fully initialized...", {
          hasUser: !!user,
          isAuthenticated,
          hasUserId: !!user?.id,
          hasSupabase: !!supabase,
          hasService: !!notificationService.current,
          hasInitialized,
          isInitializing,
        });
        return;
      }

      // Mark that we've attempted initialization
      initializationAttempted.current = true;

      // Additional delay to ensure auth state is stable after fast restore
      await new Promise((resolve) => setTimeout(resolve, 1000)); // Increased from 500ms to 1000ms

      // Double-check auth state after delay
      const currentAuthState = useAuthStore.getState();
      if (
        !currentAuthState.user ||
        !currentAuthState.isAuthenticated ||
        !currentAuthState.user.id ||
        !currentAuthState.hasInitialized
      ) {
        console.warn(
          "Auth state not stable yet, skipping notification service init",
        );
        return;
      }

      // Triple check: make sure user object is complete
      if (
        !currentAuthState.user.id ||
        typeof currentAuthState.user.id !== "string"
      ) {
        console.warn(
          "User ID not available or invalid, skipping notification service init",
        );
        return;
      }

      try {
        setIsLoading(true);

        // Ensure we don't have a stale service instance
        if (notificationService.current) {
          try {
            notificationService.current.disconnect();
          } catch (e) {
            console.warn("Error disconnecting old notification service:", e);
          }
          notificationService.current = null;
        }

        notificationService.current = getInAppNotificationService();

        // Verify the service was created properly
        if (!notificationService.current) {
          throw new Error("Failed to create notification service instance");
        }

        const initialized =
          await notificationService.current.initialize(supabase);

        if (initialized) {
          setIsConnected(true);

          // Set up event listeners with null checks
          if (
            notificationService.current &&
            typeof notificationService.current.addEventListener === "function"
          ) {
            notificationService.current.addEventListener(
              "notifications_loaded",
              handleNotificationsLoaded,
            );
            notificationService.current.addEventListener(
              "new_notification",
              handleNewNotification,
            );
            notificationService.current.addEventListener(
              "notification_read",
              handleNotificationRead,
            );
            notificationService.current.addEventListener(
              "notification_clicked",
              handleNotificationClicked,
            );
            notificationService.current.addEventListener(
              "notification_dismissed",
              handleNotificationDismissed,
            );
            notificationService.current.addEventListener(
              "all_notifications_read",
              handleAllNotificationsRead,
            );
          } else {
            console.warn(
              "❌ Notification service missing addEventListener method",
            );
            setIsConnected(false);
          }
        }
      } catch (error) {
        console.error("❌ Failed to initialize notification service:", error);
      } finally {
        setIsLoading(false);
      }
    };

    if (
      user &&
      isAuthenticated &&
      user.id &&
      supabase &&
      !notificationService.current &&
      hasInitialized &&
      !isInitializing
    ) {
      initializeWithDelay();
    } else if (!user || !isAuthenticated) {
      // Reset initialization flag when user logs out
      initializationAttempted.current = false;

      // Reset state when user logs out
      setIsLoading(false);
      setIsConnected(false);
      setNotifications([]);
      setUnreadCount(0);

      if (notificationService.current) {
        try {
          notificationService.current.disconnect();
        } catch (error) {
          console.warn("Error disconnecting notification service:", error);
        }
        notificationService.current = null;
      }
    }

    // Cleanup on unmount or user change
    return () => {
      if (notificationService.current) {
        try {
          notificationService.current.disconnect();
        } catch (error) {
          console.warn(
            "Error disconnecting notification service during cleanup:",
            error,
          );
        }
        notificationService.current = null;
      }
      setIsConnected(false);
      setNotifications([]);
      setUnreadCount(0);
    };
  }, [
    user?.id,
    isAuthenticated,
    hasInitialized,
    isInitializing,
    // Remove handler dependencies to prevent excessive re-runs
    // The handlers are stable and don't need to trigger re-initialization
  ]);

  // Action methods
  const markAsRead = useCallback(async (notificationId) => {
    if (notificationService.current) {
      return await notificationService.current.markAsRead(notificationId);
    }
    return false;
  }, []);

  const markAsClicked = useCallback(async (notificationId) => {
    if (notificationService.current) {
      return await notificationService.current.markAsClicked(notificationId);
    }
    return false;
  }, []);

  const dismissNotification = useCallback(async (notificationId) => {
    if (notificationService.current) {
      return await notificationService.current.dismissNotification(
        notificationId,
      );
    }
    return false;
  }, []);

  const markAllAsRead = useCallback(async () => {
    if (notificationService.current) {
      return await notificationService.current.markAllAsRead();
    }
    return false;
  }, []);

  // Get filtered notifications
  const getUnreadNotifications = useCallback(() => {
    return notifications.filter((n) => !n.read_at);
  }, [notifications]);

  const getNotificationsByType = useCallback(
    (type) => {
      return notifications.filter((n) => n.type === type);
    },
    [notifications],
  );

  const getNotificationsByCategory = useCallback(
    (category) => {
      return notifications.filter((n) => n.category === category);
    },
    [notifications],
  );

  // Get recent notifications (last 24 hours)
  const getRecentNotifications = useCallback(() => {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return notifications.filter((n) => new Date(n.created_at) > oneDayAgo);
  }, [notifications]);

  const acceptConnectionRequestFromNotification = useCallback(
    async (notification) => {
      if (!notification || !user?.id) {
        return { success: false, error: "Notification or user not available" };
      }

      const payload = {
        ...(notification.data || {}),
        ...(notification.metadata || {}),
        ...(notification.attributes || {}),
        ...(notification.payload || {}),
      };

      // Prefer explicit connection id from payload/context.
      let connectionId =
        payload.connection_id ||
        payload.connectionId ||
        notification.context_id ||
        null;

      // Fallback: resolve pending connection id by requester/sender id.
      if (!connectionId) {
        const requesterId =
          payload.requester_id || payload.sender_id || payload.user_id || null;

        if (requesterId) {
          const statusResult =
            await connectionService.checkConnectionStatus(requesterId);

          if (statusResult?.success && statusResult?.data?.connection?.id) {
            const status = statusResult.data.connection.status;
            const receiverId = statusResult.data.connection.receiver_id;

            if (status === "pending" && receiverId === user.id) {
              connectionId = statusResult.data.connection.id;
            }
          }
        }
      }

      if (!connectionId) {
        return {
          success: false,
          error: "Connection request details are missing",
        };
      }

      const acceptResult =
        await connectionService.acceptConnectionRequest(connectionId);

      if (!acceptResult?.success) {
        return {
          success: false,
          error: acceptResult?.error || "Failed to accept request",
        };
      }

      const now = new Date().toISOString();
      const { error: updateError } = await supabase
        .from("notifications")
        .update({
          read_at: now,
          clicked_at: now,
          action_taken: "accepted_request",
          updated_at: now,
        })
        .eq("id", notification.id)
        .eq("recipient_id", user.id);

      if (updateError) {
        console.warn(
          "Failed to update notification after accept:",
          updateError,
        );
      }

      setNotifications((prev) =>
        prev.map((item) =>
          item.id === notification.id
            ? {
                ...item,
                read_at: now,
                clicked_at: now,
                action_taken: "accepted_request",
              }
            : item,
        ),
      );

      if (!notification.read_at) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      return { success: true, data: acceptResult.data };
    },
    [user?.id],
  );

  return {
    // State
    notifications,
    unreadCount,
    isLoading,
    isConnected,

    // Actions
    markAsRead,
    markAsClicked,
    dismissNotification,
    markAllAsRead,
    acceptConnectionRequestFromNotification,

    // Getters
    getUnreadNotifications,
    getNotificationsByType,
    getNotificationsByCategory,
    getRecentNotifications,

    // Service reference (for advanced usage)
    notificationService: notificationService.current,
  };
};

export default useInAppNotifications;
