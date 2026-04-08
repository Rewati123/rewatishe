# Realtime Stores Usage Guide

This guide explains how to use the Zustand + Supabase realtime stores for cart, wishlist, chat, and notifications.

## Setup

### 1. Wrap your app with RealtimeProvider

```jsx
// app/layout.js or your root component
import RealtimeProvider from '@/components/providers/realtime-provider'

export default function Layout({ children }) {
  return (
    <RealtimeProvider>
      {children}
    </RealtimeProvider>
  )
}
```

### 2. Database Schema

Ensure your Supabase database has the following tables:

```sql
-- Carts table
CREATE TABLE carts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cart items table
CREATE TABLE cart_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cart_id UUID REFERENCES carts(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER DEFAULT 1,
  unit_price DECIMAL(10,2),
  total_price DECIMAL(10,2),
  variant_data JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Wishlists table
CREATE TABLE wishlists (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- Conversations table
CREATE TABLE conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT,
  type TEXT DEFAULT 'direct', -- 'direct' or 'group'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_message_at TIMESTAMPTZ DEFAULT NOW()
);

-- Conversation participants table
CREATE TABLE conversation_participants (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member', -- 'admin' or 'member'
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(conversation_id, user_id)
);

-- Messages table
CREATE TABLE messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text', -- 'text', 'image', 'file', etc.
  reply_to_id UUID REFERENCES messages(id),
  attachments JSONB,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notifications table
CREATE TABLE notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'system', -- 'system', 'order', 'message', 'promotion'
  priority TEXT DEFAULT 'medium', -- 'low', 'medium', 'high', 'urgent'
  data JSONB,
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 3. Enable Realtime

Enable realtime for the required tables in Supabase:

```sql
-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE cart_items;
ALTER PUBLICATION supabase_realtime ADD TABLE wishlists;
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
```

## Usage Examples

### Cart Store

```jsx
import { useRealtimeStores } from '@/stores/realtime-store-provider'

function ProductCard({ product }) {
  const { cart } = useRealtimeStores()
  
  const handleAddToCart = async () => {
    const result = await cart.addItem(product.id, 1)
    if (result.success) {
      toast.success('Added to cart!')
    }
  }
  
  const isInCart = cart.isInCart(product.id)
  
  return (
    <div>
      <h3>{product.title}</h3>
      <p>₹{product.price}</p>
      <button onClick={handleAddToCart} disabled={isInCart}>
        {isInCart ? 'In Cart' : 'Add to Cart'}
      </button>
    </div>
  )
}

// Cart summary
function CartSummary() {
  const { cart } = useRealtimeStores()
  const summary = cart.getSummary()
  
  return (
    <div>
      <p>Items: {cart.count}</p>
      <p>Total: ₹{cart.total}</p>
      <p>Vendors: {summary.vendorCount}</p>
    </div>
  )
}
```

### Wishlist Store

```jsx
import { useRealtimeStores } from '@/stores/realtime-store-provider'

function WishlistButton({ productId }) {
  const { wishlist } = useRealtimeStores()
  
  const isInWishlist = wishlist.isInWishlist(productId)
  
  const handleToggle = async () => {
    if (isInWishlist) {
      await wishlist.removeItem(productId)
    } else {
      await wishlist.addItem(productId, 'Added from product page')
    }
  }
  
  return (
    <button onClick={handleToggle}>
      {isInWishlist ? '❤️ Remove' : '🤍 Add to Wishlist'}
    </button>
  )
}

// Wishlist page
function WishlistPage() {
  const { wishlist } = useRealtimeStores()
  const filteredItems = wishlist.getFilteredItems()
  
  return (
    <div>
      <h1>My Wishlist ({wishlist.count})</h1>
      {filteredItems.map(item => (
        <div key={item.id}>
          <h3>{item.products.title}</h3>
          <p>₹{item.products.price}</p>
          <button onClick={() => wishlist.moveToCart(item.product_id)}>
            Move to Cart
          </button>
        </div>
      ))}
    </div>
  )
}
```

### Chat Store

```jsx
import { useRealtimeStores } from '@/stores/realtime-store-provider'

function ChatList() {
  const { chat } = useRealtimeStores()
  
  const handleOpenChat = async (conversationId) => {
    await chat.openConversation(conversationId)
  }
  
  return (
    <div>
      <h2>Conversations ({chat.unreadCount} unread)</h2>
      {chat.conversations.map(conv => (
        <div key={conv.id} onClick={() => handleOpenChat(conv.id)}>
          <h3>{conv.title || 'Direct Message'}</h3>
          <p>{conv.latestMessage?.content}</p>
          {conv.unreadCount > 0 && (
            <span className="badge">{conv.unreadCount}</span>
          )}
        </div>
      ))}
    </div>
  )
}

function ChatWindow() {
  const { chat } = useRealtimeStores()
  
  const handleSendMessage = async () => {
    if (chat.messageText.trim()) {
      await chat.sendMessage(chat.messageText)
    }
  }
  
  return (
    <div>
      <div className="messages">
        {chat.messages.map(message => (
          <div key={message.id}>
            <strong>{message.sender.username}:</strong>
            <p>{message.content}</p>
          </div>
        ))}
      </div>
      
      <div className="message-input">
        <input
          value={chat.messageText}
          onChange={(e) => chat.setMessageText(e.target.value)}
          placeholder="Type a message..."
        />
        <button onClick={handleSendMessage}>Send</button>
      </div>
    </div>
  )
}
```

### Notifications Store

```jsx
import { useRealtimeStores } from '@/stores/realtime-store-provider'

function NotificationBell() {
  const { notifications } = useRealtimeStores()
  
  return (
    <div className="relative">
      <bell-icon />
      {notifications.unreadCount > 0 && (
        <span className="badge">{notifications.unreadCount}</span>
      )}
    </div>
  )
}

function NotificationsList() {
  const { notifications } = useRealtimeStores()
  
  const handleMarkAsRead = async (notificationId) => {
    await notifications.markAsRead(notificationId)
  }
  
  const handleMarkAllAsRead = async () => {
    await notifications.markAllAsRead()
  }
  
  return (
    <div>
      <div className="header">
        <h2>Notifications</h2>
        <button onClick={handleMarkAllAsRead}>Mark All Read</button>
      </div>
      
      {notifications.items.map(notification => (
        <div 
          key={notification.id}
          className={notification.is_read ? 'read' : 'unread'}
          onClick={() => handleMarkAsRead(notification.id)}
        >
          <h3>{notification.title}</h3>
          <p>{notification.message}</p>
          <small>{notification.created_at}</small>
        </div>
      ))}
    </div>
  )
}
```

### Combined Usage

```jsx
import { useUnreadCounts, useStoreStats } from '@/stores/realtime-store-provider'

function HeaderBadges() {
  const unreadCounts = useUnreadCounts()
  const stats = useStoreStats()
  
  return (
    <div className="header-badges">
      {/* Cart Badge */}
      <div className="cart-badge">
        🛒 {stats.cart.count}
      </div>
      
      {/* Wishlist Badge */}
      <div className="wishlist-badge">
        ❤️ {stats.wishlist.count}
      </div>
      
      {/* Notifications Badge */}
      <div className="notification-badge">
        🔔 {unreadCounts.notifications}
      </div>
      
      {/* Chat Badge */}
      <div className="chat-badge">
        💬 {unreadCounts.chat}
      </div>
      
      {/* Total Unread */}
      <div className="total-unread">
        Total Unread: {unreadCounts.total}
      </div>
    </div>
  )
}
```

## Realtime Connection Monitoring

```jsx
import { useRealtimeConnection } from '@/stores/realtime-store-provider'

function ConnectionStatus() {
  const connection = useRealtimeConnection()
  
  return (
    <div className="connection-status">
      <p>Connected: {connection.connectedCount}/{connection.totalCount}</p>
      <div className="status-grid">
        <div className={connection.cart ? 'connected' : 'disconnected'}>
          Cart: {connection.cart ? '✓' : '✗'}
        </div>
        <div className={connection.wishlist ? 'connected' : 'disconnected'}>
          Wishlist: {connection.wishlist ? '✓' : '✗'}
        </div>
        <div className={connection.chat ? 'connected' : 'disconnected'}>
          Chat: {connection.chat ? '✓' : '✗'}
        </div>
        <div className={connection.notifications ? 'connected' : 'disconnected'}>
          Notifications: {connection.notifications ? '✓' : '✗'}
        </div>
      </div>
    </div>
  )
}
```

## Best Practices

1. **Initialize Early**: Wrap your app with `RealtimeProvider` as high as possible in the component tree.

2. **Handle Loading States**: Always show loading indicators when performing async operations.

3. **Error Handling**: Implement proper error handling for all store operations.

4. **Optimistic Updates**: The stores implement optimistic updates for better UX.

5. **Memory Management**: Stores automatically cleanup subscriptions when users log out.

6. **Performance**: Use selectors to subscribe only to the data you need:

```jsx
// Good - only subscribes to cart count
const cartCount = useCartStore(state => state.cartCount)

// Less optimal - subscribes to entire cart state
const { cartCount } = useCartStore()
```

7. **Testing**: Mock the stores in your tests:

```jsx
import { vi } from 'vitest'

// Mock the store
vi.mock('@/stores/realtime-store-provider', () => ({
  useRealtimeStores: () => ({
    cart: {
      items: [],
      count: 0,
      total: 0,
      addItem: vi.fn(),
      // ... other methods
    }
  })
}))
```

## Troubleshooting

1. **Realtime Not Working**: Check Supabase realtime is enabled for your tables.

2. **Connection Issues**: Use the debug component in development to monitor connections.

3. **Memory Leaks**: Ensure you're not creating multiple store instances.

4. **State Not Syncing**: Check user authentication and permissions.

5. **Performance Issues**: Use React DevTools Profiler to identify unnecessary re-renders.
