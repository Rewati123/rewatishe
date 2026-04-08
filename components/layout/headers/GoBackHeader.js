"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  MoreVertical,
  Share,
  Bell,
  ChevronDown,
  Heart,
  ShoppingCart,
  Users,
  Briefcase,
  MessageCircle,
  Building,
  TrendingUp,
  Target,
  BookOpen,
  Zap,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useRouter, usePathname } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import Link from "next/link";
import { copyToClipboard } from "@/lib/utils/community/chat-utils";
import { buildUrl } from "@/lib/utils/url-utils";
import GlobalSearchBar from "@/components/search/GlobalSearchBar";
import NotificationSidebar from "@/components/notification-sidebar";
import LoginModal from "@/components/login-modal";
import UserMenu from "@/components/user-menu";
import { useAuth } from "@/hooks/useAuth";
import { useUnreadCounts } from "@/stores/realtime-store-provider";

const GoBackHeader = ({
  title,
  subtitle,
  showShare = true,
  customActions,
  onBack,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const [pageTitle, setPageTitle] = useState(title || "");
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const { isAuthenticated, isLoading } = useAuth();
  const unreadCounts = useUnreadCounts();

  useEffect(() => {
    if (!title) {
      const segments = pathname.split("/").filter(Boolean);
      const lastSegment = segments[segments.length - 1];

      if (lastSegment) {
        const readableTitle = lastSegment
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
        setPageTitle(readableTitle);
      } else {
        setPageTitle("Page");
      }
    }
  }, [pathname, title]);

  const handleGoBack = () => {
    if (onBack) {
      onBack();
    } else if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  const handleShare = async () => {
    const currentUrl = buildUrl(pathname);
    if (navigator.share) {
      try {
        await navigator.share({
          title: pageTitle,
          url: currentUrl,
        });
      } catch {
        console.log("Share cancelled");
      }
    } else {
      try {
        const ok = await copyToClipboard(currentUrl);
        if (!ok) throw new Error("clipboard blocked");
      } catch (error) {
        console.error("Failed to copy URL:", error);
      }
    }
  };

  // Determine which icons to show based on route
  const isCommerceRoute =
    pathname.startsWith("/commerce") ||
    pathname.startsWith("/product") ||
    pathname.startsWith("/category") ||
    pathname.startsWith("/cart") ||
    pathname.startsWith("/wishlist");
  const isCommunityRoute = pathname.startsWith("/community");

  const renderRouteSpecificIcons = () => {
    if (isCommerceRoute) {
      return (
        <>
          <button
            onClick={() => router.push("/wishlist")}
            className="flex flex-col items-center justify-center px-2 py-1 hover:bg-gray-100 rounded transition-colors"
            title="Wishlist"
          >
            <Heart className="h-5 w-5 text-gray-600" />
            <span className="text-xs text-gray-600 mt-0.5">Wishlist</span>
          </button>
          <button
            onClick={() => router.push("/cart")}
            className="flex flex-col items-center justify-center px-2 py-1 hover:bg-gray-100 rounded transition-colors relative"
            title="Cart"
          >
            <ShoppingCart className="h-5 w-5 text-gray-600" />
            <span className="text-xs text-gray-600 mt-0.5">Cart</span>
            {unreadCounts.cart > 0 && (
              <Badge className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs bg-red-500">
                {unreadCounts.cart > 9 ? "9+" : unreadCounts.cart}
              </Badge>
            )}
          </button>
        </>
      );
    }

    if (isCommunityRoute) {
      return (
        <>
          <button
            onClick={() => router.push("/community/network")}
            className="flex flex-col items-center justify-center px-2 py-1 hover:bg-gray-100 rounded transition-colors"
            title="My Network"
          >
            <Users className="h-5 w-5 text-gray-600" />
            <span className="text-xs text-gray-600 mt-0.5">Network</span>
          </button>
          <button
            onClick={() => router.push("/community/jobs")}
            className="flex flex-col items-center justify-center px-2 py-1 hover:bg-gray-100 rounded transition-colors"
            title="Jobs"
          >
            <Briefcase className="h-5 w-5 text-gray-600" />
            <span className="text-xs text-gray-600 mt-0.5">Jobs</span>
          </button>
          <button
            onClick={() => router.push("/chat")}
            className="flex flex-col items-center justify-center px-2 py-1 hover:bg-gray-100 rounded transition-colors relative"
            title="Messaging"
          >
            <MessageCircle className="h-5 w-5 text-gray-600" />
            <span className="text-xs text-gray-600 mt-0.5">Messages</span>
            {unreadCounts.messages > 0 && (
              <Badge className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs bg-red-500">
                {unreadCounts.messages > 9 ? "9+" : unreadCounts.messages}
              </Badge>
            )}
          </button>
          <button
            onClick={() => setShowNotificationSidebar(true)}
            className="flex flex-col items-center justify-center px-2 py-1 hover:bg-gray-100 rounded transition-colors relative"
            title="Notifications"
          >
            <Bell className="h-5 w-5 text-gray-600" />
            <span className="text-xs text-gray-600 mt-0.5">Notifications</span>
            {unreadCounts.notifications > 0 && (
              <Badge className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs bg-red-500">
                {unreadCounts.notifications > 9
                  ? "9+"
                  : unreadCounts.notifications}
              </Badge>
            )}
          </button>

          {/* Business Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className="flex flex-col items-center justify-center px-2 py-1 hover:bg-gray-100 rounded transition-colors text-gray-600"
                title="For Business"
              >
                <Building className="h-5 w-5" />
                <div className="flex items-center gap-0.5">
                  <span className="text-xs mt-0.5">Business</span>
                  <ChevronDown className="h-3 w-3" />
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <div className="p-3 border-b">
                <h3 className="font-semibold text-sm mb-1">
                  Business Solutions
                </h3>
                <p className="text-xs text-muted-foreground">
                  Grow your business with SHEconomy
                </p>
              </div>

              <DropdownMenuItem asChild>
                <Link href="/business/talent" className="cursor-pointer">
                  <Users className="w-4 h-4 mr-3" />
                  <div>
                    <div className="font-medium">Talent Solutions</div>
                    <div className="text-xs text-muted-foreground">
                      Find, hire, and develop women talent
                    </div>
                  </div>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link href="/business/marketing" className="cursor-pointer">
                  <TrendingUp className="w-4 h-4 mr-3" />
                  <div>
                    <div className="font-medium">Marketing Solutions</div>
                    <div className="text-xs text-muted-foreground">
                      Reach and engage women entrepreneurs
                    </div>
                  </div>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link href="/business/sales" className="cursor-pointer">
                  <Target className="w-4 h-4 mr-3" />
                  <div>
                    <div className="font-medium">Sales Solutions</div>
                    <div className="text-xs text-muted-foreground">
                      Accelerate your sales pipeline
                    </div>
                  </div>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link href="/business/learning" className="cursor-pointer">
                  <BookOpen className="w-4 h-4 mr-3" />
                  <div>
                    <div className="font-medium">Learning Solutions</div>
                    <div className="text-xs text-muted-foreground">
                      Empower your team with skills
                    </div>
                  </div>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem asChild>
                <Link href="/business/advertise" className="cursor-pointer">
                  <Zap className="w-4 h-4 mr-3" />
                  <div>
                    <div className="font-medium">Advertise on SHEconomy</div>
                    <div className="text-xs text-muted-foreground">
                      Promote your business to our community
                    </div>
                  </div>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/community/groups" className="cursor-pointer">
                  <Users className="w-4 h-4 mr-3" />
                  <div>
                    <div className="font-medium">Groups</div>
                    <div className="text-xs text-muted-foreground">
                      Build your brand presence
                    </div>
                  </div>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/business/create-page" className="cursor-pointer">
                  <Plus className="w-4 h-4 mr-3" />
                  <div>
                    <div className="font-medium">Create a Company Page</div>
                    <div className="text-xs text-muted-foreground">
                      Build your brand presence
                    </div>
                  </div>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <div className="p-3">
                <Button
                  className="w-full bg-[#D21361] hover:bg-[#B8114E]"
                  asChild
                >
                  <Link href="/business/get-started">Get Started</Link>
                </Button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </>
      );
    }

    return null;
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b border-gray-200">
      <div className="flex items-center justify-between h-14 px-4 gap-3">
        {/* Left side - Back button and title */}
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleGoBack}
            className="h-8 w-8 p-0 hover:bg-gray-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-semibold text-gray-900 truncate max-w-xs">
              {pageTitle}
            </h1>
            {subtitle && (
              <p className="text-sm text-gray-500 truncate">{subtitle}</p>
            )}
          </div>
        </div>

        {/* Middle - Common Search */}
        <div className="flex-1 max-w-[640px] hidden md:block">
          <GlobalSearchBar
            compact
            placeholder="Search..."
            showDropdownOnEmpty={false}
          />
        </div>

        {/* Right side - Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {customActions}

          {/* Route-specific icons */}
          <div className="hidden md:flex items-center gap-2">
            {renderRouteSpecificIcons()}

            {/* Default notifications for non-community routes */}
            {!isCommunityRoute && (
              <button
                onClick={() => setShowNotificationSidebar(true)}
                className="flex flex-col items-center justify-center px-2 py-1 hover:bg-gray-100 rounded transition-colors relative"
                title="Notifications"
              >
                <Bell className="h-5 w-5 text-gray-600" />
                <span className="text-xs text-gray-600 mt-0.5">
                  Notifications
                </span>
                {unreadCounts.notifications > 0 && (
                  <Badge className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full p-0 flex items-center justify-center text-xs bg-red-500">
                    {unreadCounts.notifications > 9
                      ? "9+"
                      : unreadCounts.notifications}
                  </Badge>
                )}
              </button>
            )}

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

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 hover:bg-gray-100"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {showShare && (
                <DropdownMenuItem onClick={handleShare}>
                  <Share className="w-4 h-4 mr-2" />
                  Share
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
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

export const useGoBackHeader = () => {
  const pathname = usePathname();

  const exceptionRoutes = [
    "/shepay",
    "/commerce",
    "/community",
    "/vendor/setup",
    "/vendor/dashboard",
    "/vendor/products",
    "/vendor/services",
    "/vendor/settings",
    "/chat",
    "/classes",
    "/co-work",
  ];

  const isExceptionRoute = exceptionRoutes.some((route) =>
    pathname.startsWith(route),
  );
  const isMainRoute = pathname === "/" || pathname === "/home";

  return !isExceptionRoute && !isMainRoute;
};

export default GoBackHeader;
