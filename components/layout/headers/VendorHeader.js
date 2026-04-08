"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Plus, BarChart3, Settings, Bell, ChevronDown } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import NotificationSidebar from "@/components/notification-sidebar";
import LoginModal from "@/components/login-modal";
import UserMenu from "@/components/user-menu";
import { useAuth } from "@/hooks/useAuth";
import { useUnreadCounts } from "@/stores/realtime-store-provider";
import { useInAppNotifications } from "@/hooks/useInAppNotifications";

const VendorHeader = () => {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const { isAuthenticated, isLoading } = useAuth();
  const unreadCounts = useUnreadCounts();

  // Use in-app notifications hook for full notification items and counts
  const {
    notifications,
    unreadCount,
    isLoading: isNotifLoading,
    markAsRead,
    markAsClicked,
    dismissNotification,
    markAllAsRead,
  } = useInAppNotifications();

  // Console.log notifications when they change
  useEffect(() => {
    console.log("🔔 VendorHeader - Notifications:", notifications);
    console.log("🔔 VendorHeader - Unread Count:", unreadCount);
    console.log(
      "🔔 VendorHeader - Total notifications:",
      notifications?.length || 0
    );

    // Log individual notification details
    if (notifications && notifications.length > 0) {
      console.log("🔔 VendorHeader - Notification details:");
      notifications.forEach((notification, index) => {
        console.log(
          `  ${index + 1}. ID: ${notification.id}, Title: ${
            notification.title
          }, Read: ${notification.read}, Clicked: ${notification.clicked}`
        );
      });
    }
  }, [notifications, unreadCount]);

  // Log when notification sidebar opens
  useEffect(() => {
    if (showNotificationSidebar) {
      console.log("📱 Notification Sidebar Opened");
      console.log("📱 Current notifications:", notifications);
      console.log("📱 Unread notifications:", unreadCount);
    }
  }, [showNotificationSidebar, notifications, unreadCount]);

  // Log realtime unread counts for comparison
  useEffect(() => {
    console.log("🔄 VendorHeader - Realtime unreadCounts:", unreadCounts);
  }, [unreadCounts]);

  const handleNotificationClick = () => {
    console.log("🔔 Notification bell clicked");
    console.log("🔔 Current unread count before opening:", unreadCount);
    setShowNotificationSidebar(true);
  };

  return (
    <>
      <header className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-8 w-8">
              <AvatarImage src="/placeholder-avatar.jpg" />
              <AvatarFallback>V</AvatarFallback>
            </Avatar>
            <h1 className="text-lg font-semibold">Vendor Dashboard</h1>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Plus className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <BarChart3 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <Settings className="h-4 w-4" />
            </Button>

            {/* Notifications */}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNotificationClick}
              className="h-8 w-8 relative"
            >
              <Bell className="h-4 w-4" />
              {typeof unreadCount === "number" && unreadCount > 0 ? (
                <Badge className="absolute -top-1 -right-1 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs bg-brand">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </Badge>
              ) : (
                // Fallback to realtime unreadCounts
                unreadCounts.notifications > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs bg-brand">
                    {unreadCounts.notifications > 9
                      ? "9+"
                      : unreadCounts.notifications}
                  </Badge>
                )
              )}
            </Button>

            {/* Auth Section */}
            {!isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setShowAccountDropdown(!showAccountDropdown)}
                  className="text-sm hover:bg-muted/50 flex flex-col items-start leading-tight p-2 rounded-lg transition-all duration-200 min-w-0"
                  disabled={isLoading}
                >
                  <span className="text-xs text-muted-foreground">
                    Hello, sign in
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="font-semibold text-foreground text-xs truncate">
                      Account
                    </span>
                    <ChevronDown
                      className={`h-3 w-3 transition-transform duration-200 ${
                        showAccountDropdown ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </button>

                {showAccountDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowAccountDropdown(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 w-80 bg-white border rounded-lg shadow-xl z-50 overflow-hidden">
                      <div className="p-6">
                        <div className="text-center mb-6">
                          <h3 className="text-lg font-semibold mb-1 text-gray-900">
                            Welcome To SHEconomy
                          </h3>
                          <p className="text-sm text-gray-600">
                            Sign In To Access Your Account
                          </p>
                        </div>
                        <div className="space-y-4">
                          <button
                            onClick={() => {
                              console.log("Sign in button clicked");
                              setShowAccountDropdown(false);
                              setShowLoginModal(true);
                            }}
                            className="w-full h-12 bg-gradient-to-r from-[#D21361] to-[#B8114E] hover:from-[#B8114E] hover:to-[#9E0F42] text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                          >
                            Sign In
                          </button>
                          <div className="text-center">
                            <p className="text-sm text-gray-600 mb-3">
                              New To SHEconomy?
                            </p>
                            <button
                              onClick={() => {
                                console.log("Create account button clicked");
                                setShowAccountDropdown(false);
                                setShowLoginModal(true);
                              }}
                              className="w-full h-12 border-2 border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold rounded-lg transition-all duration-200"
                            >
                              Create Account
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <UserMenu />
            )}
          </div>
        </div>
      </header>

      {/* Modals and Sidebars */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
      />
      <NotificationSidebar
        isOpen={showNotificationSidebar}
        onClose={() => {
          console.log("📱 Notification sidebar closed");
          setShowNotificationSidebar(false);
        }}
        // pass in-app notification data so sidebar can render items immediately
        notifications={notifications}
        unreadCount={unreadCount}
        isLoading={isNotifLoading}
        markAsRead={markAsRead}
        markAsClicked={markAsClicked}
        dismissNotification={dismissNotification}
        markAllAsRead={markAllAsRead}
      />
    </>
  );
};

export default VendorHeader;
