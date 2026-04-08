"use client";

import { useTotalChatUnreadCount } from '@/hooks/useChatUnreadCounts';

/**
 * UnreadChatBadge Component
 * Displays a badge with unread chat count for navigation and headers
 */
export default function UnreadChatBadge({ 
  className = "",
  size = "normal", // "small", "normal", "large"
  showZero = false,
  maxCount = 99,
  onClick,
  children
}) {
  const { totalUnread, hasUnreadMessages, isLoading } = useTotalChatUnreadCount();

  // Don't render if no unread messages and showZero is false
  if (!hasUnreadMessages && !showZero) {
    return children || null;
  }

  // Size configurations
  const sizeClasses = {
    small: {
      badge: "w-3 h-3 text-[8px] min-w-[12px]",
      offset: "-top-0.5 -right-0.5"
    },
    normal: {
      badge: "w-4 h-4 text-[10px] min-w-[16px]",
      offset: "-top-1 -right-1"
    },
    large: {
      badge: "w-5 h-5 text-xs min-w-[20px]",
      offset: "-top-1.5 -right-1.5"
    }
  };

  const sizeConfig = sizeClasses[size] || sizeClasses.normal;
  const displayCount = totalUnread > maxCount ? `${maxCount}+` : totalUnread;

  // If used as a wrapper (with children)
  if (children) {
    return (
      <div 
        className={`relative inline-block ${className}`}
        onClick={onClick}
      >
        {children}
        {(hasUnreadMessages || showZero) && (
          <div
            className={`absolute ${sizeConfig.offset} ${sizeConfig.badge} bg-red-500 text-white font-bold rounded-full flex items-center justify-center px-1 animate-pulse`}
            title={`${totalUnread} unread messages`}
          >
            {isLoading ? '•' : (showZero || hasUnreadMessages ? displayCount : '')}
          </div>
        )}
      </div>
    );
  }

  // Standalone badge
  return (
    <div
      className={`inline-flex items-center justify-center ${sizeConfig.badge} bg-red-500 text-white font-bold rounded-full px-1 animate-pulse ${className}`}
      onClick={onClick}
      title={`${totalUnread} unread messages`}
    >
      {isLoading ? '•' : displayCount}
    </div>
  );
}

/**
 * UnreadChatCounter Component
 * Basic text counter for unread messages
 */
export function UnreadChatCounter({ 
  className = "",
  prefix = "",
  suffix = "",
  showZero = false
}) {
  const { totalUnread, hasUnreadMessages } = useTotalChatUnreadCount();

  if (!hasUnreadMessages && !showZero) {
    return null;
  }

  return (
    <span className={`text-red-500 font-medium ${className}`}>
      {prefix}{totalUnread}{suffix}
    </span>
  );
}

/**
 * ChatNavIcon Component
 * Chat icon with unread badge for navigation
 */
export function ChatNavIcon({ 
  icon: Icon, 
  className = "",
  iconSize = "w-6 h-6",
  badgeSize = "normal",
  onClick,
  ...props 
}) {
  return (
    <UnreadChatBadge 
      size={badgeSize}
      className={className}
      onClick={onClick}
    >
      <Icon className={iconSize} {...props} />
    </UnreadChatBadge>
  );
}

/**
 * ChatMenuButton Component
 * Button with chat icon and unread badge
 */
export function ChatMenuButton({ 
  className = "",
  children,
  onClick,
  disabled = false,
  variant = "default", // "default", "ghost", "outline"
  ...props 
}) {
  const { hasUnreadMessages } = useTotalChatUnreadCount();

  const baseClasses = "relative inline-flex items-center justify-center rounded-lg transition-colors";
  
  const variantClasses = {
    default: `bg-gray-100 hover:bg-gray-200 text-gray-700 ${hasUnreadMessages ? 'ring-2 ring-red-200' : ''}`,
    ghost: `hover:bg-gray-100 text-gray-600 ${hasUnreadMessages ? 'text-red-600' : ''}`,
    outline: `border border-gray-300 hover:bg-gray-50 text-gray-700 ${hasUnreadMessages ? 'border-red-300 bg-red-50' : ''}`
  };

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]} ${className} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      onClick={onClick}
      disabled={disabled}
      {...props}
    >
      <UnreadChatBadge size="small">
        {children}
      </UnreadChatBadge>
    </button>
  );
}

/**
 * ChatTabIndicator Component
 * For use in tab navigation
 */
export function ChatTabIndicator({ 
  children,
  isActive = false,
  className = "",
  onClick
}) {
  const { hasUnreadMessages } = useTotalChatUnreadCount();

  return (
    <div
      className={`relative inline-flex items-center ${className} ${
        hasUnreadMessages && !isActive ? 'text-red-600' : ''
      }`}
      onClick={onClick}
    >
      {children}
      <UnreadChatBadge size="small" className="ml-1" />
    </div>
  );
}
