-- Migration: 023_create_sales_analytics_view.sql
-- Description: Create sales analytics view for vendor sales analysis
-- Dependencies: 020_create_orders_and_commerce_schema.sql

-- ===================================
-- SALES ANALYTICS TABLE
-- ===================================

-- Sales analytics table to store snapshot data for vendor analysis
CREATE TABLE public.sales_analytics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Core identifiers (Required)
  order_item_id UUID REFERENCES public.order_items(id) ON DELETE CASCADE NOT NULL,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES public.listings(id) ON DELETE RESTRICT NOT NULL,
  shop_id UUID REFERENCES public.shops(id) ON DELETE RESTRICT NOT NULL,
  
  -- Customer information
  customer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Product details (snapshot at time of sale)
  product_title TEXT NOT NULL,
  product_sku TEXT,
  product_category VARCHAR(100),
  variation_details JSONB DEFAULT '{}'::jsonb, -- Size, color, material, etc.
  
  -- Order and item details
  order_number VARCHAR(50) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL CHECK (unit_price >= 0),
  total_item_price NUMERIC(12,2) NOT NULL CHECK (total_item_price >= 0),
  
  -- Financial breakdown (snapshot from orders table)
  order_subtotal_amount NUMERIC(12,2) NOT NULL CHECK (order_subtotal_amount >= 0),
  order_shipping_amount NUMERIC(12,2) DEFAULT 0 CHECK (order_shipping_amount >= 0),
  order_tax_amount NUMERIC(12,2) DEFAULT 0 CHECK (order_tax_amount >= 0),
  order_discount_amount NUMERIC(12,2) DEFAULT 0 CHECK (order_discount_amount >= 0),
  order_total_amount NUMERIC(12,2) NOT NULL CHECK (order_total_amount >= 0),
  item_discount_amount NUMERIC(12,2) DEFAULT 0 CHECK (item_discount_amount >= 0),
  total_revenue NUMERIC(12,2) NOT NULL CHECK (total_revenue >= 0), -- Item total price after discount
  
  -- Payment details
  payment_mode public.payment_mode_enum NOT NULL,
  payment_status public.payment_status_enum NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR' NOT NULL,
  
  -- Delivery and fulfillment
  delivery_status public.delivery_status_enum NOT NULL,
  delivery_region VARCHAR(100), -- State/Province
  delivery_country VARCHAR(100) DEFAULT 'India',
  delivery_mode VARCHAR(50), -- 'standard', 'express', etc.
  
  -- Return and refund tracking
  is_returned BOOLEAN DEFAULT false NOT NULL,
  return_reason VARCHAR(100),
  returned_at TIMESTAMPTZ,
  
  is_refunded BOOLEAN DEFAULT false NOT NULL,
  refund_amount NUMERIC(12,2) DEFAULT 0 CHECK (refund_amount >= 0),
  refund_status public.refund_status_enum,
  refunded_at TIMESTAMPTZ,
  
  -- Status tracking
  sale_status VARCHAR(20) DEFAULT 'completed' CHECK (sale_status IN ('completed', 'returned', 'refunded', 'disputed')),
  
  -- Timestamps
  ordered_at TIMESTAMPTZ NOT NULL,
  delivered_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_order_item_analytics UNIQUE (order_item_id),
  CONSTRAINT valid_revenue_calculation CHECK (
    total_revenue = total_item_price - COALESCE(item_discount_amount, 0)
  ),
  CONSTRAINT valid_refund_amount CHECK (
    (is_refunded = false AND refund_amount = 0) OR 
    (is_refunded = true AND refund_amount > 0 AND refund_amount <= total_revenue)
  ),
  CONSTRAINT valid_return_status CHECK (
    (is_returned = false AND returned_at IS NULL) OR 
    (is_returned = true AND returned_at IS NOT NULL)
  ),
  CONSTRAINT valid_refund_status CHECK (
    (is_refunded = false AND refunded_at IS NULL AND refund_status IS NULL) OR 
    (is_refunded = true AND refunded_at IS NOT NULL AND refund_status IS NOT NULL)
  )
);

-- ===================================
-- INDEXES FOR PERFORMANCE
-- ===================================

CREATE INDEX idx_sales_analytics_shop_id ON public.sales_analytics(shop_id);
CREATE INDEX idx_sales_analytics_order_item_id ON public.sales_analytics(order_item_id);
CREATE INDEX idx_sales_analytics_listing_id ON public.sales_analytics(listing_id);
CREATE INDEX idx_sales_analytics_customer_id ON public.sales_analytics(customer_id);
CREATE INDEX idx_sales_analytics_delivered_at ON public.sales_analytics(delivered_at);
CREATE INDEX idx_sales_analytics_ordered_at ON public.sales_analytics(ordered_at);
CREATE INDEX idx_sales_analytics_delivery_status ON public.sales_analytics(delivery_status);
CREATE INDEX idx_sales_analytics_sale_status ON public.sales_analytics(sale_status);
CREATE INDEX idx_sales_analytics_payment_mode ON public.sales_analytics(payment_mode);
CREATE INDEX idx_sales_analytics_delivery_region ON public.sales_analytics(delivery_region);
CREATE INDEX idx_sales_analytics_product_category ON public.sales_analytics(product_category);
CREATE INDEX idx_sales_analytics_is_returned ON public.sales_analytics(is_returned);
CREATE INDEX idx_sales_analytics_is_refunded ON public.sales_analytics(is_refunded);
CREATE INDEX idx_sales_analytics_shop_delivered_at ON public.sales_analytics(shop_id, delivered_at);
CREATE INDEX idx_sales_analytics_shop_category ON public.sales_analytics(shop_id, product_category);

-- ===================================
-- FUNCTIONS FOR SALES ANALYTICS
-- ===================================

-- Function to create sales analytics record when order is delivered
CREATE OR REPLACE FUNCTION public.create_sales_analytics_record(p_order_item_id UUID)
RETURNS VOID AS $$
DECLARE
  v_record RECORD;
  v_delivery_record RECORD;
  v_delivery_region VARCHAR(100);
  v_delivery_country VARCHAR(100) := 'India';
  v_product_category VARCHAR(100);
BEGIN
  -- Get order item and related data
  SELECT 
    oi.*,
    o.order_number,
    o.user_id as customer_id,
    o.currency,
    o.created_at as ordered_at,
    o.subtotal_amount,
    o.shipping_amount,
    o.tax_amount,
    o.discount_amount,
    o.total_amount,
    op.payment_mode,
    op.payment_status,
    l.title as listing_title,
    l.category,
    s.id as shop_id
  INTO v_record
  FROM public.order_items oi
  JOIN public.orders o ON oi.order_id = o.id
  LEFT JOIN public.order_payments op ON o.id = op.order_id
  LEFT JOIN public.listings l ON oi.listing_id = l.id
  LEFT JOIN public.shops s ON oi.vendor_id = s.id
  WHERE oi.id = p_order_item_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order item not found: %', p_order_item_id;
  END IF;
  
  -- Get delivery information
  SELECT 
    od.*,
    od.delivered_at
  INTO v_delivery_record
  FROM public.order_delivery od
  WHERE od.order_item_id = p_order_item_id
    AND od.delivery_status = 'delivered'
  ORDER BY od.delivered_at DESC
  LIMIT 1;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Delivery record not found or not delivered for order item: %', p_order_item_id;
  END IF;
  
  -- Extract delivery region and country from address JSON
  SELECT 
    COALESCE(
      (v_delivery_record.delivery_address->>'state')::VARCHAR(100),
      'Unknown'
    ),
    COALESCE(
      (v_delivery_record.delivery_address->>'country')::VARCHAR(100),
      'India'
    )
  INTO v_delivery_region, v_delivery_country;
  
  -- Get product category (handle if null)
  v_product_category := v_record.category;
  
  -- Insert sales analytics record
  INSERT INTO public.sales_analytics (
    order_item_id,
    order_id,
    listing_id,
    shop_id,
    customer_id,
    product_title,
    product_sku,
    product_category,
    variation_details,
    order_number,
    quantity,
    unit_price,
    total_item_price,
    order_subtotal_amount,
    order_shipping_amount,
    order_tax_amount,
    order_discount_amount,
    order_total_amount,
    item_discount_amount,
    total_revenue,
    payment_mode,
    payment_status,
    currency,
    delivery_status,
    delivery_region,
    delivery_country,
    delivery_mode,
    ordered_at,
    delivered_at
  ) VALUES (
    p_order_item_id,
    v_record.order_id,
    v_record.listing_id,
    v_record.shop_id,
    v_record.customer_id,
    COALESCE(v_record.product_title, v_record.listing_title),
    v_record.product_sku,
    v_product_category,
    COALESCE(v_record.variation_details, '{}'::jsonb),
    v_record.order_number,
    v_record.quantity,
    v_record.unit_price,
    v_record.total_price,
    v_record.subtotal_amount,
    v_record.shipping_amount,
    v_record.tax_amount,
    v_record.discount_amount,
    v_record.total_amount,
    v_record.item_discount_amount,
    v_record.total_price - v_record.item_discount_amount,
    COALESCE(v_record.payment_mode, 'online'),
    COALESCE(v_record.payment_status, 'completed'),
    v_record.currency,
    v_delivery_record.delivery_status,
    v_delivery_region,
    v_delivery_country,
    v_delivery_record.delivery_mode,
    v_record.ordered_at,
    v_delivery_record.delivered_at
  )
  ON CONFLICT (order_item_id) DO UPDATE SET
    delivery_status = EXCLUDED.delivery_status,
    delivered_at = EXCLUDED.delivered_at,
    updated_at = now();
  
  RAISE NOTICE 'Sales analytics record created/updated for order item: %', p_order_item_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update sales analytics when return status changes
CREATE OR REPLACE FUNCTION public.update_sales_analytics_return_status(
  p_order_item_id UUID,
  p_is_returned BOOLEAN,
  p_return_reason VARCHAR(100) DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  UPDATE public.sales_analytics
  SET 
    is_returned = p_is_returned,
    return_reason = p_return_reason,
    returned_at = CASE WHEN p_is_returned THEN now() ELSE NULL END,
    sale_status = CASE 
      WHEN p_is_returned THEN 'returned' 
      WHEN is_refunded THEN 'refunded'
      ELSE 'completed' 
    END,
    updated_at = now()
  WHERE order_item_id = p_order_item_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sales analytics record not found for order item: %', p_order_item_id;
  END IF;
  
  RAISE NOTICE 'Sales analytics return status updated for order item: %', p_order_item_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update sales analytics when refund status changes
CREATE OR REPLACE FUNCTION public.update_sales_analytics_refund_status(
  p_order_item_id UUID,
  p_refund_amount NUMERIC,
  p_refund_status public.refund_status_enum
)
RETURNS VOID AS $$
DECLARE
  v_is_refunded BOOLEAN := false;
BEGIN
  -- Determine if refund is completed
  v_is_refunded := (p_refund_status = 'completed');
  
  UPDATE public.sales_analytics
  SET 
    is_refunded = v_is_refunded,
    refund_amount = CASE WHEN v_is_refunded THEN p_refund_amount ELSE 0 END,
    refund_status = p_refund_status,
    refunded_at = CASE WHEN v_is_refunded THEN now() ELSE NULL END,
    sale_status = CASE 
      WHEN v_is_refunded THEN 'refunded'
      WHEN is_returned THEN 'returned'
      ELSE 'completed' 
    END,
    updated_at = now()
  WHERE order_item_id = p_order_item_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sales analytics record not found for order item: %', p_order_item_id;
  END IF;
  
  RAISE NOTICE 'Sales analytics refund status updated for order item: %', p_order_item_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- TRIGGER FUNCTIONS
-- ===================================

-- Trigger function for order delivery status changes
CREATE OR REPLACE FUNCTION public.handle_delivery_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- When delivery status changes to 'delivered', create sales analytics record
  IF NEW.delivery_status = 'delivered' AND (OLD.delivery_status IS NULL OR OLD.delivery_status != 'delivered') THEN
    IF NEW.order_item_id IS NOT NULL THEN
      PERFORM public.create_sales_analytics_record(NEW.order_item_id);
    END IF;
  END IF;
  
  -- When delivery status changes from 'delivered' to 'returned_to_sender' or other return statuses
  IF OLD.delivery_status = 'delivered' AND NEW.delivery_status IN ('returned_to_sender', 'cancelled') THEN
    IF NEW.order_item_id IS NOT NULL THEN
      PERFORM public.update_sales_analytics_return_status(
        NEW.order_item_id, 
        true, 
        CASE 
          WHEN NEW.delivery_status = 'returned_to_sender' THEN 'Returned to sender'
          WHEN NEW.delivery_status = 'cancelled' THEN 'Delivery cancelled'
          ELSE 'Other'
        END
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger function for refund status changes
CREATE OR REPLACE FUNCTION public.handle_refund_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- When refund status changes, update sales analytics
  IF NEW.refund_status != OLD.refund_status OR OLD.refund_status IS NULL THEN
    PERFORM public.update_sales_analytics_refund_status(
      NEW.order_item_id,
      NEW.refund_amount,
      NEW.refund_status
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ===================================
-- TRIGGERS
-- ===================================

-- Trigger for order delivery status changes
CREATE TRIGGER trigger_handle_delivery_status_change
  AFTER UPDATE ON public.order_delivery
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_delivery_status_change();

-- Trigger for refund status changes
CREATE TRIGGER trigger_handle_refund_status_change
  AFTER UPDATE ON public.refunds
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_refund_status_change();

-- ===================================
-- VENDOR ANALYTICS VIEWS
-- ===================================

-- Comprehensive vendor sales analytics view
CREATE OR REPLACE VIEW public.vendor_sales_analytics AS
SELECT 
  sa.shop_id,
  s.shop_name,
  
  -- Time periods
  DATE_TRUNC('day', sa.delivered_at) as sale_date,
  DATE_TRUNC('week', sa.delivered_at) as sale_week,
  DATE_TRUNC('month', sa.delivered_at) as sale_month,
  DATE_TRUNC('year', sa.delivered_at) as sale_year,
  
  -- Revenue metrics
  COUNT(*) as total_orders,
  SUM(sa.quantity) as total_units_sold,
  SUM(sa.total_revenue) as total_revenue,
  SUM(sa.total_item_price) as total_item_revenue,
  SUM(sa.order_shipping_amount) as total_shipping_revenue,
  SUM(sa.order_tax_amount) as total_tax_collected,
  SUM(sa.item_discount_amount) as total_discounts_given,
  AVG(sa.total_revenue) as average_order_value,
  
  -- Return and refund metrics
  COUNT(*) FILTER (WHERE sa.is_returned = true) as total_returns,
  COUNT(*) FILTER (WHERE sa.is_refunded = true) as total_refunds,
  SUM(sa.refund_amount) as total_refund_amount,
  ROUND((COUNT(*) FILTER (WHERE sa.is_returned = true)::NUMERIC / COUNT(*)) * 100, 2) as return_rate_percentage,
  ROUND((COUNT(*) FILTER (WHERE sa.is_refunded = true)::NUMERIC / COUNT(*)) * 100, 2) as refund_rate_percentage,
  
  -- Product analytics
  MODE() WITHIN GROUP (ORDER BY sa.product_category) as top_selling_category,
  MODE() WITHIN GROUP (ORDER BY sa.listing_id) as top_selling_listing_id,
  
  -- Customer analytics
  COUNT(DISTINCT sa.customer_id) as unique_customers,
  
  -- Geographic analytics
  MODE() WITHIN GROUP (ORDER BY sa.delivery_region) as top_selling_region,
  COUNT(DISTINCT sa.delivery_region) as regions_served,
  
  -- Payment analytics
  COUNT(*) FILTER (WHERE sa.payment_mode = 'cod') as cod_orders,
  COUNT(*) FILTER (WHERE sa.payment_mode != 'cod') as online_payment_orders,
  ROUND((COUNT(*) FILTER (WHERE sa.payment_mode = 'cod')::NUMERIC / COUNT(*)) * 100, 2) as cod_percentage,
  
  -- Operational metrics
  COUNT(*) FILTER (WHERE sa.delivery_mode = 'express') as express_deliveries,
  COUNT(*) FILTER (WHERE sa.delivery_mode = 'standard') as standard_deliveries
  
FROM public.sales_analytics sa
JOIN public.shops s ON sa.shop_id = s.id
WHERE sa.sale_status IN ('completed', 'returned', 'refunded')
GROUP BY 
  sa.shop_id, 
  s.shop_name,
  DATE_TRUNC('day', sa.delivered_at),
  DATE_TRUNC('week', sa.delivered_at),
  DATE_TRUNC('month', sa.delivered_at),
  DATE_TRUNC('year', sa.delivered_at);

-- Top selling products view for vendors
CREATE OR REPLACE VIEW public.vendor_top_products AS
SELECT 
  sa.shop_id,
  sa.listing_id,
  sa.product_title,
  sa.product_category,
  COUNT(*) as total_orders,
  SUM(sa.quantity) as total_units_sold,
  SUM(sa.total_revenue) as total_revenue,
  AVG(sa.total_revenue) as average_order_value,
  COUNT(*) FILTER (WHERE sa.is_returned = true) as total_returns,
  COUNT(*) FILTER (WHERE sa.is_refunded = true) as total_refunds,
  ROUND((COUNT(*) FILTER (WHERE sa.is_returned = true)::NUMERIC / COUNT(*)) * 100, 2) as return_rate_percentage
FROM public.sales_analytics sa
WHERE sa.sale_status IN ('completed', 'returned', 'refunded')
GROUP BY 
  sa.shop_id, 
  sa.listing_id, 
  sa.product_title, 
  sa.product_category
ORDER BY total_revenue DESC;

-- Regional sales performance view
CREATE OR REPLACE VIEW public.vendor_regional_sales AS
SELECT 
  sa.shop_id,
  sa.delivery_region,
  sa.delivery_country,
  COUNT(*) as total_orders,
  SUM(sa.quantity) as total_units_sold,
  SUM(sa.total_revenue) as total_revenue,
  AVG(sa.total_revenue) as average_order_value,
  COUNT(DISTINCT sa.customer_id) as unique_customers,
  COUNT(*) FILTER (WHERE sa.payment_mode = 'cod') as cod_orders,
  ROUND((COUNT(*) FILTER (WHERE sa.payment_mode = 'cod')::NUMERIC / COUNT(*)) * 100, 2) as cod_percentage
FROM public.sales_analytics sa
WHERE sa.sale_status IN ('completed', 'returned', 'refunded')
GROUP BY 
  sa.shop_id, 
  sa.delivery_region, 
  sa.delivery_country
ORDER BY total_revenue DESC;

-- ===================================
-- ROW LEVEL SECURITY (RLS)
-- ===================================

-- Enable RLS on sales analytics table
ALTER TABLE public.sales_analytics ENABLE ROW LEVEL SECURITY;

-- Vendors can only view their own sales analytics
CREATE POLICY "Vendors can view own sales analytics" ON public.sales_analytics
  FOR SELECT USING (
    shop_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- Admins can view all sales analytics
CREATE POLICY "Admins can view all sales analytics" ON public.sales_analytics
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- System can insert/update sales analytics (for triggers)
CREATE POLICY "System can manage sales analytics" ON public.sales_analytics
  FOR ALL USING (true);

-- ===================================
-- GRANT PERMISSIONS
-- ===================================

-- Grant permissions on new table and functions
GRANT ALL ON public.sales_analytics TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_sales_analytics_record(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_sales_analytics_return_status(UUID, BOOLEAN, VARCHAR) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_sales_analytics_refund_status(UUID, NUMERIC, public.refund_status_enum) TO authenticated;

-- Grant select permissions on views
GRANT SELECT ON public.vendor_sales_analytics TO authenticated;
GRANT SELECT ON public.vendor_top_products TO authenticated;
GRANT SELECT ON public.vendor_regional_sales TO authenticated;

-- ===================================
-- COMMENTS FOR DOCUMENTATION
-- ===================================

COMMENT ON TABLE public.sales_analytics IS 'Sales analytics table storing snapshot data for vendor sales analysis. Records are created when orders are delivered and updated for returns/refunds.';

COMMENT ON COLUMN public.sales_analytics.order_item_id IS 'Primary key reference to order_items table';
COMMENT ON COLUMN public.sales_analytics.total_revenue IS 'Item revenue after discount (total_item_price - item_discount_amount)';
COMMENT ON COLUMN public.sales_analytics.order_subtotal_amount IS 'Snapshot of order subtotal amount from orders table';
COMMENT ON COLUMN public.sales_analytics.order_shipping_amount IS 'Snapshot of order shipping amount from orders table';
COMMENT ON COLUMN public.sales_analytics.order_tax_amount IS 'Snapshot of order tax amount from orders table';
COMMENT ON COLUMN public.sales_analytics.order_discount_amount IS 'Snapshot of order discount amount from orders table';
COMMENT ON COLUMN public.sales_analytics.order_total_amount IS 'Snapshot of order total amount from orders table';
COMMENT ON COLUMN public.sales_analytics.variation_details IS 'Product variation details like size, color, material stored as JSON';
COMMENT ON COLUMN public.sales_analytics.delivery_region IS 'State/Province extracted from delivery address JSON';
COMMENT ON COLUMN public.sales_analytics.sale_status IS 'Current status: completed, returned, refunded, disputed';

COMMENT ON FUNCTION public.create_sales_analytics_record(UUID) IS 'Creates sales analytics record when order item is delivered';
COMMENT ON FUNCTION public.update_sales_analytics_return_status(UUID, BOOLEAN, VARCHAR) IS 'Updates return status in sales analytics';
COMMENT ON FUNCTION public.update_sales_analytics_refund_status(UUID, NUMERIC, public.refund_status_enum) IS 'Updates refund status in sales analytics';

COMMENT ON VIEW public.vendor_sales_analytics IS 'Comprehensive vendor sales analytics with revenue, returns, and operational metrics';
COMMENT ON VIEW public.vendor_top_products IS 'Top selling products by revenue for each vendor';
COMMENT ON VIEW public.vendor_regional_sales IS 'Regional sales performance breakdown for vendors';
