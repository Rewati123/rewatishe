"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useInAppNotifications } from "@/hooks/useInAppNotifications";
import { toast } from "sonner";
import {
  Bell,
  ShoppingBag,
  Heart,
  MessageCircle,
  Star,
  Package,
  AlertCircle,
} from "lucide-react";

/**
 * Component that handles showing toast notifications when new in-app notifications arrive
 * This component should be rendered once in the app layout to handle all toast notifications
 */
export default function NotificationToastHandler() {
  const router = useRouter();
  const { notifications, isConnected } = useInAppNotifications();
  const processedNotifications = useRef(new Set());
  const isInitialLoad = useRef(true);

  const getNotificationIcon = (type) => {
    switch (type) {
      case "order":
        return ShoppingBag;
      case "message":
        return MessageCircle;
      case "system":
        return Bell;
      case "promotion":
        return Star;
      case "shipping":
        return Package;
      default:
        return AlertCircle;
    }
  };



  const formatToastTitle = (notification) => {
    return notification.title || `New ${notification.type} notification`;
  };

  const formatToastDescription = (notification) => {
    // Limit description length for toast
    const message = notification.message || "You have a new notification";
    return message.length > 100 ? `${message.substring(0, 100)}...` : message;
  };

  useEffect(() => {
    if (!isConnected || !notifications) return;

    // Skip initial load to avoid showing toasts for existing notifications
    if (isInitialLoad.current) {
      // Mark all current notifications as processed
      notifications.forEach((notification) => {
        processedNotifications.current.add(notification.id);
      });
      isInitialLoad.current = false;
      return;
    }

    // Find new notifications that haven't been processed yet
    const newNotifications = notifications.filter(
      (notification) => !processedNotifications.current.has(notification.id)
    );

    // Show toast for each new notification
    newNotifications.forEach((notification) => {
      // Skip if notification is older than 30 seconds (probably not a real-time notification)
      const notificationAge =
        Date.now() - new Date(notification.created_at).getTime();
      if (notificationAge > 30000) {
        processedNotifications.current.add(notification.id);
        return;
      }

      const IconComponent = getNotificationIcon(notification.type);

      // Use Sonner toast with appropriate method based on priority
      const title = formatToastTitle(notification);
      const description = formatToastDescription(notification);
      const duration = notification.priority === "urgent" ? 10000 : 5000;
      
      if (notification.priority === "urgent") {
        toast.error(title, {
          description,
          duration,
          action: notification.action_url ? {
            label: "View",
            onClick: () => router.push(notification.action_url)
          } : undefined,
        });
      } else {
        toast.success(title, {
          description,
          duration,
          action: notification.action_url ? {
            label: "View",
            onClick: () => router.push(notification.action_url)
          } : undefined,
        });
      }

      // Mark this notification as processed
      processedNotifications.current.add(notification.id);
    });

    // Clean up processed notifications set (keep only recent ones to prevent memory leaks)
    if (processedNotifications.current.size > 1000) {
      const recentNotificationIds = new Set(
        notifications.slice(0, 100).map((n) => n.id)
      );
      processedNotifications.current = recentNotificationIds;
    }
  }, [notifications, isConnected, toast]);

  // This component doesn't render anything visible
  return null;
}
