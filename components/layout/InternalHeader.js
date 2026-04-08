"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  Search,
  Heart,
  ShoppingCart,
  MoreVertical,
  Bell,
  ChevronDown,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import GlobalSearchBar from "@/components/search/GlobalSearchBar";
import NotificationSidebar from "@/components/notification-sidebar";
import LoginModal from "@/components/login-modal";
import UserMenu from "@/components/user-menu";
import { useAuth } from "@/hooks/useAuth";
import { useUnreadCounts } from "@/stores/realtime-store-provider";

const InternalHeader = ({
  title,
  subtitle,
  showBack = true,
  showSearch = false,
  showCart = false,
  showWishlist = false,
  showMenu = false,
  actions,
  onBack,
  onSearch,
  onCart,
  onWishlist,
  onMenu,
  className = "",
}) => {
  const router = useRouter();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const { isAuthenticated, isLoading } = useAuth();
  const unreadCounts = useUnreadCounts();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.back();
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 bg-white border-b border-gray-200 ${className}`}
    >
      <div className="flex items-center justify-between h-14 px-4 gap-3">
        {/* Left Section */}
        <div className="flex items-center min-w-0">
          {showBack && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="mr-2 p-2 hover:bg-gray-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          )}

          {(title || subtitle) && (
            <div className="flex-1 min-w-0">
              {title && (
                <h1 className="text-lg font-semibold text-gray-900 truncate">
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="text-sm text-gray-600 truncate">{subtitle}</p>
              )}
            </div>
          )}
        </div>

        {/* Middle - Common Search */}
        {showSearch && (
          <div className="flex-1 mx-2">
            <GlobalSearchBar
              compact
              placeholder="Search..."
              showDropdownOnEmpty={false}
            />
          </div>
        )}

        {/* Right Section */}
        <div className="flex items-center gap-1 flex-shrink-0">
          {showWishlist && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onWishlist}
              className="p-2 hover:bg-gray-100"
            >
              <Heart className="w-5 h-5" />
            </Button>
          )}

          {showCart && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onCart}
              className="p-2 hover:bg-gray-100"
            >
              <ShoppingCart className="w-5 h-5" />
            </Button>
          )}

          {showMenu && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onMenu}
              className="p-2 hover:bg-gray-100"
            >
              <MoreVertical className="w-5 h-5" />
            </Button>
          )}

          {/* Desktop Auth & Notifications */}
          <div className="hidden md:flex items-center gap-1">
            {/* Notifications */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowNotificationSidebar(true)}
              className="p-2 hover:bg-gray-100 relative"
            >
              <Bell className="w-5 h-5" />
              {unreadCounts.notifications > 0 && (
                <Badge className="absolute -top-1 -right-1 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs bg-brand">
                  {unreadCounts.notifications > 9
                    ? "9+"
                    : unreadCounts.notifications}
                </Badge>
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
                      className={`h-3 w-3 transition-transform duration-200 ${showAccountDropdown ? "rotate-180" : ""}`}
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

          {actions}
        </div>
      </div>
      {/* Modals and Sidebars */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
      />
      <NotificationSidebar
        isOpen={showNotificationSidebar}
        onClose={() => setShowNotificationSidebar(false)}
      />
    </header>
  );
};

export default InternalHeader;
