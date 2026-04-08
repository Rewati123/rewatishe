"use client";

import { useState } from 'react';
import { Search, MoreVertical, MessageCircle, Users, Settings, Menu, User, Shield, Crown, ArrowLeft } from 'lucide-react';
import ConversationItem from './ConversationItem';
import { USER_ROLES } from "@/lib/constants";

export default function ChatSidebar({ 
  conversations, 
  currentConversation, 
  onConversationClick, 
  totalUnread,
  user,
  profile, // Add profile prop
  activeTab,
  setActiveTab,
  onNewChat,
  onDeleteConversation // Add delete conversation handler
}) {
  const [searchText, setSearchText] = useState('');

  // Filter conversations based on search
  const filteredConversations = conversations.filter(conv => 
    conv.other_participant?.full_name?.toLowerCase().includes(searchText.toLowerCase()) ||
    conv.title?.toLowerCase().includes(searchText.toLowerCase())
  );

  // Helper function to get display name similar to UserMenu
  const getDisplayName = () => {
    if (!profile && !user) return "User";
    const name = profile?.full_name ||
                user?.user_metadata?.full_name ||
                user?.email?.split("@")[0] ||
                "User";
    return name.split(" ")[0]; // Return first name only
  };

  // Helper function to get role configuration
  const getRoleConfig = () => {
    const role = profile?.role;

    if (role === USER_ROLES.VENDOR) {
      return {
        icon: <Crown className="w-3 h-3 text-amber-500" />,
        badge: profile?.business_name || "Business",
        color: "amber",
      };
    }

    if (role === USER_ROLES.ADMIN) {
      return {
        icon: <Shield className="w-3 h-3 text-purple-500" />,
        badge: "Admin",
        color: "purple",
      };
    }

    return {
      icon: <User className="w-3 h-3 text-blue-500" />,
      badge: "Member",
      color: "blue",
    };
  };

  // Helper function for color classes
  const getColorClasses = (color, type = "bg") => {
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
    };

    return colorMap[color]?.[type] || colorMap.blue[type];
  };

  const roleConfig = getRoleConfig();
  const displayName = getDisplayName();

  return (
    <div className="w-full h-full bg-white border-r border-gray-200 flex flex-col overflow-hidden">
      {/* Fixed Header */}
      <div className="flex-shrink-0 bg-gray-100 border-b border-gray-200 lg:bg-white lg:border-b-0">
        {/* Top bar with user profile and actions */}
        <div className="flex items-center justify-between p-4 lg:bg-gray-100 bg-teal-700">
          <div className="flex items-center space-x-3">
            {/* Back Button - Always visible for testing */}
            <button 
              className="p-2 hover:bg-pink-600 lg:hover:bg-pink-200 rounded-full transition-colors flex-shrink-0"
              onClick={() => {
                console.log('Back button clicked');
                window.history.back();
              }}
              title="Go back"
            >
              <ArrowLeft className="w-5 h-5 text-white lg:text-pink-600" />
            </button>
            
            {/* Updated Profile Avatar Section */}
            <div className="relative flex-shrink-0">
              {profile?.avatar_url ? (
                <img 
                  src={profile.avatar_url} 
                  alt={displayName}
                  className="w-10 h-10 rounded-full object-cover border-2 border-white dark:border-gray-700 shadow-sm"
                />
              ) : (
                <div className="w-10 h-10 bg-gradient-to-r from-[#D21361] to-[#B8114E] rounded-full flex items-center justify-center shadow-sm">
                  <User className="h-5 w-5 text-white" />
                </div>
              )}
              {/* Online status indicator */}
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white dark:border-gray-700 rounded-full" />
            </div>
            
            {/* User info with name and role badge */}
            <div className="flex flex-col items-start min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-sm font-medium lg:text-gray-900 text-white truncate max-w-[120px]">
                  {displayName}
                </span>
                {roleConfig.icon}
              </div>
              <div className="flex items-center gap-1 mt-0.5">
                <span 
                  className={`text-xs ${getColorClasses(roleConfig.color, "bg")} ${getColorClasses(roleConfig.color, "text").replace("600", "700").replace("400", "300")} px-1.5 py-0.5 rounded-full font-medium flex-shrink-0`}
                >
                  {roleConfig.badge}
                </span>
                {profile?.gender_verified && (
                  <div className="flex items-center gap-0.5 flex-shrink-0">
                    <Shield className="w-2.5 h-2.5 text-green-500" />
                    <span className="text-xs text-green-300">Verified</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-1">
            <button 
              onClick={onNewChat}
              className="p-2 lg:hover:bg-gray-200 hover:bg-teal-600 rounded-full transition-colors"
              title="New chat"
            >
              <MessageCircle className="w-5 h-5 lg:text-gray-600 text-white" />
            </button>
            <button className="p-2 lg:hover:bg-gray-200 hover:bg-teal-600 rounded-full transition-colors">
              <MoreVertical className="w-5 h-5 lg:text-gray-600 text-white" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="px-4 pb-4 lg:block hidden py-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search or start new chat"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 rounded-lg border border-gray-200 focus:ring-2 focus:ring-green-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Mobile tabs - Only Chats tab is enabled */}
        <div className="lg:hidden bg-teal-700">
          <div className="flex">
            <button
              onClick={() => setActiveTab('chats')}
              className={`flex-1 py-3 px-4 text-sm font-medium text-center border-b-2 transition-colors ${
                activeTab === 'chats'
                  ? 'border-white text-white'
                  : 'border-transparent text-teal-200'
              }`}
            >
              <div className="flex items-center justify-center space-x-2">
                <span>CHATS</span>
                {totalUnread > 0 && (
                  <div className="bg-green-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </div>
                )}
              </div>
            </button>
            
            {/* Disabled Status Tab */}
            <button
              disabled
              className="flex-1 py-3 px-4 text-sm font-medium text-center border-b-2 border-transparent text-teal-200 opacity-50 cursor-not-allowed"
            >
              STATUS
            </button>
            
            {/* Disabled Calls Tab */}
            <button
              disabled
              className="flex-1 py-3 px-4 text-sm font-medium text-center border-b-2 border-transparent text-teal-200 opacity-50 cursor-not-allowed"
            >
              CALLS
            </button>
          </div>
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
        {activeTab === 'chats' && (
          <>
            {filteredConversations.length > 0 ? (
              <div className="divide-y divide-gray-100">
                {filteredConversations.map((conversation) => (
                  <ConversationItem
                    key={conversation.id}
                    conversation={conversation}
                    isActive={currentConversation?.id === conversation.id}
                    onClick={() => onConversationClick(conversation)}
                    user={user}
                    onDelete={onDeleteConversation}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-gray-500">
                <MessageCircle className="w-12 h-12 mb-2 text-gray-300" />
                <p className="text-sm">No conversations found</p>
                {searchText && (
                  <p className="text-xs mt-1">Try a different search term</p>
                )}
              </div>
            )}
          </>
        )}
        
        {/* Status Tab Content - Only show if somehow activeTab becomes 'status' */}
        {activeTab === 'status' && (
          <div className="p-4 text-center text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-2 text-gray-300" />
            <p className="text-sm">Status feature coming soon</p>
            <p className="text-xs mt-1 text-gray-400">This feature is not available yet</p>
          </div>
        )}
        
        {/* Calls Tab Content - Only show if somehow activeTab becomes 'calls' */}
        {activeTab === 'calls' && (
          <div className="p-4 text-center text-gray-500">
            <div className="w-12 h-12 mx-auto mb-2 text-gray-300 flex items-center justify-center">
              <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
              </svg>
            </div>
            <p className="text-sm">Calls feature coming soon</p>
            <p className="text-xs mt-1 text-gray-400">This feature is not available yet</p>
          </div>
        )}
      </div>
    </div>
  );
}