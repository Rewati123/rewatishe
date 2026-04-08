-- =====================================================================================
--  ORDER NOTIFICATION SYSTEM
-- =====================================================================================
-- Comprehensive real-life notification scenarios for both customers and vendors
-- Includes improved context types, templates, and  triggers
-- Author: Bhavesh Sharma
-- Date: 2025-09-30
-- Version: 2.0
-- =====================================================================================

-- =====================================================================================
-- 1.  NOTIFICATION CONTEXTS FOR ORDERS
-- =====================================================================================

-- Insert comprehensive context types for order system
INSERT INTO notification_contexts (context_type, platform, display_name, description, schema_definition) VALUES
('order', 'marketplace', 'Order', 'Main order entity', '{"properties": {"order_id": {"type": "string"}, "order_number": {"type": "string"}, "status": {"type": "string"}}}'),
('order_item', 'marketplace', 'Order Item', 'Individual item within an order', '{"properties": {"order_item_id": {"type": "string"}, "listing_id": {"type": "string"}, "vendor_id": {"type": "string"}}}'),
('order_payment', 'marketplace', 'Order Payment', 'Payment related to an order', '{"properties": {"payment_id": {"type": "string"}, "transaction_id": {"type": "string"}, "amount": {"type": "number"}}}'),
('order_delivery', 'marketplace', 'Order Delivery', 'Delivery tracking for orders', '{"properties": {"delivery_id": {"type": "string"}, "tracking_number": {"type": "string"}, "carrier": {"type": "string"}}}'),
('vendor_order', 'marketplace', 'Vendor Order View', 'Order from vendor perspective', '{"properties": {"vendor_id": {"type": "string"}, "shop_name": {"type": "string"}, "order_count": {"type": "number"}}}'),
('shop', 'marketplace', 'Shop', 'Marketplace shop entity', '{"properties": {"shop_id": {"type": "string"}, "shop_name": {"type": "string"}, "vendor_id": {"type": "string"}}}')
ON CONFLICT (context_type) DO UPDATE SET
    display_name = EXCLUDED.display_name,
    description = EXCLUDED.description,
    schema_definition = EXCLUDED.schema_definition,
    updated_at = NOW();

-- =====================================================================================
-- 2. COMPREHENSIVE ORDER NOTIFICATION TEMPLATES
-- =====================================================================================

-- Clear existing order-related templates to avoid conflicts
DELETE FROM notification_templates WHERE template_key LIKE 'order_%' OR template_key LIKE 'vendor_%' OR template_key LIKE 'payment_%';

-- ===================================
-- CUSTOMER ORDER TEMPLATES
-- ===================================

-- Order Placement Templates
INSERT INTO notification_templates (
    template_key, platform, category, title_template, message_template,
    email_subject_template, email_body_template, sms_template,
    push_title_template, push_body_template, variables, required_variables,
    default_priority, default_channels, action_url_template, action_button_text
) VALUES 

-- 1. Order Placed Successfully
('order_placed_customer', 'marketplace', 'transactional',
'Order {{order_number}} Placed Successfully! 🎉',
'Your order #{{order_number}} for ₹{{total_amount}} has been placed successfully. We''ll notify you once the vendor confirms your order.',
'Order Confirmation - {{order_number}}',
'<h2>Order Placed Successfully!</h2><p>Dear {{customer_name}},</p><p>Your order #{{order_number}} for ₹{{total_amount}} has been placed successfully.</p><p><strong>Order Details:</strong></p><ul><li>Order Number: {{order_number}}</li><li>Total Amount: ₹{{total_amount}}</li><li>Items: {{item_count}}</li><li>Payment Mode: {{payment_mode}}</li></ul><p>We''ll notify you once the vendor confirms your order.</p>',
'Order #{{order_number}} placed successfully for ₹{{total_amount}}. Track your order: {{action_url}}',
'Order Placed! 🎉',
'Your order #{{order_number}} for ₹{{total_amount}} has been placed successfully.',
'["order_number", "total_amount", "customer_name", "item_count", "payment_mode", "order_id"]',
'["order_number", "total_amount", "order_id"]',
2, '{"in_app", "email", "push"}',
'/orders/{{order_id}}', 'View Order'),

-- 2. Order Confirmed by Vendor
('order_confirmed_customer', 'marketplace', 'transactional',
'Order {{order_number}} Confirmed ✅',
'Great news! Your order #{{order_number}} has been confirmed by {{shop_name}}. Expected delivery: {{estimated_delivery}}.',
'Order Confirmed - {{order_number}}',
'<h2>Order Confirmed!</h2><p>Dear {{customer_name}},</p><p>Great news! Your order #{{order_number}} has been confirmed by {{shop_name}}.</p><p><strong>Delivery Information:</strong></p><ul><li>Expected Delivery: {{estimated_delivery}}</li><li>Shipping Address: {{shipping_address}}</li></ul><p>You can track your order status anytime.</p>',
'Order #{{order_number}} confirmed by {{shop_name}}. Expected delivery: {{estimated_delivery}}',
'Order Confirmed ✅',
'Your order #{{order_number}} has been confirmed by {{shop_name}}.',
'["order_number", "shop_name", "estimated_delivery", "customer_name", "shipping_address", "order_id"]',
'["order_number", "shop_name", "order_id"]',
2, '{"in_app", "email", "push"}',
'/orders/{{order_id}}', 'Track Order'),

-- 3. Order Processing
('order_processing_customer', 'marketplace', 'transactional',
'Order {{order_number}} is Being Prepared 📦',
'Your order #{{order_number}} is now being prepared by {{shop_name}}. We''ll notify you once it''s ready for shipment.',
'Order Processing - {{order_number}}',
'<h2>Order Being Prepared</h2><p>Dear {{customer_name}},</p><p>Your order #{{order_number}} is now being prepared by {{shop_name}}.</p><p>We''ll notify you once it''s ready for shipment.</p>',
'Order #{{order_number}} is being prepared by {{shop_name}}.',
'Order Processing 📦',
'Your order #{{order_number}} is being prepared by {{shop_name}}.',
'["order_number", "shop_name", "customer_name", "order_id"]',
'["order_number", "shop_name", "order_id"]',
3, '{"in_app", "push"}',
'/orders/{{order_id}}', 'View Status'),

-- 4. Order Shipped
('order_shipped_customer', 'marketplace', 'transactional',
'Order {{order_number}} Shipped! 🚚',
'Your order #{{order_number}} has been shipped! Track it with: {{tracking_number}}. Expected delivery: {{estimated_delivery}}.',
'Order Shipped - {{order_number}}',
'<h2>Order Shipped!</h2><p>Dear {{customer_name}},</p><p>Your order #{{order_number}} has been shipped!</p><p><strong>Shipping Details:</strong></p><ul><li>Tracking Number: {{tracking_number}}</li><li>Carrier: {{carrier_name}}</li><li>Expected Delivery: {{estimated_delivery}}</li></ul><p>You can track your package using the tracking number.</p>',
'Order #{{order_number}} shipped! Track: {{tracking_number}}. Expected delivery: {{estimated_delivery}}',
'Order Shipped! 🚚',
'Your order #{{order_number}} has been shipped! Tracking: {{tracking_number}}',
'["order_number", "tracking_number", "estimated_delivery", "customer_name", "carrier_name", "order_id"]',
'["order_number", "tracking_number", "order_id"]',
2, '{"in_app", "email", "sms", "push"}',
'/orders/{{order_id}}/tracking', 'Track Package'),

-- 5. Out for Delivery
('order_out_for_delivery_customer', 'marketplace', 'transactional',
'Order {{order_number}} Out for Delivery! 🚛',
'Your order #{{order_number}} is out for delivery and will arrive today. Be ready to receive it!',
'Order Out for Delivery - {{order_number}}',
'<h2>Out for Delivery!</h2><p>Dear {{customer_name}},</p><p>Your order #{{order_number}} is out for delivery and will arrive today.</p><p><strong>Delivery Details:</strong></p><ul><li>Delivery Person: {{delivery_person_name}}</li><li>Contact: {{delivery_person_phone}}</li><li>Expected Time: {{delivery_time_slot}}</li></ul><p>Please be available to receive your order.</p>',
'Order #{{order_number}} out for delivery! Expected time: {{delivery_time_slot}}',
'Out for Delivery! 🚛',
'Your order #{{order_number}} is out for delivery today!',
'["order_number", "customer_name", "delivery_person_name", "delivery_person_phone", "delivery_time_slot", "order_id"]',
'["order_number", "order_id"]',
1, '{"in_app", "email", "sms", "push"}',
'/orders/{{order_id}}/tracking', 'Track Live'),

-- 6. Order Delivered
('order_delivered_customer', 'marketplace', 'transactional',
'Order {{order_number}} Delivered Successfully! ✅',
'Your order #{{order_number}} has been delivered successfully. Hope you love your purchase!',
'Order Delivered - {{order_number}}',
'<h2>Order Delivered!</h2><p>Dear {{customer_name}},</p><p>Your order #{{order_number}} has been delivered successfully.</p><p>We hope you love your purchase! Please take a moment to rate your experience.</p><p><strong>What''s Next:</strong></p><ul><li>Rate your purchase</li><li>Contact seller if needed</li><li>Check return policy</li></ul>',
'Order #{{order_number}} delivered! Please rate your experience.',
'Order Delivered! ✅',
'Your order #{{order_number}} has been delivered successfully!',
'["order_number", "customer_name", "order_id"]',
'["order_number", "order_id"]',
2, '{"in_app", "email", "push"}',
'/orders/{{order_id}}/review', 'Rate Order'),

-- 7. Order Cancelled
('order_cancelled_customer', 'marketplace', 'transactional',
'Order {{order_number}} Cancelled ❌',
'Your order #{{order_number}} has been cancelled. {{cancellation_reason}}. Refund will be processed within 3-5 business days.',
'Order Cancelled - {{order_number}}',
'<h2>Order Cancelled</h2><p>Dear {{customer_name}},</p><p>Your order #{{order_number}} has been cancelled.</p><p><strong>Reason:</strong> {{cancellation_reason}}</p><p><strong>Refund Information:</strong></p><ul><li>Amount: ₹{{refund_amount}}</li><li>Processing Time: 3-5 business days</li><li>Method: {{refund_method}}</li></ul>',
'Order #{{order_number}} cancelled. Refund of ₹{{refund_amount}} will be processed.',
'Order Cancelled ❌',
'Your order #{{order_number}} has been cancelled. Refund processing.',
'["order_number", "customer_name", "cancellation_reason", "refund_amount", "refund_method", "order_id"]',
'["order_number", "cancellation_reason", "order_id"]',
1, '{"in_app", "email", "sms", "push"}',
'/orders/{{order_id}}', 'View Details'),

-- ===================================
-- VENDOR ORDER TEMPLATES
-- ===================================

-- 8. New Order for Vendor
('new_order_vendor', 'marketplace', 'transactional',
'New Order Received! 🛒',
'You have received a new order #{{order_number}} worth ₹{{order_value}} from {{customer_name}}. Please confirm within 24 hours.',
'New Order - {{order_number}}',
'<h2>New Order Received!</h2><p>Dear {{shop_owner_name}},</p><p>You have received a new order from {{customer_name}}.</p><p><strong>Order Details:</strong></p><ul><li>Order Number: {{order_number}}</li><li>Order Value: ₹{{order_value}}</li><li>Items: {{item_count}}</li><li>Payment: {{payment_status}}</li></ul><p>Please confirm this order within 24 hours.</p>',
'New order #{{order_number}} worth ₹{{order_value}} received. Confirm within 24 hours.',
'New Order! 🛒',
'New order #{{order_number}} worth ₹{{order_value}} from {{customer_name}}.',
'["order_number", "order_value", "customer_name", "shop_owner_name", "item_count", "payment_status", "shop_id", "order_id"]',
'["order_number", "order_value", "customer_name", "shop_id", "order_id"]',
1, '{"in_app", "email", "sms", "push"}',
'/vendor/orders/{{order_id}}', 'Confirm Order'),

-- 9. Order Confirmation Reminder for Vendor
('order_confirmation_reminder_vendor', 'marketplace', 'promotional',
'Action Required: Confirm Order {{order_number}} ⏰',
'Order #{{order_number}} is still pending confirmation. Please confirm within {{hours_remaining}} hours to avoid auto-cancellation.',
'Action Required - Confirm Order {{order_number}}',
'<h2>Order Confirmation Required</h2><p>Dear {{shop_owner_name}},</p><p>Order #{{order_number}} is still pending confirmation.</p><p><strong>Important:</strong></p><ul><li>Time Remaining: {{hours_remaining}} hours</li><li>Order Value: ₹{{order_value}}</li><li>Customer: {{customer_name}}</li></ul><p>Please confirm this order to avoid auto-cancellation.</p>',
'Urgent: Confirm order #{{order_number}} within {{hours_remaining}} hours.',
'Confirm Order ⏰',
'Order #{{order_number}} needs confirmation within {{hours_remaining}} hours.',
'["order_number", "shop_owner_name", "hours_remaining", "order_value", "customer_name", "shop_id", "order_id"]',
'["order_number", "hours_remaining", "shop_id", "order_id"]',
1, '{"in_app", "email", "sms", "push"}',
'/vendor/orders/{{order_id}}', 'Confirm Now'),

-- 10. Payment Received for Vendor
('payment_received_vendor', 'marketplace', 'transactional',
'Payment Received for Order {{order_number}} 💰',
'Payment of ₹{{payment_amount}} received for order #{{order_number}}. You can now process the order.',
'Payment Received - {{order_number}}',
'<h2>Payment Received!</h2><p>Dear {{shop_owner_name}},</p><p>Payment of ₹{{payment_amount}} has been received for order #{{order_number}}.</p><p><strong>Payment Details:</strong></p><ul><li>Amount: ₹{{payment_amount}}</li><li>Method: {{payment_method}}</li><li>Transaction ID: {{transaction_id}}</li></ul><p>You can now process this order.</p>',
'Payment of ₹{{payment_amount}} received for order #{{order_number}}.',
'Payment Received 💰',
'₹{{payment_amount}} received for order #{{order_number}}.',
'["order_number", "payment_amount", "shop_owner_name", "payment_method", "transaction_id", "shop_id", "order_id"]',
'["order_number", "payment_amount", "shop_id", "order_id"]',
2, '{"in_app", "email", "push"}',
'/vendor/orders/{{order_id}}', 'Process Order'),

-- ===================================
-- PAYMENT TEMPLATES
-- ===================================

-- 11. Payment Failed
('payment_failed_customer', 'marketplace', 'transactional',
'Payment Failed for Order {{order_number}} ❌',
'Payment for order #{{order_number}} failed. Please retry payment to confirm your order.',
'Payment Failed - {{order_number}}',
'<h2>Payment Failed</h2><p>Dear {{customer_name}},</p><p>Payment for your order #{{order_number}} could not be processed.</p><p><strong>Failure Details:</strong></p><ul><li>Reason: {{failure_reason}}</li><li>Amount: ₹{{payment_amount}}</li><li>Method: {{payment_method}}</li></ul><p>Please retry payment to confirm your order.</p>',
'Payment failed for order #{{order_number}}. Retry payment: {{action_url}}',
'Payment Failed ❌',
'Payment for order #{{order_number}} failed. Please retry.',
'["order_number", "customer_name", "failure_reason", "payment_amount", "payment_method", "order_id"]',
'["order_number", "failure_reason", "order_id"]',
1, '{"in_app", "email", "sms", "push"}',
'/orders/{{order_id}}/payment', 'Retry Payment'),

-- 12. Refund Processed
('refund_processed_customer', 'marketplace', 'transactional',
'Refund Processed for Order {{order_number}} ✅',
'Refund of ₹{{refund_amount}} for order #{{order_number}} has been processed successfully.',
'Refund Processed - {{order_number}}',
'<h2>Refund Processed</h2><p>Dear {{customer_name}},</p><p>Your refund for order #{{order_number}} has been processed successfully.</p><p><strong>Refund Details:</strong></p><ul><li>Amount: ₹{{refund_amount}}</li><li>Method: {{refund_method}}</li><li>Processing Time: {{processing_time}}</li></ul><p>The amount will be credited to your account.</p>',
'Refund of ₹{{refund_amount}} for order #{{order_number}} processed successfully.',
'Refund Processed ✅',
'Refund of ₹{{refund_amount}} for order #{{order_number}} processed.',
'["order_number", "customer_name", "refund_amount", "refund_method", "processing_time", "order_id"]',
'["order_number", "refund_amount", "order_id"]',
2, '{"in_app", "email", "sms", "push"}',
'/orders/{{order_id}}', 'View Details'),

-- ===================================
-- ORDER ITEM SPECIFIC TEMPLATES (Multi-vendor orders)
-- ===================================

-- 13. Order Item Status Updates
('order_item_shipped_customer', 'marketplace', 'transactional',
'{{product_title}} from Order {{order_number}} Shipped! 📦',
'{{product_title}} from your order #{{order_number}} has been shipped by {{shop_name}}. Tracking: {{tracking_number}}',
'Item Shipped - {{order_number}}',
'<h2>Item Shipped!</h2><p>Dear {{customer_name}},</p><p>{{product_title}} from your order #{{order_number}} has been shipped by {{shop_name}}.</p><p><strong>Shipping Details:</strong></p><ul><li>Tracking Number: {{tracking_number}}</li><li>Quantity: {{quantity}}</li><li>Expected Delivery: {{estimated_delivery}}</li></ul>',
'{{product_title}} shipped! Track: {{tracking_number}}',
'Item Shipped 📦',
'{{product_title}} from order #{{order_number}} shipped!',
'["product_title", "order_number", "shop_name", "tracking_number", "customer_name", "quantity", "estimated_delivery", "order_id", "order_item_id"]',
'["product_title", "order_number", "shop_name", "order_id", "order_item_id"]',
2, '{"in_app", "push"}',
'/orders/{{order_id}}/items/{{order_item_id}}', 'Track Item'),

-- ===================================
-- SPECIAL SCENARIOS
-- ===================================

-- 14. COD Order Placed (for vendor)
('cod_order_vendor', 'marketplace', 'transactional',
'COD Order Received - {{order_number}} 📦💰',
'You received a COD order #{{order_number}} worth ₹{{order_value}}. Amount will be collected on delivery.',
'COD Order Received - {{order_number}}',
'<h2>COD Order Received!</h2><p>Dear {{shop_owner_name}},</p><p>You have received a Cash on Delivery order.</p><p><strong>Order Details:</strong></p><ul><li>Order Number: {{order_number}}</li><li>Order Value: ₹{{order_value}}</li><li>COD Amount: ₹{{cod_amount}}</li><li>Customer: {{customer_name}}</li></ul><p>Amount will be collected on delivery.</p>',
'COD order #{{order_number}} worth ₹{{order_value}} received.',
'COD Order 📦💰',
'COD order #{{order_number}} worth ₹{{order_value}} received.',
'["order_number", "order_value", "cod_amount", "customer_name", "shop_owner_name", "shop_id", "order_id"]',
'["order_number", "order_value", "cod_amount", "shop_id", "order_id"]',
2, '{"in_app", "email", "push"}',
'/vendor/orders/{{order_id}}', 'View Order'),

-- 15. Delivery Attempt Failed
('delivery_failed_customer', 'marketplace', 'transactional',
'Delivery Failed for Order {{order_number}} ⚠️',
'Delivery attempt for order #{{order_number}} failed. Reason: {{failure_reason}}. Next attempt: {{next_attempt_date}}',
'Delivery Failed - {{order_number}}',
'<h2>Delivery Attempt Failed</h2><p>Dear {{customer_name}},</p><p>We attempted to deliver your order #{{order_number}} but were unsuccessful.</p><p><strong>Details:</strong></p><ul><li>Failure Reason: {{failure_reason}}</li><li>Next Attempt: {{next_attempt_date}}</li><li>Contact: {{delivery_person_phone}}</li></ul><p>Please ensure someone is available to receive the package.</p>',
'Delivery failed for #{{order_number}}. Next attempt: {{next_attempt_date}}',
'Delivery Failed ⚠️',
'Delivery attempt for order #{{order_number}} failed.',
'["order_number", "customer_name", "failure_reason", "next_attempt_date", "delivery_person_phone", "order_id"]',
'["order_number", "failure_reason", "order_id"]',
1, '{"in_app", "email", "sms", "push"}',
'/orders/{{order_id}}/delivery', 'Reschedule'),

-- 16. Low Stock Alert for Vendor
('low_stock_alert_vendor', 'marketplace', 'system',
'Low Stock Alert: {{product_title}} 📉',
'{{product_title}} is running low on stock ({{current_stock}} remaining). Consider restocking soon.',
'Low Stock Alert - {{product_title}}',
'<h2>Low Stock Alert</h2><p>Dear {{shop_owner_name}},</p><p>{{product_title}} is running low on stock.</p><p><strong>Stock Details:</strong></p><ul><li>Current Stock: {{current_stock}}</li><li>Threshold: {{low_stock_threshold}}</li><li>Recent Orders: {{recent_orders}}</li></ul><p>Consider restocking to avoid stockouts.</p>',
'Low stock: {{product_title}} ({{current_stock}} left)',
'Low Stock 📉',
'{{product_title}} running low ({{current_stock}} left)',
'["product_title", "shop_owner_name", "current_stock", "low_stock_threshold", "recent_orders", "listing_id", "shop_id"]',
'["product_title", "current_stock", "listing_id", "shop_id"]',
3, '{"in_app", "email"}',
'/vendor/listings/{{listing_id}}/inventory', 'Restock Now');

-- =====================================================================================
-- 3.  TRIGGER FUNCTIONS WITH PROPER CONTEXT VALIDATION
-- =====================================================================================

-- Function to validate and get context type ID
CREATE OR REPLACE FUNCTION get_valid_context_type(
    p_context_type VARCHAR(50),
    p_platform VARCHAR(20) DEFAULT 'marketplace'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Validate that the context type exists in notification_contexts table
    RETURN EXISTS (
        SELECT 1 FROM notification_contexts 
        WHERE context_type = p_context_type 
            AND platform = p_platform 
            AND is_active = true
    );
END;
$$;

--  notification creation function that validates context types
CREATE OR REPLACE FUNCTION create_validated_notification(
    p_template_key VARCHAR(100),
    p_recipient_id UUID,
    p_variables JSONB DEFAULT '{}',
    p_context_type VARCHAR(50) DEFAULT NULL,
    p_context_id UUID DEFAULT NULL,
    p_parent_context_type VARCHAR(50) DEFAULT NULL,
    p_parent_context_id UUID DEFAULT NULL,
    p_override_priority INTEGER DEFAULT NULL,
    p_scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    p_source_system VARCHAR(50) DEFAULT 'trigger'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_notification_id UUID;
BEGIN
    -- Validate context types against notification_contexts table
    IF p_context_type IS NOT NULL THEN
        IF NOT get_valid_context_type(p_context_type, 'marketplace') THEN
            RAISE WARNING 'Invalid context type: %. Using without validation.', p_context_type;
        END IF;
    END IF;
    
    IF p_parent_context_type IS NOT NULL THEN
        IF NOT get_valid_context_type(p_parent_context_type, 'marketplace') THEN
            RAISE WARNING 'Invalid parent context type: %. Using without validation.', p_parent_context_type;
        END IF;
    END IF;
    
    -- Call the existing create_smart_notification function with validated contexts
    SELECT create_smart_notification(
        p_template_key,
        p_recipient_id,
        p_variables,
        p_context_type,
        p_context_id,
        p_parent_context_type,
        p_parent_context_id,
        p_override_priority,
        p_scheduled_for,
        p_source_system
    ) INTO v_notification_id;
    
    RETURN v_notification_id;
END;
$$;

-- =====================================================================================
-- 4. CONTEXT TYPE CONSTANTS AND HELPERS
-- =====================================================================================

-- Define context type constants to avoid hardcoding
CREATE OR REPLACE FUNCTION get_order_context() RETURNS VARCHAR(50) AS $$ SELECT 'order'::VARCHAR(50); $$ LANGUAGE SQL IMMUTABLE;
CREATE OR REPLACE FUNCTION get_order_item_context() RETURNS VARCHAR(50) AS $$ SELECT 'order_item'::VARCHAR(50); $$ LANGUAGE SQL IMMUTABLE;
CREATE OR REPLACE FUNCTION get_order_payment_context() RETURNS VARCHAR(50) AS $$ SELECT 'order_payment'::VARCHAR(50); $$ LANGUAGE SQL IMMUTABLE;
CREATE OR REPLACE FUNCTION get_order_delivery_context() RETURNS VARCHAR(50) AS $$ SELECT 'order_delivery'::VARCHAR(50); $$ LANGUAGE SQL IMMUTABLE;
CREATE OR REPLACE FUNCTION get_vendor_order_context() RETURNS VARCHAR(50) AS $$ SELECT 'vendor_order'::VARCHAR(50); $$ LANGUAGE SQL IMMUTABLE;
CREATE OR REPLACE FUNCTION get_shop_context() RETURNS VARCHAR(50) AS $$ SELECT 'shop'::VARCHAR(50); $$ LANGUAGE SQL IMMUTABLE;

-- =====================================================================================
-- 5.  TRIGGER FUNCTIONS WITH CONTEXT VALIDATION
-- =====================================================================================

-- Drop existing triggers to recreate with improvements
DROP TRIGGER IF EXISTS trigger_order_created_notification ON orders;
DROP TRIGGER IF EXISTS trigger_order_status_notification ON orders;
DROP TRIGGER IF EXISTS trigger_order_item_status_notification ON order_items;
DROP TRIGGER IF EXISTS trigger_payment_notification ON order_payments;

-- ===================================
--  ORDER CREATION TRIGGER
-- ===================================

CREATE OR REPLACE FUNCTION notify_order_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order_record RECORD;
    v_vendor_records RECORD;
    v_customer_variables JSONB;
    v_vendor_variables JSONB;
    v_item_count INTEGER;
    v_total_amount NUMERIC;
    v_shop_names TEXT;
    v_payment_mode TEXT;
BEGIN
    -- Only trigger on INSERT (new orders)
    IF TG_OP != 'INSERT' THEN
        RETURN NEW;
    END IF;

    -- Get payment mode from order_payments table
    SELECT payment_mode::TEXT INTO v_payment_mode
    FROM order_payments
    WHERE order_id = NEW.id
    ORDER BY created_at DESC
    LIMIT 1;

    -- Get complete order information with customer details
    SELECT 
        o.*,
        COUNT(oi.id) as item_count,
        COALESCE(SUM(oi.total_price), 0) as calculated_total,
        p.full_name as customer_name,
        p.phone as customer_phone,
        STRING_AGG(DISTINCT s.shop_name, ', ') as shop_names,
        sa.address_line_1 || ', ' || sa.city as shipping_address
    INTO v_order_record
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN profiles p ON o.user_id = p.id
    LEFT JOIN shops s ON oi.vendor_id = s.id
    LEFT JOIN addresses sa ON o.shipping_address_id = sa.id
    WHERE o.id = NEW.id
    GROUP BY o.id, p.full_name, p.phone, sa.address_line_1, sa.city;

    -- Build customer notification variables
    v_customer_variables := jsonb_build_object(
        'order_number', NEW.order_number,
        'order_id', NEW.id,
        'total_amount', v_order_record.calculated_total,
        'item_count', v_order_record.item_count,
        'customer_name', COALESCE(v_order_record.customer_name, 'Valued Customer'),
        'customer_phone', COALESCE(v_order_record.customer_phone, ''),
        'order_date', NEW.created_at::date,
        'payment_mode', COALESCE(v_payment_mode, 'cod'),
        'order_status', NEW.order_status,
        'shop_names', COALESCE(v_order_record.shop_names, 'Shop'),
        'shipping_address', COALESCE(v_order_record.shipping_address, 'Address not available')
    );

    -- Notify customer about order creation
    PERFORM create_validated_notification(
        'order_placed_customer',
        NEW.user_id,
        v_customer_variables,
        get_order_context(),
        NEW.id,
        NULL,
        NULL,
        2, -- High priority for order confirmations
        NULL, -- immediate delivery
        'order_trigger'
    );

    -- Notify each vendor about their new order items
    FOR v_vendor_records IN 
        SELECT 
            s.id as shop_id,
            s.user_id as vendor_user_id,
            s.shop_name,
            COUNT(oi.id) as vendor_item_count,
            SUM(oi.total_price) as vendor_order_value,
            p.full_name as shop_owner_name
        FROM order_items oi
        JOIN shops s ON oi.vendor_id = s.id
        LEFT JOIN profiles p ON s.user_id = p.id
        WHERE oi.order_id = NEW.id
        GROUP BY s.id, s.user_id, s.shop_name, p.full_name
    LOOP
        -- Build vendor notification variables
        v_vendor_variables := jsonb_build_object(
            'order_number', NEW.order_number,
            'order_id', NEW.id,
            'order_value', v_vendor_records.vendor_order_value,
            'customer_name', COALESCE(v_order_record.customer_name, 'Customer'),
            'shop_owner_name', COALESCE(v_vendor_records.shop_owner_name, 'Shop Owner'),
            'shop_id', v_vendor_records.shop_id,
            'shop_name', v_vendor_records.shop_name,
            'item_count', v_vendor_records.vendor_item_count,
            'payment_status', CASE 
                WHEN COALESCE(v_payment_mode, 'cod') = 'cod' THEN 'Cash on Delivery'
                ELSE 'Paid Online'
            END,
            'customer_phone', COALESCE(v_order_record.customer_phone, '')
        );

        -- Choose appropriate template based on payment mode
        PERFORM create_validated_notification(
            CASE 
                WHEN COALESCE(v_payment_mode, 'cod') = 'cod' THEN 'cod_order_vendor'
                ELSE 'new_order_vendor'
            END,
            v_vendor_records.vendor_user_id,
            v_vendor_variables,
            get_vendor_order_context(),
            NEW.id,
            get_shop_context(),
            v_vendor_records.shop_id,
            1, -- Urgent priority for vendors
            NULL, -- immediate delivery
            'order_trigger'
        );
    END LOOP;

    RETURN NEW;
END;
$$;

-- ===================================
--  ORDER STATUS CHANGE TRIGGER
-- ===================================

CREATE OR REPLACE FUNCTION notify_order_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order_info RECORD;
    v_template_key VARCHAR(100);
    v_variables JSONB;
    v_item_summary TEXT;
    v_vendor_info RECORD;
BEGIN
    -- Performance check: Only proceed if status actually changed
    IF TG_OP = 'UPDATE' AND OLD.order_status = NEW.order_status THEN
        RETURN NEW;
    END IF;

    -- Skip notifications for initial status (handled by order creation trigger)
    IF NEW.order_status = 'pending' THEN
        RETURN NEW;
    END IF;

    -- Get comprehensive order information
    SELECT 
        o.*,
        p.full_name as customer_name,
        COUNT(oi.id) as total_items,
        STRING_AGG(
            oi.product_title || ' (Qty: ' || oi.quantity || ')', 
            ', ' ORDER BY oi.created_at
        ) as item_summary,
        sa.address_line_1 || ', ' || sa.city as shipping_address,
        STRING_AGG(DISTINCT s.shop_name, ', ') as shop_names
    INTO v_order_info
    FROM orders o
    LEFT JOIN profiles p ON o.user_id = p.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN addresses sa ON o.shipping_address_id = sa.id
    LEFT JOIN shops s ON oi.vendor_id = s.id
    WHERE o.id = NEW.id
    GROUP BY o.id, p.full_name, sa.address_line_1, sa.city;

    -- Determine template based on order status
    v_template_key := CASE NEW.order_status
        WHEN 'confirmed' THEN 'order_confirmed_customer'
        WHEN 'processing' THEN 'order_processing_customer'
        WHEN 'shipped' THEN 'order_shipped_customer'
        WHEN 'out_for_delivery' THEN 'order_out_for_delivery_customer'
        WHEN 'delivered' THEN 'order_delivered_customer'
        WHEN 'cancelled' THEN 'order_cancelled_customer'
        ELSE NULL
    END;

    IF v_template_key IS NULL THEN
        RETURN NEW;
    END IF;

    -- Build comprehensive template variables
    v_variables := jsonb_build_object(
        'order_number', NEW.order_number,
        'order_id', NEW.id,
        'total_amount', NEW.total_amount,
        'order_status', NEW.order_status,
        'customer_name', COALESCE(v_order_info.customer_name, 'Valued Customer'),
        'total_items', v_order_info.total_items,
        'item_summary', COALESCE(v_order_info.item_summary, 'No items'),
        'tracking_number', COALESCE(NEW.tracking_number, ''),
        'estimated_delivery', COALESCE(NEW.estimated_delivery_date::text, 'To be determined'),
        'status_updated_at', NOW(),
        'shipping_address', COALESCE(v_order_info.shipping_address, 'Address not available'),
        'shop_names', COALESCE(v_order_info.shop_names, 'Shop'),
        'cancellation_reason', CASE 
            WHEN NEW.order_status = 'cancelled' THEN 'Order cancelled as requested'
            ELSE NULL
        END,
        'refund_amount', CASE 
            WHEN NEW.order_status = 'cancelled' THEN NEW.total_amount
            ELSE NULL
        END,
        'refund_method', CASE 
            WHEN NEW.order_status = 'cancelled' THEN 'Original payment method'
            ELSE NULL
        END
    );

    -- Add delivery-specific fields for shipping statuses
    IF NEW.order_status IN ('shipped', 'out_for_delivery') THEN
        -- Get delivery information
        SELECT 
            d.tracking_number,
            d.carrier_name,
            d.estimated_delivery_date,
            d.delivery_person_name,
            d.delivery_person_phone,
            d.delivery_time_slot
        INTO v_vendor_info
        FROM order_delivery d
        WHERE d.order_id = NEW.id
        ORDER BY d.created_at DESC
        LIMIT 1;

        v_variables := v_variables || jsonb_build_object(
            'carrier_name', COALESCE(v_vendor_info.carrier_name, 'Delivery Partner'),
            'delivery_person_name', COALESCE(v_vendor_info.delivery_person_name, 'Delivery Person'),
            'delivery_person_phone', COALESCE(v_vendor_info.delivery_person_phone, ''),
            'delivery_time_slot', COALESCE(v_vendor_info.delivery_time_slot, 'Standard Hours')
        );
    END IF;

    -- Notify customer about order status change
    PERFORM create_validated_notification(
        v_template_key,
        NEW.user_id,
        v_variables,
        get_order_context(),
        NEW.id,
        NULL,
        NULL,
        CASE NEW.order_status 
            WHEN 'cancelled' THEN 1  -- Urgent
            WHEN 'delivered' THEN 2  -- High
            WHEN 'out_for_delivery' THEN 1  -- Urgent
            WHEN 'shipped' THEN 2    -- High
            ELSE 3                   -- Normal
        END,
        NULL, -- immediate delivery
        'order_status_trigger'
    );

    RETURN NEW;
END;
$$;

-- ===================================
--  PAYMENT NOTIFICATION TRIGGER
-- ===================================

CREATE OR REPLACE FUNCTION notify_payment_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order_record RECORD;
    v_vendor_records RECORD;
    v_variables JSONB;
    v_template_key VARCHAR(100);
BEGIN
    -- Only notify on status changes
    IF TG_OP = 'UPDATE' AND OLD.payment_status = NEW.payment_status THEN
        RETURN NEW;
    END IF;

    -- Get order and customer information
    SELECT 
        o.*,
        p.full_name as customer_name,
        COUNT(oi.id) as item_count,
        STRING_AGG(DISTINCT s.shop_name, ', ') as shop_names
    INTO v_order_record
    FROM orders o
    LEFT JOIN profiles p ON o.user_id = p.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN shops s ON oi.vendor_id = s.id
    WHERE o.id = NEW.order_id
    GROUP BY o.id, p.full_name;

    -- Determine template based on payment status
    v_template_key := CASE NEW.payment_status
        WHEN 'completed' THEN 'payment_received_vendor'
        WHEN 'failed' THEN 'payment_failed_customer'
        WHEN 'refunded' THEN 'refund_processed_customer'
        ELSE NULL
    END;

    IF v_template_key IS NULL THEN
        RETURN NEW;
    END IF;

    -- Build base variables
    v_variables := jsonb_build_object(
        'order_number', v_order_record.order_number,
        'order_id', NEW.order_id,
        'payment_amount', NEW.amount,
        'payment_method', NEW.payment_mode,
        'customer_name', COALESCE(v_order_record.customer_name, 'Customer'),
        'transaction_id', COALESCE(NEW.transaction_id, ''),
        'payment_status', NEW.payment_status,
        'shop_names', COALESCE(v_order_record.shop_names, 'Shop')
    );

    -- Handle different payment scenarios
    IF NEW.payment_status = 'completed' THEN
        -- Notify vendors about payment received
        FOR v_vendor_records IN 
            SELECT 
                s.id as shop_id,
                s.user_id as vendor_user_id,
                s.shop_name,
                SUM(oi.total_price) as vendor_payment_amount,
                p.full_name as shop_owner_name
            FROM order_items oi
            JOIN shops s ON oi.vendor_id = s.id
            LEFT JOIN profiles p ON s.user_id = p.id
            WHERE oi.order_id = NEW.order_id
            GROUP BY s.id, s.user_id, s.shop_name, p.full_name
        LOOP
            v_variables := v_variables || jsonb_build_object(
                'shop_owner_name', COALESCE(v_vendor_records.shop_owner_name, 'Shop Owner'),
                'shop_id', v_vendor_records.shop_id
            );

            PERFORM create_validated_notification(
                'payment_received_vendor',
                v_vendor_records.vendor_user_id,
                v_variables,
                get_order_payment_context(),
                NEW.id,
                get_order_context(),
                NEW.order_id,
                2,
                NULL, -- immediate delivery
                'payment_trigger'
            );
        END LOOP;

    ELSIF NEW.payment_status = 'failed' THEN
        -- Add failure details for customer
        v_variables := v_variables || jsonb_build_object(
            'failure_reason', COALESCE(NEW.failure_reason, 'Payment processing error')
        );

        -- Notify customer about payment failure
        PERFORM create_validated_notification(
            'payment_failed_customer',
            v_order_record.user_id,
            v_variables,
            get_order_payment_context(),
            NEW.id,
            get_order_context(),
            NEW.order_id,
            1, -- Urgent for failed payments
            NULL, -- immediate delivery
            'payment_trigger'
        );

    ELSIF NEW.payment_status = 'refunded' THEN
        -- Add refund details for customer
        v_variables := v_variables || jsonb_build_object(
            'refund_amount', NEW.amount,
            'refund_method', 'Original payment method',
            'processing_time', '3-5 business days'
        );

        -- Notify customer about refund
        PERFORM create_validated_notification(
            'refund_processed_customer',
            v_order_record.user_id,
            v_variables,
            get_order_payment_context(),
            NEW.id,
            get_order_context(),
            NEW.order_id,
            2,
            NULL, -- immediate delivery
            'payment_trigger'
        );
    END IF;

    RETURN NEW;
END;
$$;

-- ===================================
-- CREATE  TRIGGERS
-- ===================================

-- Create  triggers
CREATE TRIGGER trigger_order_created_notification
    AFTER INSERT ON orders
    FOR EACH ROW
    EXECUTE FUNCTION notify_order_created();

CREATE TRIGGER trigger_order_status_notification
    AFTER UPDATE OF order_status ON orders
    FOR EACH ROW
    EXECUTE FUNCTION notify_order_status_change();

CREATE TRIGGER trigger_payment_notification
    AFTER INSERT OR UPDATE OF payment_status ON order_payments
    FOR EACH ROW
    EXECUTE FUNCTION notify_payment_status_change();

-- ===================================
-- ORDER ITEM STATUS TRIGGER ()
-- ===================================

CREATE OR REPLACE FUNCTION notify_order_item_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order_info RECORD;
    v_shop_info RECORD;
    v_template_key VARCHAR(100);
    v_variables JSONB;
BEGIN
    -- Performance check: Only proceed if item status actually changed
    IF TG_OP = 'UPDATE' AND OLD.item_status = NEW.item_status THEN
        RETURN NEW;
    END IF;

    -- Skip notifications for initial pending status
    IF NEW.item_status = 'pending' AND TG_OP = 'INSERT' THEN
        RETURN NEW;
    END IF;

    -- Get order and customer information
    SELECT 
        o.*,
        p.full_name as customer_name,
        p.phone as customer_phone
    INTO v_order_info
    FROM orders o
    LEFT JOIN profiles p ON o.user_id = p.id
    WHERE o.id = NEW.order_id;

    -- Get shop information
    SELECT 
        s.*,
        sp.full_name as shop_owner_name
    INTO v_shop_info
    FROM shops s
    LEFT JOIN profiles sp ON s.user_id = sp.id
    WHERE s.id = NEW.vendor_id;

    -- Only create notifications for shipped status (most important for multi-vendor)
    IF NEW.item_status = 'shipped' THEN
        v_template_key := 'order_item_shipped_customer';
        
        -- Get tracking information for this item
        SELECT tracking_number, estimated_delivery_date
        INTO v_variables
        FROM order_delivery
        WHERE order_item_id = NEW.id
        ORDER BY created_at DESC
        LIMIT 1;

        -- Build comprehensive template variables
        v_variables := jsonb_build_object(
            'order_number', v_order_info.order_number,
            'order_id', NEW.order_id,
            'order_item_id', NEW.id,
            'product_title', NEW.product_title,
            'quantity', NEW.quantity,
            'shop_name', v_shop_info.shop_name,
            'customer_name', COALESCE(v_order_info.customer_name, 'Customer'),
            'tracking_number', COALESCE((v_variables->>'tracking_number'), 'To be provided'),
            'estimated_delivery', COALESCE((v_variables->>'estimated_delivery_date'), 'To be determined')
        );

        -- Notify customer about item shipment
        PERFORM create_validated_notification(
            v_template_key,
            v_order_info.user_id,
            v_variables,
            get_order_item_context(),
            NEW.id,
            get_order_context(),
            NEW.order_id,
            2, -- High priority
            NULL, -- immediate delivery
            'order_item_trigger'
        );
    END IF;

    RETURN NEW;
END;
$$;

-- Create  order item trigger
CREATE TRIGGER trigger_order_item_status_notification
    AFTER INSERT OR UPDATE OF item_status ON order_items
    FOR EACH ROW
    EXECUTE FUNCTION notify_order_item_status_change();

-- ===================================
-- DELIVERY STATUS TRIGGER
-- ===================================

CREATE OR REPLACE FUNCTION notify_delivery_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order_info RECORD;
    v_template_key VARCHAR(100);
    v_variables JSONB;
BEGIN
    -- Only notify on status changes
    IF TG_OP = 'UPDATE' AND OLD.delivery_status = NEW.delivery_status THEN
        RETURN NEW;
    END IF;

    -- Get order and customer information
    SELECT 
        o.*,
        p.full_name as customer_name
    INTO v_order_info
    FROM orders o
    LEFT JOIN profiles p ON o.user_id = p.id
    WHERE o.id = NEW.order_id;

    -- Handle delivery failure notifications
    IF NEW.delivery_status = 'failed_delivery' THEN
        v_variables := jsonb_build_object(
            'order_number', v_order_info.order_number,
            'order_id', NEW.order_id,
            'customer_name', COALESCE(v_order_info.customer_name, 'Customer'),
            'failure_reason', COALESCE(NEW.delivery_metadata->>'failure_reason', 'Delivery attempt unsuccessful'),
            'next_attempt_date', COALESCE((NEW.delivery_metadata->>'next_attempt_date'), 'Tomorrow'),
            'delivery_person_phone', COALESCE(NEW.delivery_person_phone, '')
        );

        PERFORM create_validated_notification(
            'delivery_failed_customer',
            v_order_info.user_id,
            v_variables,
            get_order_delivery_context(),
            NEW.id,
            get_order_context(),
            NEW.order_id,
            1, -- Urgent
            NULL, -- immediate delivery
            'delivery_trigger'
        );
    END IF;

    RETURN NEW;
END;
$$;

-- Create delivery status trigger
CREATE TRIGGER trigger_delivery_status_notification
    AFTER UPDATE OF delivery_status ON order_delivery
    FOR EACH ROW
    EXECUTE FUNCTION notify_delivery_status_change();

-- =====================================================================================
-- 6. UTILITY FUNCTIONS FOR TESTING AND MANAGEMENT
-- =====================================================================================

-- Function to verify context types are properly registered
CREATE OR REPLACE FUNCTION verify_notification_contexts()
RETURNS TABLE(
    context_type VARCHAR(50),
    is_registered BOOLEAN,
    platform VARCHAR(20),
    description TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    WITH required_contexts AS (
        SELECT UNNEST(ARRAY[
            'order',
            'order_item', 
            'order_payment',
            'order_delivery',
            'vendor_order',
            'shop'
        ]) AS ctx_type
    )
    SELECT 
        rc.ctx_type::VARCHAR(50),
        (nc.context_type IS NOT NULL) AS is_registered,
        COALESCE(nc.platform, 'Not Registered')::VARCHAR(20),
        COALESCE(nc.description, 'Context type not found in notification_contexts table') AS description
    FROM required_contexts rc
    LEFT JOIN notification_contexts nc ON rc.ctx_type = nc.context_type AND nc.is_active = true
    ORDER BY rc.ctx_type;
END;
$$;

-- Function to get notification statistics
CREATE OR REPLACE FUNCTION get_order_notification_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_stats JSONB;
BEGIN
    WITH notification_counts AS (
        SELECT 
            type,
            COUNT(*) as count,
            COUNT(*) FILTER (WHERE read_at IS NOT NULL) as read_count,
            COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours') as recent_count
        FROM notifications 
        WHERE type LIKE 'order_%' OR type LIKE 'payment_%' OR type LIKE '%_vendor'
        GROUP BY type
    )
    SELECT jsonb_object_agg(type, jsonb_build_object(
        'total', count,
        'read', read_count,
        'recent_24h', recent_count,
        'read_rate', ROUND((read_count::float / count) * 100, 2)
    ))
    INTO v_stats
    FROM notification_counts;

    RETURN COALESCE(v_stats, '{}'::jsonb);
END;
$$;

-- Function to test notification creation
CREATE OR REPLACE FUNCTION test_order_notification(
    p_order_id UUID,
    p_notification_type VARCHAR(100)
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_order_record RECORD;
    v_variables JSONB;
    v_notification_id UUID;
BEGIN
    -- Get order information
    SELECT 
        o.*,
        p.full_name as customer_name,
        COUNT(oi.id) as item_count
    INTO v_order_record
    FROM orders o
    LEFT JOIN profiles p ON o.user_id = p.id
    LEFT JOIN order_items oi ON o.id = oi.order_id
    WHERE o.id = p_order_id
    GROUP BY o.id, p.full_name;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found: %', p_order_id;
    END IF;

    -- Build test variables
    v_variables := jsonb_build_object(
        'order_number', v_order_record.order_number,
        'order_id', p_order_id,
        'total_amount', v_order_record.total_amount,
        'customer_name', COALESCE(v_order_record.customer_name, 'Test Customer'),
        'item_count', v_order_record.item_count,
        'payment_mode', v_order_record.payment_mode
    );

    -- Create test notification
    SELECT create_validated_notification(
        p_notification_type,
        v_order_record.user_id,
        v_variables,
        get_order_context(),
        p_order_id,
        NULL,
        NULL,
        3, -- normal priority for tests
        NULL, -- immediate delivery
        'test_function'
    ) INTO v_notification_id;

    RETURN v_notification_id;
END;
$$;

-- =====================================================================================
-- 5. MIGRATION COMPLETION LOG
-- =====================================================================================

-- Log the completion of this migration
INSERT INTO migration_logs (migration_name, description, completed_at) VALUES
('073_order_notification_system', ' order notification system with comprehensive customer and vendor notifications', NOW())
ON CONFLICT (migration_name) DO UPDATE SET 
    completed_at = NOW(),
    description = EXCLUDED.description;

-- =====================================================================================
-- MIGRATION VERIFICATION
-- =====================================================================================

-- Verify templates were created
SELECT 
    template_key,
    platform,
    category,
    array_length(default_channels, 1) as channel_count,
    is_active
FROM notification_templates 
WHERE template_key LIKE 'order_%' OR template_key LIKE '%_vendor' OR template_key LIKE 'payment_%'
ORDER BY template_key;

-- Verify context types are properly registered
SELECT * FROM verify_notification_contexts();

-- Verify triggers are enabled
SELECT 
    trigger_name,
    event_object_table,
    action_timing,
    event_manipulation,
    trigger_schema
FROM information_schema.triggers 
WHERE trigger_name LIKE '%notification%%'
ORDER BY event_object_table, trigger_name;

COMMENT ON MIGRATION '073_order_notification_system' IS 
' order notification system with comprehensive real-life scenarios for both customers and vendors. 
Includes 16 notification templates covering order lifecycle, payment processing, delivery updates, and vendor management.
Features improved context types with proper validation, polymorphic associations, and intelligent notification routing.
All context types are now validated against the notification_contexts table instead of using hardcoded strings.';