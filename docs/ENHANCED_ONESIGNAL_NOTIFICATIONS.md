# Enhanced OneSignal Push Notification System

## Overview

This enhanced OneSignal implementation supports both **authenticated users** and **guest users**, enabling targeted marketing campaigns and personalized notifications.

## User Segments

### 🎯 Guest Users

- **Purpose**: Marketing, advertisements, promotions
- **Tagging**: `user_type: "guest"`
- **Notification Types**: Ads, offers, promotions
- **Benefits**:
  - Capture leads before signup
  - Drive conversions through targeted ads
  - Build engagement with potential customers

### 👤 Authenticated Users

- **Purpose**: Personalized notifications, order updates
- **Tagging**: `user_type: "authenticated"` + user-specific data
- **Notification Types**: Personalized, orders, updates, ads, offers
- **Benefits**:
  - Enhanced user experience
  - Order tracking and updates
  - Personalized recommendations

## Implementation Features

### 1. **Smart User Detection**

```javascript
// Automatically detects user state and applies appropriate tagging
useEffect(() => {
  if (user && isAuthenticated) {
    handleAuthenticatedUser(user);
  } else {
    handleGuestUser();
  }
}, [user, isAuthenticated]);
```

### 2. **Dynamic Tagging System**

#### Guest User Tags:

```javascript
{
  user_type: "guest",
  notification_types: "ads,offers,promotions",
  subscription_date: "2024-09-29",
  visitor_session: "guest_1727622456789_abc123def"
}
```

#### Authenticated User Tags:

```javascript
{
  user_type: "authenticated",
  user_id: "user_12345",
  user_role: "customer",
  signup_date: "2024-01-15",
  notification_types: "personalized,orders,updates,ads,offers",
  last_login: "2024-09-29"
}
```

### 3. **Seamless State Transitions**

- When a guest user signs up, their subscription is preserved
- Tags are automatically updated from guest to authenticated
- No loss of notification preferences

## API Endpoints

### Send Advertisement to Guest Users

```http
POST /api/notifications/send-ad
Content-Type: application/json

{
  "target_segment": "guest_users",
  "notification": {
    "headings": { "en": "Special Offer!" },
    "contents": { "en": "50% off on all items today only!" },
    "url": "https://example.com/sale",
    "big_picture": "https://example.com/sale-image.jpg"
  }
}
```

### Track Guest Subscriptions

```http
POST /api/analytics/guest-subscription
Content-Type: application/json

{
  "event": "guest_notification_subscription",
  "timestamp": "2024-09-29T10:30:00Z",
  "user_agent": "Mozilla/5.0..."
}
```

## Targeting Functions

### 1. Send Ads to Guest Users

```javascript
import { sendAdToGuestUsers } from "@/lib/oneSignalTargeting";

await sendAdToGuestUsers({
  title: "Flash Sale!",
  message: "Up to 70% off - Limited time only!",
  url: "https://example.com/flash-sale",
  imageUrl: "https://example.com/flash-sale.jpg",
  metadata: {
    category: "fashion",
    campaignId: "flash_sale_2024",
  },
});
```

### 2. Send Offers to All Users

```javascript
import { sendOfferToAllUsers } from "@/lib/oneSignalTargeting";

await sendOfferToAllUsers({
  title: "Weekend Special",
  message: "Free shipping on orders over $50",
  url: "https://example.com/weekend-special",
  metadata: {
    discount: "Free Shipping",
    promoCode: "WEEKEND50",
    expiresAt: "2024-10-01T23:59:59Z",
  },
});
```

### 3. Send Personalized Notifications

```javascript
import { sendPersonalizedNotification } from "@/lib/oneSignalTargeting";

await sendPersonalizedNotification({
  title: "Your Order is Ready!",
  message: "Your order #12345 is ready for pickup",
  url: "/orders/12345",
  userIds: ["user_123"],
});
```

## Admin Interface

The system includes an admin component (`/components/admin/NotificationAdmin.js`) that provides:

- 📢 **Advertisement Management**: Send targeted ads to guest users
- 🎁 **Offer Campaigns**: Send promotions to all users
- 📊 **User Segment Analytics**: View targeting statistics
- ⚡ **Real-time Sending**: Instant notification delivery

## Configuration

### Environment Variables Required:

```env
ONESIGNAL_APP_ID=your_onesignal_app_id
ONESIGNAL_REST_API_KEY=your_rest_api_key
NEXT_PUBLIC_ONESIGNAL_SAFARI_WEB_ID=your_safari_web_id
```

### OneSignal Dashboard Setup:

1. Create segments for `user_type = "guest"` and `user_type = "authenticated"`
2. Set up automation rules for different notification types
3. Configure analytics and reporting

## Benefits for Business

### 📈 **Increased Conversion**

- Capture potential customers before they leave
- Send targeted offers to drive sales
- Re-engage visitors who didn't sign up

### 💰 **Revenue Growth**

- Higher engagement rates with personalized content
- Better ROI on marketing campaigns
- Reduced customer acquisition costs

### 📊 **Better Analytics**

- Track guest vs authenticated user engagement
- Measure conversion from guest to customer
- Optimize notification timing and content

## Best Practices

### 1. **Content Strategy**

- **Guest Users**: Focus on value propositions, deals, urgency
- **Authenticated Users**: Personalized content, order updates, loyalty rewards

### 2. **Frequency Management**

- **Guest Users**: 1-2 promotional notifications per week
- **Authenticated Users**: Relevant notifications (orders, updates) + weekly promotions

### 3. **Timing Optimization**

- Send ads during peak shopping hours
- Send order updates immediately
- A/B test notification timing for better engagement

### 4. **Compliance**

- Respect user preferences and unsubscribe requests
- Follow GDPR/privacy regulations
- Provide clear value in each notification

## Monitoring & Analytics

### Key Metrics to Track:

- **Guest Subscription Rate**: % of visitors who subscribe
- **Conversion Rate**: Guest users who become authenticated
- **Engagement Rate**: Click-through rates by user type
- **Revenue Attribution**: Sales generated from notifications

### OneSignal Analytics:

- Delivery rates
- Open rates
- Click rates
- Unsubscribe rates
- Conversion tracking

This enhanced system provides a comprehensive solution for both marketing to potential customers and engaging existing users, maximizing the value of your notification infrastructure.
