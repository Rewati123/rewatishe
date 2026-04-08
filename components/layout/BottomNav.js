"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import useAuthStore from "@/stores/authStore";
import LoginModal from "@/components/login-modal";
import GenderProtectedLink from "@/components/auth/gender-protected-link";
import GenderVerificationModal from "@/components/gender-verification-modal";
import GenderDeniedModal from "@/components/gender-denied-modal";
import { useToast } from "@/hooks/use-toast";
import {
  Grid3X3,
  Users,
  MessageCircle,
  CreditCard,
  ShoppingBag,
  ShoppingCart,
  Radio,
  Briefcase,
  BarChart3,
  Package,
  Bell,
  TrendingUp,
  Settings,
  Calendar,
  Home,
  PlusSquare,
  User,
  PlayCircle,
  LogIn,
  Heart,
} from "lucide-react";
import EnhancedSHEconomyPostModal from "@/components/Community/post-composer/enhanced-sheconomy-post-modal";
import UnreadChatBadge from "@/components/chat/UnreadChatBadge";
import {
  useStoreStats,
  useUnreadCounts,
} from "@/stores/realtime-store-provider";

import CartSidebar from "@/components/cart-sidebar";
import WishlistSidebar from "@/components/wishlist-sidebar";
import NotificationSidebar from "@/components/notification-sidebar";
import { getCorrectSlugForUser, generateProfileSlug, getUserIdFromSlug } from "@/lib/utils/profileSlug";

const BottomNav = () => {
  const pathname = usePathname();
  const router = useRouter();

  // Use atomic selectors
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const profile = useAuthStore((state) => state.profile);
  const isLoading = useAuthStore((state) => state.isLoading);
  const loadProfile = useAuthStore((state) => state.loadProfile);

  const { toast } = useToast();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showPostModal, setShowPostModal] = useState(false);
  const [showCartSidebar, setShowCartSidebar] = useState(false);
  const [showWishlistSidebar, setShowWishlistSidebar] = useState(false);
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false);
  const [showGenderModal, setShowGenderModal] = useState(false);
  const [showGenderDeniedModal, setShowGenderDeniedModal] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [profileSlug, setProfileSlug] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const storeStats = useStoreStats();
  const unread = useUnreadCounts();

  useEffect(() => {
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkIsMobile();
    window.addEventListener("resize", checkIsMobile);

    return () => window.removeEventListener("resize", checkIsMobile);
  }, []);

  // Fetch profile slug when user is authenticated
  const fetchProfileSlug = useCallback(async () => {
    if (isAuthenticated && user?.id) {
      // IMPORTANT: Use full_name from profile, not from user_metadata or email
      const fullName = profile?.full_name || user?.user_metadata?.full_name
      
      if (!fullName) {
        console.log('⚠️ No full name available yet, waiting for profile...')
        return
      }
      
      setIsLoadingProfile(true)
      try {
        console.log('🔄 Fetching slug for full name:', fullName, 'User ID:', user.id)
        const slug = await getCorrectSlugForUser(fullName, user.id)
        console.log('✅ Generated slug:', slug)
        setProfileSlug(slug)
        return slug
      } catch (error) {
        console.error('Error fetching profile slug:', error)
        // Fallback: generate basic slug without checking duplicates
        const fallbackSlug = generateProfileSlug(fullName)
        console.log('⚠️ Using fallback slug:', fallbackSlug)
        setProfileSlug(fallbackSlug)
        return fallbackSlug
      } finally {
        setIsLoadingProfile(false)
      }
    } else {
      setProfileSlug(null)
      return null
    }
  }, [isAuthenticated, user?.id, profile?.full_name])

  // Fetch slug when profile is loaded
  useEffect(() => {
    if (profile?.full_name && user?.id) {
      fetchProfileSlug()
    }
  }, [profile?.full_name, user?.id, fetchProfileSlug])

  // Handle profile click with slug-based navigation
  const handleProfileClick = async (e) => {
    e.preventDefault()
    
    // Prevent multiple clicks
    if (isNavigating) {
      console.log('Already navigating, please wait...')
      return
    }
    
    console.log('🔍 Profile button clicked')
    console.log('Is authenticated:', isAuthenticated)
    console.log('Profile data:', profile)
    console.log('Current profileSlug:', profileSlug)
    
    // Check if user is authenticated
    if (!isAuthenticated || !user?.id) {
      console.log('User not authenticated, showing login modal')
      handleLoginClick(e)
      return
    }
    
    // Check if profile is loaded
    if (!profile?.full_name) {
      console.log('Profile not loaded yet, waiting...')
      toast({
        title: "Loading",
        description: "Please wait while we load your profile...",
      })
      return
    }
    
    setIsNavigating(true)
    
    try {
      let slugToUse = profileSlug
      
      // If we don't have a slug, fetch it now using profile full name
      if (!slugToUse) {
        console.log('No slug available, fetching now with full name:', profile.full_name)
        
        slugToUse = await getCorrectSlugForUser(profile.full_name, user.id)
        
        if (!slugToUse) {
          // Last resort fallback
          slugToUse = generateProfileSlug(profile.full_name)
        }
        
        if (slugToUse) {
          setProfileSlug(slugToUse)
        }
      }
      
      // Verify slug is valid
      if (!slugToUse || slugToUse.trim() === '') {
        console.error('No valid slug generated')
        toast({
          title: "Error",
          description: "Unable to load profile. Please try again.",
          variant: "destructive",
        })
        return
      }
      
      // Construct the profile URL
      const profileUrl = `/profile/${slugToUse}`
      console.log('🚀 Navigating to:', profileUrl)
      console.log('✅ Using full name:', profile.full_name)
      
      // Optional: Verify that the slug resolves to the current user
      try {
        const userIdFromSlug = await getUserIdFromSlug(slugToUse)
        if (userIdFromSlug === user.id) {
          console.log('✅ Slug verified, navigating...')
          router.push(profileUrl)
        } else {
          console.warn('⚠️ Slug verification mismatch, but still navigating')
          router.push(profileUrl)
        }
      } catch (verifyError) {
        console.warn('Slug verification failed, but still attempting navigation', verifyError)
        router.push(profileUrl)
      }
      
    } catch (error) {
      console.error('Error in profile navigation:', error)
      toast({
        title: "Error",
        description: "Unable to load profile. Please try again.",
        variant: "destructive",
      })
      // Last resort: use the profile's full name if available
      if (profile?.full_name) {
        const fallbackSlug = generateProfileSlug(profile.full_name)
        if (fallbackSlug) {
          console.log('Using profile full name fallback slug:', fallbackSlug)
          router.push(`/profile/${fallbackSlug}`)
        }
      }
    } finally {
      // Reset navigation flag after a delay
      setTimeout(() => {
        setIsNavigating(false)
      }, 1000)
    }
  }

  // Handle post click with gender protection
  const handlePostClick = (e) => {
    e.preventDefault();

    // Wait for loading to complete
    if (isLoading) {
      return;
    }

    try {
      // Check if user is logged in
      if (!isAuthenticated || !user) {
        setShowLoginModal(true);
        return;
      }

      // Wait for profile to be loaded if it's null but user is authenticated
      if (!profile) {
        // Profile is loading, just return for now
        return;
      }

      // User is authenticated - check gender and verification status
      console.log("Profile data:", profile); // Debug log
      console.log(
        "Gender:",
        profile?.gender,
        "Verified:",
        profile?.is_verified,
      ); // Debug log

      if (profile?.gender === true && profile?.is_verified === true) {
        // Female and verified - open post modal
        console.log("Opening post modal - user is verified female");
        setShowPostModal(true);
      } else if (profile?.gender === true && profile?.is_verified === false) {
        // Female but not verified - show verification modal
        console.log("Showing gender verification modal");
        setShowGenderModal(true);
      } else {
        // Not female - show gender denied modal
        console.log(
          "Showing gender denied modal - user is not female or gender is",
          profile?.gender,
        );
        setShowGenderDeniedModal(true);
      }
    } catch (error) {
      console.error("Error in handlePostClick:", error);
      toast({
        title: "Error",
        description: "An error occurred. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Cart sidebar handlers
  const handleCartClick = (e) => {
    e.preventDefault();
    setShowCartSidebar(true);
  };

  // Wishlist sidebar handler
  const handleWishlistClick = (e) => {
    e.preventDefault();
    setShowWishlistSidebar(true);
  };

  // Notification sidebar handler
  const handleNotificationClick = (e) => {
    e.preventDefault();
    setShowNotificationSidebar(true);
  };

  // AI Support handler
  const handleAISupportClick = (e) => {
    e.preventDefault();
    window.dispatchEvent(new Event("openChatWidget"));
  };

  // Login handler
  const handleLoginClick = (e) => {
    e.preventDefault();
    setShowLoginModal(true);
  };

  // Gender verification success handler
  const handleGenderVerificationSuccess = async () => {
    setShowGenderModal(false);

    // Reload profile to get updated verification status
    if (user?.id) {
      await loadProfile(user.id);
      // After successful gender verification, open the post modal
      setShowPostModal(true);
    }
  };

  // Don't show bottom nav on admin pages, chat details, co-work, or desktop
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/chat") ||
    pathname.startsWith("/meeting") ||
    pathname.startsWith("/co-work")
  )
    return null;

  const getNavItems = () => {
    if (pathname === "/") {
      if (!isAuthenticated) {
        return [
          { href: "/", icon: Home, label: "Home" },
          {
            href: "https://radio.sheconomy.in/",
            icon: PlayCircle,
            label: "Radio",
            isExternal: true,
          },
          { href: "#", icon: Heart, label: "Wishlist", isWishlist: true },
          { href: "/cart", icon: ShoppingCart, label: "Cart" },
        ];
      }
      return [
        { href: "/", icon: Home, label: "Home" },
        {
          href: "#",
          icon: PlusSquare,
          label: "Post",
          isPost: true,
        },
        {
          href: "https://radio.sheconomy.in/",
          icon: PlayCircle,
          label: "Radio",
          isExternal: true,
        },
        {
          href: "/community/network",
          icon: Users,
          label: "My Network",
          isProtected: true,
        },
      ];
    }

    if (pathname.startsWith("/shepay")) {
      return [
        { href: "/", icon: Home, label: "Home" },
        { href: "/shepay/wallet", icon: CreditCard, label: "Wallet" },
        { href: "/shepay/history", icon: BarChart3, label: "History" },
        { href: "/shepay/settings", icon: Settings, label: "Settings" },
      ];
    }

    if (
      pathname.startsWith("/commerce") ||
      pathname.startsWith("/category") ||
      pathname.startsWith("/product")
    ) {
      const baseItems = [
        { href: "/commerce", icon: Home, label: "Home" },
        { href: "#", icon: ShoppingCart, label: "Cart", isCart: true },
        { href: "#", icon: Heart, label: "Wishlist", isWishlist: true },
        {
          href: "#",
          icon: MessageCircle,
          label: "AI Support",
          isAISupport: true,
        },
      ];

      const lastItem = !isAuthenticated
        ? { href: "#", icon: LogIn, label: "Sign In", isLogin: true }
        : { href: "#", icon: User, label: "Profile", isProfile: true };

      return [...baseItems, lastItem];
    }

    if (pathname.startsWith("/community")) {
      return [
        { href: "/", icon: Home, label: "Home" },
        {
          href: "/community/network",
          icon: Users,
          label: "Network",
          isProtected: true,
        },
        {
          href: "#",
          icon: PlusSquare,
          label: "Create",
          isPost: true,
        },
        { href: "#", icon: Bell, label: "Notifications", isNotification: true },
        { href: "/community/jobs", icon: Briefcase, label: "Jobs" },
      ];
    }

    if (pathname.startsWith("/vendor")) {
      return [
        { href: "/vendor/dashboard", icon: BarChart3, label: "Dashboard" },
        { href: "/vendor/products", icon: Package, label: "Products" },
        { href: "/vendor/orders", icon: ShoppingCart, label: "Orders" },
        { href: "/vendor/analytics", icon: TrendingUp, label: "Analytics" },
        { href: "/vendor/settings", icon: Settings, label: "Settings" },
      ];
    }

    if (pathname.startsWith("/radio")) {
      return [
        { href: "/", icon: Home, label: "Home" },
        { href: "/radio/live", icon: Radio, label: "Live" },
        { href: "/radio/shows", icon: Calendar, label: "Shows" },
        { href: "/radio/favorites", icon: Users, label: "Favorites" },
      ];
    }

    if (pathname.startsWith("/co-work")) {
      return [
        { href: "/", icon: Home, label: "Home" },
        { href: "/co-work/spaces", icon: Briefcase, label: "Spaces" },
        { href: "/co-work/bookings", icon: Calendar, label: "Bookings" },
        { href: "/co-work/community", icon: Users, label: "Community" },
      ];
    }

    if (pathname.startsWith("/chat")) {
      return [
        { href: "/", icon: Home, label: "Home" },
        {
          href: "/chat/conversations",
          icon: MessageCircle,
          label: "Chats",
          isProtected: true,
        },
        {
          href: "/chat/groups",
          icon: Users,
          label: "Groups",
          isProtected: true,
        },
        { href: "/chat/calls", icon: Radio, label: "Calls", isProtected: true },
      ];
    }

    if (!isAuthenticated) {
      return [
        { href: "/", icon: Home, label: "Home" },
        { href: "/commerce", icon: ShoppingBag, label: "Shop" },
        { href: "#", icon: ShoppingCart, label: "Cart", isCart: true },
      ];
    }

    return [
      { href: "/", icon: Home, label: "Home" },
      {
        href: "/community/network",
        icon: Users,
        label: "Network",
        isProtected: true,
      },
      { href: "/chat", icon: MessageCircle, label: "Chat", isProtected: true },
    ];
  };

  const navItems = getNavItems();

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 xl:hidden safe-area-inset-bottom">
        <div className="flex items-center justify-around py-2 px-1 max-w-full mx-auto">
          {navItems.map((item, index) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            const baseButtonStyles =
              "flex flex-col items-center gap-0.5 py-1.5 px-1.5 rounded-lg transition-all duration-200 active:scale-95 min-w-[50px] touch-manipulation";

            const activeStyles = isActive
              ? "text-blue-600 bg-blue-50 border border-blue-200"
              : "text-gray-600 hover:text-gray-900";

            const key = `${item.label || item.href}-${index}`;

            // Special buttons
            if (item.isLogin) {
              return (
                <button
                  key={key}
                  onClick={handleLoginClick}
                  className={`${baseButtonStyles} ${activeStyles}`}
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="text-[10px] xs:text-xs font-medium leading-tight text-center">
                    {item.label}
                  </span>
                </button>
              );
            }

            if (item.isProfile) {
              return (
                <button
                  key={key}
                  onClick={handleProfileClick}
                  disabled={isLoadingProfile || isNavigating || !profile?.full_name}
                  className={`${baseButtonStyles} ${activeStyles} ${
                    (isLoadingProfile || isNavigating || !profile?.full_name) ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  title={!profile?.full_name ? "Loading profile..." : "Go to profile"}
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="text-[10px] xs:text-xs font-medium leading-tight text-center">
                    {isLoadingProfile || isNavigating ? 'Loading...' : item.label}
                  </span>
                </button>
              );
            }

            if (item.isPost) {
              return (
                <button
                  key={key}
                  onClick={handlePostClick}
                  className="flex flex-col items-center justify-center gap-1 py-2 px-2 "
                >
                  {/* Icon wrapper updated */}
                  <div className="p-1 bg-pink-600 rounded-sm">
                    <Icon className="h-6 w-6 text-white" />
                  </div>

                  <span className="text-xs font-medium leading-tight text-center">
                    {item.label}
                  </span>
                </button>
              );
            }

            if (item.isCart) {
              return (
                <button
                  key={key}
                  onClick={handleCartClick}
                  className={`${baseButtonStyles} ${activeStyles}`}
                >
                  <div className="relative">
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    {(storeStats.cart?.count || 0) > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] xs:text-[10px] rounded-full w-3.5 h-3.5 xs:w-4 xs:h-4 flex items-center justify-center border border-white shadow-sm">
                        {storeStats.cart.count > 99
                          ? "99+"
                          : storeStats.cart.count}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] xs:text-xs font-medium leading-tight text-center">
                    {item.label}
                  </span>
                </button>
              );
            }

            if (item.isWishlist) {
              return (
                <button
                  key={key}
                  onClick={handleWishlistClick}
                  className={`${baseButtonStyles} ${activeStyles}`}
                >
                  <div className="relative">
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    {(storeStats.wishlist?.count || 0) > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] xs:text-[10px] rounded-full w-3.5 h-3.5 xs:w-4 xs:h-4 flex items-center justify-center border border-white shadow-sm">
                        {storeStats.wishlist.count > 99
                          ? "99+"
                          : storeStats.wishlist.count}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] xs:text-xs font-medium leading-tight text-center">
                    {item.label}
                  </span>
                </button>
              );
            }

            if (item.isNotification) {
              return (
                <button
                  key={key}
                  onClick={handleNotificationClick}
                  className={`${baseButtonStyles} ${activeStyles}`}
                >
                  <div className="relative">
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    {unread.notifications > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] xs:text-[10px] rounded-full w-3.5 h-3.5 xs:w-4 xs:h-4 flex items-center justify-center border border-white shadow-sm">
                        {unread.notifications > 99
                          ? "99+"
                          : unread.notifications}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] xs:text-xs font-medium leading-tight text-center">
                    {item.label}
                  </span>
                </button>
              );
            }

            if (item.isAISupport) {
              return (
                <button
                  key={key}
                  onClick={handleAISupportClick}
                  className={`${baseButtonStyles} ${activeStyles}`}
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="text-[10px] xs:text-xs font-medium leading-tight text-center">
                    {item.label}
                  </span>
                </button>
              );
            }

            // Protected route
            if (item.isProtected) {
              return (
                <GenderProtectedLink
                  key={key}
                  href={item.href}
                  className={`${baseButtonStyles} ${activeStyles}`}
                >
                  <div className="relative">
                    {item.label === "Chat" || item.label === "Chats" ? (
                      <UnreadChatBadge size="small">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </UnreadChatBadge>
                    ) : (
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    )}
                  </div>
                  <span className="text-[10px] xs:text-xs font-medium leading-tight text-center">
                    {item.label}
                  </span>
                </GenderProtectedLink>
              );
            }

            // External link
            if (item.isExternal) {
              return (
                <a
                  key={key}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${baseButtonStyles} ${activeStyles}`}
                >
                  <div className="relative">
                    {item.label === "Chat" || item.label === "Chats" ? (
                      <UnreadChatBadge size="small">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                      </UnreadChatBadge>
                    ) : (
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    )}
                  </div>
                  <span className="text-[10px] xs:text-xs font-medium leading-tight text-center">
                    {item.label}
                  </span>
                </a>
              );
            }

            // Default: internal Link
            return (
              <Link
                key={key}
                href={item.href}
                className={`${baseButtonStyles} ${activeStyles}`}
              >
                <div className="relative">
                  {item.label === "Chat" || item.label === "Chats" ? (
                    <UnreadChatBadge size="small">
                      <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                    </UnreadChatBadge>
                  ) : (
                    <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                  )}
                </div>
                <span className="text-[10px] xs:text-xs font-medium leading-tight text-center">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        redirectUrl={pathname}
      />

      {/* Cart Sidebar */}
      <CartSidebar
        isOpen={showCartSidebar}
        onClose={() => setShowCartSidebar(false)}
      />

      {/* Wishlist Sidebar */}
      <WishlistSidebar
        isOpen={showWishlistSidebar}
        onClose={() => setShowWishlistSidebar(false)}
      />

      {/* Notification Sidebar */}
      <NotificationSidebar
        isOpen={showNotificationSidebar}
        onClose={() => setShowNotificationSidebar(false)}
      />

      {/* Post Modal - Desktop */}
      {!isMobile && (
        <EnhancedSHEconomyPostModal
          isOpen={showPostModal}
          onClose={() => setShowPostModal(false)}
          onPost={() => setShowPostModal(false)}
        />
      )}

      {/* Post Modal */}
      <EnhancedSHEconomyPostModal
        isOpen={showPostModal}
        onClose={() => setShowPostModal(false)}
        onPost={() => setShowPostModal(false)}
      />

      {/* Gender Verification Modal */}
      {showGenderModal && (
        <GenderVerificationModal
          isOpen={showGenderModal}
          onClose={() => setShowGenderModal(false)}
          userId={user?.id}
          onVerificationComplete={handleGenderVerificationSuccess}
        />
      )}

      {/* Gender Denied Modal */}
      {showGenderDeniedModal && (
        <GenderDeniedModal
          isOpen={showGenderDeniedModal}
          onClose={() => setShowGenderDeniedModal(false)}
          onOpenGenderVerification={() => {
            setShowGenderDeniedModal(false);
            setShowGenderModal(true);
          }}
        />
      )}
    </>
  );
};

export default BottomNav;