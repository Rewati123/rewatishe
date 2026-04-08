# Vendor Delivery Management - Updates & Improvements

## 🔄 Recent Updates (February 7, 2026)

### Major Changes

#### 1. **Database Schema Optimization**

**Changed:** Removed `shipping_orders` table creation  
**Reason:** The existing `order_delivery` table from migration 020 already handles order-delivery relationships  
**Impact:** More efficient, avoids data duplication, maintains single source of truth

**Migration Updated:**

- Now extends `order_delivery` table instead of creating new `shipping_orders` table
- Added shipping-specific columns to existing table:
  - `shipping_provider_id` - Links to shipping provider
  - `shiprocket_order_id` - Shiprocket order reference
  - `shipment_id` - Shipment tracking
  - `awb_code` - Air Waybill number
  - `manifest_url`, `label_url`, `invoice_url` - Document URLs
  - `weight_actual`, `dimensions_actual` - Package details
  - `shipping_cost` - Calculated shipping cost
  - `pickup_scheduled_date` - Pickup scheduling
  - `status_history` - JSON log of status changes

#### 2. **Notification System Integration**

**Added:** Complete notification integration using the unified notification system (migration 069)

**New Notification Templates:**

1. **shiprocket_connected** - Notifies when Shiprocket is connected
   - Channels: In-app, Push
   - Priority: Medium
   - Action: Link to delivery page

2. **shiprocket_disconnected** - Alerts when Shiprocket is disconnected
   - Channels: In-app, Push, Email
   - Priority: High
   - Action: Link to delivery page

3. **custom_partner_added** - Confirms custom partner addition
   - Channels: In-app
   - Priority: Low
   - Action: Link to delivery page

4. **shipment_created** - Order shipment created
   - Channels: In-app, Push, Email
   - Variables: order_number, tracking_number
   - Action: Link to order details

5. **shipment_picked_up** - Package picked up by courier
   - Channels: In-app, Push
   - Variables: order_number, courier_name
   - Action: Link to tracking page

6. **shipment_in_transit** - Package in transit
   - Channels: In-app
   - Variables: order_number, estimated_delivery
   - Action: Link to tracking page

7. **shipment_out_for_delivery** - Out for delivery today
   - Channels: In-app, Push, SMS
   - Priority: High
   - Variables: order_number, tracking_number

8. **shipment_delivered** - Successfully delivered
   - Channels: In-app, Push, Email
   - Priority: High
   - Variables: order_number, order_id

**API Updates:**

- `POST /api/vendor/shipping/shiprocket/connect` - Now creates notification
- `DELETE /api/vendor/shipping/shiprocket/disconnect` - Now creates notification
- `POST /api/vendor/shipping/custom/create` - Now creates notification

## 📊 Schema Comparison

### Before (shipping_orders)

```sql
CREATE TABLE shipping_orders (
    id UUID PRIMARY KEY,
    order_id UUID,
    shop_id UUID,
    shipping_provider_id UUID,
    shiprocket_order_id VARCHAR(255),
    shipment_id VARCHAR(255),
    awb_code VARCHAR(255),
    courier_name VARCHAR(255),
    tracking_url TEXT,
    shipping_status VARCHAR(50),
    -- ... more fields
);
```

### After (Extended order_delivery)

```sql
-- Existing fields from order_delivery remain
-- Added columns:
ALTER TABLE order_delivery ADD COLUMN shipping_provider_id UUID;
ALTER TABLE order_delivery ADD COLUMN shiprocket_order_id VARCHAR(255);
ALTER TABLE order_delivery ADD COLUMN shipment_id VARCHAR(255);
ALTER TABLE order_delivery ADD COLUMN awb_code VARCHAR(255);
-- ... more shipping-specific fields
```

### Benefits

1. **Data Consistency** - Single source of truth for delivery information
2. **Performance** - One less join when querying order delivery status
3. **Simplicity** - Easier to maintain and understand
4. **Efficiency** - Reduced database overhead

## 🔔 Notification System Usage

### In Your Code

```javascript
// Example: Create notification when shipment is created
import { createClient } from "@/lib/supabase-server";

const supabase = await createClient();

// Create notification using template
await supabase.rpc("create_notification_from_template", {
  p_template_key: "shipment_created",
  p_recipient_id: customerId,
  p_variables: {
    order_number: "ORD-12345",
    order_id: orderUuid,
    tracking_number: "TRK123456",
  },
  p_context_type: "order",
  p_context_id: orderUuid,
});
```

### Notification Features

- **User Preferences** - Respects user's notification channel preferences
- **Channel Filtering** - Automatically filters disabled channels
- **Template Variables** - Dynamic content substitution
- **Priority Levels** - 1 (highest) to 5 (lowest)
- **Action URLs** - Deep links to relevant pages
- **Event Tracking** - Full audit trail of notification delivery

## 🚀 Migration Steps

### 1. Apply Updated Migration

```bash
# The migration is backward compatible
# Simply apply it to your database
supabase db push

# Or run SQL directly
psql -h your-db -U postgres -d your-db -f supabase/migrations/20260207000001_create_shipping_tables.sql
```

### 2. Verify Tables

```sql
-- Check order_delivery table has new columns
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'order_delivery'
  AND column_name LIKE '%ship%' OR column_name LIKE '%rocket%';

-- Check notification templates
SELECT template_key, title_template
FROM notification_templates
WHERE category = 'shipping';
```

### 3. Test Notifications

```javascript
// Test Shiprocket connection notification
// Connect your Shiprocket account via UI
// Check notifications table:
SELECT * FROM notifications
WHERE recipient_id = 'your-user-id'
ORDER BY created_at DESC;
```

## 📝 Code Changes Required

### Update References from shipping_orders to order_delivery

If you have any code referencing `shipping_orders`:

**Before:**

```javascript
const { data } = await supabase
  .from("shipping_orders")
  .select("*")
  .eq("order_id", orderId);
```

**After:**

```javascript
const { data } = await supabase
  .from("order_delivery")
  .select("*")
  .eq("order_id", orderId);
```

## 🐛 Breaking Changes

### None!

This update is **backward compatible**:

- Extends existing table instead of creating new one
- Notification system is additive (doesn't break existing functionality)
- API routes maintain same signatures
- UI components unchanged

## ✅ Testing Checklist

After applying updates:

- [ ] Migration applied successfully
- [ ] New columns added to order_delivery
- [ ] Notification templates inserted
- [ ] Shiprocket connection creates notification
- [ ] Shiprocket disconnection creates notification
- [ ] Custom partner addition creates notification
- [ ] Notifications appear in notifications table
- [ ] Notifications respect user preferences
- [ ] All existing functionality still works

## 📚 Additional Resources

### Database Schema Relationships

```
shops
  ↓
shipping_providers (shiprocket or custom)
  ↓
  ├─→ shiprocket_config (if type = shiprocket)
  └─→ custom_shipping_partners (if type = custom)
  ↓
shipping_rates (optional)
  ↓
orders
  ↓
order_delivery (EXTENDED - contains shipping info)
  ↓
notifications (via notification_templates)
```

### Notification Flow

```
User Action (Connect Shiprocket)
  ↓
API Route Handler
  ↓
Database Operation (Insert/Update)
  ↓
create_notification_from_template()
  ↓
Check User Preferences
  ↓
Filter Channels
  ↓
Create Notification Record
  ↓
Log Notification Event
  ↓
[External: Push to OneSignal, Send Email, etc.]
```

## 🎯 Future Enhancements

### Phase 1 (Immediate)

- [x] Use existing order_delivery table
- [x] Add notification templates
- [x] Integrate notifications in API routes

### Phase 2 (Next Week)

- [ ] Webhook handler for Shiprocket status updates
- [ ] Auto-create notifications on shipment status changes
- [ ] SMS notifications for critical updates

### Phase 3 (Following Week)

- [ ] Email templates for shipping notifications
- [ ] Push notification implementation
- [ ] Notification digest/grouping

## 💡 Best Practices

### When to Send Notifications

1. **Always:**
   - Provider connection/disconnection
   - Order status changes (shipped, delivered)
   - Critical failures

2. **Optional:**
   - In-transit updates (can be batched)
   - Minor status changes
   - Administrative actions

3. **Never:**
   - System operations
   - Debug/test actions
   - Redundant updates

### Notification Content

- **Be Clear:** Use simple, action-oriented language
- **Be Timely:** Send notifications when user needs to know
- **Be Relevant:** Include context (order number, tracking)
- **Be Actionable:** Provide clear next steps or links

---

**Updated:** February 7, 2026  
**Version:** 2.0  
**Status:** Production Ready ✅
