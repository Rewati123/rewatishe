# Server-Side Notification Service Architecture

## Overview

This implementation moves edge function calls from the database layer to a dedicated server-side service that uses Supabase Realtime to listen for notification changes. This provides better reliability, error handling, and separation of concerns.

## Architecture Changes

### Before (Database-Direct Approach)

```
Database Trigger → create_smart_notification → Database Edge Function Call
                                           ↓
                                    Supabase Edge Function
```

### After (Server-Side Service Approach)

```
Database Trigger → create_smart_notification → Database Record Only
                                           ↓
                              Supabase Realtime Subscription
                                           ↓
                              Server-Side NotificationService
                                           ↓
                              Edge Function Call (with retry logic)
```

## Key Components

### 1. NotificationService.js

- **Location**: `/lib/services/server/notification/NotificationService.js`
- **Purpose**: Handles edge function calls via Supabase Realtime
- **Features**:
  - Realtime subscription to notifications table
  - Retry logic for failed deliveries
  - Service role authentication
  - Health monitoring and logging

### 2. API Route

- **Location**: `/app/api/notification-service/route.js`
- **Purpose**: Health checks and manual controls
- **Endpoints**:
  - `GET ?action=health` - Service health status
  - `GET ?action=initialize` - Initialize/restart service
  - `POST` with `action=manual-delivery` - Manual notification delivery

### 3. Database Changes

- **Updated**: `create_smart_notification` function (removes edge function calls)
- **Migration**: `073_enable_notification_realtime.sql` (enables Realtime)
- **Result**: Database only creates notifications, doesn't call edge functions

### 4. Auto-Initialization

- **Middleware**: Auto-initializes service on server startup
- **Component**: Optional component for layout integration
- **Graceful**: Handles initialization failures with retry logic

## Benefits

### ✅ Reliability

- **Retry Logic**: Failed deliveries are retried with exponential backoff
- **Error Isolation**: Database operations don't fail if edge functions fail
- **Service Recovery**: Automatic recovery from connection issues

### ✅ Performance

- **Non-Blocking**: Database operations complete immediately
- **Batch Processing**: Multiple notifications can be processed in parallel
- **Optimized**: Realtime subscriptions only for relevant changes

### ✅ Monitoring

- **Health Checks**: Real-time service health monitoring
- **Detailed Logging**: Comprehensive logging for debugging
- **Manual Control**: Ability to manually trigger deliveries

### ✅ Security

- **Service Role**: Uses service role key for secure authentication
- **Proper Permissions**: Granular RLS policies for data access
- **Isolated Processing**: Server-side processing isolates sensitive operations

## Implementation Steps

### 1. Deploy Migration

```sql
-- Run this migration in Supabase
-- File: supabase/migrations/073_enable_notification_realtime.sql
```

### 2. Deploy Code

```bash
# Deploy your Next.js application with the new files
git add .
git commit -m "Implement server-side notification service"
git push
```

### 3. Verify Service

```bash
# Check service health
curl "http://localhost:3000/api/notification-service?action=health"

# Initialize service manually if needed
curl "http://localhost:3000/api/notification-service?action=initialize"
```

### 4. Test Notification Creation

```sql
-- Test in Supabase SQL Editor
SELECT create_smart_notification(
  'test_notification',
  (SELECT id FROM auth.users LIMIT 1),
  '{"message": "Test notification"}',
  'test',
  gen_random_uuid()
);
```

## Configuration

### Environment Variables Required

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### Supabase Realtime Setup

- Enable Realtime on notifications table (handled by migration)
- Proper RLS policies (handled by migration)
- Service role permissions (handled by migration)

## Monitoring and Debugging

### Health Check Response

```json
{
  "success": true,
  "status": {
    "initialized": true,
    "realtimeConnected": true,
    "retryQueueSize": 0,
    "edgeFunctionUrl": "✅ Configured",
    "serviceRoleKey": "✅ Configured"
  }
}
```

### Console Logs to Watch For

```
✅ Notification Service initialized successfully
📡 Realtime subscription status: SUBSCRIBED
📨 New notification inserted: [notification_id]
📤 Calling edge function for notification [id] (attempt 1)
✅ Edge function called successfully
```

### Common Issues and Solutions

#### Service Not Initializing

- Check environment variables are set
- Verify Supabase URL and service role key
- Check console logs for specific error messages

#### Realtime Not Connecting

- Verify migration ran successfully
- Check RLS policies are in place
- Ensure service role has proper permissions

#### Edge Function Calls Failing

- Check edge function is deployed and working
- Verify service role key has proper permissions
- Check network connectivity and firewall settings

## Future Enhancements

### Possible Additions

1. **Dead Letter Queue**: Store permanently failed notifications
2. **Metrics Dashboard**: Real-time metrics and analytics
3. **Load Balancing**: Multiple service instances for high availability
4. **Configuration UI**: Admin interface for service configuration
5. **Webhook Integration**: Support for external webhook deliveries

### Scaling Considerations

- **Database Connection Pooling**: For high-volume environments
- **Redis Queue**: For complex retry and scheduling logic
- **Microservices**: Split into dedicated notification microservice
- **Circuit Breaker**: Advanced failure handling patterns

## Migration Rollback

If needed to rollback to the previous approach:

1. **Restore Database Functions**: Re-add edge function calls to `create_smart_notification`
2. **Disable Realtime**: Remove realtime subscription setup
3. **Remove Service**: Stop and remove the NotificationService
4. **Revert Dependencies**: Remove realtime-related dependencies

The notification data and templates remain unchanged, making rollback safe.
