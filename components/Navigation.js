"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import GenderProtectedLink from "./auth/gender-protected-link";
import { ComingSoonModal } from "./ui/coming-soon-modal";
import useAuthStore from "@/stores/authStore";
import { useHasShop } from "@/hooks/useHasShop";
import { useTotalChatUnreadCount } from "@/hooks/useChatUnreadCounts";
import {
  ShoppingBag,
  Users,
  ShoppingCart,
  MessageCircle,
  Briefcase,
  Shapes,
} from "lucide-react";

const NAV_ITEM_BASE_STYLES =
  "flex flex-col items-center gap-1 sm:gap-2 md:gap-3 snap-center flex-shrink-0 md:flex-1 min-w-[70px] sm:min-w-[90px] md:min-w-0 cursor-pointer";
const ICON_BASE_STYLES =
  "rounded-full flex items-center justify-center shadow-md hover:shadow-lg transition-all duration-200 ease-out group-hover:scale-105 group-active:scale-95 border-2 border-white/20 relative";

const SIZE_CLASSES = {
  base: "w-12 h-12",
  sm: "sm:w-14 sm:h-14",
  md: "md:w-16 md:h-16",
  lg: "lg:w-18 lg:h-18",
  xl: "xl:w-20 xl:h-20",
};

export default function Navigation() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { hasShop } = useHasShop();
  const { totalUnread, hasUnreadMessages } = useTotalChatUnreadCount();
  const [isComingSoonModalOpen, setIsComingSoonModalOpen] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState("");
  const [showLeftScroll, setShowLeftScroll] = useState(false);
  const [showRightScroll, setShowRightScroll] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const scrollContainerRef = useRef(null);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  if (pathname !== "/") return null;

  const shouldShowUnread = isHydrated && isAuthenticated && hasUnreadMessages;
  const displayUnreadCount = isHydrated && isAuthenticated ? totalUnread : 0;

  const navigationItems = [
    // Uncomment if needed
    // {
    //   icon: CreditCard,
    //   label: "SHEPay",
    //   gradient: "from-[#D21361] to-[#B8114E]",
    //   href: "/shepay",
    //   comingSoon: true,
    // },
    {
      icon: ShoppingBag,
      label: "Commerce",
      gradient: "from-[#D21361] to-[#B8114E]",
      href: "/commerce",
    },
    {
      icon: Users,
      label: "Community",
      gradient: "from-[#D21361] to-[#B8114E]",
      href: "/community",
    },
    {
      icon: ShoppingCart,
      label: "Curate Shop",
      gradient: "from-[#D21361] to-[#B8114E]",
      href: "/curate-shop",
    },
    {
      icon: MessageCircle,
      label: "Chat",
      gradient: "from-[#D21361] to-[#B8114E]",
      href: "/chat",
      hasNotification: shouldShowUnread,
      notificationCount: displayUnreadCount,
    },
    {
      icon: Shapes,
      label: "Classes",
      gradient: "from-[#D21361] to-[#B8114E]",
      href: "/classes",
      isLive: true,
      external: false,
    },
    {
      icon: Briefcase,
      label: "Co-work",
      gradient: "from-[#D21361] to-[#B8114E]",
      href: "/co-work",
      isLive: true,
    },
  ];

  const handleNavigation = (href, comingSoon, e) => {
    e.preventDefault();
    if (comingSoon) {
      setSelectedFeature(href.replace("/", ""));
      setIsComingSoonModalOpen(true);
      return;
    }

    if (href === "/curate-shop") {
      if (hasShop) {
        router.push("/vendor/dashboard");
      } else {
        router.push("/curate-shop");
      }
      return;
    }

    router.push(href);
  };

  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;

    setShowLeftScroll(scrollLeft > 0);
    setShowRightScroll(scrollLeft < scrollWidth - clientWidth - 1);
  }, []);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    handleScroll();

    container.addEventListener("scroll", handleScroll);
    window.addEventListener("resize", handleScroll);

    return () => {
      container.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [handleScroll]);

  const scrollByPercent = (direction = "left") => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const amount = container.clientWidth * 0.8;
    container.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    });
  };

  const renderNotificationBadge = (count) => {
    if (count <= 0) return null;
    return (
      <div className="absolute -top-1 -right-1 bg-red-500 text-white text-[7px] sm:text-[8px] md:text-[9px] min-w-[14px] sm:min-w-[16px] h-4 rounded-full font-bold flex items-center justify-center">
        {count > 99 ? "99+" : count}
      </div>
    );
  };

  const renderBadge = (item) => {
    if (item.isLive) {
      return (
        <div className="absolute -top-1 -right-1 flex items-center">
          <div className="bg-red-500 text-white text-[7px] sm:text-[8px] md:text-[9px] px-1 py-0.5 rounded-full font-bold flex items-center gap-1">
            <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></div>
            LIVE
          </div>
        </div>
      );
    }
    if (item.hasNotification && item.notificationCount > 0) {
      return renderNotificationBadge(item.notificationCount);
    }
    return null;
  };

  const getDisplayLabel = (item) => {
    if (isHydrated && item.href === "/curate-shop" && hasShop) {
      return "Manage Shop";
    }
    return item.label;
  };

  const isProtectedRoute = (href) => href === "/community" || href === "/chat";

  if (!isHydrated) return null;

  return (
    <>
      <div className="w-full relative">
        <div
          ref={scrollContainerRef}
          className={`
            flex items-center gap-2 sm:gap-3 md:gap-4 lg:gap-5 xl:gap-6
            overflow-x-auto xl:overflow-x-visible scrollbar-hide scroll-smooth snap-x snap-mandatory
            touch-pan-x overscroll-behavior-x-contain
            px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 w-full mt-1
          `}
        >
          {navigationItems.map((item, index) => {
            const Icon = item.icon;
            const label = getDisplayLabel(item);
            const gradientClass = `bg-gradient-to-br ${item.gradient}`;
            const iconSizeClasses = Object.values(SIZE_CLASSES).join(" ");

            const content = (
              <div
                className={`${iconSizeClasses} ${ICON_BASE_STYLES} ${gradientClass} group`}
              >
                <Icon className="w-5 h-5 sm:w-6 sm:h-6 md:w-7 md:h-7 lg:w-8 lg:h-8 text-white" />
                {renderBadge(item)}
              </div>
            );

            if (item.comingSoon) {
              return (
                <div
                  key={index}
                  onClick={() => {
                    setSelectedFeature(label);
                    setIsComingSoonModalOpen(true);
                  }}
                  className={`${NAV_ITEM_BASE_STYLES} cursor-pointer`}
                >
                  {content}
                  <span className="text-[10px] sm:text-xs md:text-sm lg:text-base text-gray-700 text-center group-hover:text-primary">
                    {label}
                  </span>
                  {/* <span className="text-[8px] sm:text-[9px] md:text-[10px] text-gray-500 -mt-0.5">
                    Coming Soon
                  </span> */}
                </div>
              );
            }

            if (item.href === "/curate-shop") {
              return (
                <div
                  key={index}
                  onClick={(e) =>
                    handleNavigation(item.href, item.comingSoon, e)
                  }
                  className={NAV_ITEM_BASE_STYLES}
                >
                  {content}
                  <span className="text-[10px] sm:text-xs md:text-sm lg:text-base text-gray-700 text-center group-hover:text-primary">
                    {label}
                  </span>
                </div>
              );
            }

            if (isProtectedRoute(item.href)) {
              return (
                <GenderProtectedLink
                  key={index}
                  href={item.href}
                  className={NAV_ITEM_BASE_STYLES}
                >
                  {content}
                  <span className="text-[10px] sm:text-xs md:text-sm lg:text-base text-gray-700 text-center group-hover:text-primary">
                    {label}
                  </span>
                </GenderProtectedLink>
              );
            }

            const linkProps = item.external
              ? { target: "_blank", rel: "noreferrer" }
              : {};
            return (
              <Link
                key={index}
                href={item.href}
                {...linkProps}
                className={NAV_ITEM_BASE_STYLES}
              >
                {content}
                <span className="text-[10px] sm:text-xs md:text-sm lg:text-base text-gray-700 text-center group-hover:text-primary">
                  {label}
                </span>
              </Link>
            );
          })}
        </div>

        {showLeftScroll && (
          <ScrollButton
            direction="left"
            onClick={() => scrollByPercent("left")}
          />
        )}
        {showRightScroll && (
          <ScrollButton
            direction="right"
            onClick={() => scrollByPercent("right")}
          />
        )}
      </div>

      <ComingSoonModal
        isOpen={isComingSoonModalOpen}
        onClose={() => setIsComingSoonModalOpen(false)}
        featureName={selectedFeature}
      />

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </>
  );
}

function ScrollButton({ direction, onClick }) {
  const isLeft = direction === "left";
  return (
    <div
      className={`xl:hidden absolute ${
        isLeft ? "left-0" : "right-0"
      } top-0 bottom-0 z-10 flex items-center`}
    >
      <div
        className={`w-8 h-full bg-gradient-to-${
          isLeft ? "r" : "l"
        } from-background via-background/80 to-transparent pointer-events-none`}
      />
      <button
        onClick={onClick}
        className="absolute p-1 bg-white/90 hover:bg-white rounded-full shadow-md transition-all duration-200 hover:scale-110 active:scale-95"
        style={{
          left: isLeft ? "0.25rem" : "auto",
          right: isLeft ? "auto" : "0.25rem",
        }}
        aria-label={`Scroll ${direction}`}
      >
        <svg
          className="w-3 h-3 text-gray-600"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d={isLeft ? "M15 19l-7-7 7-7" : "M9 5l7 7-7 7"}
          />
        </svg>
      </button>
    </div>
  );
}
