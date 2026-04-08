-- Fix notify_order_created trigger to query payment_mode from order_payments table
-- The orders table doesn't have payment_mode column - it's in order_payments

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
