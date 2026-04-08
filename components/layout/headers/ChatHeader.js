"use client";

import { useState } from 'react';
import { InternalHeader } from "@/components/layout/internalHeader";
import { Button } from "@/components/ui/button";
import { Phone, Video, MoreVertical, Bell, ChevronDown } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdownMenu";
import NotificationIcon from './NotificationIcon';
import NotificationSidebar from '@/components/notification-sidebar';
import LoginModal from '@/components/login-modal';
import UserMenu from '@/components/user-menu';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadCounts } from '@/stores/realtime-store-provider';


const ChatHeader = ({
  contactName,
  contactAvatar,
  isOnline = false,
  lastSeen,
  isGroup = false,
  memberCount,
  onCall,
  onVideoCall,
  onSearch,
  onViewProfile,
  onMute,
  onBlock,
  onReport,
  onClearChat,
}) => {
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showNotificationSidebar, setShowNotificationSidebar] = useState(false)
  const [showAccountDropdown, setShowAccountDropdown] = useState(false)
  const { isAuthenticated, isLoading } = useAuth()
  const unreadCounts = useUnreadCounts()
  // If no contact name, show general chat header
  if (!contactName) {
    return (
      <InternalHeader
        title="Chats"
        showSearch={true}
        onSearch={onSearch}
        className="bg-white shadow-sm"
      />
    );
  }

  // Custom title component with avatar and status
  const titleComponent = (
    <div className="flex items-center gap-3 flex-1 min-w-0">
      <Avatar className="w-8 h-8">
        <AvatarImage src={contactAvatar} alt={contactName} />
        <AvatarFallback className="text-sm">
          {contactName.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <h1 className="text-lg font-semibold text-gray-900 truncate">
          {contactName}
        </h1>
        <p className="text-xs text-gray-600 truncate">
          {isGroup
            ? `${memberCount} members`
            : isOnline
            ? "Online"
            : lastSeen || "Offline"}
        </p>
      </div>
    </div>
  );

  const actions = (
    <div className="flex items-center gap-1">
      {/* Call Buttons - only for individual chats */}
      {!isGroup && (
        <>
          <Button
            variant="ghost"
            size="sm"
            onClick={onCall}
            className="p-2 hover:bg-gray-100"
          >
            <Phone className="w-5 h-5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onVideoCall}
            className="p-2 hover:bg-gray-100"
          >
            <Video className="w-5 h-5" />
          </Button>
        </>
      )}

      {/* Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="p-2 hover:bg-gray-100"
          >
            <MoreVertical className="w-5 h-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onViewProfile}>
            View Profile
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onSearch}>
            Search in Chat
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onMute}>
            Mute Notifications
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onClearChat}>
            Clear Chat
          </DropdownMenuItem>
          {!isGroup && (
            <>
              <DropdownMenuItem onClick={onBlock} className="text-red-600">
                Block Contact
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onReport} className="text-red-600">
                Report Contact
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="flex items-center justify-between h-14 px-4">
        {/* Left Section with Back Button */}
        <div className="flex items-center flex-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => window.history.back()}
            className="mr-2 p-2 hover:bg-gray-100"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </Button>

          {titleComponent}
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-2">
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
                {unreadCounts.notifications > 9 ? '9+' : unreadCounts.notifications}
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
                <span className="text-xs text-muted-foreground">Hello, sign in</span>
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-foreground text-xs truncate">Account</span>
                  <ChevronDown className={`h-3 w-3 transition-transform duration-200 ${showAccountDropdown ? "rotate-180" : ""}`} />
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
                        <h3 className="text-lg font-semibold mb-1 text-gray-900">Welcome To SHEconomy</h3>
                        <p className="text-sm text-gray-600">Sign In To Access Your Account</p>
                      </div>
                      <div className="space-y-4">
                        <button
                          onClick={() => { setShowAccountDropdown(false); setShowLoginModal(true); }}
                          className="w-full h-12 bg-gradient-to-r from-[#D21361] to-[#B8114E] hover:from-[#B8114E] hover:to-[#9E0F42] text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all duration-200"
                        >
                          Sign In
                        </button>
                        <div className="text-center">
                          <p className="text-sm text-gray-600 mb-3">New To SHEconomy?</p>
                          <button
                            onClick={() => { setShowAccountDropdown(false); setShowLoginModal(true); }}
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

          {actions}
        </div>
      </div>

      {/* Modals and Sidebars */}
      <LoginModal isOpen={showLoginModal} onClose={() => setShowLoginModal(false)} />
      <NotificationSidebar isOpen={showNotificationSidebar} onClose={() => setShowNotificationSidebar(false)} />
    </header>
  );
};

export default ChatHeader;
