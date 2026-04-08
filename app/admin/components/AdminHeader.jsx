"use client";

import { useState } from "react";
import Link from "next/link";
import { Home, Users, ChevronDown, X, User, Shield, Menu } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import UserMenu from "@/components/user-menu";
import { Logo } from "@/components/logo";

const AdminHeader = ({ onToggleSidebar, isSidebarCollapsed }) => {
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuth();

  // Check if path is active
  const isActive = (path) => {
    return pathname === path;
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white shadow-sm">
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 h-14">
        {/* Left: Menu Toggle + Logo */}
        <div className="flex items-center gap-3">
          {/* Sidebar Toggle Button */}
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-lg hover:bg-pink-50 hover:text-pink-600 transition-all duration-200"
            aria-label="Toggle sidebar"
          >
            {isSidebarCollapsed ? (
              <Menu className="w-5 h-5" />
            ) : (
              <X className="w-5 h-5" />
            )}
          </button>
          <Logo />
        </div>

        {/* Center: Admin Panel Title - Only show on medium+ screens */}
        <div className="hidden md:flex items-center gap-2 absolute left-1/2 transform -translate-x-1/2">
          <h1 className="text-lg font-bold bg-gradient-to-r from-pink-600 to-pink-700 bg-clip-text text-transparent">
            Admin Panel
          </h1>
        </div>

        {/* Right: Navigation + Auth */}
        <div className="flex items-center gap-4">
          {/* Navigation Items - Hide on small screens */}
          <nav className="hidden sm:flex items-center gap-1">
            <Link 
              href="/" 
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all group ${
                isActive('/') 
                  ? 'text-pink-600 bg-pink-50 font-semibold' 
                  : 'text-gray-600 hover:text-pink-600 hover:bg-pink-50'
              }`}
            >
              <Home className={`w-4 h-4 transition-colors ${
                isActive('/') ? 'text-pink-600' : 'text-gray-500 group-hover:text-pink-600'
              }`} />
              <span className="text-sm font-medium">Home</span>
            </Link>
            
            <Link 
              href="/community" 
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all group ${
                isActive('/community') 
                  ? 'text-pink-600 bg-pink-50 font-semibold' 
                  : 'text-gray-600 hover:text-pink-600 hover:bg-pink-50'
              }`}
            >
              <Users className={`w-4 h-4 transition-colors ${
                isActive('/community') ? 'text-pink-600' : 'text-gray-500 group-hover:text-pink-600'
              }`} />
              <span className="text-sm font-medium">Community</span>
            </Link>
          </nav>

          {/* Auth Section */}
          <div className="flex items-center gap-2">
            {!isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setShowAccountDropdown(!showAccountDropdown)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-pink-50 hover:text-pink-600 transition-all text-sm font-medium"
                  disabled={isLoading}
                >
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign In</span>
                  <ChevronDown className={`w-3 h-3 transition-transform ${showAccountDropdown ? "rotate-180" : ""}`} />
                </button>

                {showAccountDropdown && (
                  <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                    <div className="flex items-center justify-between p-4 border-b">
                      <div className="flex items-center gap-2">
                        <Shield className="w-5 h-5 text-pink-600" />
                        <h3 className="text-lg font-semibold">Admin Sign In</h3>
                      </div>
                      <button
                        onClick={() => setShowAccountDropdown(false)}
                        className="p-1 rounded-lg hover:bg-pink-50 hover:text-pink-600 transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="p-6 space-y-4">
                      <button className="w-full h-10 bg-gradient-to-r from-pink-600 to-pink-700 hover:from-pink-700 hover:to-pink-800 text-white font-semibold rounded-lg shadow hover:shadow-md transition-all duration-200 text-sm">
                        Sign In
                      </button>
                      <div className="text-center">
                        <button className="w-full h-10 border border-pink-200 hover:border-pink-300 hover:bg-pink-50 hover:text-pink-700 text-gray-700 font-medium rounded-lg transition-all duration-200 text-sm">
                          Create Shop
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                <UserMenu />
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Admin Panel Title - Show below on small screens */}
      <div className="md:hidden border-t py-2 px-4 bg-gray-50">
        <div className="flex items-center justify-center gap-2">
          <h1 className="text-sm font-bold bg-gradient-to-r from-pink-600 to-pink-700 bg-clip-text text-transparent">
            Admin Panel
          </h1>
        </div>
      </div>
    </header>
  );
};

export default AdminHeader;