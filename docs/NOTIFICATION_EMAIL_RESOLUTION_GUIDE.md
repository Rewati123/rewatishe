# 🚀 Notification System Email Resolution - Testing & Deployment Guide

## 📋 Overview

This document provides comprehensive testing and deployment procedures for the email resolution fixes in our hybrid notification system. The primary fix addresses the critical issue where OneSignal was receiving UUIDs instead of actual email addresses.

## 🔧 Changes Implemented

### 1. **Database Layer Enhancements**

- ✅ **Email Resolution Functions**: Created secure PostgreSQL functions to fetch user emails from `auth.users`
- ✅ **Contact Info Aggregation**: Single RPC call to get all contact details including shop emails
- ✅ **Fallback Mechanisms**: Multiple layers of error handling and data retrieval

### 2. **Edge Function Improvements**

- ✅ **Fixed Email Delivery**: OneSignal now receives actual email addresses, not UUIDs
- ✅ **Shop Email Support**: Shop-specific notifications use shop email when available
- ✅ **Smart Email Resolution**: Intelligent routing based on notification context
- ✅ **Enhanced Logging**: Detailed logs for debugging email resolution issues

### 3. **Business Logic Updates**

- ✅ **Context-Aware Routing**: Different email addresses for different notification types
- ✅ **Multi-Channel Support**: Proper phone number resolution for SMS notifications
- ✅ **Error Handling**: Graceful fallbacks when contact information is unavailable

## 🗄️ Database Migration Deployment

### Step 1: Deploy Email Resolution Functions

```bash
# Navigate to your project directory
cd /home/sanddeep-dev/sheconomy/sheconomy-finial

# Apply the new migration
supabase db push

# Or apply specific migration
supabase migration up --include-schemas public,auth
```

### Step 2: Verify Migration Success

```sql
-- Test email resolution function
SELECT get_user_email('00000000-0000-0000-0000-000000000000');

-- Test comprehensive contact info function
SELECT get_user_contact_info(
    '00000000-0000-0000-0000-000000000000',
    'shop',
    '11111111-1111-1111-1111-111111111111'
);

-- Verify function permissions
SELECT has_function_privilege('authenticated', 'get_user_email(uuid)', 'execute');
SELECT has_function_privilege('authenticated', 'get_user_contact_info(uuid, varchar, uuid)', 'execute');
```

## 🚀 Edge Function Deployment

### Step 1: Deploy Updated Edge Function

```bash
# Deploy the send-external-notification function
supabase functions deploy send-external-notification

# Verify deployment
supabase functions list
```

### Step 2: Set Environment Variables

```bash
# Ensure all required environment variables are set
supabase secrets set ONESIGNAL_APP_ID="your_onesignal_app_id"
supabase secrets set ONESIGNAL_REST_API_KEY="your_onesignal_api_key"
supabase secrets set SUPABASE_URL="your_supabase_url"
supabase secrets set SUPABASE_SERVICE_ROLE_KEY="your_service_role_key"
```

## 🧪 Testing Procedures

### Phase 1: Database Function Testing

#### Test 1: Email Resolution Function

```sql
-- Test with real user ID (replace with actual user ID from your system)
SELECT get_user_email(auth.uid());

-- Expected result: actual email address or NULL
```

#### Test 2: Contact Info Function

```sql
-- Test comprehensive contact retrieval
SELECT get_user_contact_info(auth.uid(), 'shop', NULL);

-- Expected result: JSON with user email, phone, name
```

#### Test 3: Shop Context Testing

```sql
-- Test with shop context (replace with actual shop ID)
SELECT get_user_contact_info(
    auth.uid(),
    'shop',
    (SELECT id FROM shops WHERE user_id = auth.uid() LIMIT 1)
);

-- Expected result: JSON including shop_email if available
```

### Phase 2: Edge Function Testing

#### Test 1: Health Check

```bash
curl -X GET "https://your-project-ref.supabase.co/functions/v1/send-external-notification/health" \
  -H "Authorization: Bearer your-anon-key"
```

**Expected Response:**

```json
{
  "healthy": true,
  "services": {
    "database": { "healthy": true },
    "oneSignal": { "healthy": true },
    "environment": { "healthy": true }
  }
}
```

#### Test 2: Notification Processing

```bash
# Create a test notification first
curl -X POST "https://your-project-ref.supabase.co/rest/v1/rpc/create_notification_from_template" \
  -H "Authorization: Bearer your-service-role-key" \
  -H "Content-Type: application/json" \
  -d '{
    "p_template_key": "order_placed",
    "p_recipient_id": "user-uuid-here",
    "p_variables": {
      "order_number": "TEST-001",
      "total_amount": "$25.99",
      "shop_name": "Test Shop"
    },
    "p_context_type": "order",
    "p_context_id": "order-uuid-here"
  }'

# Then test the Edge Function
curl -X POST "https://your-project-ref.supabase.co/functions/v1/send-external-notification" \
  -H "Authorization: Bearer your-anon-key" \
  -H "Content-Type: application/json" \
  -d '{
    "notificationId": "notification-uuid-from-previous-call"
  }'
```

**Expected Response:**

```json
{
  "success": true,
  "channels": {
    "email": {
      "success": true,
      "result": { "id": "onesignal-notification-id" }
    }
  },
  "correlationId": "correlation-id-here"
}
```

### Phase 3: End-to-End Testing

#### Test 1: Order Notification Flow

1. **Create a test order** in your application
2. **Verify notification creation** in database:
   ```sql
   SELECT * FROM notifications
   WHERE recipient_id = 'test-user-id'
   ORDER BY created_at DESC
   LIMIT 5;
   ```
3. **Check notification events**:
   ```sql
   SELECT ne.*, n.type, n.title
   FROM notification_events ne
   JOIN notifications n ON ne.notification_id = n.id
   WHERE n.recipient_id = 'test-user-id'
   ORDER BY ne.occurred_at DESC
   LIMIT 10;
   ```

#### Test 2: Shop-Specific Notifications

1. **Create a shop** with shop email different from user email
2. **Trigger a shop notification** (e.g., new follower, shop review)
3. **Verify email routing**:
   - Check logs show "Using shop email for shop notification"
   - Confirm OneSignal receives shop email, not user email

#### Test 3: Multiple Channel Testing

1. **Create notification with multiple channels**: `["email", "push", "sms"]`
2. **Verify each channel processing**:
   ```sql
   SELECT
     n.id,
     n.channels,
     ne.channel,
     ne.status,
     ne.occurred_at
   FROM notifications n
   LEFT JOIN notification_events ne ON n.id = ne.notification_id
   WHERE n.id = 'test-notification-id'
   ORDER BY ne.occurred_at;
   ```

## 🔍 Monitoring & Debugging

### Key Metrics to Monitor

#### 1. **Email Resolution Success Rate**

```sql
-- Check email resolution success rate
SELECT
  DATE_TRUNC('hour', occurred_at) as hour,
  COUNT(CASE WHEN status = 'success' THEN 1 END) as successful,
  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed,
  COUNT(*) as total
FROM notification_events
WHERE event_type = 'sent' AND channel = 'email'
  AND occurred_at >= NOW() - INTERVAL '24 hours'
GROUP BY hour
ORDER BY hour DESC;
```

#### 2. **Channel Distribution**

```sql
-- Monitor channel usage distribution
SELECT
  channel,
  COUNT(*) as events,
  COUNT(CASE WHEN status = 'success' THEN 1 END) as successful,
  ROUND(
    COUNT(CASE WHEN status = 'success' THEN 1 END)::DECIMAL / COUNT(*)::DECIMAL * 100, 2
  ) as success_rate
FROM notification_events
WHERE occurred_at >= NOW() - INTERVAL '24 hours'
GROUP BY channel
ORDER BY events DESC;
```

#### 3. **Error Analysis**

```sql
-- Analyze common error patterns
SELECT
  error_message,
  COUNT(*) as error_count,
  channel,
  DATE_TRUNC('hour', occurred_at) as hour
FROM notification_events
WHERE status = 'failed'
  AND occurred_at >= NOW() - INTERVAL '24 hours'
GROUP BY error_message, channel, hour
ORDER BY error_count DESC;
```

### Common Issues & Solutions

#### Issue 1: "No email address available for recipient"

**Cause**: User has no email in auth.users table
**Solution**:

- Check user registration process
- Verify email verification flow
- Implement fallback notification channels

#### Issue 2: OneSignal API failures

**Cause**: Invalid API keys or rate limiting
**Solution**:

- Verify environment variables
- Check OneSignal dashboard for API limits
- Implement exponential backoff (already included)

#### Issue 3: Database RPC function failures

**Cause**: Permission issues or function not found
**Solution**:

```sql
-- Re-grant permissions
GRANT EXECUTE ON FUNCTION get_user_email(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_contact_info(UUID, VARCHAR, UUID) TO authenticated;

-- Verify function exists
SELECT proname FROM pg_proc WHERE proname LIKE 'get_user_%';
```

## 📊 Performance Benchmarks

### Target Performance Metrics

- **Email Resolution Time**: < 50ms per lookup
- **Edge Function Response Time**: < 500ms (95th percentile)
- **Database Query Performance**: < 100ms per notification
- **OneSignal API Response**: < 2000ms

### Performance Testing Queries

#### 1. **Email Resolution Performance**

```sql
-- Test email resolution performance
EXPLAIN ANALYZE
SELECT get_user_email(id)
FROM (SELECT id FROM auth.users LIMIT 100) sample_users;
```

#### 2. **Contact Info Performance**

```sql
-- Test comprehensive contact info performance
EXPLAIN ANALYZE
SELECT get_user_contact_info(user_id, 'shop', shop_id)
FROM (
  SELECT s.user_id, s.id as shop_id
  FROM shops s
  LIMIT 50
) sample_shops;
```

## 🛠️ Rollback Procedures

### If Email Resolution Fails

#### Step 1: Revert Edge Function

```bash
# Deploy previous version of Edge Function
git checkout previous-commit
supabase functions deploy send-external-notification
```

#### Step 2: Disable New Functions (if needed)

```sql
-- Temporarily disable new functions
DROP FUNCTION IF EXISTS get_user_contact_info(UUID, VARCHAR, UUID);
DROP FUNCTION IF EXISTS get_user_email(UUID);
```

### If Database Migration Fails

#### Step 1: Rollback Migration

```bash
# Rollback to previous migration
supabase db reset --with-seed
```

#### Step 2: Restore Previous State

```sql
-- Manual rollback if needed
-- (Previous functions should still work)
```

## ✅ Post-Deployment Checklist

- [ ] **Database migrations applied successfully**
- [ ] **Edge Function deployed without errors**
- [ ] **Environment variables configured**
- [ ] **Health check endpoints responding**
- [ ] **Email resolution functions working**
- [ ] **Shop email routing functional**
- [ ] **OneSignal receiving actual emails (not UUIDs)**
- [ ] **Error monitoring in place**
- [ ] **Performance metrics baseline established**
- [ ] **Team notified of changes**

## 🎯 Success Criteria

### ✅ **Fixed Issues**

1. ✅ OneSignal now receives actual email addresses instead of UUIDs
2. ✅ Shop notifications can use shop-specific email addresses
3. ✅ Comprehensive error handling for missing contact information
4. ✅ Enhanced logging for debugging email resolution issues

### ✅ **Maintained Functionality**

1. ✅ `recipient_id` still available for in-app notifications
2. ✅ User preference filtering still works
3. ✅ Multi-channel delivery still functional
4. ✅ Template system still operational

### ✅ **New Capabilities**

1. ✅ Context-aware email routing (user vs shop emails)
2. ✅ Improved error handling and fallback mechanisms
3. ✅ Better observability and debugging capabilities
4. ✅ Foundation for future notification enhancements

---

## 🆘 Support & Troubleshooting

If you encounter issues during deployment or testing:

1. **Check Edge Function logs**: `supabase functions logs send-external-notification`
2. **Verify database connectivity**: Test RPC functions manually
3. **Check OneSignal dashboard**: Verify API calls are reaching OneSignal
4. **Review notification events**: Check `notification_events` table for delivery status

For urgent issues, the system includes comprehensive fallback mechanisms to ensure notification delivery continues even if specific components fail.
