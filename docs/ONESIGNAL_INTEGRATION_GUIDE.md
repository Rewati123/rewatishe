# OneSignal Push Notification Integration Guide

## Overview

This guide covers the complete OneSignal push notification integration in the SHEconomy application. The implementation includes both client-side and server-side components to provide a seamless push notification experience.

## Architecture

```
Frontend (Next.js)          Backend (Supabase)         OneSignal Service
├── OneSignalProvider       ├── NotificationService     ├── Push API
├── Notification Settings   ├── Edge Function           ├── Email API
├── Utility Functions       ├── Database Triggers       └── SMS API
└── Test Components         └── User Preferences
```

## Components Overview

### 1. Client-Side Components

#### OneSignalProvider (`/components/providers/OneSignalProvider.js`)
- Initializes OneSignal SDK
- Manages user authentication with external user IDs
- Handles subscription events
- Sets user segmentation tags

#### PushNotificationSettings (`/components/notifications/PushNotificationSettings.js`)
- User interface for managing push notification preferences
- Shows current subscription status
- Handles subscribe/unsubscribe actions
- Provides helpful instructions for blocked notifications

#### OneSignal Utilities (`/lib/utils/onesignal.js`)
- Client-side utility functions for OneSignal operations
- Functions for subscription management
- Status checking and user ID setting

### 2. Server-Side Components

#### Notification Service (`/lib/services/server/notification/NotificationService.js`)
- Listens for database changes via Supabase Realtime
- Triggers edge function calls for external notification delivery
- Includes retry logic and error handling

#### Edge Function (`/supabase/functions/send-external-notification/index.ts`)
- Handles actual delivery of notifications via OneSignal APIs
- Supports push, email, and SMS channels
- Uses custom templates for different notification types
- Implements circuit breaker and retry patterns

### 3. Database Integration

#### Notification Templates
- Support for `push_title_template` and `push_body_template`
- Variable substitution in templates
- Channel-specific customization

## Setup Instructions

### 1. Environment Variables

Create a `.env.local` file with the following variables:

```env
# OneSignal Configuration
ONESIGNAL_APP_ID=d73ae4bf-ef39-4e2c-b30f-00734d13d3b0
ONESIGNAL_REST_API_KEY=your_onesignal_rest_api_key
NEXT_PUBLIC_ONESIGNAL_SAFARI_WEB_ID=web.onesignal.auto.0d123f70-12e5-49b1-a758-f1abcc853120

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 2. OneSignal Dashboard Setup

1. Go to [OneSignal Dashboard](https://onesignal.com)
2. Create a new app or use existing app
3. Configure Web Push platform:
   - Add your site URL
   - Upload push notification icons
   - Configure Safari Web Push (if needed)
4. Get your App ID and REST API Key from Settings > Keys & IDs

### 3. Service Worker Setup

The OneSignal service worker is already configured in:
- `/public/OneSignalSDK-v16-ServiceWorker/OneSignalSDKWorker.js`

### 4. Integration in Layout

The OneSignalProvider is integrated in the main layout (`/app/layout.js`):

```javascript
<AuthProvider>
  <OneSignalProvider>
    <ComprehensiveRealtimeProvider>
      {/* Your app content */}
    </ComprehensiveRealtimeProvider>
  </OneSignalProvider>
</AuthProvider>
```

## Usage Examples

### 1. Sending a Push Notification

```javascript
// Insert notification into database (triggers automatic delivery)
const { data, error } = await supabase
  .from('notifications')
  .insert({
    recipient_id: 'user-uuid',
    type: 'order_update',
    platform: 'marketplace',
    category: 'transactional',
    title: 'Order Shipped',
    message: 'Your order #12345 has been shipped!',
    channels: ['push', 'email'], // Multiple channels
    priority: 1,
    context_type: 'order',
    context_id: 'order-uuid',
    action_url: '/orders/12345',
    data: {
      order_number: '12345',
      tracking_code: 'TR123456789'
    }
  });
```

### 2. Using Custom Templates

```javascript
// Create notification template
const template = {
  template_key: 'order_shipped',
  push_title_template: '📦 Order {{order_number}} Shipped!',
  push_body_template: 'Your order {{order_number}} is on its way! Track: {{tracking_code}}',
  variables: {
    order_number: '12345',
    tracking_code: 'TR123456789'
  }
};

// The template will be automatically applied during delivery
```

### 3. Managing User Subscriptions

```javascript
import { subscribeToPushNotifications, getPushNotificationStatus } from '@/lib/utils/onesignal';

// Check current status
const status = await getPushNotificationStatus();
console.log('Push enabled:', status.isEnabled);

// Subscribe user
const success = await subscribeToPushNotifications();
if (success) {
  console.log('User subscribed successfully');
}
```

### 4. Adding the Settings Component

```javascript
import PushNotificationSettings from '@/components/notifications/PushNotificationSettings';

function SettingsPage() {
  return (
    <div>
      <h1>Notification Settings</h1>
      <PushNotificationSettings />
    </div>
  );
}
```

## Testing

### 1. Using the Test Panel

Add the test component to any page:

```javascript
import OneSignalTestPanel from '@/components/test/OneSignalTestPanel';

function TestPage() {
  return <OneSignalTestPanel />;
}
```

### 2. Test API Endpoint

```bash
# Send test notification
curl -X POST /api/test/send-notification \\
  -H "Content-Type: application/json" \\
  -d '{
    "recipientId": "user-uuid",
    "title": "Test Notification",
    "message": "This is a test!",
    "channels": ["push"]
  }'
```

### 3. Manual Testing Steps

1. **Setup**: Ensure environment variables are configured
2. **Permission**: Test notification permission flow
3. **Subscription**: Test subscribe/unsubscribe functionality
4. **Delivery**: Send test notifications and verify delivery
5. **Templates**: Test custom templates with variables
6. **Segmentation**: Verify user tags are set correctly

## Troubleshooting

### Common Issues

1. **Notifications not appearing**
   - Check browser notification permissions
   - Verify OneSignal App ID and API key
   - Check browser console for errors
   - Ensure service worker is registered

2. **User ID not set**
   - Verify user is authenticated
   - Check OneSignal initialization order
   - Look for external user ID errors in console

3. **Edge function failures**
   - Check Supabase edge function logs
   - Verify environment variables in Supabase dashboard
   - Check OneSignal API quota limits

### Debug Information

Enable debug logging by checking the browser console:

```javascript
// OneSignal debug info
OneSignal.setLogLevel('trace');

// Check subscription status
OneSignal.isPushNotificationsEnabled().then(isEnabled => {
  console.log('Push notifications enabled:', isEnabled);
});
```

## Performance Considerations

1. **Lazy Loading**: OneSignal SDK is loaded asynchronously
2. **Error Handling**: Comprehensive error boundaries and fallbacks
3. **Retry Logic**: Automatic retry for failed deliveries
4. **Circuit Breaker**: Prevents cascade failures in edge function

## Security Features

1. **User Verification**: Only authenticated users can manage preferences
2. **Permission Checks**: Proper authorization for all API endpoints
3. **Rate Limiting**: Implemented in middleware
4. **Data Validation**: Input validation on all endpoints

## Monitoring and Analytics

1. **Delivery Status**: Track notification delivery success/failure
2. **User Preferences**: Monitor subscription rates
3. **Performance**: Track edge function execution times
4. **Error Logging**: Comprehensive error tracking

## Future Enhancements

1. **Rich Notifications**: Support for images and action buttons
2. **Scheduling**: Advanced scheduling options
3. **A/B Testing**: Template variations for optimization
4. **Analytics Dashboard**: Real-time notification metrics
5. **Web Push Protocol**: Direct browser API integration as fallback

## Support

For issues or questions:
1. Check the browser console for error messages
2. Review Supabase edge function logs
3. Verify OneSignal dashboard for delivery status
4. Use the test panel for debugging

## API Reference

### OneSignal Utility Functions

```javascript
// Get notification status
getPushNotificationStatus(): Promise<{isSupported, isEnabled, permission}>

// Subscribe to push notifications
subscribeToPushNotifications(): Promise<boolean>

// Unsubscribe from push notifications
unsubscribeFromPushNotifications(): Promise<boolean>

// Set user ID
setOneSignalUserId(userId: string): Promise<boolean>

// Send user tag
sendOneSignalTag(key: string, value: string): Promise<boolean>

// Show permission prompt
showOneSignalPrompt(): Promise<boolean>
```

### API Endpoints

```javascript
// Update notification preferences
PATCH /api/user/notification-preferences
Body: { userId: string, preferences: object }

// Send test notification (development only)
POST /api/test/send-notification
Body: { recipientId: string, title: string, message: string, channels: string[] }
```

This integration provides a robust, scalable push notification system that integrates seamlessly with the existing SHEconomy notification infrastructure.