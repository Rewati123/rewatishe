"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  X,
  Home,
  Package,
  ShoppingCart,
  BarChart3,
  Settings,
  Users,
  Store,
  Star,
  Megaphone,
  Truck,
  CalendarDays,
} from "lucide-react";
// import UserMenu from "@/components/user-menu";
import { useAuth } from "@/hooks/useAuth";
// import useAuthStore from "@/stores/authStore";

export default function VendorHeader({ isSidebarOpen, setIsSidebarOpen }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuth();
  // const { user, profile } = useAuthStore();
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Close sidebar when route changes
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname, setIsSidebarOpen]);

  const sidebarItems = [
    {
      name: "Dashboard",
      icon: Home,
      path: "/vendor/dashboard",
      description: "Overview and statistics",
      disabled: false,
    },
    {
      name: "Products",
      icon: Package,
      path: "/vendor/products",
      description: "Manage your inventory",
      disabled: false,
    },
    {
      name: "Orders",
      icon: ShoppingCart,
      path: "/vendor/orders",
      description: "View and manage orders",
      disabled: false,
    },
    {
      name: "Analytics",
      icon: BarChart3,
      path: "/vendor/analytics",
      description: "Sales and performance",
      disabled: false,
    },
    // {
    //   name: "Customers",
    //   icon: Users,
    //   path: "/vendor/customers",
    //   description: "Customer management",
    //   disabled: true,
    // },
    {
      name: "Delivery",
      icon: Truck,
      path: "/vendor/delivery",
      description: "Delivery management",
      disabled: false,
    },
    {
      name: "Ads & Promo",
      icon: Megaphone,
      path: "/vendor/marketing-and-promotional",
      description: "Marketing campaigns",
      disabled: false,
    },
    {
      name: "Sale Events",
      icon: CalendarDays,
      path: "/vendor/sales-events",
      description: "Join & manage sale events",
      disabled: false,
    },
    {
      name: "Reviews",
      icon: Star,
      path: "/vendor/reviews",
      description: "Reviews management",
      disabled: false,
    },
    {
      name: "Settings",
      icon: Settings,
      path: "/vendor/settings",
      description: "Shop and account settings",
      disabled: false,
    },
  ];

  const isActive = (path) => {
    // For products, match both /vendor/products and /vendor/products/[id]
    if (path === "/vendor/products") {
      return pathname.startsWith("/vendor/products");
    }
    // For marketing, match the marketing route
    if (path === "/vendor/marketing-and-promotional") {
      return pathname.startsWith("/vendor/marketing-and-promotional");
    }
    // For sale events, match all sub-routes
    if (path === "/vendor/sales-events") {
      return pathname.startsWith("/vendor/sales-events");
    }
    return pathname === path;
  };

  return (
    <>
      {/* Desktop Sidebar - Only shows on large screens */}

      <div className="hidden lg:flex lg:flex-shrink-0">
        <div className="flex flex-col w-64 border-r border-gray-300 bg-white h-screen sticky top-0">
          <DesktopSidebarContent
            sidebarItems={sidebarItems}
            isActive={isActive}
            router={router}
            isAuthenticated={isAuthenticated}
            isLoading={isLoading}
            setShowLoginModal={setShowLoginModal}
          />
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      <div
        className={`fixed inset-0 z-[9999] lg:hidden transition-all duration-300 ${
          isSidebarOpen ? "visible" : "invisible"
        }`}
      >
        <div
          className={`fixed inset-0 bg-black transition-opacity duration-300 ${
            isSidebarOpen ? "bg-opacity-50" : "bg-opacity-0"
          }`}
          onClick={() => setIsSidebarOpen(false)}
        />
        <div
          className={`fixed inset-y-0 left-0 flex max-w-xs w-full transform transition-transform duration-300 ease-in-out ${
            isSidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="relative flex w-full flex-1 flex-col bg-white shadow-xl">
            <MobileSidebarContent
              sidebarItems={sidebarItems}
              isActive={isActive}
              router={router}
              isAuthenticated={isAuthenticated}
              isLoading={isLoading}
              setShowLoginModal={setShowLoginModal}
              closeSidebar={() => setIsSidebarOpen(false)}
            />
          </div>
        </div>
      </div>
    </>
  );
}

function MobileSidebarContent({
  sidebarItems,
  isActive,
  router,
  closeSidebar,
}) {
  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="flex items-center h-16 px-4 border-b border-gray-300 justify-between">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-r from-pink-600 to-purple-600 rounded-lg p-2">
            <Store className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-lg font-bold text-gray-900">Vendor Panel</h1>
        </div>
        <button
          onClick={closeSidebar}
          className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-300"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.name}
              onClick={() => {
                if (!item.disabled) {
                  router.push(item.path);
                  closeSidebar();
                }
              }}
              disabled={item.disabled}
              className={`
                w-full flex items-center px-3 py-3 text-sm font-medium rounded-lg transition-colors
                ${
                  item.disabled
                    ? "text-gray-400 cursor-not-allowed opacity-60"
                    : isActive(item.path)
                      ? "bg-pink-50 text-pink-700 border-l-4 border-pink-600"
                      : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                }
              `}
            >
              <Icon className="mr-3 h-5 w-5 flex-shrink-0" />
              <div className="text-left">
                <div className="font-medium">{item.name}</div>
                <div className="text-xs text-gray-500 mt-1">
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Bottom section
      <div className="border-t border-gray-300 p-4">
        {!isAuthenticated ? (
          <button
            onClick={() => {
              setShowLoginModal(true);
              closeSidebar();
            }}
            className="w-full border border-pink-600 text-pink-600 px-4 py-2 rounded-lg hover:bg-pink-50"
            disabled={isLoading}
          >
            {isLoading ? "Loading..." : "Login / Register"}
          </button>
        ) : (
          <div className="px-2">
            <UserMenu />
          </div>
        )}
      </div> */}
    </div>
  );
}

function DesktopSidebarContent({ sidebarItems, isActive, router }) {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center h-16 px-4 border-b border-gray-300">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-r from-pink-600 to-purple-600 rounded-lg p-2">
            <Store className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-lg font-bold text-gray-900">Vendor Panel</h1>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto">
        {sidebarItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.name}
              onClick={() => !item.disabled && router.push(item.path)}
              disabled={item.disabled}
              className={`
                w-full flex items-center px-3 py-3 text-sm rounded-lg transition-colors
                ${
                  item.disabled
                    ? "text-gray-400 cursor-not-allowed opacity-60"
                    : isActive(item.path)
                      ? "bg-pink-50 text-pink-700 border-l-4 border-pink-600"
                      : "text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                }
              `}
            >
              <Icon className="mr-3 h-5 w-5 flex-shrink-0" />
              <div className="text-left">
                <div className="font-medium">{item.name}</div>
                <div className="text-xs text-gray-500 mt-1">
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Bottom section
      <div className="border-t border-gray-300 p-4 mt-auto">
        {!isAuthenticated ? (
          <button
            onClick={() => setShowLoginModal(true)}
            className="w-full border border-pink-600 text-pink-600 px-4 py-2 rounded-lg hover:bg-pink-50"
            disabled={isLoading}
          >
            {isLoading ? "Loading..." : "Login / Register"}
          </button>
        ) : (
          <div className="px-2">
            <UserMenu />
          </div>
        )}
      </div> */}
    </div>
  );
}
