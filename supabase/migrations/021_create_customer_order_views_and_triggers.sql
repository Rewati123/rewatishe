-- Migration: 021_create_customer_order_views_and_triggers.sql
-- Description: Create customer order views and triggers for efficient order management
-- Dependencies: 020_create_orders_and_commerce_schema.sql

-- ===================================
-- CUSTOMER ORDER VIEW
-- ===================================
-- Optimized view to avoid multiple joins for customer order operations

CREATE OR REPLACE VIEW public.customer_orders_view AS
SELECT 
  o.id as order_id,
  o.order_number,
  o.user_id as customer_id,
  o.order_status,
  o.payment_status,
  o.subtotal_amount,
  o.shipping_amount,
  o.tax_amount,
  o.discount_amount,
  o.total_amount,
  o.currency,
  o.created_at as order_created_at,
  o.updated_at as order_updated_at,
  o.customer_notes,
  o.special_instructions,
  
  -- Customer Profile Information
  p.full_name as customer_name,
  p.email as customer_email,
  p.phone as customer_phone,
  p.avatar_url as customer_avatar,
  
  -- Shipping Address
  sa.address_line_1 as shipping_address_line_1,
  sa.address_line_2 as shipping_address_line_2,
  sa.city as shipping_city,
  sa.state as shipping_state,
  sa.country as shipping_country,
  sa.postal_code as shipping_postal_code,
  sa.address_type as shipping_address_type,
  
  -- Billing Address
  ba.address_line_1 as billing_address_line_1,
  ba.address_line_2 as billing_address_line_2,
  ba.city as billing_city,
  ba.state as billing_state,
  ba.country as billing_country,
  ba.postal_code as billing_postal_code,
  ba.address_type as billing_address_type,
  
  -- Order Items Summary
  (
    SELECT COUNT(*) 
    FROM order_items oi 
    WHERE oi.order_id = o.id
  ) as total_items,
  
  (
    SELECT SUM(oi.quantity) 
    FROM order_items oi 
    WHERE oi.order_id = o.id
  ) as total_quantity,
  
  -- Payment Information
  (
    SELECT op.payment_mode 
    FROM order_payments op 
    WHERE op.order_id = o.id 
    ORDER BY op.created_at DESC 
    LIMIT 1
  ) as payment_mode,
  
  (
    SELECT op.transaction_id 
    FROM order_payments op 
    WHERE op.order_id = o.id 
    ORDER BY op.created_at DESC 
    LIMIT 1
  ) as transaction_id,
  
  -- Delivery Information
  (
    SELECT COUNT(*) 
    FROM order_delivery od 
    WHERE od.order_id = o.id
  ) as delivery_count,
  
  (
    SELECT STRING_AGG(DISTINCT od.tracking_number, ', ') 
    FROM order_delivery od 
    WHERE od.order_id = o.id AND od.tracking_number IS NOT NULL
  ) as tracking_numbers,
  
  -- Status Information
  (
    SELECT COUNT(*) 
    FROM order_items oi 
    WHERE oi.order_id = o.id AND oi.item_status = 'delivered'
  ) as delivered_items_count,
  
  (
    SELECT COUNT(*) 
    FROM order_items oi 
    WHERE oi.order_id = o.id AND oi.item_status = 'cancelled'
  ) as cancelled_items_count

FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
LEFT JOIN addresses sa ON o.shipping_address_id = sa.id
LEFT JOIN addresses ba ON o.billing_address_id = ba.id;

-- Create indexes on the view for better performance
CREATE INDEX IF NOT EXISTS idx_customer_orders_view_customer_id 
ON orders(user_id);

CREATE INDEX IF NOT EXISTS idx_customer_orders_view_order_status 
ON orders(order_status);

CREATE INDEX IF NOT EXISTS idx_customer_orders_view_created_at 
ON orders(created_at);

-- ===================================
-- CUSTOMER ORDER ITEMS VIEW
-- ===================================
-- Detailed view for order items with all related information

CREATE OR REPLACE VIEW public.customer_order_items_view AS
SELECT 
  oi.id as order_item_id,
  oi.order_id,
  oi.listing_id,
  oi.vendor_id,
  oi.quantity,
  oi.unit_price,
  oi.total_price,
  oi.item_status,
  oi.created_at as item_created_at,
  oi.updated_at as item_updated_at,
  oi.digital_download_url,
  oi.download_expires_at,
  oi.vendor_notes,
  
  -- Order Information
  o.order_number,
  o.user_id as customer_id,
  o.order_status,
  o.created_at as order_created_at,
  
  -- Product Information
  l.title as product_title,
  l.description as product_description,
  l.main_image_url as product_image,
  l.listing_type as product_type,
  l.digital_product_url,
  l.is_digital,
  
  -- Shop Information
  s.id as shop_id,
  s.shop_name,
  s.shop_logo_url,
  s.shop_description,
  
  -- Vendor Information
  vp.full_name as vendor_name,
  vp.email as vendor_email,
  vp.phone as vendor_phone,
  
  -- Delivery Information
  od.tracking_number,
  od.carrier_name,
  od.delivery_status,
  od.estimated_delivery_date,
  od.delivered_at,
  od.delivery_notes,
  
  -- Fulfillment Information
  of.fulfillment_number,
  of.fulfillment_status,
  of.shipped_at,
  of.carrier_code,
  of.carrier_service_code,
  
  -- Tax Information
  (
    SELECT SUM(ot.tax_amount) 
    FROM order_tax ot 
    WHERE ot.order_item_id = oi.id
  ) as total_tax,
  
  -- Discount Information
  (
    SELECT SUM(od_disc.discount_amount) 
    FROM order_discounts od_disc 
    WHERE od_disc.order_item_id = oi.id
  ) as total_discount

FROM order_items oi
LEFT JOIN orders o ON oi.order_id = o.id
LEFT JOIN listings l ON oi.listing_id = l.id
LEFT JOIN shops s ON oi.vendor_id = s.id
LEFT JOIN profiles vp ON s.user_id = vp.id
LEFT JOIN order_delivery od ON oi.id = od.order_item_id
LEFT JOIN order_fulfillments of ON oi.id = of.order_item_id;

-- ===================================
-- CUSTOMER ORDER HISTORY VIEW
-- ===================================
-- Simplified view for order history with key metrics

CREATE OR REPLACE VIEW public.customer_order_history_view AS
SELECT 
  o.id as order_id,
  o.order_number,
  o.user_id as customer_id,
  o.order_status,
  o.total_amount,
  o.currency,
  o.created_at,
  
  -- Order Summary
  COUNT(oi.id) as item_count,
  SUM(oi.quantity) as total_quantity,
  
  -- Status Summary
  COUNT(CASE WHEN oi.item_status = 'delivered' THEN 1 END) as delivered_items,
  COUNT(CASE WHEN oi.item_status = 'shipped' THEN 1 END) as shipped_items,
  COUNT(CASE WHEN oi.item_status = 'cancelled' THEN 1 END) as cancelled_items,
  
  -- Shop Summary
  COUNT(DISTINCT oi.vendor_id) as unique_vendors,
  STRING_AGG(DISTINCT s.shop_name, ', ') as shop_names,
  
  -- Progress Calculation
  CASE 
    WHEN o.order_status = 'delivered' THEN 100
    WHEN o.order_status = 'shipped' THEN 80
    WHEN o.order_status = 'processing' THEN 60
    WHEN o.order_status = 'confirmed' THEN 40
    WHEN o.order_status = 'pending' THEN 20
    ELSE 0
  END as progress_percentage

FROM orders o
LEFT JOIN order_items oi ON o.id = oi.order_id
LEFT JOIN shops s ON oi.vendor_id = s.id
GROUP BY o.id, o.order_number, o.user_id, o.order_status, o.total_amount, o.currency, o.created_at;

-- ===================================
-- RLS POLICIES FOR VIEWS
-- ===================================

-- Customer Orders View - Users can only see their own orders
CREATE POLICY "Users can view own orders" ON orders
FOR SELECT USING (auth.uid() = user_id);

-- Order Items - Users can only see items from their orders
CREATE POLICY "Users can view own order items" ON order_items
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM orders 
    WHERE orders.id = order_items.order_id 
    AND orders.user_id = auth.uid()
  )
);

-- ===================================
-- TRIGGERS FOR ORDER MANAGEMENT
-- ===================================

-- Function to update order status based on item statuses
CREATE OR REPLACE FUNCTION update_order_status_from_items()
RETURNS TRIGGER AS $$
DECLARE
  order_record RECORD;
  item_statuses TEXT[];
  unique_statuses TEXT[];
  new_order_status TEXT;
BEGIN
  -- Get all item statuses for the order
  SELECT ARRAY_AGG(item_status) INTO item_statuses
  FROM order_items 
  WHERE order_id = COALESCE(NEW.order_id, OLD.order_id);
  
  -- Get unique statuses
  SELECT ARRAY_AGG(DISTINCT unnest) INTO unique_statuses
  FROM unnest(item_statuses);
  
  -- Determine new order status based on item statuses
  IF array_length(unique_statuses, 1) = 1 THEN
    -- All items have the same status
    new_order_status := unique_statuses[1];
  ELSE
    -- Mixed statuses - determine based on priority
    IF 'cancelled' = ANY(unique_statuses) AND 'delivered' = ANY(unique_statuses) THEN
      new_order_status := 'partially_delivered';
    ELSIF 'shipped' = ANY(unique_statuses) AND 'delivered' = ANY(unique_statuses) THEN
      new_order_status := 'partially_delivered';
    ELSIF 'shipped' = ANY(unique_statuses) THEN
      new_order_status := 'partially_shipped';
    ELSIF 'processing' = ANY(unique_statuses) THEN
      new_order_status := 'processing';
    ELSE
      new_order_status := 'confirmed';
    END IF;
  END IF;
  
  -- Update order status if changed
  UPDATE orders 
  SET 
    order_status = new_order_status,
    updated_at = now()
  WHERE id = COALESCE(NEW.order_id, OLD.order_id)
  AND order_status != new_order_status;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger for order status updates
DROP TRIGGER IF EXISTS trigger_update_order_status ON order_items;
CREATE TRIGGER trigger_update_order_status
  AFTER UPDATE OF item_status ON order_items
  FOR EACH ROW
  EXECUTE FUNCTION update_order_status_from_items();

-- Function to log order status changes
CREATE OR REPLACE FUNCTION log_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Log status changes
  IF OLD.order_status != NEW.order_status THEN
    INSERT INTO order_status_logs (
      order_id,
      from_status,
      to_status,
      changed_by,
      note,
      system_generated,
      change_metadata
    ) VALUES (
      NEW.id,
      OLD.order_status,
      NEW.order_status,
      auth.uid(),
      'Status updated automatically',
      true,
      jsonb_build_object(
        'trigger_source', 'update_order_status',
        'timestamp', now(),
        'previous_updated_at', OLD.updated_at,
        'new_updated_at', NEW.updated_at
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for logging order status changes
DROP TRIGGER IF EXISTS trigger_log_order_status_change ON orders;
CREATE TRIGGER trigger_log_order_status_change
  AFTER UPDATE OF order_status ON orders
  FOR EACH ROW
  EXECUTE FUNCTION log_order_status_change();

-- Function to handle order cancellation
CREATE OR REPLACE FUNCTION handle_order_cancellation()
RETURNS TRIGGER AS $$
BEGIN
  -- When order is cancelled, update all non-final item statuses
  IF NEW.order_status = 'cancelled' AND OLD.order_status != 'cancelled' THEN
    UPDATE order_items 
    SET 
      item_status = 'cancelled',
      updated_at = now()
    WHERE order_id = NEW.id 
    AND item_status NOT IN ('delivered', 'refunded', 'returned');
    
    -- Log cancellation for each item
    INSERT INTO order_status_logs (
      order_id,
      from_status,
      to_status,
      changed_by,
      note,
      system_generated,
      change_metadata
    ) VALUES (
      NEW.id,
      OLD.order_status,
      NEW.order_status,
      auth.uid(),
      'Order cancelled by customer',
      true,
      jsonb_build_object(
        'cancellation_reason', 'customer_request',
        'cancelled_at', now(),
        'affected_items', (SELECT COUNT(*) FROM order_items WHERE order_id = NEW.id)
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for order cancellation handling
DROP TRIGGER IF EXISTS trigger_handle_order_cancellation ON orders;
CREATE TRIGGER trigger_handle_order_cancellation
  AFTER UPDATE OF order_status ON orders
  FOR EACH ROW
  WHEN (NEW.order_status = 'cancelled')
  EXECUTE FUNCTION handle_order_cancellation();

-- Function to validate order item status transitions
CREATE OR REPLACE FUNCTION validate_item_status_transition()
RETURNS TRIGGER AS $$
DECLARE
  valid_transitions JSONB;
BEGIN
  -- Define valid status transitions
  valid_transitions := '{
    "pending": ["confirmed", "cancelled"],
    "confirmed": ["processing", "cancelled"],
    "processing": ["shipped", "cancelled"],
    "shipped": ["in_transit", "delivered", "cancelled"],
    "in_transit": ["out_for_delivery", "delivered", "exception", "cancelled"],
    "out_for_delivery": ["delivered", "exception", "cancelled"],
    "delivered": ["completed", "returned"],
    "completed": [],
    "cancelled": [],
    "returned": ["refunded"],
    "refunded": []
  }'::jsonb;
  
  -- Check if transition is valid
  IF NEW.item_status != OLD.item_status THEN
    IF NOT (valid_transitions->OLD.item_status ? NEW.item_status) THEN
      RAISE EXCEPTION 'Invalid status transition from % to %', OLD.item_status, NEW.item_status;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for validating item status transitions
DROP TRIGGER IF EXISTS trigger_validate_item_status_transition ON order_items;
CREATE TRIGGER trigger_validate_item_status_transition
  BEFORE UPDATE OF item_status ON order_items
  FOR EACH ROW
  EXECUTE FUNCTION validate_item_status_transition();




  this is working 
  -- Function to validate order item status transitions
DROP FUNCTION IF EXISTS validate_item_status_transition() CASCADE;

CREATE OR REPLACE FUNCTION validate_item_status_transition()
RETURNS TRIGGER 
LANGUAGE plpgsql
AS $$
DECLARE
    v_old_status TEXT;
    v_new_status TEXT;
    valid_transitions JSONB;
BEGIN
    -- Convert enum to TEXT for JSONB operations
    v_old_status := OLD.item_status::TEXT;
    v_new_status := NEW.item_status::TEXT;
    
    -- Define valid status transitions
    valid_transitions := '{
        "pending": ["confirmed", "cancelled"],
        "confirmed": ["processing", "cancelled"],
        "processing": ["shipped", "cancelled"],
        "shipped": ["in_transit", "delivered", "cancelled"],
        "in_transit": ["out_for_delivery", "delivered", "cancelled"],
        "out_for_delivery": ["delivered", "cancelled"],
        "delivered": ["completed", "returned"],
        "completed": [],
        "cancelled": [],
        "returned": ["refunded"],
        "refunded": []
    }'::JSONB;
    
    -- Allow same status (no actual change)
    IF v_new_status = v_old_status THEN
        RETURN NEW;
    END IF;
    
    -- Check if transition is valid using TEXT variables (NOT enums)
    IF NOT (valid_transitions->v_old_status ? v_new_status) THEN
        RAISE EXCEPTION 'Invalid status transition from % to % for order item %', 
            v_old_status, v_new_status, NEW.id
        USING HINT = 'Valid transitions from ' || v_old_status || ': ' || 
                     COALESCE((valid_transitions->v_old_status)::TEXT, 'none');
    END IF;
    
    RETURN NEW;
END;
$$;

-- Trigger for validating item status transitions
DROP TRIGGER IF EXISTS trigger_validate_item_status_transition ON order_items;

CREATE TRIGGER trigger_validate_item_status_transition
    BEFORE UPDATE OF item_status ON order_items
    FOR EACH ROW
    EXECUTE FUNCTION validate_item_status_transition();


-- ===================================
-- NOTIFICATION TRIGGERS
-- ===================================

-- Function to send order notifications
CREATE OR REPLACE FUNCTION send_order_notifications()
RETURNS TRIGGER AS $$
DECLARE
  notification_data JSONB;
BEGIN
  -- Prepare notification data
  notification_data := jsonb_build_object(
    'order_id', NEW.id,
    'order_number', NEW.order_number,
    'old_status', OLD.order_status,
    'new_status', NEW.order_status,
    'customer_id', NEW.user_id,
    'timestamp', now()
  );
  
  -- Send notification via pg_notify
  PERFORM pg_notify('order_status_change', notification_data::text);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for order notifications
DROP TRIGGER IF EXISTS trigger_send_order_notifications ON orders;
CREATE TRIGGER trigger_send_order_notifications
  AFTER UPDATE OF order_status ON orders
  FOR EACH ROW
  EXECUTE FUNCTION send_order_notifications();

-- ===================================
-- GRANT PERMISSIONS
-- ===================================

-- Grant access to views for authenticated users
GRANT SELECT ON public.customer_orders_view TO authenticated;
GRANT SELECT ON public.customer_order_items_view TO authenticated;
GRANT SELECT ON public.customer_order_history_view TO authenticated;

-- Grant necessary permissions for triggers
GRANT EXECUTE ON FUNCTION update_order_status_from_items() TO authenticated;
GRANT EXECUTE ON FUNCTION log_order_status_change() TO authenticated;
GRANT EXECUTE ON FUNCTION handle_order_cancellation() TO authenticated;
GRANT EXECUTE ON FUNCTION validate_item_status_transition() TO authenticated;
GRANT EXECUTE ON FUNCTION send_order_notifications() TO authenticated;