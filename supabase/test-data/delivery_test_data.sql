/**
 * Test Data Script for Delivery Management
 * Run this in Supabase SQL Editor to create sample data for testing
 * 
 * NOTE: Replace YOUR_SHOP_ID with your actual shop ID from shops table
 */

-- ============================================
-- STEP 1: Find your shop ID
-- ============================================
-- Run this first to get your shop ID:
-- SELECT id, name, owner_id FROM shops WHERE owner_id = auth.uid();
-- Copy the 'id' value and replace YOUR_SHOP_ID below

-- ============================================
-- STEP 2: Create Sample Custom Shipping Partner
-- ============================================

-- First, create a shipping provider entry
INSERT INTO shipping_providers (
    shop_id,
    provider_type,
    provider_name,
    is_active,
    is_primary,
    priority,
    configuration
) VALUES (
    'YOUR_SHOP_ID'::uuid,  -- Replace with your shop ID
    'custom',
    'Local Express Couriers',
    true,
    false,
    10,
    '{}'::jsonb
) RETURNING id;

-- Get the provider ID from above and use it below
-- Replace PROVIDER_ID with the returned id

INSERT INTO custom_shipping_partners (
    shipping_provider_id,
    shop_id,
    partner_name,
    contact_person,
    phone,
    email,
    website,
    tracking_url_template,
    pickup_address,
    service_areas,
    is_verified
) VALUES (
    'PROVIDER_ID'::uuid,  -- Replace with provider ID from above
    'YOUR_SHOP_ID'::uuid,  -- Replace with your shop ID
    'Local Express Couriers',
    'Rajesh Kumar',
    '+91 9876543210',
    'contact@localexpress.com',
    'https://localexpress.com',
    'https://track.localexpress.com/?tracking={TRACKING_NUMBER}',
    '{
        "address_line1": "123 Delivery Street",
        "address_line2": "Near Main Market",
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400001",
        "country": "India"
    }'::jsonb,
    '["Mumbai", "Navi Mumbai", "Thane"]'::jsonb,
    false
);

-- ============================================
-- STEP 3: Create Sample Shipping Rates
-- ============================================

-- Local Zone (same city)
INSERT INTO shipping_rates (
    shipping_provider_id,
    shop_id,
    zone_name,
    zone_type,
    min_weight,
    max_weight,
    base_price,
    per_kg_price,
    currency,
    delivery_days_min,
    delivery_days_max,
    is_active
) VALUES (
    'PROVIDER_ID'::uuid,  -- Replace with provider ID
    'YOUR_SHOP_ID'::uuid,  -- Replace with your shop ID
    'Local Zone - Mumbai',
    'local',
    0,
    5,
    50.00,
    10.00,
    'INR',
    1,
    2,
    true
);

-- Domestic Zone (within state)
INSERT INTO shipping_rates (
    shipping_provider_id,
    shop_id,
    zone_name,
    zone_type,
    min_weight,
    max_weight,
    base_price,
    per_kg_price,
    currency,
    delivery_days_min,
    delivery_days_max,
    states,
    is_active
) VALUES (
    'PROVIDER_ID'::uuid,  -- Replace with provider ID
    'YOUR_SHOP_ID'::uuid,  -- Replace with your shop ID
    'Domestic Zone - Maharashtra',
    'domestic',
    0,
    10,
    100.00,
    15.00,
    'INR',
    2,
    4,
    '["Maharashtra"]'::jsonb,
    true
);

-- National Zone (all India)
INSERT INTO shipping_rates (
    shipping_provider_id,
    shop_id,
    zone_name,
    zone_type,
    min_weight,
    max_weight,
    base_price,
    per_kg_price,
    currency,
    delivery_days_min,
    delivery_days_max,
    is_active
) VALUES (
    'PROVIDER_ID'::uuid,  -- Replace with provider ID
    'YOUR_SHOP_ID'::uuid,  -- Replace with your shop ID
    'National Zone - All India',
    'domestic',
    0,
    20,
    150.00,
    20.00,
    'INR',
    3,
    7,
    true
);

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Check created providers
SELECT 
    sp.id,
    sp.provider_name,
    sp.provider_type,
    sp.is_active,
    sp.is_primary,
    sp.created_at
FROM shipping_providers sp
WHERE sp.shop_id = 'YOUR_SHOP_ID'::uuid
ORDER BY sp.created_at DESC;

-- Check custom partners
SELECT 
    csp.*
FROM custom_shipping_partners csp
WHERE csp.shop_id = 'YOUR_SHOP_ID'::uuid
ORDER BY csp.created_at DESC;

-- Check shipping rates
SELECT 
    sr.zone_name,
    sr.zone_type,
    sr.base_price,
    sr.per_kg_price,
    sr.currency,
    sr.delivery_days_min || '-' || sr.delivery_days_max as delivery_days
FROM shipping_rates sr
WHERE sr.shop_id = 'YOUR_SHOP_ID'::uuid
ORDER BY sr.zone_type, sr.base_price;

-- ============================================
-- CLEANUP QUERIES (if needed)
-- ============================================

-- Delete test data (CAUTION: This will delete all shipping data for your shop)
/*
DELETE FROM shipping_rates WHERE shop_id = 'YOUR_SHOP_ID'::uuid;
DELETE FROM custom_shipping_partners WHERE shop_id = 'YOUR_SHOP_ID'::uuid;
DELETE FROM shipping_providers WHERE shop_id = 'YOUR_SHOP_ID'::uuid;
*/
