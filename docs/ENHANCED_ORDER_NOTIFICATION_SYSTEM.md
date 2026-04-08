# Enhanced Order Notification System

## Overview

This enhanced notification system provides comprehensive real-life notification scenarios for both customers and vendors in the ShEconomy marketplace platform. The system covers the complete order lifecycle with intelligent routing, multi-channel delivery, and contextual messaging.

## Key Features

### 🎯 **Comprehensive Coverage**

- **16+ Notification Templates** covering complete order lifecycle
- **Customer Notifications**: Order placement, confirmation, shipping, delivery, cancellations
- **Vendor Notifications**: New orders, payment confirmations, order management alerts
- **Multi-vendor Support**: Individual item tracking in complex orders

### 🏗️ **Enhanced Architecture**

- **Proper Context Types**: `order`, `order_item`, `order_payment`, `order_delivery`, `vendor_order`
- **Polymorphic Associations**: Flexible entity relationships
- **Intelligent Routing**: Smart channel selection based on urgency and user preferences
- **Template Variables**: Dynamic content with proper substitution

### 📱 **Multi-Channel Delivery**

- **In-App**: Real-time notifications within the platform
- **Email**: Rich HTML templates with comprehensive details
- **SMS**: Concise text messages for urgent updates
- **Push**: Mobile push notifications for immediate attention

## Notification Scenarios

### For Customers (Users)

#### Order Lifecycle

1. **Order Placed** (`order_placed_customer`)

   - Immediate confirmation with order details
   - Payment mode and total amount
   - Expected processing timeline

2. **Order Confirmed** (`order_confirmed_customer`)

   - Vendor confirmation received
   - Estimated delivery date
   - Shipping address confirmation

3. **Order Processing** (`order_processing_customer`)

   - Items being prepared
   - Progress updates

4. **Order Shipped** (`order_shipped_customer`)

   - Tracking number provided
   - Carrier information
   - Estimated delivery date

5. **Out for Delivery** (`order_out_for_delivery_customer`)

   - Same-day delivery notification
   - Delivery person contact
   - Time slot information

6. **Order Delivered** (`order_delivered_customer`)
   - Successful delivery confirmation
   - Review request
   - Support contact information

#### Payment & Issues

7. **Payment Failed** (`payment_failed_customer`)

   - Failure reason and retry options
   - Alternative payment methods
   - Order hold notification

8. **Refund Processed** (`refund_processed_customer`)

   - Refund amount and timeline
   - Method of refund
   - Transaction reference

9. **Order Cancelled** (`order_cancelled_customer`)

   - Cancellation reason
   - Refund information
   - Alternative product suggestions

10. **Delivery Failed** (`delivery_failed_customer`)
    - Failure reason
    - Next attempt schedule
    - Contact information for rescheduling

#### Multi-Vendor Orders

11. **Item Shipped** (`order_item_shipped_customer`)
    - Individual item tracking
    - Partial order fulfillment
    - Vendor-specific updates

### For Vendors (Shop Owners)

#### Order Management

12. **New Order** (`new_order_vendor`)

    - Order details and customer information
    - Confirmation deadline (24 hours)
    - Payment status

13. **COD Order** (`cod_order_vendor`)

    - Cash on delivery order details
    - Collection amount
    - Delivery instructions

14. **Payment Received** (`payment_received_vendor`)
    - Payment confirmation
    - Transaction details
    - Order processing clearance

#### Business Operations

15. **Order Confirmation Reminder** (`order_confirmation_reminder_vendor`)

    - Urgent reminder with countdown
    - Auto-cancellation warning
    - Quick action buttons

16. **Low Stock Alert** (`low_stock_alert_vendor`)
    - Inventory threshold warnings
    - Restock recommendations
    - Sales impact analysis

## Technical Implementation

### Database Schema

#### Enhanced Context Types

```sql
-- Core order entity
('order', 'marketplace', 'Order', 'Main order entity')

-- Individual items within orders
('order_item', 'marketplace', 'Order Item', 'Individual item within an order')

-- Payment transactions
('order_payment', 'marketplace', 'Order Payment', 'Payment related to an order')

-- Delivery tracking
('order_delivery', 'marketplace', 'Order Delivery', 'Delivery tracking for orders')

-- Vendor perspective
('vendor_order', 'marketplace', 'Vendor Order View', 'Order from vendor perspective')
```

#### Template Variables

Each template supports dynamic variables for personalization:

```json
{
  "order_number": "ORD-2025-001234",
  "customer_name": "Jane Smith",
  "total_amount": "2,499.00",
  "shop_name": "Fashion Boutique",
  "tracking_number": "TRK123456789",
  "estimated_delivery": "Tomorrow, 2 PM"
}
```

### Trigger Functions

#### Enhanced Order Creation

- **Customer**: Order confirmation with complete details
- **Vendors**: New order alerts with customer information
- **Payment Mode Awareness**: Different templates for COD vs online payments

#### Status Change Notifications

- **Real-time Updates**: Immediate notifications on status changes
- **Context Awareness**: Different messages based on order complexity
- **Multi-vendor Support**: Individual vendor notifications

#### Payment Processing

- **Success Notifications**: Both customer and vendor updates
- **Failure Handling**: Retry options and alternative methods
- **Refund Processing**: Transparent refund communications

### Usage Examples

#### Creating a Test Notification

```sql
-- Test order placement notification
SELECT test_order_notification(
    'order-uuid-here',
    'order_placed_customer'
);

-- Test vendor payment notification
SELECT test_order_notification(
    'order-uuid-here',
    'payment_received_vendor'
);
```

#### Getting Notification Statistics

```sql
-- View comprehensive notification stats
SELECT get_order_notification_stats();
```

#### Manual Notification Creation

```sql
-- Create custom notification with context
SELECT create_smart_notification(
    'order_shipped_customer',
    'user-uuid-here',
    '{"order_number": "ORD-001", "tracking_number": "TRK123"}'::jsonb,
    'order',
    'order-uuid-here'
);
```

## Configuration

### User Preferences

Users can control notification preferences per:

- **Platform**: Marketplace-specific settings
- **Category**: Transactional, promotional, system
- **Channel**: In-app, email, SMS, push notifications
- **Frequency**: Immediate, daily digest, weekly digest, disabled

### Routing Rules

Intelligent routing based on:

- **Priority Level**: Urgent (payment failures) vs normal (order updates)
- **User Preferences**: Respect user channel choices
- **Business Logic**: Force critical notifications regardless of preferences
- **Time Delays**: Batch non-urgent notifications

## Monitoring & Analytics

### Performance Metrics

- **Delivery Success Rates**: Track successful notification delivery
- **Engagement Rates**: Monitor read and click-through rates
- **Channel Performance**: Compare effectiveness across channels
- **Error Tracking**: Identify and resolve delivery issues

### Health Monitoring

```sql
-- Check system health
SELECT get_notification_system_health();

-- View recent notification activity
SELECT * FROM notifications
WHERE created_at >= NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;
```

## Migration Instructions

### Applying the Enhanced System

1. **Run Migration 073**:

   ```sql
   -- Apply the enhanced notification system
   \i 073_enhanced_order_notification_system.sql
   ```

2. **Verify Installation**:

   ```sql
   -- Check templates were created
   SELECT template_key, is_active
   FROM notification_templates
   WHERE template_key LIKE 'order_%';

   -- Verify triggers are active
   SELECT trigger_name, event_type
   FROM information_schema.triggers
   WHERE trigger_name LIKE '%notification%';
   ```

3. **Test Notifications**:
   ```sql
   -- Test with existing order
   SELECT test_order_notification(
       (SELECT id FROM orders LIMIT 1),
       'order_placed_customer'
   );
   ```

### Backward Compatibility

The enhanced system is fully backward compatible with existing:

- **Notification Tables**: Uses same core notification structure
- **User Preferences**: Respects existing user settings
- **API Integrations**: Compatible with current notification delivery systems

## Best Practices

### Template Management

- **Clear Naming**: Use descriptive template keys
- **Variable Validation**: Ensure all required variables are provided
- **Content Review**: Regular review of message content for clarity
- **A/B Testing**: Test different message variations for effectiveness

### Performance Optimization

- **Batch Processing**: Group similar notifications
- **Queue Management**: Use scheduling for non-urgent notifications
- **Index Optimization**: Maintain database performance
- **Cache Strategy**: Cache frequently used templates

### User Experience

- **Personalization**: Use customer and vendor names consistently
- **Action Items**: Include clear next steps and action buttons
- **Timing**: Send notifications at appropriate times
- **Frequency Control**: Respect user preferences and avoid spam

## Support & Troubleshooting

### Common Issues

1. **Missing Variables**: Ensure all required template variables are provided
2. **Delivery Failures**: Check channel configurations and user preferences
3. **Performance Issues**: Monitor notification queue and processing times
4. **Template Errors**: Validate template syntax and variable substitution

### Debugging Tools

```sql
-- Check notification delivery status
SELECT id, type, delivery_status, created_at
FROM notifications
WHERE delivery_status ? 'failed'
ORDER BY created_at DESC;

-- Monitor notification events
SELECT * FROM notification_events
WHERE status = 'failed'
ORDER BY occurred_at DESC;
```

### Getting Help

- **Documentation**: Review this README and inline code comments
- **Testing**: Use provided test functions to validate functionality
- **Monitoring**: Regular review of notification statistics and health metrics
- **Updates**: Stay current with system enhancements and best practices

---

**Version**: 2.0  
**Last Updated**: September 30, 2025  
**Compatibility**: PostgreSQL 12+, Supabase  
**Dependencies**: Migration 069 (Unified Notification System), Migration 020 (Orders Schema)
