"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Bell,
  Heart,
  Users,
  MessageCircle,
  ChevronDown,
  X,
  User,
} from "lucide-react";
import {
  formatLabel,
  formatButtonText,
  formatHeading,
} from "@/lib/utils/case-converter";

import { Logo } from "./logo";
import { DeliveryLocationPicker } from "./deliveryLocationPicker";
import LoginModal from "./login-modal";
import CartSidebar from "@/components/cart/CartSidebar";
import NotificationSidebar from "./notification-sidebar";
import WishlistSidebar from "./wishlist-sidebar";
import UserMenu from "./user-menu";
import GlobalSearchBar from "./search/GlobalSearchBar";
import CreateShopButton from "./create-shop-button";
import { useAuth } from "@/hooks/useAuth";
import { useUnreadCounts } from "@/stores/realtime-store-provider";
import { useInAppNotifications } from "@/hooks/useInAppNotifications";
import { usePathname } from "next/navigation";
import {
  useCartItemCount,
  useCartStore,
  useCartActions,
} from "@/stores/orders/cartStore";
import useAuthStore from "@/stores/authStore";

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showCartSidebar, setShowCartSidebar] = useState(false);
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false);
  const [showWishlistSidebar, setShowWishlistSidebar] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);

  const pathname = usePathname();
  const isHomePage = pathname === "/";

  const { isAuthenticated, isLoading } = useAuth();
  const unreadCounts = useUnreadCounts();
  const { unreadCount: inAppNotificationCount } = useInAppNotifications();

  const cartItemCount = useCartItemCount();
  const cart = useCartStore((state) => state.cart);
  const cartIsLoading = useCartStore((state) => state.isLoading);
  const { initializeCart, refreshCart } = useCartActions();

  const wishlistItemCount = 0; // TODO: wire from wishlist store if available

  const notificationCount =
    inAppNotificationCount !== undefined
      ? inAppNotificationCount
      : unreadCounts.notifications || 0;

  // Initialize cart on mount - THIS IS THE KEY FIX
  useEffect(() => {
    const loadCart = async () => {
      // Get current state directly from store to avoid stale closures
      const cartState = useCartStore.getState();
      const authState = useAuthStore.getState();
      const userId = authState.user?.id || null;

      console.log("🛒 Header: Initializing cart on mount...", {
        hasCart: !!cartState.cart,
        cartIsLoading: cartState.isLoading,
        isAuthenticated: !!authState.user,
        userId,
      });

      if (!cartState.cart && !cartState.isLoading) {
        console.log("🛒 Header: No cart found, initializing...", { userId });
        await initializeCart(userId);
      } else if (cartState.cart && !cartState.isLoading) {
        // Cart exists, refresh to get latest data
        console.log("🛒 Header: Cart exists, refreshing...");
        await refreshCart();
      }
    };

    // Small delay to ensure auth is initialized first
    const timer = setTimeout(loadCart, 150);
    return () => clearTimeout(timer);
  }, [isAuthenticated, initializeCart, refreshCart]); // Re-run when auth state changes

  const handleCloseLoginModal = useCallback(() => setShowLoginModal(false), []);
  const handleCloseCartSidebar = useCallback(
    () => setShowCartSidebar(false),
    []
  );
  const handleCloseNotificationSidebar = useCallback(
    () => setShowNotificationSidebar(false),
    []
  );
  const handleCloseWishlistSidebar = useCallback(
    () => setShowWishlistSidebar(false),
    []
  );

  const handleCreateShopClick = useCallback(() => {
    setShowAccountDropdown(false);
  }, []);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full border-b bg-background transition-all ${
          isScrolled ? "shadow-sm" : ""
        }`}
      >
        <div className="w-full px-4 md:px-0">
          {/* MOBILE TOPBAR */}
          <div className="md:hidden flex items-center justify-between py-2 w-full">
            <Logo />
            <div className="flex items-center space-x-3">
              {/* Notification button */}
              <button
                onClick={() => setShowNotificationSidebar(true)}
                className="flex items-center p-1.5 rounded transition-colors text-muted-foreground hover:text-brand"
              >
                <div className="relative">
                  <Bell className="w-5 h-5" />
                  {notificationCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 bg-brand text-white text-[10px] rounded-full w-3.5 h-3.5 flex items-center justify-center">
                      {notificationCount > 99 ? "99+" : notificationCount}
                    </span>
                  )}
                </div>
              </button>

              {/* Auth / Account */}
              {!isAuthenticated ? (
                <div className="relative">
                  <button
                    onClick={() => setShowAccountDropdown(!showAccountDropdown)}
                    className="text-xs hover:bg-muted/50 flex flex-col items-start leading-tight p-1 rounded transition-all duration-200"
                    disabled={isLoading}
                  >
                    <span className="text-[9px] text-muted-foreground">
                      {formatLabel("Hello, sign in")}
                    </span>
                    <div className="flex items-center gap-0.5">
                      <span className="font-semibold text-foreground text-[10px] truncate">
                        {formatLabel("Account")}
                      </span>
                      <ChevronDown
                        className={`h-2.5 w-2.5 transition-transform duration-200 ${
                          showAccountDropdown ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {showAccountDropdown && (
                    <div className="xl:hidden fixed inset-0 z-50 bg-white flex flex-col">
                      <div className="flex items-center justify-between p-4 border-b">
                        <button
                          onClick={() => setShowAccountDropdown(false)}
                          className="p-1 rounded-full hover:bg-gray-100"
                        >
                          <X className="h-5 w-5 text-gray-600" />
                        </button>
                        <h3 className="text-lg font-semibold text-gray-900">
                          {formatHeading("Account")}
                        </h3>
                        <div className="w-6" />
                      </div>

                      <div className="flex-1 overflow-y-auto p-6 flex flex-col justify-center">
                        <div className="max-w-sm mx-auto">
                          <div className="text-center mb-6">
                            <div className="w-16 h-16 bg-gradient-to-r from-[#D21361] to-[#B8114E] rounded-full flex items-center justify-center mx-auto mb-3">
                              <User className="h-8 w-8 text-white" />
                            </div>
                            <h3 className="text-xl font-bold mb-2">
                              {formatHeading("Welcome to SHEconomy")}
                            </h3>
                            <p className="text-gray-600 text-sm">
                              Sign in to access your account and connect with
                              women entrepreneurs
                            </p>
                          </div>

                          <div className="space-y-4">
                            <button
                              onClick={() => {
                                setShowAccountDropdown(false);
                                setShowLoginModal(true);
                              }}
                              className="w-full h-14 bg-gradient-to-r from-[#D21361] to-[#B8114E] hover:from-[#B8114E] hover:to-[#9E0F42] text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 text-lg"
                            >
                              Sign In
                            </button>

                            <div className="relative">
                              <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-300" />
                              </div>
                              <div className="relative flex justify-center text-sm">
                                <span className="bg-white px-2 text-gray-500">
                                  New to SHEconomy?
                                </span>
                              </div>
                            </div>

                            <button
                              onClick={() => {
                                setShowAccountDropdown(false);
                                setShowLoginModal(true);
                              }}
                              className="w-full h-14 border-2 border-gray-300 hover:bg-gray-50 font-semibold rounded-xl transition-all duration-200 text-lg"
                            >
                              Create Account
                            </button>

                            <CreateShopButton
                              variant="outline"
                              size="lg"
                              className="w-full h-14"
                              onClick={handleCreateShopClick}
                            />
                          </div>

                          <div className="mt-8 pt-6 border-t text-center">
                            <p className="text-sm text-gray-500">
                              By continuing, you agree to our Terms of Service
                              and Privacy Policy
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <UserMenu />
              )}
            </div>
          </div>

          {/* DESKTOP HEADER */}
          <div className="hidden md:flex h-16 items-center justify-between px-4 lg:px-6">
            {/* Left */}
            <div className="flex items-center gap-3 flex-shrink-0 min-w-0">
              <Logo />
              {isHomePage && (
                <div className="hidden lg:block">
                  <DeliveryLocationPicker className="mx-4" />
                </div>
              )}
            </div>

            {/* Center Search */}
            <div className="hidden md:flex flex-[2] mx-2 lg:mx-8 max-w-2xl">
              <div className="relative w-full flex items-center">
                <GlobalSearchBar showDropdownOnEmpty={false} />
              </div>
            </div>

            {/* Right */}
            <div className="hidden xl:flex items-center gap-6 flex-shrink-0">
              {/* <Link
                href="/community/network"
                className="flex flex-col items-center gap-1 p-2 rounded transition-colors text-muted-foreground hover:text-brand"
              >
                <Users className="w-6 h-6" />
                <span className="text-xs font-medium">
                  {formatLabel("Network")}
                </span>
              </Link> */}

              <button
                onClick={() => setShowWishlistSidebar(true)}
                className="flex flex-col items-center gap-1 p-2 rounded transition-colors text-muted-foreground hover:text-brand"
              >
                <div className="relative">
                  <Heart className="w-6 h-6" />
                  {wishlistItemCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {wishlistItemCount > 99 ? "99+" : wishlistItemCount}
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium">
                  {formatLabel("Wishlist")}
                </span>
              </button>

              <button
                onClick={() => setShowCartSidebar(true)}
                className="flex flex-col items-center gap-1 p-2 rounded transition-colors text-muted-foreground hover:text-brand"
              >
                <div className="relative">
                  <ShoppingCart className="w-6 h-6" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-brand text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {cartItemCount > 99 ? "99+" : cartItemCount}
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium">
                  {formatLabel("Cart")}
                </span>
              </button>

              {/* <Link
                href="/chat"
                className="flex flex-col items-center gap-1 p-2 rounded transition-colors text-muted-foreground hover:text-brand"
              >
                <div className="relative">
                  <MessageCircle className="w-6 h-6" />
                  {unreadCounts.chat > 0 && (
                    <span className="absolute -top-2 -right-2 bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {unreadCounts.chat > 99 ? "99+" : unreadCounts.chat}
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium">
                  {formatLabel("Chat")}
                </span>
              </Link> */}

              <button
                onClick={() => setShowNotificationSidebar(true)}
                className="flex flex-col items-center gap-1 p-2 rounded transition-colors text-muted-foreground hover:text-brand"
              >
                <div className="relative">
                  <Bell className="w-6 h-6" />
                  {notificationCount > 0 && (
                    <span className="absolute -top-2 -right-2 bg-brand text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {notificationCount > 99 ? "99+" : notificationCount}
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium">
                  {formatLabel("Alerts")}
                </span>
              </button>
            </div>

            {/* Auth Desktop */}
            <div className="flex items-center gap-2">
              {!isAuthenticated ? (
                <div className="relative hidden md:block">
                  <button
                    onClick={() => setShowAccountDropdown(!showAccountDropdown)}
                    className="text-sm hover:bg-muted/50 flex flex-col items-start leading-tight p-2 sm:p-3 rounded-lg transition-all duration-200 min-w-0"
                    disabled={isLoading}
                  >
                    <span className="text-xs text-muted-foreground">
                      Hello, sign in
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-foreground text-xs sm:text-sm truncate">
                        Account & Lists
                      </span>
                      <ChevronDown
                        className={`h-3 w-3 transition-transform duration-200 flex-shrink-0 ${
                          showAccountDropdown ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </button>

                  {showAccountDropdown && (
                    <div className="hidden lg:block absolute right-0 top-full mt-2 w-80 bg-white border rounded-lg shadow-xl z-50 overflow-hidden">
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
                            <div className="mt-3">
                              <CreateShopButton
                                variant="outline"
                                size="md"
                                className="w-full h-12"
                                onClick={handleCreateShopClick}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <UserMenu />
              )}
            </div>
          </div>

          {/* Mobile Search */}
          <div className="md:hidden py-2 pb-4 w-full">
            <div className="relative w-full flex items-center">
              <GlobalSearchBar
                compact
                placeholder="Search..."
                showDropdownOnEmpty={false}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Modals and Sidebars */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={handleCloseLoginModal}
        redirectUrl={pathname}
      />
      <CartSidebar isOpen={showCartSidebar} onClose={handleCloseCartSidebar} />
      <NotificationSidebar
        isOpen={showNotificationSidebar}
        onClose={handleCloseNotificationSidebar}
      />
      <WishlistSidebar
        isOpen={showWishlistSidebar}
        onClose={handleCloseWishlistSidebar}
      />
    </>
  );
}
