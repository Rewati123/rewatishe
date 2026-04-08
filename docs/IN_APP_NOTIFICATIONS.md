# In-App Real-Time Notification System

This document describes the implementation of the in-app real-time notification system for the Sheconomy platform.

## Overview

The system now supports both **in-app notifications** (handled directly by the server-side service) and **external notifications** (email, SMS, push) via the existing edge function. This separation ensures optimal performance and reliability.

## Architecture

```
Database Triggers → Notification Service → {
  In-App: Direct Realtime Broadcast
  External: Edge Function (Email/SMS/Push)
}
```

### Key Components

1. **Server-Side NotificationService** (`lib/services/server/notification/NotificationService.js`)

   - Listens to notification table changes via Supabase Realtime
   - Handles in-app notifications directly
   - Delegates external notifications to edge function
   - Includes retry logic and error handling

2. **Client-Side InAppNotificationService** (`lib/services/client/notification/InAppNotificationService.js`)

   - Subscribes to user-specific notification channels
   - Manages local notification state
   - Handles browser notifications
   - Provides CRUD operations for notifications

3. **React Hook** (`hooks/useInAppNotifications.js`)

   - Easy integration with React components
   - Real-time state management
   - Event handling and actions

4. **UI Components** (`components/notifications/NotificationCenter.js`)
   - Notification bell with badge
   - Dropdown notification panel
   - Individual notification items

## How It Works

### 1. Notification Creation

When a trigger creates a notification in the database:

```sql
INSERT INTO notifications (
  recipient_id,
  type,
  title,
  message,
  channels,
  ...
) VALUES (...);
```

### 2. Server-Side Processing

The NotificationService detects the new notification and:

- **For in-app channels**: Broadcasts directly to user's realtime channel
- **For external channels**: Calls the edge function
- **For mixed channels**: Does both

### 3. Client-Side Reception

The client-side service:

- Subscribes to `user:{user_id}:notifications` channel
- Receives real-time notifications
- Updates local state
- Shows browser notifications (if permitted)

### 4. User Interactions

Users can:

- Mark notifications as read
- Click to perform actions
- Dismiss notifications
- Mark all as read

## Installation & Setup

### 1. Server-Side Setup

The notification service auto-initializes when the server starts. Import it in your app layout:

```javascript
// app/layout.js or middleware.js
import "@/lib/services/server/notification/index.js";
```

### 2. Client-Side Integration

Add the notification center to your app layout:

```jsx
// app/layout.js or your header component
import NotificationCenter from "@/components/notifications/NotificationCenter";

export default function Layout({ children }) {
  return (
    <div>
      <header>
        {/* Your header content */}
        <NotificationCenter />
      </header>
      {children}
    </div>
  );
}
```

### 3. Custom Component Usage

Use the hook in your components:

```jsx
import { useInAppNotifications } from "@/hooks/useInAppNotifications";

function MyComponent() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useInAppNotifications();

  return (
    <div>
      <p>You have {unreadCount} unread notifications</p>
      {notifications.map((notification) => (
        <div key={notification.id} onClick={() => markAsRead(notification.id)}>
          {notification.title}
        </div>
      ))}
    </div>
  );
}
```

## Testing

Run the test script to verify everything works:

```bash
node test-in-app-notifications.js
```

The test will:

- Check service health
- Create test notifications
- Verify delivery status
- Test mixed channels
- Show events logs

## Database Schema

### Notification Channels

- `in_app`: Handled by server-side service
- `email`: Handled by edge function
- `sms`: Handled by edge function
- `push`: Handled by edge function

### Delivery Status Tracking

```json
{
  "in_app": "delivered",
  "email": "pending",
  "sms": "failed"
}
```

### Notification Events

All delivery attempts, successes, and failures are logged in `notification_events` table.

## Configuration

### Environment Variables

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### User Preferences

Users can control notification channels via the `notification_preferences` table:

```sql
-- Example: Disable email but keep in-app
UPDATE notification_preferences
SET email_enabled = false, in_app_enabled = true
WHERE user_id = 'user-id';
```

## Features

### ✅ Real-Time Delivery

- Instant in-app notifications via Supabase Realtime
- User-specific channels for privacy

### ✅ Browser Notifications

- Request permission automatically
- Click handling with deep links
- Auto-dismiss after 5 seconds

### ✅ Smart State Management

- Local notification cache
- Automatic state synchronization
- Optimistic updates

### ✅ Robust Error Handling

- Retry logic for failed deliveries
- Circuit breaker pattern
- Comprehensive logging

### ✅ Performance Optimized

- Minimal database queries
- Efficient memory usage
- Pagination support

## Notification Types

The system supports various notification types:

- **Orders**: `order_placed`, `order_confirmed`, `order_shipped`, `order_delivered`
- **Payments**: `payment_received`, `payment_failed`
- **Reviews**: `new_review`, `review_response`
- **Social**: `new_follower`, `shop_follow`, `product_liked`
- **Messages**: `new_message`
- **System**: `system_announcement`, `maintenance_notice`

## Customization

### Custom Notification Types

Add new types to notification templates:

```sql
INSERT INTO notification_templates (
  template_key,
  title_template,
  message_template,
  default_channels,
  category
) VALUES (
  'custom_event',
  'Custom Event: {{event_name}}',
  'A custom event {{event_name}} occurred at {{timestamp}}',
  ARRAY['in_app'],
  'social'
);
```

### Custom UI Components

Extend the notification components:

```jsx
import { NotificationItem } from "@/components/notifications/NotificationCenter";

function CustomNotificationItem({ notification }) {
  // Your custom rendering logic
  return <NotificationItem notification={notification} />;
}
```

## Monitoring

### Health Check

```javascript
import { getNotificationService } from "@/lib/services/server/notification/index.js";

const service = getNotificationService();
const health = service.getHealthStatus();
console.log(health);
```

### Analytics Queries

```sql
-- Delivery success rate
SELECT
  channel,
  COUNT(*) as total,
  COUNT(*) FILTER (WHERE status = 'success') as successful,
  ROUND(COUNT(*) FILTER (WHERE status = 'success') * 100.0 / COUNT(*), 2) as success_rate
FROM notification_events
WHERE event_type = 'delivered'
GROUP BY channel;

-- Popular notification types
SELECT
  type,
  COUNT(*) as count,
  AVG(CASE WHEN read_at IS NOT NULL THEN 1 ELSE 0 END) as read_rate
FROM notifications
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY type
ORDER BY count DESC;
```

## Troubleshooting

### Common Issues

1. **Notifications not appearing**

   - Check service health: `getNotificationService().getHealthStatus()`
   - Verify user is subscribed: Check browser console
   - Check notification channels in database

2. **External notifications not working**

   - Verify edge function environment variables
   - Check edge function logs
   - Ensure service role key is correct

3. **Real-time not connecting**
   - Check Supabase project settings
   - Verify realtime is enabled
   - Check browser network tab for WebSocket connection

### Debug Mode

Enable debug logging:

```javascript
// In your app
localStorage.setItem("debug-notifications", "true");
```

## Security

- **Row Level Security**: Users only see their own notifications
- **Channel Privacy**: User-specific realtime channels
- **Input Validation**: All notification data is validated
- **Rate Limiting**: Built-in retry logic prevents spam

## Performance

- **Efficient Queries**: Optimized database indexes
- **Memory Management**: Automatic notification trimming
- **Lazy Loading**: Notifications loaded on demand
- **Debounced Updates**: Prevents excessive re-renders

## Future Enhancements

- [ ] Notification aggregation (e.g., "5 new orders")
- [ ] Rich media support (images, videos)
- [ ] Notification categories/filtering
- [ ] Offline notification queue
- [ ] Push notification integration
- [ ] Notification analytics dashboard

## Support

For issues or questions:

1. Check this documentation
2. Run the test script
3. Review server and browser console logs
4. Check the notification_events table for delivery status
