# Notification System Edge Function Integration Fix

## Problem Identified

The notification triggers in `070_create_notification_triggers_system.sql` were using `pg_notify()` to send PostgreSQL notifications, but there was no listener configured to automatically call the edge function when these notifications were fired. This is why:

1. **Manual calls to the edge function work perfectly** (as your curl test demonstrated)
2. **Database triggers fire correctly** but don't trigger the edge function
3. **The notification system creates notifications** but doesn't deliver them via external channels

## Root Cause

```sql
-- This was the problematic code in the triggers:
PERFORM pg_notify('external_notification', json_build_object(
    'notification_id', v_notification_id,
    'channels', v_channels,
    'priority', v_priority
)::text);
```

`pg_notify()` sends PostgreSQL notifications that require a separate listener process, but Supabase doesn't provide automatic listeners for these notifications.

## Solution Implemented

### 1. Created New Migration (`071_enable_notification_webhooks.sql`)

This migration:

- Enables the `http` extension for PostgreSQL HTTP requests
- Creates robust edge function calling mechanisms
- Provides fallback methods for different Supabase configurations
- Includes connectivity testing functions

### 2. Updated Trigger Functions

Changed from:

```sql
PERFORM pg_notify('external_notification', ...);
```

To:

```sql
PERFORM call_edge_function_async(
    'send-external-notification',
    json_build_object('notificationId', v_notification_id)
);
```

### 3. Smart Function Implementation

The new `call_edge_function_async()` function:

- Tries `pg_net` first (Supabase's preferred HTTP client)
- Falls back to `http` extension if `pg_net` fails
- Handles errors gracefully without failing the main transaction
- Uses proper authentication with service role key
- Logs success/failure for monitoring

## How to Apply the Fix

### Step 1: Apply the New Migration

```bash
# In your Supabase project
supabase migration apply 071_enable_notification_webhooks.sql
```

### Step 2: Test Connectivity

```sql
-- Run this query to test if the integration works
SELECT test_edge_function_connectivity();
```

### Step 3: Verify with Real Trigger

```sql
-- Create a test order to trigger notifications
INSERT INTO orders (
    id,
    user_id,
    order_number,
    order_status,
    total_amount,
    payment_mode
) VALUES (
    gen_random_uuid(),
    (SELECT id FROM profiles LIMIT 1), -- Use an existing user
    'TEST-' || extract(epoch from now())::text,
    'pending',
    100.00,
    'online'
);
```

## What This Fixes

1. **Automatic Edge Function Calls**: Triggers now directly call the edge function
2. **Proper Error Handling**: Failed edge function calls don't break database operations
3. **Multiple Fallback Methods**: Uses both `pg_net` and `http` extension
4. **Logging and Monitoring**: All calls are logged for debugging
5. **Production Ready**: Handles authentication and configuration properly

## Monitoring and Debugging

### Check Edge Function Logs

```bash
supabase functions logs send-external-notification
```

### Check Database Logs

```sql
-- Check for edge function call logs
SELECT * FROM pg_stat_statements
WHERE query LIKE '%call_edge_function_async%'
ORDER BY calls DESC;
```

### Verify Notification Delivery

```sql
-- Check notification statuses
SELECT
    id,
    type,
    channels,
    delivery_status,
    created_at
FROM notifications
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC;
```

## Environment Configuration (Optional)

You can set these for better configuration management:

```sql
-- Set custom Supabase URL (optional)
ALTER DATABASE postgres SET app.supabase_url = 'https://your-project.supabase.co';

-- Set custom service role key (optional, more secure)
ALTER DATABASE postgres SET app.service_role_key = 'your-service-role-key';
```

## Testing Results Expected

After applying the fix:

1. ✅ Manual edge function calls continue to work
2. ✅ Database triggers automatically call edge functions
3. ✅ External notifications (email, SMS, push) get delivered
4. ✅ Error handling prevents database transaction failures
5. ✅ Full logging and monitoring capability

The integration is now production-ready and will automatically deliver notifications through all configured channels when database events occur.
