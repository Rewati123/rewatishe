"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import GlobalSearchBar from "@/components/search/GlobalSearchBar";
import LoginModal from "@/components/login-modal";
import CartSidebar from "@/components/cart-sidebar";
import NotificationSidebar from "@/components/notification-sidebar";
import WishlistSidebar from "@/components/wishlist-sidebar";
import {
  useStoreStats,
  useUnreadCounts,
} from "@/stores/store-hooks";

import {
  X,
  Users,
  MessageCircle,
  ShoppingCart,
  Bell,
  Heart,
  Building2,
  ChevronDown,
  TrendingUp,
  Target,
  Zap,
  BookOpen,
  Plus,
} from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import UserMenu from "@/components/user-menu";
import { useAuth } from "@/hooks/useAuth";
import NotificationIcon from "./headers/NotificationIcon.jsx";
import { supabase } from "@/lib/supabase";

// Safe NotificationIcon wrapper
const SafeNotificationIcon = () => {
  try {
    return <NotificationIcon />;
  } catch (error) {
    console.warn('NotificationIcon error:', error);
    return null;
  }
};

// Safe hook wrappers to prevent runtime errors
const useSafeStoreStats = () => {
  try {
    return useStoreStats();
  } catch (error) {
    console.warn('useStoreStats error:', error);
    return { cart: { count: 0 }, wishlist: { count: 0 } };
  }
};

const useSafeUnreadCounts = () => {
  try {
    return useUnreadCounts();
  } catch (error) {
    console.warn('useUnreadCounts error:', error);
    return { notifications: 0 };
  }
};

const useSafeAuth = () => {
  try {
    return useAuth();
  } catch (error) {
    console.warn('useAuth error:', error);
    return { isAuthenticated: false, isLoading: false };
  }
};

const getHeaderIcons = (pathname) => {
  if (pathname === "/") {
    return [
      { href: "/network", icon: Users, label: "My Network" },
      { href: "/chat", icon: MessageCircle, label: "Chat" },
      { href: "/cart", icon: ShoppingCart, label: "Cart" },
      { href: "/notifications", icon: Bell, label: "Notifications" },
    ];
  }
  if (pathname.startsWith("/commerce")) {
    return [
      { href: "/commerce/wishlist", icon: Heart, label: "Wishlist" },
      { href: "/commerce/cart", icon: ShoppingCart, label: "Cart" },
      { href: "/notifications", icon: Bell, label: "Notifications" },
    ];
  }
  if (pathname.startsWith("/community")) {
    return [
      { href: "/community/network", icon: Users, label: "My Network" },
      { href: "/community/jobs", icon: Building2, label: "Jobs" },
      { href: "/chat", icon: MessageCircle, label: "Messaging" },
      { href: "/notifications", icon: Bell, label: "Notifications" },
    ];
  }
  return [];
};

const shouldShowBusinessDropdown = (pathname) => {
  return pathname.startsWith("/community");
};

const SectionHeader = () => {
  const router = useRouter();
  const pathname = usePathname();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showCartSidebar, setShowCartSidebar] = useState(false);
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false);
  const [showWishlistSidebar, setShowWishlistSidebar] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [recommendedPages, setRecommendedPages] = useState([]);
  const [isLoadingPages, setIsLoadingPages] = useState(false);
  const { isAuthenticated, isLoading } = useSafeAuth();
  const storeStats = useSafeStoreStats();
  const unreadCounts = useSafeUnreadCounts();

  // Fetch recommended pages directly from Supabase
  useEffect(() => {
    const fetchRecommendedPages = async () => {
      try {
        setIsLoadingPages(true);
        
        const { data, error } = await supabase
          .from('companypages')
          .select('id, name, logo_url, tagline, industry, headquarters')
          .order('created_at', { ascending: false })
          .limit(3);

        if (error) {
          console.error('Error fetching recommended pages:', error);
          setRecommendedPages([]);
        } else {
          setRecommendedPages(data || []);
        }
      } catch (error) {
        console.error('Error fetching recommended pages:', error);
        setRecommendedPages([]);
      } finally {
        setIsLoadingPages(false);
      }
    };

    fetchRecommendedPages();
  }, []);

  const handleCloseLoginModal = () => setShowLoginModal(false);
  const handleCloseCartSidebar = () => setShowCartSidebar(false);
  const handleCloseNotificationSidebar = () =>
    setShowNotificationSidebar(false);
  const handleCloseWishlistSidebar = () => setShowWishlistSidebar(false);

  // Close sidebar on escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setShowMobileSidebar(false);
      }
    };

    if (showMobileSidebar) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [showMobileSidebar]);

  // Mobile sidebar content with dynamic recommended pages
  const MobileSidebar = () => (
    <div className="fixed inset-0 z-50 flex flex-col bg-white max-w-full overflow-hidden">
      {/* Header - Fixed */}
      <div className="flex-shrink-0 flex items-center justify-between p-3 sm:p-4 border-b bg-gradient-to-r from-[#D21361] to-[#B8114E] text-white">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center bg-white/20 rounded-lg">
            <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div>
            <span className="text-lg sm:text-xl font-bold block">For Business</span>
            <span className="text-xs sm:text-sm text-white/80 block">SHEconomy Business Solutions</span>
          </div>
        </div>
        <button
          onClick={() => setShowMobileSidebar(false)}
          className="p-1.5 sm:p-2 rounded-full hover:bg-white/20 transition-colors"
        >
          <X className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>
      </div>

      {/* Scrollable Content - INCLUDING Button */}
      <div className="flex-1 overflow-y-auto pb-20 sm:pb-24">
        <div className="p-3 sm:p-4 space-y-4 sm:space-y-6">
          {/* Business Solutions Section */}
          <div>
            <h3 className="font-bold text-base sm:text-lg mb-3 sm:mb-4 text-gray-800 px-1">Business Solutions</h3>
            <div className="space-y-2 sm:space-y-3">
              {/* <Link 
                href="/business/talent" 
                className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-gray-200 hover:border-[#D21361] hover:bg-pink-50 transition-all duration-200"
                onClick={() => setShowMobileSidebar(false)}
              >
                <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="h-5 w-5 sm:h-6 sm:w-6 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 text-sm sm:text-base">Talent Solutions</div>
                  <div className="text-xs sm:text-sm text-gray-600 mt-1">Find, hire, and develop women talent</div>
                </div>
              </Link> */}
{/* 
              <Link 
                href="/business/marketing" 
                className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-gray-200 hover:border-[#D21361] hover:bg-pink-50 transition-all duration-200"
                onClick={() => setShowMobileSidebar(false)}
              >
                <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 sm:h-6 sm:w-6 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 text-sm sm:text-base">Marketing Solutions</div>
                  <div className="text-xs sm:text-sm text-gray-600 mt-1">Reach and engage women entrepreneurs</div>
                </div>
              </Link> */}
{/* 
              <Link 
                href="/business/sales" 
                className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-gray-200 hover:border-[#D21361] hover:bg-pink-50 transition-all duration-200"
                onClick={() => setShowMobileSidebar(false)}
              >
                <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Target className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 text-sm sm:text-base">Sales Solutions</div>
                  <div className="text-xs sm:text-sm text-gray-600 mt-1">Accelerate your sales pipeline</div>
                </div>
              </Link> */}

              <Link 
                href="https://learning.sheconomy.in/" 
                className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-gray-200 hover:border-[#D21361] hover:bg-pink-50 transition-all duration-200"
                onClick={() => setShowMobileSidebar(false)}
              >
                <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <BookOpen className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 text-sm sm:text-base">Learning Solutions</div>
                  <div className="text-xs sm:text-sm text-gray-600 mt-1">Empower your team with skills</div>
                </div>
              </Link>
            </div>
          </div>

          {/* Advertising & Other Options */}
          <div>
            <h3 className="font-bold text-base sm:text-lg mb-3 sm:mb-4 text-gray-800 px-1">Advertising & Promotion</h3>
            <div className="space-y-2 sm:space-y-3">
              {/* <Link 
                href="/business/advertise" 
                className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-gray-200 hover:border-[#D21361] hover:bg-pink-50 transition-all duration-200"
                onClick={() => setShowMobileSidebar(false)}
              >
                <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                  <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-yellow-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 text-sm sm:text-base">Advertise on SHEconomy</div>
                  <div className="text-xs sm:text-sm text-gray-600 mt-1">Promote your business to our community</div>
                </div>
              </Link> */}

              <Link 
                href="/community/groups" 
                className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-gray-200 hover:border-[#D21361] hover:bg-pink-50 transition-all duration-200"
                onClick={() => setShowMobileSidebar(false)}
              >
                <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                  <Users className="h-5 w-5 sm:h-6 sm:w-6 text-indigo-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 text-sm sm:text-base">Groups</div>
                  <div className="text-xs sm:text-sm text-gray-600 mt-1">Build your brand presence</div>
                </div>
              </Link>

              <Link 
                href="/business/create-page" 
                className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-gray-200 hover:border-[#D21361] hover:bg-pink-50 transition-all duration-200"
                onClick={() => setShowMobileSidebar(false)}
              >
                <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-pink-100 rounded-lg flex items-center justify-center">
                  <Plus className="h-5 w-5 sm:h-6 sm:w-6 text-pink-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 text-sm sm:text-base">Create Page</div>
                  <div className="text-xs sm:text-sm text-gray-600 mt-1">Build your brand presence</div>
                </div>
              </Link>
            </div>
          </div>

          {/* Dynamic Recommended Pages Section */}
          {recommendedPages.length > 0 && (
            <div>
              <h3 className="font-bold text-base sm:text-lg mb-3 sm:mb-4 text-gray-800 px-1">Recommended Pages</h3>
              <div className="space-y-2 sm:space-y-3">
                {recommendedPages.map((page) => (
                  <Link 
                    key={page.id}
                    href={`/community/companypage/${page.id}`}
                    className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-gray-200 hover:border-[#D21361] hover:bg-pink-50 transition-all duration-200"
                    onClick={() => setShowMobileSidebar(false)}
                  >
                    <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-purple-100 to-pink-100 rounded-lg flex items-center justify-center overflow-hidden">
                      {page.logo_url ? (
                        <img 
                          src={page.logo_url} 
                          alt={page.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Building2 className="h-5 w-5 sm:h-6 sm:w-6 text-purple-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 text-sm sm:text-base truncate">
                        {page.name}
                      </div>
                      <div className="text-xs sm:text-sm text-gray-600 mt-1 line-clamp-2">
                        {page.tagline || page.industry || 'Company Page'}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Loading state for recommended pages */}
          {isLoadingPages && (
            <div>
              <h3 className="font-bold text-base sm:text-lg mb-3 sm:mb-4 text-gray-800 px-1">Recommended Pages</h3>
              <div className="space-y-2 sm:space-y-3">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border border-gray-200">
                    <div className="flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 rounded-lg animate-pulse" />
                    <div className="flex-1 min-w-0">
                      <div className="h-4 bg-gray-200 rounded animate-pulse mb-2" />
                      <div className="h-3 bg-gray-200 rounded animate-pulse w-3/4" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Get Started Button */}
          <div className="pt-4 sm:pt-6 border-t mt-4 sm:mt-6">
            <Button 
              className="w-full h-12 sm:h-14 bg-gradient-to-r from-[#D21361] to-[#B8114E] hover:from-[#B8114E] hover:to-[#9E0F42] text-white font-bold text-base sm:text-lg rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
              asChild
            >
              <Link href="/business/get-started" onClick={() => setShowMobileSidebar(false)}>
                Get Started for Business
              </Link>
            </Button>
            <p className="text-center text-xs text-gray-500 mt-2 px-2">
              Join thousands of businesses growing with SHEconomy
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b bg-background">
        <div className="w-full px-4">
          <div className="flex h-16 items-center justify-between">
            {/* Close Icon Button - Before Logo */}
            <button
              onClick={() => router.push('/')}
              className="p-2 rounded-lg hover:bg-muted/50 transition-colors text-muted-foreground hover:text-foreground"
              aria-label="Close or go back"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 flex-1">
              {/* Mobile Logo with Sidebar Trigger */}
              <div className="flex items-center gap-1 md:hidden">
                <button
                  onClick={() => setShowMobileSidebar(true)}
                  className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <Logo />
                  <ChevronDown className="h-4 w-4 text-gray-600" />
                </button>
              </div>

              {/* Desktop Logo */}
              <div className="hidden md:flex items-center gap-1">
                <Logo />
              </div>
              
              <div className="hidden md:block flex-1 max-w-2xl">
                <GlobalSearchBar
                  placeholder="Search products, services, category, people, shops, posts, groups, pages..."
                  showDropdownOnEmpty={false}
                />
              </div>
            </div>

            <div className="hidden xl:flex items-center gap-4 ml-6 mr-4">
              {getHeaderIcons(pathname).map((item) => {
                const Icon = item.icon;

                if (item.label === "Cart") {
                  return (
                    <button
                      key={item.href}
                      onClick={() => setShowCartSidebar(true)}
                      className="flex flex-col items-center gap-1 p-1 rounded transition-colors text-muted-foreground hover:text-primary"
                    >
                      <div className="relative">
                        <ShoppingCart className="h-6 w-6" />
                        {storeStats.cart.count > 0 && (
                          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                            {storeStats.cart.count > 99 ? "99+" : storeStats.cart.count}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium">Cart</span>
                    </button>
                  );
                }
                if (item.label === "Wishlist") {
                  return (
                    <button
                      key={item.href}
                      onClick={() => setShowWishlistSidebar(true)}
                      className="flex flex-col items-center gap-1 p-1 rounded transition-colors text-muted-foreground hover:text-primary"
                    >
                      <div className="relative">
                        <Heart className="h-6 w-6" />
                        {storeStats.wishlist.count > 0 && (
                          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                            {storeStats.wishlist.count > 99 ? "99+" : storeStats.wishlist.count}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium">Wishlist</span>
                    </button>
                  );
                }
                if (item.label === "Notifications") {
                  return (
                    <button
                      key={item.href}
                      onClick={() => setShowNotificationSidebar(true)}
                      className="flex flex-col items-center gap-1 p-1 rounded transition-colors text-muted-foreground hover:text-primary"
                    >
                      <div className="relative">
                        <Bell className="h-6 w-6" />
                        {unreadCounts.notifications > 0 && (
                          <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                            {unreadCounts.notifications > 99 ? "99+" : unreadCounts.notifications}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium">Notifications</span>
                    </button>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex flex-col items-center gap-1 p-1 rounded transition-colors text-muted-foreground hover:text-primary"
                  >
                    <Icon className="h-6 w-6" />
                    <span className="text-xs font-medium">{item.label}</span>
                  </Link>
                );
              })}

              {shouldShowBusinessDropdown(pathname) && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="flex flex-col items-center gap-1 p-1 h-auto text-muted-foreground hover:text-primary"
                    >
                      <Building2 className="h-6 w-6" />
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-medium">
                          For Business
                        </span>
                        <ChevronDown className="h-3 w-3" />
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-80">
                    {/* <div className="p-3 border-b">
                      <h3 className="font-semibold text-sm mb-1">
                        Business Solutions
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Grow your business with SHEconomy
                      </p>
                    </div> */}

                    {/* <DropdownMenuItem asChild>
                      <Link href="/business/talent" className="cursor-pointer">
                        <Users className="w-4 h-4 mr-3" />
                        <div>
                          <div className="font-medium">Talent Solutions</div>
                          <div className="text-xs text-muted-foreground">
                            Find, hire, and develop women talent
                          </div>
                        </div>
                      </Link>
                    </DropdownMenuItem> */}

                    {/* <DropdownMenuItem asChild>
                      <Link href="/business/marketing" className="cursor-pointer">
                        <TrendingUp className="w-4 h-4 mr-3" />
                        <div>
                          <div className="font-medium">Marketing Solutions</div>
                          <div className="text-xs text-muted-foreground">
                            Reach and engage women entrepreneurs
                          </div>
                        </div>
                      </Link>
                    </DropdownMenuItem> */}

                    {/* <DropdownMenuItem asChild>
                      <Link href="/business/sales" className="cursor-pointer">
                        <Target className="w-4 h-4 mr-3" />
                        <div>
                          <div className="font-medium">Sales Solutions</div>
                          <div className="text-xs text-muted-foreground">
                            Accelerate your sales pipeline
                          </div>
                        </div>
                      </Link>
                    </DropdownMenuItem> */}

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

                    {/* <DropdownMenuItem asChild>
                      <Link href="/business/advertise" className="cursor-pointer">
                        <Zap className="w-4 h-4 mr-3" />
                        <div>
                          <div className="font-medium">Advertise on SHEconomy</div>
                          <div className="text-xs text-muted-foreground">
                            Promote your business to our community
                          </div>
                        </div>
                      </Link>
                    </DropdownMenuItem> */}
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

                    {/* <div className="p-3">
                      <Button
                        className="w-full bg-[#D21361] hover:bg-[#B8114E]"
                        asChild
                      >
                        <Link href="/business/get-started">Get Started</Link>
                      </Button>
                    </div> */}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            {/* Mobile Notification */}
            <div className="md:hidden">
              <SafeNotificationIcon />
            </div>

            {/* Auth Section */}
            <div className="flex items-center gap-2">
              {!isAuthenticated ? (
                <div className="relative">
                  <button
                    onClick={() => setShowAccountDropdown(!showAccountDropdown)}
                    className="text-sm hover:bg-muted/50 flex flex-col items-start leading-tight p-2 sm:p-3 rounded-lg transition-all duration-200 min-w-0 hidden md:block"
                    disabled={isLoading}
                  >
                    <span className="text-xs sm:text-xs text-muted-foreground">
                      Hello, sign in
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-foreground text-xs sm:text-sm truncate">
                        Account & Lists
                      </span>
                      <ChevronDown
                        className={`h-3 w-3 sm:h-3 sm:w-3 transition-transform duration-200 flex-shrink-0 ${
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
          </div>

          <div className="md:hidden w-full pb-4">
            <GlobalSearchBar
              compact
              placeholder="Search products, services, category, people, shops, posts, groups, pages..."
              showDropdownOnEmpty={false}
            />
          </div>
        </div>
      </header>

      {/* Mobile Sidebar */}
      {showMobileSidebar && <MobileSidebar />}

      {/* Backdrop for mobile sidebar */}
      {showMobileSidebar && (
        <div 
          className="fixed inset-0 z-40 bg-black bg-opacity-50"
          onClick={() => setShowMobileSidebar(false)}
        />
      )}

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
};

// Safe wrapper for the entire SectionHeader component
const SafeSectionHeader = () => {
  try {
    return <SectionHeader />;
  } catch (error) {
    console.error('SectionHeader crashed:', error);
    // Return a minimal header fallback
    return (
      <header className="sticky top-0 z-50 w-full border-b bg-background">
        <div className="w-full px-4">
          <div className="flex h-16 items-center justify-between">
            <div className="text-lg font-bold">SHEconomy</div>
          </div>
        </div>
      </header>
    );
  }
};

export default SafeSectionHeader;