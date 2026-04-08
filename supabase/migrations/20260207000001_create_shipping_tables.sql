-- Migration: Create Shipping and Delivery Management Tables
-- Description: Tables for Shiprocket integration and custom shipping providers
-- Created: 2026-02-07

-- =====================================================
-- 1. Shipping Providers Table
-- =====================================================
CREATE TABLE IF NOT EXISTS shipping_providers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    provider_type VARCHAR(50) NOT NULL CHECK (provider_type IN ('shiprocket', 'custom')),
    provider_name VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT false,
    is_primary BOOLEAN DEFAULT false,
    priority INTEGER DEFAULT 0,
    configuration JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(shop_id, provider_name)
);

-- =====================================================
-- 2. Shiprocket Configuration Table
-- =====================================================
CREATE TABLE IF NOT EXISTS shiprocket_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE UNIQUE,
    email VARCHAR(255) NOT NULL,
    password_encrypted TEXT,
    api_token TEXT,
    token_expiry TIMESTAMPTZ,
    channel_id INTEGER,
    pickup_location_id INTEGER,
    company_id INTEGER,
    is_connected BOOLEAN DEFAULT false,
    auto_ship_enabled BOOLEAN DEFAULT false,
    webhook_configured BOOLEAN DEFAULT false,
    last_sync_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 3. Custom Shipping Partners Table
-- =====================================================
CREATE TABLE IF NOT EXISTS custom_shipping_partners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shipping_provider_id UUID NOT NULL REFERENCES shipping_providers(id) ON DELETE CASCADE,
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    partner_name VARCHAR(255) NOT NULL,
    contact_person VARCHAR(255),
    phone VARCHAR(50),
    email VARCHAR(255),
    website VARCHAR(500),
    tracking_url_template VARCHAR(500),
    api_endpoint VARCHAR(500),
    api_key_encrypted TEXT,
    pickup_address JSONB,
    service_areas JSONB DEFAULT '[]',
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 4. Shipping Rates Table
-- =====================================================
CREATE TABLE IF NOT EXISTS shipping_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shipping_provider_id UUID NOT NULL REFERENCES shipping_providers(id) ON DELETE CASCADE,
    shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    zone_name VARCHAR(255) NOT NULL,
    zone_type VARCHAR(50) CHECK (zone_type IN ('local', 'domestic', 'international')),
    min_weight DECIMAL(10, 2) DEFAULT 0,
    max_weight DECIMAL(10, 2),
    base_price DECIMAL(10, 2) NOT NULL,
    per_kg_price DECIMAL(10, 2) DEFAULT 0,
    currency VARCHAR(10) DEFAULT 'INR',
    delivery_days_min INTEGER DEFAULT 2,
    delivery_days_max INTEGER DEFAULT 7,
    states JSONB DEFAULT '[]',
    pincodes JSONB DEFAULT '[]',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 5. Extend Order Delivery Table for Shipping Integration
-- =====================================================
-- Note: Using existing order_delivery table from 020_create_orders_and_commerce_schema.sql
-- Adding Shiprocket and shipping provider specific fields

-- Add shipping provider integration columns
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS shipping_provider_id UUID REFERENCES shipping_providers(id);
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS shiprocket_order_id VARCHAR(255);
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS shipment_id VARCHAR(255);
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS awb_code VARCHAR(255);
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS courier_service_name VARCHAR(255);
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS manifest_url TEXT;
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS label_url TEXT;
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS invoice_url TEXT;
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS weight_actual DECIMAL(10, 2);
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS dimensions_actual JSONB;
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS shipping_cost DECIMAL(10, 2);
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS pickup_scheduled_date TIMESTAMPTZ;
ALTER TABLE public.order_delivery ADD COLUMN IF NOT EXISTS status_history JSONB DEFAULT '[]';

-- Create index for shipping provider lookups
CREATE INDEX IF NOT EXISTS idx_order_delivery_shipping_provider ON public.order_delivery(shipping_provider_id);
CREATE INDEX IF NOT EXISTS idx_order_delivery_shiprocket_order ON public.order_delivery(shiprocket_order_id) WHERE shiprocket_order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_order_delivery_shipment_id ON public.order_delivery(shipment_id) WHERE shipment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_order_delivery_awb ON public.order_delivery(awb_code) WHERE awb_code IS NOT NULL;

-- =====================================================
-- 6. Shipping Webhooks Log Table
-- =====================================================
CREATE TABLE IF NOT EXISTS shipping_webhooks_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    shop_id UUID REFERENCES shops(id) ON DELETE CASCADE,
    order_delivery_id UUID REFERENCES order_delivery(id) ON DELETE CASCADE,
    provider_type VARCHAR(50),
    event_type VARCHAR(100),
    payload JSONB,
    processed BOOLEAN DEFAULT false,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- Indexes for Performance
-- =====================================================
CREATE INDEX idx_shipping_providers_shop ON shipping_providers(shop_id);
CREATE INDEX idx_shipping_providers_active ON shipping_providers(shop_id, is_active);
CREATE INDEX idx_shiprocket_config_shop ON shiprocket_config(shop_id);
CREATE INDEX idx_custom_partners_shop ON custom_shipping_partners(shop_id);
CREATE INDEX idx_shipping_rates_shop ON shipping_rates(shop_id);
CREATE INDEX idx_shipping_rates_active ON shipping_rates(shop_id, is_active);
CREATE INDEX idx_shipping_webhooks_shop ON shipping_webhooks_log(shop_id);
CREATE INDEX idx_shipping_webhooks_processed ON shipping_webhooks_log(processed);

-- =====================================================
-- RLS Policies
-- =====================================================

-- Enable RLS
ALTER TABLE shipping_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE shiprocket_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_shipping_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_webhooks_log ENABLE ROW LEVEL SECURITY;

-- Shipping Providers Policies
CREATE POLICY "Vendors can view their shop's shipping providers"
    ON shipping_providers FOR SELECT
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can insert shipping providers for their shop"
    ON shipping_providers FOR INSERT
    WITH CHECK (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can update their shop's shipping providers"
    ON shipping_providers FOR UPDATE
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can delete their shop's shipping providers"
    ON shipping_providers FOR DELETE
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

-- Shiprocket Config Policies
CREATE POLICY "Vendors can view their shiprocket config"
    ON shiprocket_config FOR SELECT
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can insert shiprocket config"
    ON shiprocket_config FOR INSERT
    WITH CHECK (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can update their shiprocket config"
    ON shiprocket_config FOR UPDATE
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

-- Custom Shipping Partners Policies
CREATE POLICY "Vendors can view their custom partners"
    ON custom_shipping_partners FOR SELECT
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can insert custom partners"
    ON custom_shipping_partners FOR INSERT
    WITH CHECK (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can update their custom partners"
    ON custom_shipping_partners FOR UPDATE
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can delete their custom partners"
    ON custom_shipping_partners FOR DELETE
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

-- Shipping Rates Policies
CREATE POLICY "Vendors can view their shipping rates"
    ON shipping_rates FOR SELECT
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can insert shipping rates"
    ON shipping_rates FOR INSERT
    WITH CHECK (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can update their shipping rates"
    ON shipping_rates FOR UPDATE
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Vendors can delete their shipping rates"
    ON shipping_rates FOR DELETE
    USING (
        shop_id IN (
            SELECT id FROM shops WHERE user_id = auth.uid()
        )
    );

-- Service role can do everything (for webhooks and automation)
CREATE POLICY "Service role full access on shipping_providers"
    ON shipping_providers FOR ALL
    USING (auth.jwt()->>'role' = 'service_role')
    WITH CHECK (auth.jwt()->>'role' = 'service_role');

CREATE POLICY "Service role full access on shipping_webhooks_log"
    ON shipping_webhooks_log FOR ALL
    USING (auth.jwt()->>'role' = 'service_role')
    WITH CHECK (auth.jwt()->>'role' = 'service_role');

-- =====================================================
-- Triggers for updated_at
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_shipping_providers_updated_at
    BEFORE UPDATE ON shipping_providers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shiprocket_config_updated_at
    BEFORE UPDATE ON shiprocket_config
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_custom_shipping_partners_updated_at
    BEFORE UPDATE ON custom_shipping_partners
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shipping_rates_updated_at
    BEFORE UPDATE ON shipping_rates
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- Comments for documentation
-- =====================================================
COMMENT ON TABLE shipping_providers IS 'Main table for all shipping providers (Shiprocket, custom)';
COMMENT ON TABLE shiprocket_config IS 'Shiprocket API configuration and credentials';
COMMENT ON TABLE custom_shipping_partners IS 'Custom/own shipping partner details';
COMMENT ON TABLE shipping_rates IS 'Shipping rates by zone, weight, and provider';
COMMENT ON TABLE shipping_webhooks_log IS 'Logs all incoming webhooks from shipping providers';

-- =====================================================
-- 6. Notification Templates for Shipping Events
-- =====================================================

-- Insert notification templates for shipping events
INSERT INTO notification_templates (
    template_key,
    platform,
    category,
    title_template,
    message_template,
    action_url_template,
    default_channels,
    default_priority,
    variables_schema,
    is_active
) VALUES 
(
    'shiprocket_connected',
    'marketplace',
    'shipping',
    'Shiprocket Connected Successfully! 🚀',
    'Your Shiprocket account has been successfully connected. You can now manage shipments and track deliveries seamlessly.',
    '/vendor/delivery',
    ARRAY['in_app', 'push'],
    3,
    '{"company_id": "string", "email": "string"}'::jsonb,
    true
),
(
    'shiprocket_disconnected',
    'marketplace',
    'shipping',
    'Shiprocket Disconnected',
    'Your Shiprocket account has been disconnected. Orders will not be automatically synced until you reconnect.',
    '/vendor/delivery',
    ARRAY['in_app', 'push', 'email'],
    2,
    '{}'::jsonb,
    true
),
(
    'custom_partner_added',
    'marketplace',
    'shipping',
    'Custom Shipping Partner Added',
    'Your custom shipping partner "{{partner_name}}" has been added successfully.',
    '/vendor/delivery',
    ARRAY['in_app'],
    4,
    '{"partner_name": "string"}'::jsonb,
    true
),
(
    'shipment_created',
    'marketplace',
    'shipping',
    'Shipment Created for Order #{{order_number}}',
    'A shipment has been created for your order. Tracking Number: {{tracking_number}}',
    '/vendor/orders/{{order_id}}',
    ARRAY['in_app', 'push', 'email'],
    3,
    '{"order_number": "string", "order_id": "string", "tracking_number": "string"}'::jsonb,
    true
),
(
    'shipment_picked_up',
    'marketplace',
    'shipping',
    'Order #{{order_number}} Picked Up',
    'Your shipment has been picked up by {{courier_name}} and is on its way.',
    '/tracking/{{tracking_number}}',
    ARRAY['in_app', 'push'],
    3,
    '{"order_number": "string", "courier_name": "string", "tracking_number": "string"}'::jsonb,
    true
),
(
    'shipment_in_transit',
    'marketplace',
    'shipping',
    'Order #{{order_number}} In Transit',
    'Your package is on its way and will be delivered by {{estimated_delivery}}.',
    '/tracking/{{tracking_number}}',
    ARRAY['in_app'],
    4,
    '{"order_number": "string", "estimated_delivery": "string", "tracking_number": "string"}'::jsonb,
    true
),
(
    'shipment_out_for_delivery',
    'marketplace',
    'shipping',
    'Order #{{order_number}} Out for Delivery! 📦',
    'Your package is out for delivery today. Please be available to receive it.',
    '/tracking/{{tracking_number}}',
    ARRAY['in_app', 'push', 'sms'],
    2,
    '{"order_number": "string", "tracking_number": "string"}'::jsonb,
    true
),
(
    'shipment_delivered',
    'marketplace',
    'shipping',
    'Order #{{order_number}} Delivered! ✅',
    'Your order has been successfully delivered. Thank you for shopping with us!',
    '/orders/{{order_id}}',
    ARRAY['in_app', 'push', 'email'],
    2,
    '{"order_number": "string", "order_id": "string"}'::jsonb,
    true
)
ON CONFLICT (template_key) DO UPDATE SET
    title_template = EXCLUDED.title_template,
    message_template = EXCLUDED.message_template,
    action_url_template = EXCLUDED.action_url_template,
    default_channels = EXCLUDED.default_channels,
    updated_at = NOW()