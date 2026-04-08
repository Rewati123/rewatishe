"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Search,
  Camera,
  Mic,
  ArrowLeft,
  ShoppingBag,
  Users,
  ShoppingCart,
  MessageCircle,
  Radio,
  CreditCard,
} from "lucide-react";
import LoginModal from "./login-modal";
import GenderProtectedLink from "./auth/gender-protected-link";
import UserMenu from "./user-menu";
import { useAuth } from "@/hooks/useAuth";

export default function HeaderWithBack() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleBackToHome = () => {
    router.back();
  };

  const getPageTitle = () => {
    switch (pathname) {
      case "/shepay":
        return "ShePay";
      case "/commerce":
        return "Commerce";
      case "/community":
        return "Community";
      case "/curate-shop":
        return "Curate Shop";
      case "/chat":
        return "Chat";
      case "/radio":
        return "Radio";
      default:
        if (pathname.startsWith("/product/")) return "Product Details";
        return "SHEconomy";
    }
  };

  const navigationItems = [
    {
      icon: CreditCard,
      label: "ShePay",
      color: "bg-rose-400",
      href: "/shepay",
      protected: false,
    },
    {
      icon: ShoppingBag,
      label: "Commerce",
      color: "bg-blue-500",
      href: "/commerce",
      protected: false,
    },
    {
      icon: Users,
      label: "Community",
      color: "bg-green-400",
      href: "/community",
      protected: true,
    },
    {
      icon: ShoppingCart,
      label: "Curate Shop",
      color: "bg-purple-400",
      href: "/curate-shop",
      protected: false,
    },
    {
      icon: MessageCircle,
      label: "Chat",
      color: "bg-orange-400",
      href: "/chat",
      protected: true,
    },
    {
      icon: Radio,
      label: "Radio",
      color: "bg-pink-400",
      href: "https://radio.sheconomy.in",
      protected: false,
    },
  ];

  return (
    <>
      <header className="fixed left-0 right-0 z-50 bg-white border-b border-gray-200 shadow-sm">
        {/* Large Screens */}
        <div className="hidden lg:flex px-6 py-3 w-full items-center justify-between">
          <div className="flex items-center space-x-3 lg:space-x-5 flex-shrink-0">
            <button
              onClick={handleBackToHome}
              className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-gray-700" />
            </button>
            <Link
              href="/"
              className="text-2xl lg:text-3xl font-bold text-pink-600 truncate"
            >
              {getPageTitle()}
            </Link>
          </div>
          <div className="flex-1 mx-4 lg:mx-8">
            <div className="relative w-full flex items-center">
              <Search className="absolute left-4 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search products, brands, shops and services..."
                className="w-full pl-12 pr-20 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              />
              <div className="absolute right-4 flex items-center space-x-3 text-gray-500">
                <Camera className="w-5 h-5 cursor-pointer hover:text-pink-500" />
                <Mic className="w-5 h-5 cursor-pointer hover:text-pink-500" />
              </div>
            </div>
          </div>
          <div className="flex-shrink-0">
            {/* Conditional rendering: Login button OR User Menu */}
            {!isAuthenticated ? (
              <button
                onClick={() => setShowLoginModal(true)}
                className="px-5 py-2 border border-pink-600 text-pink-600 rounded-lg hover:bg-pink-50 text-base"
                disabled={isLoading}
              >
                {isLoading ? "Loading..." : "Login / Register"}
              </button>
            ) : (
              <UserMenu />
            )}
          </div>
        </div>

        {/* Medium Screens */}
        <div className="hidden sm:flex lg:hidden px-5 py-3 w-full items-center justify-between">
          <div className="flex items-center space-x-3 lg:space-x-4 flex-shrink-0">
            <button
              onClick={handleBackToHome}
              className="p-2 rounded-full hover:bg-gray-100"
            >
              <ArrowLeft className="w-5 h-5 text-gray-700" />
            </button>
            <Link
              href="/"
              className="text-xl lg:text-2xl font-semibold text-pink-600 truncate"
            >
              {getPageTitle()}
            </Link>
          </div>
          <div className="flex-1 mx-3 lg:mx-4">
            <div className="relative w-full flex items-center">
              <Search className="absolute left-3 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Search products, brands..."
                className="w-full pl-10 pr-16 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
              />
              <div className="absolute right-3 flex items-center space-x-2 text-gray-500">
                <Camera className="w-4 h-4 cursor-pointer hover:text-pink-500" />
                <Mic className="w-4 h-4 cursor-pointer hover:text-pink-500" />
              </div>
            </div>
          </div>
          <div className="flex-shrink-0">
            {/* Conditional rendering: Login button OR User Menu */}
            {!isAuthenticated ? (
              <button
                onClick={() => setShowLoginModal(true)}
                className="px-4 py-1 border border-pink-600 text-pink-600 rounded-md hover:bg-pink-50 text-sm"
                disabled={isLoading}
              >
                {isLoading ? "Loading..." : "Login / Register"}
              </button>
            ) : (
              <UserMenu />
            )}
          </div>
        </div>

        {/* Small Screens */}
        <div className="flex flex-col sm:hidden px-4 py-3 w-full ">
          {!isScrolled ? (
            <>
              {/* Search bar - BELOW navigation icons */}
              <div className="relative flex items-center">
                <Search className="absolute left-3 text-gray-400 w-4 h-4 " />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full pl-9 pr-14 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm"
                />
                <div className="absolute right-2 flex items-center space-x-1 text-gray-500">
                  <Camera className="w-4 h-4 hover:text-pink-500" />
                  <Mic className="w-4 h-4 hover:text-pink-500" />
                </div>
              </div>
            </>
          ) : (
            // SCROLLED: only back button + search bar
            <div className="flex items-center space-x-2">
              <button
                onClick={handleBackToHome}
                className="p-2 rounded-full hover:bg-gray-100"
              >
                <ArrowLeft className="w-5 h-5 text-gray-700" />
              </button>
              <div className="relative flex-1 flex items-center">
                <Search className="absolute left-3 text-gray-400 w-4 h-4" />
                <input
                  type="text"
                  placeholder="Search..."
                  className="w-full pl-9 pr-14 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-pink-500 text-sm"
                />
                <div className="absolute right-2 flex items-center space-x-1 text-gray-500">
                  <Camera className="w-4 h-4 hover:text-pink-500" />
                  <Mic className="w-4 h-4 hover:text-pink-500" />
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {showLoginModal && (
        <LoginModal
          isOpen={showLoginModal}
          onClose={() => setShowLoginModal(false)}
          redirectUrl={pathname}
        />
      )}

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
