-- Drop all order workflow functions
DROP FUNCTION IF EXISTS public.create_order(UUID, JSONB, UUID, UUID, public.payment_mode_enum, TEXT[], TEXT);
DROP FUNCTION IF EXISTS public.apply_discount_codes(UUID, TEXT[]);
DROP FUNCTION IF EXISTS public.calculate_shipping_cost(UUID, UUID);
DROP FUNCTION IF EXISTS public.update_order_status(UUID, public.order_status_enum, UUID, TEXT);
DROP FUNCTION IF EXISTS public.process_refund(UUID, NUMERIC, TEXT, UUID, BOOLEAN);
DROP FUNCTION IF EXISTS public.get_order_summary(UUID);

-- Drop all vendor order management functions
DROP FUNCTION IF EXISTS public.get_vendor_order_items(INTEGER, INTEGER, public.order_status_enum, TIMESTAMPTZ, TIMESTAMPTZ);
DROP FUNCTION IF EXISTS public.get_vendor_order_summary(INTEGER, INTEGER, public.order_status_enum, TIMESTAMPTZ, TIMESTAMPTZ);
DROP FUNCTION IF EXISTS public.get_vendor_order_analytics(TIMESTAMPTZ, TIMESTAMPTZ, VARCHAR);
DROP FUNCTION IF EXISTS public.update_vendor_order_item_status(UUID, public.order_status_enum, TEXT);
DROP FUNCTION IF EXISTS public.get_vendor_delivery_performance(TIMESTAMPTZ, TIMESTAMPTZ);

-- Drop views
DROP VIEW IF EXISTS public.order_analytics;
DROP VIEW IF EXISTS public.vendor_sales_analytics;
DROP VIEW IF EXISTS public.customer_order_history;