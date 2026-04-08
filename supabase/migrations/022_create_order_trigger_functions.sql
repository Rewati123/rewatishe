-- Migration: 022_create_order_trigger_functions.sql
-- Description: Create trigger functions for order management automation
-- Dependencies: 021_create_order_workflow_functions.sql

-- ===================================
-- TRIGGER FUNCTION 1: Update order_items status based on order_delivery status
-- ===================================
CREATE OR REPLACE FUNCTION public.sync_order_item_status_from_delivery()
RETURNS TRIGGER AS $$
BEGIN
  -- Update order_items based on delivery_status using CASE statement
  UPDATE public.order_items 
  SET 
    item_status = CASE NEW.delivery_status
      WHEN 'pending'::public.delivery_status_enum THEN 'pending'::public.order_status_enum
      WHEN 'ready_to_ship'::public.delivery_status_enum THEN 'processing'::public.order_status_enum
      WHEN 'shipped'::public.delivery_status_enum THEN 'shipped'::public.order_status_enum
      WHEN 'in_transit'::public.delivery_status_enum THEN 'in_transit'::public.order_status_enum
      WHEN 'out_for_delivery'::public.delivery_status_enum THEN 'out_for_delivery'::public.order_status_enum
      WHEN 'delivered'::public.delivery_status_enum THEN 'delivered'::public.order_status_enum
      WHEN 'failed_delivery'::public.delivery_status_enum THEN 'on_hold'::public.order_status_enum
      WHEN 'returned_to_sender'::public.delivery_status_enum THEN 'returned'::public.order_status_enum
      WHEN 'lost'::public.delivery_status_enum THEN 'on_hold'::public.order_status_enum
      WHEN 'damaged'::public.delivery_status_enum THEN 'on_hold'::public.order_status_enum
      WHEN 'cancelled'::public.delivery_status_enum THEN 'cancelled'::public.order_status_enum
      ELSE item_status -- Keep current status if no match
    END,
    updated_at = now()
  WHERE order_id = NEW.order_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- TRIGGER FUNCTION 2: Update orders status when all order_items have same status
-- ===================================

CREATE OR REPLACE FUNCTION public.sync_order_status_from_items()
RETURNS TRIGGER AS $$
DECLARE
  item_statuses TEXT[];
  unique_statuses TEXT[];
  order_status_to_set public.order_status_enum;
  current_order_status public.order_status_enum;
BEGIN
  -- Get all item statuses for this order
  SELECT array_agg(DISTINCT item_status::TEXT)
  INTO item_statuses
  FROM public.order_items 
  WHERE order_id = COALESCE(NEW.order_id, OLD.order_id);

  -- Check if all items have the same status
  unique_statuses := array_remove(array_agg(DISTINCT unnest), NULL) 
                    FROM unnest(item_statuses);

  -- Only proceed if all items have the same status
  IF array_length(unique_statuses, 1) = 1 THEN
    order_status_to_set := unique_statuses[1]::public.order_status_enum;
    
    -- Get current order status
    SELECT order_status INTO current_order_status 
    FROM public.orders 
    WHERE id = COALESCE(NEW.order_id, OLD.order_id);
    
    -- Only update if the status is different
    IF current_order_status != order_status_to_set THEN
      -- Update the order status
      UPDATE public.orders 
      SET 
        order_status = order_status_to_set,
        updated_at = now()
      WHERE id = COALESCE(NEW.order_id, OLD.order_id);

      -- Log the status change
      INSERT INTO public.order_status_logs (
        order_id,
        from_status,
        to_status,
        changed_by,
        change_reason,
        system_generated,
        change_metadata
      ) VALUES (
        COALESCE(NEW.order_id, OLD.order_id),
        current_order_status,
        order_status_to_set,
        auth.uid(),
        'Automatic sync - all items have same status',
        true,
        jsonb_build_object(
          'trigger', 'sync_order_status_from_items',
          'item_count', array_length(item_statuses, 1),
          'unified_status', order_status_to_set
        )
      );
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- TRIGGER FUNCTION 3: Auto-populate profiles with auth.users data on login
-- ===================================

CREATE OR REPLACE FUNCTION public.sync_profile_from_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  profile_exists BOOLEAN := false;
BEGIN
  -- Check if profile already exists
  SELECT EXISTS(SELECT 1 FROM public.profiles WHERE id = NEW.id) INTO profile_exists;
  
  -- Only proceed if profile doesn't exist
  IF NOT profile_exists THEN
    -- Insert new profile with email and phone data
    INSERT INTO public.profiles (
      id,
      email,
      phone,
      email_verified,
      phone_verified,
      created_at,
      updated_at
    ) VALUES (
      NEW.id,
      NEW.email,
      NEW.phone,
      NEW.email_confirmed_at IS NOT NULL,
      NEW.phone_confirmed_at IS NOT NULL,
      NEW.created_at,
      now()
    ) ON CONFLICT (id) DO NOTHING;
  ELSE
    -- Profile exists, update contact info if changed
    UPDATE public.profiles 
    SET 
      email = COALESCE(NEW.email, email),
      phone = COALESCE(NEW.phone, phone),
      email_verified = NEW.email_confirmed_at IS NOT NULL,
      phone_verified = NEW.phone_confirmed_at IS NOT NULL,
      updated_at = now()
    WHERE id = NEW.id
      AND (
        email IS DISTINCT FROM NEW.email OR
        phone IS DISTINCT FROM NEW.phone OR
        email_verified IS DISTINCT FROM (NEW.email_confirmed_at IS NOT NULL) OR
        phone_verified IS DISTINCT FROM (NEW.phone_confirmed_at IS NOT NULL)
      );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- CREATE TRIGGERS
-- ===================================

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS trigger_sync_order_item_status_from_delivery ON public.order_delivery;
DROP TRIGGER IF EXISTS trigger_sync_order_status_from_items ON public.order_items;
DROP TRIGGER IF EXISTS trigger_sync_profile_from_auth_user ON auth.users;

-- Trigger 1: Sync order_items status when delivery status changes
CREATE TRIGGER trigger_sync_order_item_status_from_delivery
  AFTER UPDATE ON public.order_delivery
  FOR EACH ROW 
  WHEN (OLD.delivery_status IS DISTINCT FROM NEW.delivery_status)
  EXECUTE FUNCTION public.sync_order_item_status_from_delivery();

-- Trigger 2: Sync order_items status when a new delivery is inserted
CREATE TRIGGER trigger_sync_order_item_status_from_delivery_insert
AFTER INSERT ON public.order_delivery
FOR EACH ROW
EXECUTE FUNCTION public.sync_order_item_status_from_delivery();

-- Trigger 3: Sync order status when order_items status changes
CREATE TRIGGER trigger_sync_order_status_from_items
  AFTER INSERT OR UPDATE OR DELETE ON public.order_items
  FOR EACH ROW 
  EXECUTE FUNCTION public.sync_order_status_from_items();

-- Trigger 4: Sync profile data when user logs in (auth.users is updated)
CREATE TRIGGER trigger_sync_profile_from_auth_user
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW 
  EXECUTE FUNCTION public.sync_profile_from_auth_user();

-- ===================================
-- GRANT PERMISSIONS
-- ===================================

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION public.sync_order_item_status_from_delivery() TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_order_status_from_items() TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_profile_from_auth_user() TO authenticated;

-- Grant service_role permissions for system operations
GRANT EXECUTE ON FUNCTION public.sync_order_item_status_from_delivery() TO service_role;
GRANT EXECUTE ON FUNCTION public.sync_order_status_from_items() TO service_role;
GRANT EXECUTE ON FUNCTION public.sync_profile_from_auth_user() TO service_role;

-- ===================================
-- COMMENTS FOR DOCUMENTATION
-- ===================================

COMMENT ON FUNCTION public.sync_order_item_status_from_delivery() IS 
'Automatically updates order_items.item_status when order_delivery.delivery_status changes';

COMMENT ON FUNCTION public.sync_order_status_from_items() IS 
'Automatically updates orders.order_status when all order_items for an order have the same status';

COMMENT ON FUNCTION public.sync_profile_from_auth_user() IS 
'Automatically creates or updates profile data when users login (auth.users table changes)';

COMMENT ON TRIGGER trigger_sync_order_item_status_from_delivery ON public.order_delivery IS 
'Triggers when delivery_status changes to sync order item statuses';

COMMENT ON TRIGGER trigger_sync_order_status_from_items ON public.order_items IS 
'Triggers when order items change to potentially update overall order status';

COMMENT ON TRIGGER trigger_sync_profile_from_auth_user ON auth.users IS 
'Triggers when auth.users is updated to sync profile information';
