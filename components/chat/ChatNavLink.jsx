"use client";

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import UnreadChatBadge from './UnreadChatBadge';

/**
 * ChatNavLink Component
 * A ready-to-use chat navigation link with unread badge
 */
export default function ChatNavLink({ 
  href = "/chat",
  className = "",
  iconSize = "w-6 h-6",
  badgeSize = "normal",
  showLabel = false,
  label = "Chat",
  variant = "default" // "default", "header", "sidebar", "mobile"
}) {
  
  const variantStyles = {
    default: "flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 transition-colors",
    header: "flex items-center space-x-1 p-2 rounded-lg hover:bg-gray-100 text-gray-700",
    sidebar: "flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-100 text-gray-900 w-full",
    mobile: "flex flex-col items-center gap-1 py-2 px-3 rounded-lg"
  };

  const textStyles = {
    default: "text-sm font-medium",
    header: "text-sm",
    sidebar: "text-base",
    mobile: "text-xs font-medium"
  };

  return (
    <Link 
      href={href}
      className={`${variantStyles[variant]} ${className}`}
    >
      <UnreadChatBadge size={badgeSize}>
        <MessageCircle className={iconSize} />
      </UnreadChatBadge>
      {showLabel && (
        <span className={textStyles[variant]}>
          {label}
        </span>
      )}
    </Link>
  );
}

/**
 * ChatHeaderButton Component
 * For use in page headers
 */
export function ChatHeaderButton({ 
  className = "",
  onClick,
  disabled = false
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`p-2 rounded-lg hover:bg-gray-100 transition-colors text-gray-700 ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      <UnreadChatBadge size="small">
        <MessageCircle className="w-5 h-5" />
      </UnreadChatBadge>
    </button>
  );
}

/**
 * ChatSidebarItem Component
 * For use in sidebar navigation
 */
export function ChatSidebarItem({ 
  href = "/chat",
  className = "",
  isActive = false
}) {
  return (
    <Link 
      href={href}
      className={`flex items-center space-x-3 p-3 rounded-lg transition-colors w-full ${
        isActive 
          ? 'bg-brand-50 text-brand-600 border-r-2 border-brand-600' 
          : 'text-gray-700 hover:bg-gray-100'
      } ${className}`}
    >
      <UnreadChatBadge size="small">
        <MessageCircle className="w-5 h-5" />
      </UnreadChatBadge>
      <span className="font-medium">Messages</span>
    </Link>
  );
}
