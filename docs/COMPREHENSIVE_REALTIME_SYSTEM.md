# Comprehensive Realtime System

This document describes the comprehensive realtime system implemented for the SHEconomy platform.

## Overview

The comprehensive realtime system provides live updates for all database tables using Supabase's realtime functionality. It automatically subscribes to changes across all tables and broadcasts updates to React components.

## Architecture

### Core Components

1. **ComprehensiveRealtimeService** (`lib/services/comprehensive-realtime-service.js`)
   - Main service class that manages all realtime subscriptions
   - Handles table changes and broadcasts updates
   - Provides methods for fetching realtime data

2. **ComprehensiveRealtimeProvider** (`components/providers/comprehensive-realtime-provider.jsx`)
   - React context provider that initializes the realtime service
   - Manages global stats and connection status
   - Provides context for child components

3. **Realtime Hooks** (`hooks/useComprehensiveRealtime.js`)
   - Custom React hooks for different data types
   - `useComprehensiveRealtime()` - Main hook for realtime functionality
   - `useChatRealtime()` - Chat-specific realtime updates
   - `usePostsRealtime()` - Posts feed realtime updates
   - `useNotificationsRealtime()` - Notifications realtime updates
   - `useOrdersRealtime()` - Orders realtime updates

4. **Realtime Components**
   - `RealtimeChatInterface` - Live chat with typing indicators
   - `RealtimeNotifications` - Live notification panel
   - `RealtimeBadge` - Live count badges for UI elements

## Supported Tables

The system automatically subscribes to changes in these tables:

### Chat System
- `messages` - Chat messages
- `message_reactions` - Message reactions (emojis)
- `message_reads` - Read receipts
- `message_status` - Message delivery status
- `conversations` - Chat conversations
- `conversation_participants` - Conversation members
- `typing_indicators` - Live typing status

### Community System
- `posts` - Community posts
- `post_reactions` - Post likes/reactions
- `comments` - Post comments
- `comment_likes` - Comment likes
- `polls` - Poll posts
- `poll_options` - Poll choices
- `poll_votes` - Poll votes
- `notifications` - User notifications
- `connections` - User connections
- `follows` - Follow relationships

### User System
- `profiles` - User profiles
- `addresses` - User addresses

### Commerce System
- `shops` - User shops
- `listings` - Product listings
- `orders` - Purchase orders
- `order_items` - Order line items
- `cart_items` - Shopping cart items
- `wishlist_items` - Wishlist items
- `shop_reviews` - Shop reviews
- `listing_reviews` - Product reviews

### Other Tables
- `categories` - Product categories
- `slides` - Homepage slides
- `ai_rankings` - AI ranking data
- `support_tickets` - Support tickets
- `support_messages` - Support chat messages

## Usage

### 1. Setup in Layout

The realtime provider is already integrated in the main layout:

```jsx
// app/layout.js
import ComprehensiveRealtimeProvider from "@/components/providers/comprehensive-realtime-provider"

export default function RootLayout({ children }) {
  return (
    <AuthProvider>
      <ComprehensiveRealtimeProvider>
        {children}
      </ComprehensiveRealtimeProvider>
    </AuthProvider>
  )
}
```

### 2. Using Realtime Hooks

```jsx
// In any component
import { useComprehensiveRealtime, useChatRealtime } from '@/hooks/useComprehensiveRealtime'

function MyComponent() {
  const { isConnected, addEventListener } = useComprehensiveRealtime()
  const { messages, unreadCount } = useChatRealtime('conversation-id')
  
  // Listen for custom events
  useEffect(() => {
    const unsubscribe = addEventListener('new-message', (data) => {
      console.log('New message:', data.message)
    })
    
    return unsubscribe
  }, [])
  
  return (
    <div>
      <p>Connection: {isConnected ? 'Connected' : 'Disconnected'}</p>
      <p>Unread messages: {unreadCount}</p>
    </div>
  )
}
```

### 3. Using Realtime Badges

```jsx
import { NotificationBadge, MessageBadge } from '@/components/ui/realtime-badge'

function Header() {
  return (
    <div>
      <NotificationBadge>
        <button>
          <Bell />
        </button>
      </NotificationBadge>
      
      <MessageBadge>
        <Link href="/chat">
          <MessageCircle />
        </Link>
      </MessageBadge>
    </div>
  )
}
```

### 4. Using Realtime Context

```jsx
import { useRealtimeContext } from '@/components/providers/comprehensive-realtime-provider'

function StatsComponent() {
  const { globalStats, isConnected } = useRealtimeContext()
  
  return (
    <div>
      <p>Unread Messages: {globalStats.unreadMessages}</p>
      <p>Unread Notifications: {globalStats.unreadNotifications}</p>
      <p>Total Unread: {globalStats.totalUnread}</p>
    </div>
  )
}
```

## Events

The system broadcasts these custom events:

- `new-message` - New chat message received
- `new-notification` - New notification received
- `new-post` - New community post created
- `message-reaction-changed` - Message reaction added/removed
- `message-read-updated` - Message read status changed
- `message-status-changed` - Message delivery status changed
- `conversation-updated` - Conversation details changed
- `order-updated` - Order status changed
- `profile-updated` - User profile changed
- `unread-count-updated` - Unread count changed

## Connection Management

The system automatically:
- Initializes when user authenticates
- Cleans up when user logs out
- Provides reconnection functionality
- Shows connection status in development mode
- Handles connection errors gracefully

## Performance Considerations

- Subscriptions are created only for authenticated users
- User-specific filters reduce unnecessary updates
- Automatic cleanup prevents memory leaks
- Batched updates for better performance
- Error boundaries prevent crashes

## Development Features

- Connection status indicator (development only)
- Comprehensive error logging
- Event debugging capabilities
- Reconnection controls
- Real-time event monitoring

## Troubleshooting

### Common Issues

1. **Not receiving updates**
   - Check if user is authenticated
   - Verify table has realtime enabled in Supabase
   - Check browser console for errors

2. **Connection issues**
   - Use reconnect functionality
   - Check network connectivity
   - Verify Supabase configuration

3. **Performance issues**
   - Monitor subscription count
   - Check for memory leaks
   - Optimize event handlers

### Debugging

Enable development mode to see:
- Connection status indicator
- Real-time event logs
- Subscription status
- Error messages

The system is designed to be robust and handle edge cases gracefully while providing comprehensive real-time functionality across the entire application.