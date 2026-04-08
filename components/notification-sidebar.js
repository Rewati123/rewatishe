"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Bell,
  ShoppingBag,
  MessageCircle,
  Star,
  Package,
  AlertCircle,
  CheckCircle,
  Clock,
  Truck,
  MapPin,
  Info,
  CreditCard,
  DollarSign,
  Calendar,
  CheckSquare,
  AlertTriangle,
  Home,
  Upload,
  HelpCircle,
  Settings,
  BarChart,
  User,
  Heart,
  Store,
  UserPlus,
  UserCheck,
  Users,
  Reply,
  AtSign,
  Sparkles,
  Shield,
  XCircle,
  RefreshCw,
  Banknote,
  FileText,
  ShoppingCart,
  MessageSquare,
  ThumbsUp,
  Mail,
} from "lucide-react";
import { useInAppNotifications } from "@/hooks/useInAppNotifications";
import {
  getNotificationTypeConfig,
  formatNotificationMessage,
  formatNotificationTime,
  formatNotificationCategory,
  getPriorityConfig,
  getNotificationRedirectUrl,
  shouldShowNotificationBadge,
} from "@/lib/utils/notification-utils";
import {
  getNotificationActionConfig,
  BUTTON_VARIANTS,
} from "@/lib/services/client/notification/config/notification-actions-config";

// Comprehensive Icon mapping
const ICON_MAP = {
  ShoppingBag,
  MessageCircle,
  Star,
  Package,
  AlertCircle,
  CheckCircle,
  Clock,
  Truck,
  MapPin,
  Info,
  CreditCard,
  DollarSign,
  Calendar,
  CheckSquare,
  AlertTriangle,
  Home,
  Upload,
  HelpCircle,
  Settings,
  BarChart,
  User,
  Heart,
  Bell,
  Store,
  UserPlus,
  UserCheck,
  Users,
  Reply,
  AtSign,
  Sparkles,
  Shield,
  XCircle,
  RefreshCw,
  Banknote,
  FileText,
  ShoppingCart,
  MessageSquare,
  ThumbsUp,
  Mail,
};

export default function NotificationSidebar({
  isOpen,
  onClose,
  notifications: propNotifications,
  unreadCount: propUnreadCount,
  isLoading: propIsLoading,
  markAsRead: propMarkAsRead,
  markAsClicked: propMarkAsClicked,
  dismissNotification: propDismissNotification,
  markAllAsRead: propMarkAllAsRead,
}) {
  const router = useRouter();
  const hook = useInAppNotifications();

  const notifications = Array.isArray(propNotifications)
    ? propNotifications
    : Array.isArray(hook.notifications)
      ? hook.notifications
      : [];
  const unreadCount =
    typeof propUnreadCount === "number" ? propUnreadCount : hook.unreadCount;
  const isLoading =
    typeof propIsLoading === "boolean" ? propIsLoading : hook.isLoading;

  const markAsRead = propMarkAsRead || hook.markAsRead;
  const markAsClicked = propMarkAsClicked || hook.markAsClicked;
  const dismissNotification =
    propDismissNotification || hook.dismissNotification;
  const markAllAsRead = propMarkAllAsRead || hook.markAllAsRead;
  const acceptConnectionRequestFromNotification =
    hook.acceptConnectionRequestFromNotification;

  const [actionLoadingMap, setActionLoadingMap] = useState({});

  const items = Array.isArray(notifications) ? notifications : [];

  const getNotificationIcon = (templateKey) => {
    const typeConfig = getNotificationTypeConfig(templateKey);
    return ICON_MAP[typeConfig.icon] || AlertCircle;
  };

  const navigateToUrl = (url) => {
    if (!url || typeof url !== "string") return;

    const isAbsolute = /^https?:\/\//i.test(url);
    if (isAbsolute) {
      window.location.href = url;
      return;
    }

    router.push(url);
  };

  const getIconColor = (templateKey, priority) => {
    const typeConfig = getNotificationTypeConfig(templateKey);
    const priorityConfig = getPriorityConfig(priority);

    if (priorityConfig.showBadge && (priority === "1" || priority === 1)) {
      return "text-red-600 bg-red-100";
    }
    if (priorityConfig.showBadge && (priority === "2" || priority === 2)) {
      return "text-orange-600 bg-orange-100";
    }

    return typeConfig.bgColor
      ? `${typeConfig.color} ${typeConfig.bgColor}`
      : "text-gray-600 bg-gray-100";
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.read_at) {
      await markAsRead(notification.id);
    }
    await markAsClicked(notification.id);

    const redirectUrl = getNotificationRedirectUrl(notification);
    if (redirectUrl) {
      navigateToUrl(redirectUrl);
    }
  };

  const handleActionButtonClick = async (e, notification, actionConfig) => {
    e.stopPropagation();

    const actionKey = `${notification.id}:${actionConfig.actionType || "open"}`;
    setActionLoadingMap((prev) => ({ ...prev, [actionKey]: true }));

    try {
      if (actionConfig.actionType === "accept_connection_request") {
        const result =
          await acceptConnectionRequestFromNotification(notification);

        if (result?.success) {
          await dismissNotification(notification.id);
        }
        return;
      }

      if (!notification.read_at) {
        await markAsRead(notification.id);
      }
      await markAsClicked(notification.id);

      if (actionConfig.actionUrl) {
        navigateToUrl(actionConfig.actionUrl);
      }
    } finally {
      setActionLoadingMap((prev) => ({ ...prev, [actionKey]: false }));
    }
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsRead();
  };

  const handleDismissNotification = async (notificationId, e) => {
    e.stopPropagation();
    await dismissNotification(notificationId);
  };

  const getTemplateKey = (notification) => {
    return notification.type || notification.template_key;
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-50"
        onClick={onClose}
      />

      <div className="fixed right-0 top-0 h-screen w-full max-w-md bg-white z-50 shadow-xl flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-semibold text-gray-900">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full px-2 py-1 font-medium">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Close notifications"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
              <div className="text-gray-500">Loading notifications...</div>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 px-4">
              <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <div className="text-gray-400 mb-2 font-medium">
                No notifications yet
              </div>
              <p className="text-sm text-gray-500">
                We'll notify you when something happens
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {items.map((notification) => {
                const templateKey = getTemplateKey(notification);
                const typeConfig = getNotificationTypeConfig(templateKey);
                const IconComponent = getNotificationIcon(templateKey);

                const titleText = notification.title || typeConfig.title;
                const messageText =
                  notification.message ||
                  formatNotificationMessage({
                    type: templateKey,
                    content: notification.data || notification.metadata || {},
                    sender_name:
                      notification.sender_name ||
                      notification.metadata?.sender_name ||
                      notification.metadata?.senderName,
                    message: notification.message,
                  });

                const actionConfig = getNotificationActionConfig(
                  templateKey,
                  notification,
                );
                const ActionIcon = actionConfig?.icon
                  ? ICON_MAP[actionConfig.icon]
                  : null;
                const secondaryAction = actionConfig?.secondaryAction || null;
                const SecondaryActionIcon = secondaryAction?.icon
                  ? ICON_MAP[secondaryAction.icon]
                  : null;

                const priorityConfig = getPriorityConfig(notification.priority);
                const categoryLabel = formatNotificationCategory(
                  templateKey,
                  notification.category,
                );
                const showUnreadBadge =
                  shouldShowNotificationBadge(notification);

                return (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                      showUnreadBadge ? "bg-blue-50" : ""
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <div
                        className={`p-2 rounded-full flex-shrink-0 ${getIconColor(
                          templateKey,
                          notification.priority,
                        )}`}
                      >
                        <IconComponent className="w-4 h-4" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between mb-1 gap-2">
                          <p
                            className={`text-sm font-medium line-clamp-1 ${
                              showUnreadBadge
                                ? "text-gray-900"
                                : "text-gray-700"
                            }`}
                          >
                            {titleText}
                          </p>
                          <div className="flex items-center space-x-2 flex-shrink-0">
                            {/* {priorityConfig.showBadge &&
                              priorityConfig.label && (
                                <span
                                  className={`text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${priorityConfig.className}`}
                                >
                                  {priorityConfig.label}
                                </span>
                              )} */}
                            {showUnreadBadge && (
                              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                            )}
                            <button
                              onClick={(e) =>
                                handleDismissNotification(notification.id, e)
                              }
                              className="p-1 hover:bg-gray-200 rounded-full transition-colors"
                              title="Dismiss notification"
                              aria-label="Dismiss notification"
                            >
                              <X className="w-3 h-3 text-gray-400" />
                            </button>
                          </div>
                        </div>

                        <p className="text-sm text-gray-600 mt-1 line-clamp-2 break-words">
                          {messageText}
                        </p>

                        {actionConfig && (
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <button
                              onClick={(e) =>
                                handleActionButtonClick(
                                  e,
                                  notification,
                                  actionConfig,
                                )
                              }
                              disabled={
                                actionLoadingMap[
                                  `${notification.id}:${actionConfig.actionType || "open"}`
                                ]
                              }
                              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed ${
                                BUTTON_VARIANTS[actionConfig.variant]
                              }`}
                              aria-label={actionConfig.buttonText}
                            >
                              {ActionIcon && <ActionIcon className="w-4 h-4" />}
                              <span>{actionConfig.buttonText}</span>
                            </button>

                            {secondaryAction &&
                              notification.action_taken !==
                                "accepted_request" && (
                                <button
                                  onClick={(e) =>
                                    handleActionButtonClick(
                                      e,
                                      notification,
                                      secondaryAction,
                                    )
                                  }
                                  disabled={
                                    actionLoadingMap[
                                      `${notification.id}:${
                                        secondaryAction.actionType || "open"
                                      }`
                                    ]
                                  }
                                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center space-x-2 disabled:opacity-60 disabled:cursor-not-allowed ${
                                    BUTTON_VARIANTS[secondaryAction.variant]
                                  }`}
                                  aria-label={secondaryAction.buttonText}
                                >
                                  {SecondaryActionIcon && (
                                    <SecondaryActionIcon className="w-4 h-4" />
                                  )}
                                  <span>{secondaryAction.buttonText}</span>
                                </button>
                              )}
                          </div>
                        )}

                        <div className="flex items-center justify-between mt-2 gap-2">
                          <p className="text-xs text-gray-500">
                            {formatNotificationTime(notification.created_at)}
                          </p>
                          {categoryLabel && (
                            <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full whitespace-nowrap">
                              {categoryLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-gray-200 p-4">
          {unreadCount > 0 ? (
            <button
              onClick={handleMarkAllAsRead}
              className="w-full text-center text-pink-600 hover:text-pink-700 font-medium py-2 hover:bg-pink-50 rounded-lg transition-colors"
            >
              Mark all as read ({unreadCount})
            </button>
          ) : (
            <button
              onClick={onClose}
              className="w-full text-center text-gray-600 font-medium py-2 hover:bg-gray-50 rounded-lg transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </>
  );
}
