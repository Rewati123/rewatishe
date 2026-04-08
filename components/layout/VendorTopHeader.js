"use client";

import { useState, memo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Bell, Search, Menu, Home, Users } from "lucide-react";
import UserMenu from "@/components/user-menu";
import { useAuth } from "@/hooks/useAuth";
import NotificationSidebar from "@/components/notification-sidebar";
import LoginModal from "@/components/login-modal";
import { useInAppNotifications } from "@/hooks/useInAppNotifications";
// Constants
const AUTH_BUTTON_DELAY = 150;
const NAVIGATION_ITEMS = [
  {
    key: "home",
    label: "Home",
    icon: Home,
    path: "/",
    mobileLabel: "Home",
  },
  {
    key: "community",
    label: "Community",
    icon: Users,
    path: "/community",
    mobileLabel: "Community",
  },
];

function VendorTopHeaderComponent({
  onMenuClick,
  pageTitle = "Vendor Dashboard",
}) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showAuthButton, setShowAuthButton] = useState(false);

  const {
    notifications,
    unreadCount,
    isLoading: isNotifLoading,
    markAsRead,
    markAsClicked,
    dismissNotification,
    markAllAsRead,
  } = useInAppNotifications();

  // Auth button display delay
  useEffect(() => {
    if (!isLoading) {
      const timer = setTimeout(() => {
        setShowAuthButton(true);
      }, AUTH_BUTTON_DELAY);

      return () => clearTimeout(timer);
    } else {
      setShowAuthButton(false);
    }
  }, [isLoading]);

  // Navigation handlers
  const handleNavigation = useCallback(
    (path) => {
      router.push(path);
    },
    [router]
  );

  const handleHomeClick = useCallback(() => {
    handleNavigation("/");
  }, [handleNavigation]);

  const handleCommunityClick = useCallback(() => {
    handleNavigation("/community");
  }, [handleNavigation]);

  const toggleNotifications = useCallback(() => {
    setShowNotifications((prev) => !prev);
  }, []);

  const closeNotifications = useCallback(() => {
    setShowNotifications(false);
  }, []);

  const openLoginModal = useCallback(() => {
    setShowLoginModal(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setShowLoginModal(false);
  }, []);

  // Render navigation items for desktop
  const renderDesktopNavigation = () => (
    <div className="hidden md:flex items-center gap-6 mx-4">
      {NAVIGATION_ITEMS.map((item) => (
        <button
          key={item.key}
          onClick={() => handleNavigation(item.path)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-700 hover:text-pink-600 hover:bg-pink-50 transition-colors duration-200"
        >
          <item.icon className="w-4 h-4" />
          <span className="text-sm font-medium">{item.label}</span>
        </button>
      ))}
    </div>
  );

  // Render navigation items for mobile
  const renderMobileNavigation = () => (
    <div className="flex md:hidden items-center gap-2 mr-2">
      {NAVIGATION_ITEMS.map((item) => (
        <button
          key={item.key}
          onClick={() => handleNavigation(item.path)}
          className="p-2 rounded-full text-gray-600 hover:text-pink-600 hover:bg-pink-50 transition-colors duration-200"
          aria-label={item.mobileLabel}
        >
          <item.icon className="w-5 h-5" />
        </button>
      ))}
    </div>
  );

  // Render search input
  const renderSearch = () => (
    <div className="relative hidden md:flex">
      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
      <input
        type="text"
        placeholder="Search orders, products..."
        className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
      />
    </div>
  );

  // Render notification bell with badge
  const renderNotificationBell = () => (
    <button
      className="relative p-2 rounded-full hover:bg-gray-100"
      onClick={toggleNotifications}
      aria-label={`Notifications ${
        unreadCount > 0 ? `(${unreadCount} unread)` : ""
      }`}
    >
      <Bell className="w-5 h-5 text-gray-600" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center min-w-[1rem]">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );

  // Render authentication state
  const renderAuthState = () => {
    if (isLoading || !showAuthButton) {
      return (
        <div className="flex items-center gap-2 px-2">
          <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse" />
          <div className="hidden sm:block">
            <div className="w-20 h-4 bg-gray-200 rounded animate-pulse mb-1" />
            <div className="w-16 h-3 bg-gray-200 rounded animate-pulse" />
          </div>
        </div>
      );
    }

    if (!isAuthenticated) {
      return (
        <button
          onClick={openLoginModal}
          className="border border-pink-600 text-pink-600 px-4 py-2 rounded-lg hover:bg-pink-50 transition-colors duration-200"
        >
          Login / Register
        </button>
      );
    }

    return (
      <div className="px-2">
        <UserMenu />
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b">
      <div className="flex items-center justify-between px-2 sm:px-4 h-16 max-w-full">
        {/* LEFT: Menu + Mobile nav */}
        <div className="flex items-center gap-2">
          {/* Hamburger Menu */}
          {/* <button
        onClick={onMenuClick}
        className="p-2 rounded-md hover:bg-gray-100"
        aria-label="Open menu"
      >
        <Menu className="w-6 h-6 text-gray-700" />
      </button> */}

          {/* Optional page title on sm+ */}
          <span className="hidden sm:block font-semibold text-base truncate">
            {pageTitle}
          </span>

          {/* Mobile nav icons */}
          <div className="flex items-center gap-2 md:hidden">
            {renderMobileNavigation()}
          </div>
        </div>

        {/* RIGHT: Search + Notifications + User */}
        <div className="flex items-center gap-2">
          {/* Search visible on lg+ */}
          <div className="hidden lg:flex">{renderSearch()}</div>

          {/* Notification bell */}
          <button className="relative p-2 rounded-full hover:bg-gray-100">
            <Bell className="w-5 h-5 text-gray-600" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {/* User menu / login */}
          <div className="flex items-center">{renderAuthState()}</div>
        </div>
      </div>

      {/* Notification sidebar */}
      <NotificationSidebar
        isOpen={showNotifications}
        onClose={closeNotifications}
        notifications={notifications}
        unreadCount={unreadCount}
        isLoading={isNotifLoading}
        markAsRead={markAsRead}
        markAsClicked={markAsClicked}
        dismissNotification={dismissNotification}
        markAllAsRead={markAllAsRead}
      />

      {/* Login modal */}
      <LoginModal isOpen={showLoginModal} onClose={closeLoginModal} />
    </header>
  );
}

export default memo(VendorTopHeaderComponent);
