# Enterprise Notification System - Implementation Guide

## 🚀 Overview

This document provides comprehensive implementation and operational guidance for the enterprise-grade notification system built for the Sheconomy multi-platform ecosystem. The system handles marketplace notifications (orders, payments, reviews), community interactions (posts, connections, messages), and system-wide alerts with intelligent routing and multi-channel delivery.

## 📋 Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Database Schema](#database-schema)
3. [Deployment Guide](#deployment-guide)
4. [Testing Procedures](#testing-procedures)
5. [Configuration Management](#configuration-management)
6. [Monitoring & Observability](#monitoring--observability)
7. [Maintenance Procedures](#maintenance-procedures)
8. [Performance Optimization](#performance-optimization)
9. [Troubleshooting Guide](#troubleshooting-guide)
10. [API Reference](#api-reference)

---

## 🏗️ Architecture Overview

### System Components

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Supabase DB   │    │   Edge Function  │    │   OneSignal     │
│   (PostgreSQL)  │◄──►│   (Deno/JS)      │◄──►│   (External)    │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                        │                        │
         │                        │                        │
         ▼                        ▼                        ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Realtime      │    │   HTTP APIs      │    │   Push/Email    │
│   WebSockets    │    │   RESTful        │    │   SMS Delivery  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

### Data Flow

1. **Trigger Event**: Business event occurs (order placed, post liked, etc.)
2. **Smart Routing**: Database triggers create notifications with intelligent routing
3. **Preference Resolution**: User preferences and business rules determine channels
4. **Dual Delivery**: In-app via Supabase Realtime + External via Edge Function
5. **Status Tracking**: Comprehensive delivery and engagement analytics

---

## 🗄️ Database Schema

### Core Tables

| Table | Purpose | Key Features |
|-------|---------|--------------|
| `notifications` | Main notification records | Polymorphic associations, status tracking |
| `notification_templates` | Dynamic templates | Variable substitution, multi-channel |
| `notification_preferences` | User preferences | Granular channel controls |
| `notification_routing_rules` | Business rules | Priority-based routing |
| `notification_events` | Analytics/tracking | Delivery metrics, engagement |
| `notification_contexts` | Entity registry | Platform type definitions |
| `notification_batches` | Bulk operations | Digest notifications, campaigns |

### Key Relationships

```sql
-- Polymorphic notification associations
notifications.context_type + context_id → Any business entity
notifications.recipient_id → auth.users(id)
notifications.template_id → notification_templates(id)

-- Preference hierarchy
notification_preferences.user_id → auth.users(id)
  ├── Platform level (marketplace, community, unified)
  ├── Category level (transactional, social, promotional, system)
  └── Type level (order_placed, post_liked, etc.)
```

---

## 🚀 Deployment Guide

### Prerequisites

- Supabase project with PostgreSQL 15+
- OneSignal account with API keys
- Node.js/Deno environment for Edge Functions

### Step 1: Database Migration

```bash
# Run migrations in sequence
cd supabase/migrations

# Core notification system
supabase db push --file 069_create_unified_notification_system.sql

# Trigger system
supabase db push --file 070_create_notification_triggers_system.sql

# Advanced procedures
supabase db push --file 071_create_advanced_notification_procedures.sql
```

### Step 2: Edge Function Deployment

```bash
# Deploy the notification delivery function
cd supabase/functions
supabase functions deploy send-external-notification --project-ref YOUR_PROJECT_REF
```

### Step 3: Environment Configuration

```bash
# Set required environment variables
supabase secrets set ONESIGNAL_APP_ID=your_onesignal_app_id
supabase secrets set ONESIGNAL_REST_API_KEY=your_rest_api_key

# Optional: Custom SMTP settings
supabase secrets set CUSTOM_SMTP_HOST=smtp.your-provider.com
supabase secrets set CUSTOM_SMTP_USER=your_smtp_user
supabase secrets set CUSTOM_SMTP_PASS=your_smtp_password
```

### Step 4: Realtime Configuration

```sql
-- Enable realtime for notifications table
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;

-- Configure RLS policies for realtime
-- (Already included in migration 069)
```

### Step 5: Verification

```sql
-- Test system health
SELECT * FROM get_notification_system_health();

-- Run system tests
SELECT * FROM test_notification_system();

-- Check function deployment
SELECT * FROM monitor_notification_system();
```

---

## 🧪 Testing Procedures

### Unit Tests

#### Database Functions

```sql
-- Test 1: Smart notification creation
SELECT test_notification_system(
    (SELECT id FROM profiles LIMIT 1),
    'welcome'
);

-- Test 2: Preference resolution
SELECT * FROM resolve_notification_preferences_advanced(
    (SELECT id FROM profiles LIMIT 1),
    'marketplace',
    'transactional',
    'order_placed',
    2
);

-- Test 3: Template substitution
SELECT substitute_template_variables(
    'Hello {{user_name}}, your order {{order_number}} is ready!',
    '{"user_name": "Jane", "order_number": "ORD-123"}'::jsonb
);
```

#### Trigger Testing

```sql
-- Test order notification trigger
BEGIN;
    -- Create test order
    INSERT INTO orders (user_id, shop_id, order_number, order_status, total_amount)
    VALUES (
        (SELECT id FROM profiles LIMIT 1),
        (SELECT id FROM shops LIMIT 1),
        'TEST-' || extract(epoch from now())::text,
        'confirmed',
        99.99
    );
    
    -- Check notification was created
    SELECT COUNT(*) as notifications_created
    FROM notifications
    WHERE type = 'order_confirmed'
        AND created_at > NOW() - INTERVAL '1 minute';
ROLLBACK;
```

### Integration Tests

#### Edge Function Testing

```bash
# Local testing with Supabase CLI
supabase functions serve send-external-notification

# Test health endpoint
curl http://localhost:54321/functions/v1/send-external-notification/health

# Test notification processing
curl -X POST http://localhost:54321/functions/v1/send-external-notification \
  -H "Content-Type: application/json" \
  -d '{"notificationId": "your-test-notification-id"}'
```

#### OneSignal Integration Testing

```javascript
// Create test notification and verify OneSignal delivery
const testOneSignalIntegration = async () => {
  // Create notification in database
  const { data: notification } = await supabase
    .from('notifications')
    .insert({
      recipient_id: 'test-user-id',
      title: 'Test Notification',
      message: 'Testing OneSignal integration',
      type: 'test',
      channels: ['push', 'email']
    })
    .select()
    .single();

  // Trigger Edge Function
  const response = await fetch('/functions/v1/send-external-notification', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notificationId: notification.id })
  });

  console.log('Delivery result:', await response.json());
};
```

### Performance Testing

```sql
-- Test bulk notification creation
SELECT * FROM create_bulk_notifications(
    'welcome',
    (SELECT array_agg(id) FROM profiles LIMIT 100),
    '{"test": "bulk_creation"}'::jsonb
);

-- Monitor processing performance
SELECT * FROM get_notification_analytics(
    CURRENT_DATE - 1,
    CURRENT_DATE
);
```

---

## ⚙️ Configuration Management

### User Preference Management

```sql
-- Set user preferences
INSERT INTO notification_preferences (
    user_id,
    platform,
    category,
    in_app_enabled,
    email_enabled,
    push_enabled,
    frequency,
    quiet_hours_start,
    quiet_hours_end,
    timezone
) VALUES (
    'user-uuid',
    'marketplace',
    'transactional',
    true,
    true,
    false,
    'immediate',
    '22:00:00',
    '08:00:00',
    'America/New_York'
);
```

### Template Management

```sql
-- Create notification template
INSERT INTO notification_templates (
    template_key,
    platform,
    category,
    title_template,
    message_template,
    email_subject_template,
    email_body_template,
    variables,
    required_variables,
    default_channels,
    action_url_template
) VALUES (
    'custom_order_update',
    'marketplace',
    'transactional',
    'Order {{order_number}} Update',
    'Your order {{order_number}} status has been updated to {{status}}',
    'Order Update - {{order_number}}',
    '<h2>Order Update</h2><p>Your order {{order_number}} from {{shop_name}} has been updated.</p>',
    '["order_number", "status", "shop_name"]',
    '["order_number", "status"]',
    '{"in_app", "email"}',
    '/orders/{{order_id}}'
);
```

### Routing Rules Configuration

```sql
-- Create routing rule
INSERT INTO notification_routing_rules (
    rule_name,
    platform,
    conditions,
    force_channels,
    priority,
    description
) VALUES (
    'urgent_order_notifications',
    'marketplace',
    '{"category": "transactional", "priority": [1,2]}'::jsonb,
    '{"in_app", "email", "push"}',
    10,
    'Force all channels for urgent order notifications'
);
```

---

## 📊 Monitoring & Observability

### Health Monitoring

```sql
-- System health dashboard
SELECT * FROM monitor_notification_system();

-- Detailed analytics
SELECT * FROM get_notification_analytics(
    CURRENT_DATE - 30,
    CURRENT_DATE
);

-- User engagement metrics
SELECT * FROM get_user_engagement_metrics(null, 30);
```

### Performance Monitoring

```sql
-- Index recommendations
SELECT * FROM get_index_recommendations();

-- Query performance analysis
SELECT * FROM analyze_notification_queries();

-- Maintenance statistics
SELECT * FROM get_maintenance_stats();
```

### Alerting Setup

```javascript
// Example monitoring webhook
const monitorNotificationSystem = async () => {
  const health = await supabase.rpc('monitor_notification_system');
  
  const criticalAlerts = health.filter(metric => 
    metric.status === 'CRITICAL'
  );

  if (criticalAlerts.length > 0) {
    // Send alert to operations team
    await sendSlackAlert({
      channel: '#ops-alerts',
      message: `🚨 Notification system critical alerts: ${
        criticalAlerts.map(alert => alert.metric_name).join(', ')
      }`,
      details: criticalAlerts
    });
  }
};

// Run every 5 minutes
setInterval(monitorNotificationSystem, 5 * 60 * 1000);
```

---

## 🔧 Maintenance Procedures

### Daily Maintenance

```sql
-- Automated daily maintenance
SELECT run_daily_maintenance();
```

### Weekly Maintenance

```sql
-- Comprehensive cleanup
SELECT * FROM cleanup_notifications_advanced(
    90,    -- Archive after 90 days
    365,   -- Delete after 365 days
    1000   -- Batch size
);

-- Performance optimization
REINDEX INDEX CONCURRENTLY idx_notifications_recipient;
VACUUM ANALYZE notifications;
```

### Emergency Procedures

#### Disable All Triggers (Emergency Stop)

```sql
-- Emergency: Disable all notification triggers
SELECT disable_notification_triggers();

-- Re-enable when ready
SELECT enable_notification_triggers();
```

#### Circuit Breaker Reset

```javascript
// Reset circuit breaker for OneSignal
const resetCircuitBreaker = async () => {
  await fetch('/functions/v1/send-external-notification/health', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'reset_circuit_breaker' })
  });
};
```

---

## ⚡ Performance Optimization

### Database Optimization

```sql
-- Recommended indexes for high performance
CREATE INDEX CONCURRENTLY idx_notifications_recipient_priority 
ON notifications(recipient_id, priority, created_at DESC) 
WHERE read_at IS NULL;

CREATE INDEX CONCURRENTLY idx_notifications_scheduled 
ON notifications(scheduled_for, priority) 
WHERE delivery_status ? 'pending';

-- Partitioning for large datasets (PostgreSQL 12+)
CREATE TABLE notifications_2024_01 PARTITION OF notifications
FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

### Edge Function Optimization

```javascript
// Connection pooling and caching
const connectionPool = new Map();

const getOptimizedConnection = (key) => {
  if (!connectionPool.has(key)) {
    connectionPool.set(key, createNewConnection(key));
  }
  return connectionPool.get(key);
};

// Request deduplication
const requestCache = new Map();
const deduplicate = (key, fn) => {
  if (requestCache.has(key)) {
    return requestCache.get(key);
  }
  
  const promise = fn();
  requestCache.set(key, promise);
  
  // Clear cache after 30 seconds
  setTimeout(() => requestCache.delete(key), 30000);
  
  return promise;
};
```

### Caching Strategy

```javascript
// Implement caching for frequently accessed data
const preferenceCache = new Map();

const getCachedPreferences = async (userId, platform, category) => {
  const cacheKey = `${userId}:${platform}:${category}`;
  
  if (preferenceCache.has(cacheKey)) {
    return preferenceCache.get(cacheKey);
  }
  
  const preferences = await fetchPreferencesFromDB(userId, platform, category);
  
  // Cache for 10 minutes
  preferenceCache.set(cacheKey, preferences);
  setTimeout(() => preferenceCache.delete(cacheKey), 10 * 60 * 1000);
  
  return preferences;
};
```

---

## 🔍 Troubleshooting Guide

### Common Issues

#### Issue: Notifications Not Being Created

**Symptoms**: Triggers firing but no notifications in table

**Diagnosis**:
```sql
-- Check trigger status
SELECT * FROM disable_notification_triggers(); -- Shows current status

-- Check template availability
SELECT * FROM notification_templates WHERE is_active = true;

-- Check user preferences
SELECT * FROM resolve_notification_preferences_advanced(
    'user-id', 'platform', 'category', 'type', 3
);
```

**Solutions**:
1. Verify templates are active
2. Check user preferences aren't blocking all channels
3. Ensure user exists in auth.users table

#### Issue: Edge Function Timeouts

**Symptoms**: 500 errors from Edge Function, timeout logs

**Diagnosis**:
```javascript
// Check circuit breaker status
const health = await fetch('/functions/v1/send-external-notification/health');
const status = await health.json();
console.log('Circuit breaker status:', status.checks.oneSignal);
```

**Solutions**:
1. Check OneSignal API status
2. Increase timeout values in configuration
3. Implement request batching for high volume

#### Issue: Poor Performance

**Symptoms**: Slow notification queries, high CPU usage

**Diagnosis**:
```sql
-- Check query performance
SELECT * FROM analyze_notification_queries();

-- Check index usage
SELECT * FROM get_index_recommendations();

-- Check table sizes
SELECT * FROM get_maintenance_stats();
```

**Solutions**:
1. Add recommended indexes
2. Archive old notifications
3. Consider partitioning large tables

### Debug Mode

```sql
-- Enable debug logging for notifications
UPDATE notification_templates 
SET variables = variables || '{"debug": true}'::jsonb
WHERE template_key = 'problematic_template';

-- Check recent events
SELECT * FROM notification_events 
WHERE occurred_at > NOW() - INTERVAL '1 hour'
ORDER BY occurred_at DESC;
```

---

## 📖 API Reference

### Edge Function Endpoints

#### POST /send-external-notification

Process external notification delivery.

**Request**:
```json
{
  "notificationId": "uuid-string"
}
```

**Response**:
```json
{
  "success": true,
  "channels": {
    "push": { "success": true, "response": {...} },
    "email": { "success": true, "response": {...} }
  },
  "correlationId": "notif-1234567890-abc123"
}
```

#### GET /send-external-notification/health

System health check.

**Response**:
```json
{
  "healthy": true,
  "timestamp": "2024-09-24T10:30:00Z",
  "checks": {
    "database": { "healthy": true, "responseTime": 45 },
    "oneSignal": { "healthy": true, "appName": "Sheconomy" },
    "environment": { "healthy": true, "missing": [] }
  },
  "version": "1.0.0"
}
```

### Database Functions

#### create_smart_notification()

Create notification with intelligent routing.

```sql
SELECT create_smart_notification(
    'order_placed',                    -- template_key
    'user-uuid',                       -- recipient_id
    '{"order_number": "123"}'::jsonb,  -- variables
    'order',                           -- context_type
    'order-uuid',                      -- context_id
    'shop',                            -- parent_context_type
    'shop-uuid',                       -- parent_context_id
    2,                                 -- priority override
    NOW() + INTERVAL '5 minutes'       -- scheduled_for
);
```

#### get_user_notification_preferences()

Get user notification preferences with fallbacks.

```sql
SELECT * FROM get_user_notification_preferences(
    'user-uuid',
    'marketplace',
    'transactional',
    'order_placed'
);
```


---

## 🎯 Best Practices

### Development

1. **Always use transactions** for multi-table operations
2. **Test trigger functions** thoroughly before deployment
3. **Use correlation IDs** for request tracing
4. **Implement circuit breakers** for external services
5. **Cache frequently accessed data** like user preferences

### Operations

1. **Monitor system health** continuously
2. **Set up proper alerting** for critical metrics
3. **Archive old notifications** regularly
4. **Keep templates up to date** with business requirements
5. **Review and optimize** routing rules periodically

### Security

1. **Use RLS policies** for data isolation
2. **Validate template variables** to prevent injection
3. **Rotate API keys** regularly
4. **Audit notification access** patterns
5. **Implement rate limiting** to prevent abuse

---

## 📞 Support

For technical support or questions about the notification system implementation:

1. **Check logs** using correlation IDs
2. **Run health checks** to identify issues
3. **Review monitoring metrics** for patterns
4. **Test individual components** to isolate problems
5. **Consult this documentation** for troubleshooting steps

---

## 📝 Changelog

### Version 1.0.0 (2024-09-24)
- Initial implementation
- Core notification system with polymorphic associations
- Intelligent routing and preference resolution
- OneSignal integration with circuit breaker pattern
- Comprehensive monitoring and analytics
- Full trigger system for business events
- Advanced stored procedures for maintenance

---

*This documentation is maintained alongside the codebase. Please update it when making system changes.*