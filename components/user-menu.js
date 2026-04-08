"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Settings,
  Shield,
  Crown,
  Heart,
  Store,
  ChevronDown,
  X,
  Users,
  ShoppingBag,
} from "lucide-react";
import useAuthStore from "@/stores/authStore";
import { useConnectionStats } from "@/hooks/useConnectionStats";
import Link from "next/link";
import { USER_ROLES } from "@/lib/constants";
import { toast } from "sonner";
import CreateShopButton from "./create-shop-button";
import LogoutButton from "./logout-button";
import { useHasShop } from "@/hooks/useHasShop";
import { Skeleton } from "@/components/ui/skeleton";

// Import shared utilities
import { 
  getCorrectSlugForUser,
  generateProfileSlug 
} from "@/lib/utils/profileSlug";

function UserMenuSkeleton() {
  return (
    <div className="flex flex-col items-start leading-tight p-2 sm:p-3 rounded-lg min-w-0 max-w-[140px] xs:max-w-[160px] sm:max-w-[180px]">
      <div className="flex flex-col items-start w-full gap-1.5">
        <div className="flex items-center gap-1 w-full">
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="flex items-center gap-1 w-full">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-3 w-3 rounded-full ml-1" />
        </div>
      </div>
    </div>
  );
}

export default function UserMenu() {
  const [showDropdown, setShowDropdown] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const { isAuthenticated, user, profile, signOut, isLoading } = useAuthStore();
  const { stats } = useConnectionStats();
  const { hasShop, loading: shopLoading } = useHasShop();
  
  // State for profile URL and serial number
  const [profileUrl, setProfileUrl] = useState('/profile');
  const [serialNumber, setSerialNumber] = useState(0);
  const [urlLoading, setUrlLoading] = useState(true);

  useEffect(() => {
    setMounted(true);
    const timer = setTimeout(() => setReady(true), 50);
    return () => clearTimeout(timer);
  }, []);

  // Calculate profile URL when user/profile changes
  useEffect(() => {
    async function calculateProfileInfo() {
      if (user?.id && profile?.full_name) {
        setUrlLoading(true);
        try {
          // Get correct slug with serial number
          const slug = await getCorrectSlugForUser(profile.full_name, user.id);
          
          // Extract serial number for display
          // slug format: "ritu-singh" or "ritu-singh-1"
          const parts = slug.split('-');
          const lastPart = parts[parts.length - 1];
          
          if (/^\d+$/.test(lastPart)) {
            setSerialNumber(parseInt(lastPart, 10));
          } else {
            setSerialNumber(0);
          }
          
          setProfileUrl(`/profile/${slug}`);
        } catch (error) {
          console.error("Error calculating profile info:", error);
          // Fallback to user ID
          setProfileUrl(`/profile/${user.id}`);
          setSerialNumber(0);
        } finally {
          setUrlLoading(false);
        }
      } else if (user?.id) {
        setProfileUrl(`/profile/${user.id}`);
        setUrlLoading(false);
      } else {
        setUrlLoading(false);
      }
    }
    
    calculateProfileInfo();
  }, [user?.id, profile?.full_name]);

  useEffect(() => {
    setShowDropdown(false);
  }, [router]);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") setShowDropdown(false);
    };
    if (showDropdown) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [showDropdown]);

  const displayName = useCallback(() => {
    if (!profile && !user) return "User";
    return (
      profile?.full_name ||
      user?.user_metadata?.full_name ||
      user?.email?.split("@")[0] ||
      "User"
    );
  }, [profile, user]);

  const displayEmail = user?.email || "";

  const getDisplayName = useCallback(() => {
    const name = displayName();
    return name.split(" ")[0];
  }, [displayName]);

  const getRoleConfig = useCallback(() => {
    const role = profile?.role;
    if (role === USER_ROLES.VENDOR) {
      return {
        icon: <Crown className="w-4 h-4 text-amber-500" />,
        badge: profile?.business_name || "Business",
        color: "amber",
      };
    }
    if (role === USER_ROLES.ADMIN) {
      return {
        icon: <Shield className="w-4 h-4 text-purple-500" />,
        badge: "Admin",
        color: "purple",
      };
    }
    return {
      icon: <User className="w-4 h-4 text-blue-500" />,
      badge: "Member",
      color: "blue",
    };
  }, [profile]);

  const getColorClasses = useCallback((color, type = "bg") => {
    const colorMap = {
      amber: {
        bg: "bg-amber-100 dark:bg-amber-900/30",
        text: "text-amber-600 dark:text-amber-400",
        border: "border-amber-200 dark:border-amber-800",
      },
      purple: {
        bg: "bg-purple-100 dark:bg-purple-900/30",
        text: "text-purple-600 dark:text-purple-400",
        border: "border-purple-200 dark:border-purple-800",
      },
      blue: {
        bg: "bg-blue-100 dark:bg-blue-900/30",
        text: "text-blue-600 dark:text-blue-400",
        border: "border-blue-200 dark:border-blue-800",
      },
      pink: {
        bg: "bg-pink-100 dark:bg-pink-900/30",
        text: "text-pink-600 dark:text-pink-400",
      },
      indigo: {
        bg: "bg-indigo-100 dark:bg-indigo-900/30",
        text: "text-indigo-600 dark:text-indigo-400",
      },
      gray: {
        bg: "bg-gray-100 dark:bg-gray-700",
        text: "text-gray-600 dark:text-gray-400",
      },
      green: {
        bg: "bg-green-100 dark:bg-green-900/30",
        text: "text-green-600 dark:text-green-400",
      },
      orange: {
        bg: "bg-orange-100 dark:bg-orange-900/30",
        text: "text-orange-600 dark:text-orange-400",
      },
    };
    return colorMap[color]?.[type] || colorMap.blue[type];
  }, []);

  const menuItems = [
    {
      href: "/orders",
      icon: ShoppingBag,
      title: "My Orders",
      description: "Track your purchases",
      color: "orange",
    },
    {
      href: "/followed-shops",
      icon: Heart,
      title: "Followed Shops",
      description: "Shops you're following",
      color: "pink",
    },
    {
      href: "/community",
      icon: Users,
      title: "Community",
      description: "Groups & discussions",
      color: "indigo",
    },
    {
      href: "/settings",
      icon: Settings,
      title: "Settings",
      description: "Privacy & preferences",
      color: "gray",
    },
  ];

  const getShopMenuItems = useCallback(() => {
    const items = [];
    if (hasShop && !shopLoading) {
      items.push({
        href: "/vendor/dashboard",
        icon: Store,
        title: "Manage Shop",
        description: "View & edit your shop",
        color: "amber",
      });
    } else if (!hasShop && !shopLoading) {
      items.push({
        href: "/create-shop",
        icon: Store,
        title: "Create Shop",
        description: "Start your business",
        color: "green",
      });
    }
    return items;
  }, [hasShop, shopLoading]);

  const statsItems = [
    {
      id: "connections",
      href: "/community/network",
      count: stats.connections,
      label: "Connections",
      color: "blue",
    },
    {
      id: "followers",
      href: "/community/network",
      count: stats.followers,
      label: "Followers",
      color: "green",
    },
    {
      id: "following",
      href: "/community/network",
      count: stats.following,
      label: "Following",
      color: "purple",
    },
  ];

  const handleLogout = async () => {
    const result = await signOut();
    if (result?.success) {
      router.replace("/");
    } else {
      toast.error(
        "Logout had an error but will continue: " +
          (result?.error || "Unknown error")
      );
      router.replace("/");
    }
  };

  const roleConfig = getRoleConfig();

  const MenuItem = useCallback(
    ({ item, isMobile = false }) => {
      const Icon = item.icon;
      const sizeClasses = isMobile
        ? "gap-4 px-4 py-4 text-lg rounded-xl"
        : "gap-3 px-3 py-3 text-sm rounded-lg";
      return (
        <Link
          href={item.href}
          className={`flex items-center hover:bg-muted/50 transition-all duration-200 group border border-transparent hover:border-muted ${sizeClasses}`}
          onClick={() => setShowDropdown(false)}
        >
          <div
            className={`flex-shrink-0 ${
              isMobile ? "w-12 h-12" : "w-8 h-8"
            } ${getColorClasses(item.color, "bg")} rounded-${
              isMobile ? "xl" : "lg"
            } flex items-center justify-center group-hover:scale-110 transition-transform duration-200`}
          >
            <Icon
              className={`${isMobile ? "h-6 w-6" : "h-5 w-5"} ${getColorClasses(
                item.color,
                "text"
              )}`}
            />
          </div>
          <div className="flex-1 min-w-0">
            <span className="font-medium block truncate">{item.title}</span>
            <p
              className={`${
                isMobile ? "text-sm" : "text-xs"
              } text-muted-foreground truncate`}
            >
              {item.description}
            </p>
          </div>
        </Link>
      );
    },
    [getColorClasses]
  );

  const StatsItem = useCallback(
    ({ item, isMobile = false }) => (
      <Link
        href={item.href}
        onClick={() => setShowDropdown(false)}
        className={`text-center ${
          isMobile ? "p-3 rounded-xl" : "p-2 rounded-lg"
        } ${getColorClasses(item.color, "bg")} hover:${getColorClasses(
          item.color,
          "bg"
        )
          .replace("100", "200")
          .replace("900/30", "900/40")} transition-colors cursor-pointer`}
      >
        <div
          className={`font-semibold ${
            isMobile ? "text-lg" : "text-sm"
          } ${getColorClasses(item.color, "text")
            .replace("600", "700")
            .replace("400", "300")}`}
        >
          {item.count}
        </div>
        <div
          className={`${isMobile ? "text-xs" : "text-xs"} ${getColorClasses(
            item.color,
            "text"
          )}`}
        >
          {item.label}
        </div>
      </Link>
    ),
    [getColorClasses]
  );

  // ProfileSection Component
  const ProfileSection = useCallback(
    ({ isMobile = false }) => {
      if (urlLoading) {
        return (
          <div className={`block ${
            isMobile ? "p-6" : "p-4"
          } bg-gradient-to-r from-[#D21361]/10 to-[#B8114E]/10 dark:from-[#D21361]/20 dark:to-[#B8114E]/20 border-b`}>
            <div className="flex items-center gap-3">
              <Skeleton className={`${
                isMobile ? "w-16 h-16" : "w-12 h-12"
              } rounded-full`} />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          </div>
        );
      }

      return (
        <Link
          href={profileUrl}
          onClick={() => setShowDropdown(false)}
          className={`block ${
            isMobile ? "p-6" : "p-4"
          } bg-gradient-to-r from-[#D21361]/10 to-[#B8114E]/10 dark:from-[#D21361]/20 dark:to-[#B8114E]/20 border-b hover:bg-gradient-to-r hover:from-[#D21361]/20 hover:to-[#B8114E]/20 transition-all duration-200`}
        >
          <div className={`flex items-center ${isMobile ? "gap-4" : "gap-3"}`}>
            <div className="relative flex-shrink-0">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt="Profile"
                  className={`${
                    isMobile ? "w-16 h-16" : "w-12 h-12"
                  } rounded-full object-cover border-2 border-white dark:border-gray-700 shadow-sm`}
                />
              ) : (
                <div
                  className={`${
                    isMobile ? "w-16 h-16" : "w-12 h-12"
                  } bg-gradient-to-r from-[#D21361] to-[#B8114E] rounded-full flex items-center justify-center shadow-sm`}
                >
                  <User
                    className={`${isMobile ? "h-8 w-8" : "h-6 w-6"} text-white`}
                  />
                </div>
              )}
              <div
                className={`absolute ${
                  isMobile
                    ? "-bottom-1 -right-1 w-5 h-5"
                    : "-bottom-0.5 -right-0.5 w-4 h-4"
                } bg-green-500 border-2 border-white dark:border-gray-700 rounded-full`}
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p
                  className={`${
                    isMobile ? "text-xl font-bold" : "font-semibold"
                  } text-foreground truncate`}
                >
                  Hello, {getDisplayName()}
                </p>
                {roleConfig.icon}
              </div>
              <p
                className={`${
                  isMobile ? "text-sm" : "text-xs"
                } text-muted-foreground truncate font-medium`}
              >
                {displayEmail}
              </p>
              <div className="flex items-center gap-1 mt-1 flex-wrap">
                <span
                  className={`text-xs ${getColorClasses(
                    roleConfig.color,
                    "bg"
                  )} ${getColorClasses(roleConfig.color, "text")
                    .replace("600", "700")
                    .replace(
                      "400",
                      "300"
                    )} px-2 py-0.5 rounded-full font-medium flex-shrink-0`}
                >
                  {roleConfig.badge}
                </span>
                {/* {serialNumber > 0 && (
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                    #{serialNumber}
                  </span>
                )} */}
                {profile?.gender_verified && (
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Shield className="w-3 h-3 text-green-500" />
                    <span className="text-xs text-green-600 dark:text-green-400">
                      Verified
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </Link>
      );
    },
    [user, profile, getDisplayName, displayEmail, roleConfig, getColorClasses, displayName, profileUrl, serialNumber, urlLoading]
  );

  // Mobile Profile Link
  const MobileProfileLink = useCallback(() => {
    if (urlLoading) {
      return (
        <div className="flex items-center gap-4 px-4 py-4 text-lg hover:bg-muted/50 rounded-xl transition-all duration-200 border border-transparent hover:border-muted group">
          <Skeleton className="w-12 h-12 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      );
    }

    return (
      <Link
        href={profileUrl}
        className="flex items-center gap-4 px-4 py-4 text-lg hover:bg-muted/50 rounded-xl transition-all duration-200 border border-transparent hover:border-muted group"
        onClick={() => setShowDropdown(false)}
      >
        <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-200 flex-shrink-0">
          <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
        </div>
        <div className="flex-1 min-w-0">
          <span className="font-medium block truncate">
            Your Profile
          </span>
          <p className="text-sm text-muted-foreground truncate">
            Manage your public profile
          </p>
        </div>
      </Link>
    );
  }, [profileUrl, urlLoading]);

  const AdminSection = useCallback(
    ({ isMobile = false }) => {
      if (profile?.role !== USER_ROLES.ADMIN) return null;
      return (
        <MenuItem
          item={{
            href: "/admin",
            icon: Shield,
            title: "Admin Dashboard",
            description: isMobile
              ? "Platform management center"
              : "Platform management",
            color: "purple",
          }}
          isMobile={isMobile}
        />
      );
    },
    [profile, MenuItem]
  );

  // Main button text with serial number
  const getButtonText = () => {
    if (serialNumber > 0) {
      return `${roleConfig.badge} #${serialNumber}`;
    }
    return roleConfig.badge;
  };

  if (
    !mounted ||
    !ready ||
    isLoading ||
    !isAuthenticated ||
    !user ||
    !profile
  ) {
    return <UserMenuSkeleton />;
  }

  const allMenuItems = [...menuItems, ...getShopMenuItems()];
  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="text-sm hover:bg-muted/50 flex flex-col items-start leading-tight p-2 sm:p-3 rounded-lg transition-all duration-200 min-w-0 max-w-[140px] xs:max-w-[160px] sm:max-w-[180px] group"
        disabled={isLoading}
      >
        <div className="flex flex-col items-start w-full">
          <div className="flex items-center gap-1 w-full">
            <span className="text-sm font-medium xs:text-sm text-muted-foreground truncate">
              Hello, {getDisplayName()}
            </span>
          </div>
          <div className="flex items-center gap-1 w-full">
            <span className="font-bold text-foreground text-sm xs:text-sm truncate">
              {getButtonText()}
            </span>
            <ChevronDown
              className={`h-3 w-3 xs:h-4 xs:w-4 transition-transform duration-200 flex-shrink-0 group-hover:scale-110 ml-1 ${
                showDropdown ? "rotate-180" : ""
              }`}
            />
          </div>
        </div>
      </button>

      {showDropdown && (
        <>
          {/* Desktop Dropdown */}
          <div className="hidden lg:block">
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowDropdown(false)}
            />
            <div className="absolute right-0 top-full mt-2 w-80 bg-background border rounded-xl shadow-2xl z-50 overflow-hidden animate-fade-in">
              <ProfileSection />
              <div className="p-2 max-h-[calc(100vh-200px)] overflow-y-auto">
                {allMenuItems.map((item) => (
                  <MenuItem key={item.href} item={item} />
                ))}
                <AdminSection />

                <div className="border-t my-2"></div>
                <div className="px-3 py-2 mb-2">
                  {/* Stats can be enabled here if needed */}
                  {/* <div className="grid grid-cols-3 gap-2 text-center">
                    {statsItems.map((item) => (
                      <StatsItem key={item.id} item={item} />
                    ))}
                  </div> */}
                </div>
                <div className="px-3 py-2">
                  <LogoutButton onLogout={handleLogout} className="w-full" />
                </div>
              </div>
            </div>
          </div>

          {/* Mobile Dropdown */}
          <div className="lg:hidden fixed inset-0 z-50 bg-background animate-slide-in">
            <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-[#D21361]/10 to-[#B8114E]/10 dark:from-[#D21361]/20 dark:to-[#B8114E]/20 sticky top-0 bg-background z-10">
              <button
                onClick={() => setShowDropdown(false)}
                className="h-10 w-10 flex items-center justify-center rounded-lg hover:bg-muted/50 transition-colors"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
              <h2 className="text-lg font-semibold">My Account</h2>
              <div className="w-10"></div>
            </div>
            <div className="h-[calc(100vh-64px)] overflow-y-auto pb-20">
              <ProfileSection isMobile={true} />
              {/* Stats section for mobile if needed */}
              {/* <div className="p-4 border-b">
                <div className="grid grid-cols-3 gap-3">
                  {statsItems.map((item) => (
                    <StatsItem key={item.id} item={item} isMobile={true} />
                  ))}
                </div>
              </div> */}
              <div className="p-4">
                <div className="space-y-2">
                  <MobileProfileLink />
                  {allMenuItems.map((item) => (
                    <MenuItem key={item.href} item={item} isMobile={true} />
                  ))}
                  <AdminSection isMobile={true} />
                </div>
                <div className="sticky bottom-0 left-0 right-0 bg-background border-t p-4 mt-8">
                  <LogoutButton
                    onLogout={handleLogout}
                    className="w-full text-lg py-3"
                  />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Overlay */}
      {showDropdown && (
        <div
          className="fixed inset-0 z-40 lg:z-40"
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
}