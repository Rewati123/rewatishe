-- Migration: 019_create_taxes_and_delivery_schema.sql
-- Description: Create comprehensive tax system and delivery infrastructure for marketplace
-- Dependencies: 018_create_listing_images_bucket.sql

-- ===================================
-- TAX SYSTEM TABLES
-- ===================================

-- Tax Categories Table
CREATE TABLE public.tax_categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category_name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN DEFAULT true NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Tax Rates Table (Regional tax configuration)
CREATE TABLE public.taxes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tax_category_id UUID REFERENCES public.tax_categories(id) ON DELETE RESTRICT NOT NULL,
  
  -- Geographic scope
  country VARCHAR(3) NOT NULL, -- ISO 3166-1 alpha-3
  state_province VARCHAR(100),
  city VARCHAR(100),
  postal_code_pattern VARCHAR(20), -- Pattern matching for postal codes
  
  -- Tax details
  tax_name VARCHAR(100) NOT NULL, -- "GST", "VAT", "Sales Tax", etc.
  tax_type VARCHAR(20) NOT NULL CHECK (tax_type IN ('percentage', 'fixed', 'tiered')),
  tax_rate NUMERIC(8,4) NOT NULL CHECK (tax_rate >= 0), -- Percentage or fixed amount
  
  -- Tax scope
  applies_to_shipping BOOLEAN DEFAULT false NOT NULL,
  applies_to_digital BOOLEAN DEFAULT true NOT NULL,
  applies_to_physical BOOLEAN DEFAULT true NOT NULL,
  applies_to_services BOOLEAN DEFAULT true NOT NULL,
  
  -- Thresholds
  minimum_taxable_amount NUMERIC(12,2) DEFAULT 0,
  maximum_taxable_amount NUMERIC(12,2),
  
  -- Validity
  effective_from TIMESTAMPTZ DEFAULT now() NOT NULL,
  effective_until TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true NOT NULL,
  
  -- Metadata
  tax_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_tax_rate CHECK (
    (tax_type = 'percentage' AND tax_rate <= 100) OR 
    (tax_type = 'fixed' AND tax_rate >= 0) OR
    tax_type = 'tiered'
  ),
  CONSTRAINT valid_effective_dates CHECK (
    effective_until IS NULL OR effective_until > effective_from
  ),
  CONSTRAINT valid_taxable_amounts CHECK (
    maximum_taxable_amount IS NULL OR maximum_taxable_amount > minimum_taxable_amount
  )
);

-- Tiered Tax Rates (for complex tax structures)
CREATE TABLE public.tax_tiers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  tax_id UUID REFERENCES public.taxes(id) ON DELETE CASCADE NOT NULL,
  
  -- Tier definition
  tier_order INTEGER NOT NULL,
  min_amount NUMERIC(12,2) NOT NULL,
  max_amount NUMERIC(12,2),
  tier_rate NUMERIC(8,4) NOT NULL CHECK (tier_rate >= 0),
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT unique_tier_per_tax UNIQUE (tax_id, tier_order),
  CONSTRAINT valid_tier_amounts CHECK (
    max_amount IS NULL OR max_amount > min_amount
  )
);

-- ===================================
-- LISTING DELIVERY PROFILES (Enhanced)
-- ===================================

-- Enhanced delivery profiles with comprehensive shipping options
CREATE TABLE public.listing_delivery_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  
  -- Profile information
  profile_name VARCHAR(100) NOT NULL,
  is_primary BOOLEAN DEFAULT false NOT NULL,
  
  -- Shipping methods available for this listing
  shipping_methods JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of shipping method objects
  
  -- Processing time
  processing_time_min INTEGER DEFAULT 1 NOT NULL CHECK (processing_time_min >= 0),
  processing_time_max INTEGER DEFAULT 3 NOT NULL CHECK (processing_time_max >= processing_time_min),
  processing_time_unit VARCHAR(10) DEFAULT 'days' CHECK (processing_time_unit IN ('hours', 'days', 'weeks')),
  
  -- Shipping origin
  origin_address_id UUID REFERENCES public.addresses(id) ON DELETE SET NULL,
  origin_country VARCHAR(3) NOT NULL,
  
  -- Delivery restrictions
  ships_to_countries TEXT[] DEFAULT ARRAY['IN'], -- ISO country codes
  excluded_regions TEXT[] DEFAULT ARRAY[]::TEXT[], -- Excluded postal codes/regions
  
  -- Special handling
  requires_signature BOOLEAN DEFAULT false,
  is_fragile BOOLEAN DEFAULT false,
  requires_adult_signature BOOLEAN DEFAULT false,
  
  -- Insurance and tracking
  insurance_available BOOLEAN DEFAULT true,
  tracking_available BOOLEAN DEFAULT true,
  
  -- Delivery metadata
  delivery_metadata JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  -- Status
  is_active BOOLEAN DEFAULT true NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_profile_name CHECK (length(trim(profile_name)) >= 2),
  CONSTRAINT valid_processing_time CHECK (processing_time_max >= processing_time_min),
  CONSTRAINT valid_ships_to_countries CHECK (array_length(ships_to_countries, 1) > 0)
);

-- -- Shipping Methods Master Table
-- CREATE TABLE public.shipping_methods (
--   id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  
--   -- Method details
--   method_name VARCHAR(100) NOT NULL UNIQUE,
--   method_code VARCHAR(50) NOT NULL UNIQUE, -- "standard", "express", "overnight", "pickup"
--   description TEXT,
  
--   -- Carrier information
--   carrier_name VARCHAR(100), -- "India Post", "BlueDart", "Delhivery", etc.
--   carrier_code VARCHAR(50),
  
--   -- Method characteristics
--   is_express BOOLEAN DEFAULT false,
--   is_tracked BOOLEAN DEFAULT true,
--   requires_pickup BOOLEAN DEFAULT false, -- Customer pickup
  
--   -- Estimated delivery
--   min_delivery_days INTEGER NOT NULL DEFAULT 1,
--   max_delivery_days INTEGER NOT NULL DEFAULT 7,
  
--   -- Availability
--   available_countries TEXT[] DEFAULT ARRAY['IN'],
--   is_active BOOLEAN DEFAULT true NOT NULL,
  
--   -- Timestamps
--   created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
--   updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
--   -- Constraints
--   CONSTRAINT valid_delivery_days CHECK (max_delivery_days >= min_delivery_days)
-- );

-- Listing Return Policies (Enhanced)
CREATE TABLE public.listing_return_policy (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  
  -- Policy basics
  policy_name VARCHAR(100) NOT NULL,
  is_primary BOOLEAN DEFAULT false NOT NULL,
  
  -- Return window
  return_window_days INTEGER NOT NULL DEFAULT 30 CHECK (return_window_days >= 0),
  exchange_window_days INTEGER DEFAULT 30 CHECK (exchange_window_days >= 0),
  
  -- What's accepted
  accepts_returns BOOLEAN DEFAULT true NOT NULL,
  accepts_exchanges BOOLEAN DEFAULT true NOT NULL,
  accepts_cancellations BOOLEAN DEFAULT true NOT NULL,
  
  -- Cancellation policy
  cancellation_window_hours INTEGER DEFAULT 24 CHECK (cancellation_window_hours >= 0),
  
  -- Return conditions
  condition_requirements TEXT NOT NULL DEFAULT 'Item must be unused and in original condition',
  original_packaging_required BOOLEAN DEFAULT true,
  tags_labels_required BOOLEAN DEFAULT true,
  
  -- Return shipping
  return_shipping_paid_by VARCHAR(20) DEFAULT 'buyer' CHECK (return_shipping_paid_by IN ('buyer', 'seller', 'shared')),
  free_return_shipping_threshold NUMERIC(10,2), -- Free return shipping above this amount
  
  -- Restocking fees
  restocking_fee_percentage NUMERIC(5,2) DEFAULT 0 CHECK (restocking_fee_percentage >= 0 AND restocking_fee_percentage <= 100),
  restocking_fee_applies_to TEXT[] DEFAULT ARRAY[]::TEXT[], -- Condition when restocking fee applies
  
  -- Refund details
  refund_method VARCHAR(20) DEFAULT 'original' CHECK (refund_method IN ('original', 'credit', 'both')),
  refund_processing_days INTEGER DEFAULT 5 CHECK (refund_processing_days >= 1),
  
  -- Special cases
  final_sale_items TEXT[] DEFAULT ARRAY[]::TEXT[], -- Categories that are final sale
  no_return_reasons TEXT[] DEFAULT ARRAY[]::TEXT[], -- When returns are not accepted
  
  -- Policy text
  policy_details TEXT NOT NULL,
  
  -- Status
  is_active BOOLEAN DEFAULT true NOT NULL,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Constraints
  CONSTRAINT valid_policy_name CHECK (length(trim(policy_name)) >= 2),
  CONSTRAINT valid_exchange_window CHECK (
    NOT accepts_exchanges OR exchange_window_days > 0
  ),
  CONSTRAINT valid_return_window CHECK (
    NOT accepts_returns OR return_window_days > 0
  )
);

-- ===================================
-- INDEXES FOR PERFORMANCE
-- ===================================

-- Tax system indexes
CREATE INDEX idx_taxes_country_state ON public.taxes(country, state_province);
CREATE INDEX idx_taxes_category_active ON public.taxes(tax_category_id, is_active) WHERE is_active = true;
CREATE INDEX idx_taxes_effective_dates ON public.taxes(effective_from, effective_until);
CREATE INDEX idx_taxes_applies_to ON public.taxes(applies_to_physical, applies_to_digital, applies_to_services) WHERE is_active = true;

CREATE INDEX idx_tax_tiers_tax_id ON public.tax_tiers(tax_id);
CREATE INDEX idx_tax_tiers_amount_range ON public.tax_tiers(tax_id, min_amount, max_amount);

-- Delivery profiles indexes
CREATE INDEX idx_listing_delivery_profiles_listing_id ON public.listing_delivery_profiles(listing_id);
CREATE INDEX idx_listing_delivery_profiles_primary ON public.listing_delivery_profiles(listing_id, is_primary) WHERE is_primary = true;
CREATE INDEX idx_listing_delivery_profiles_active ON public.listing_delivery_profiles(is_active) WHERE is_active = true;
CREATE INDEX idx_listing_delivery_profiles_origin_country ON public.listing_delivery_profiles(origin_country);

-- Shipping methods indexes
CREATE INDEX idx_shipping_methods_active ON public.shipping_methods(is_active) WHERE is_active = true;
CREATE INDEX idx_shipping_methods_carrier ON public.shipping_methods(carrier_code);
CREATE INDEX idx_shipping_methods_express ON public.shipping_methods(is_express) WHERE is_express = true;

-- Return policy indexes
CREATE INDEX idx_listing_return_policy_listing_id ON public.listing_return_policy(listing_id);
CREATE INDEX idx_listing_return_policy_primary ON public.listing_return_policy(listing_id, is_primary) WHERE is_primary = true;
CREATE INDEX idx_listing_return_policy_active ON public.listing_return_policy(is_active) WHERE is_active = true;

-- ===================================
-- ROW LEVEL SECURITY (RLS)
-- ===================================

-- Enable RLS on new tables
ALTER TABLE public.tax_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_delivery_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_return_policy ENABLE ROW LEVEL SECURITY;

-- Tax system policies (Admin only for tax configuration)
CREATE POLICY "Admin can manage tax categories" ON public.tax_categories
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

CREATE POLICY "Admin can manage taxes" ON public.taxes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

CREATE POLICY "Admin can manage tax tiers" ON public.tax_tiers
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- Everyone can view active tax information
CREATE POLICY "Public can view active tax categories" ON public.tax_categories
  FOR SELECT USING (is_active = true);

CREATE POLICY "Public can view active taxes" ON public.taxes
  FOR SELECT USING (is_active = true AND (effective_until IS NULL OR effective_until > now()));

CREATE POLICY "Public can view tax tiers" ON public.tax_tiers
  FOR SELECT USING (
    tax_id IN (
      SELECT id FROM public.taxes 
      WHERE is_active = true AND (effective_until IS NULL OR effective_until > now())
    )
  );

-- Delivery profiles policies
CREATE POLICY "Users can manage own listing delivery profiles" ON public.listing_delivery_profiles
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

CREATE POLICY "Public can view active delivery profiles" ON public.listing_delivery_profiles
  FOR SELECT USING (
    is_active = true AND listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE l.is_active = true 
        AND l.listing_status = 'active'
        AND s.verified = true 
        AND s.is_active = true
    )
  );

-- Shipping methods policies
CREATE POLICY "Admin can manage shipping methods" ON public.shipping_methods
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

CREATE POLICY "Public can view active shipping methods" ON public.shipping_methods
  FOR SELECT USING (is_active = true);

-- Return policy policies
CREATE POLICY "Users can manage own listing return policies" ON public.listing_return_policy
  FOR ALL USING (
    listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE s.user_id = auth.uid()
    )
  );

CREATE POLICY "Public can view active return policies" ON public.listing_return_policy
  FOR SELECT USING (
    is_active = true AND listing_id IN (
      SELECT l.id FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE l.is_active = true 
        AND l.listing_status = 'active'
        AND s.verified = true 
        AND s.is_active = true
    )
  );

-- ===================================
-- SAMPLE DATA FOR TAX SYSTEM
-- ===================================

-- Insert tax categories
INSERT INTO public.tax_categories (category_name, description) VALUES 
('GST', 'Goods and Services Tax (India)'),
('VAT', 'Value Added Tax'),
('Sales Tax', 'State Sales Tax'),
('Digital Services Tax', 'Tax on digital services and products'),
('Import Duty', 'Import duty and customs');

-- Insert common Indian tax rates
INSERT INTO public.taxes (
  tax_category_id,
  country,
  state_province,
  tax_name,
  tax_type,
  tax_rate,
  applies_to_shipping,
  applies_to_digital,
  applies_to_physical,
  applies_to_services
) VALUES 
-- GST rates for India
(
  (SELECT id FROM public.tax_categories WHERE category_name = 'GST' LIMIT 1),
  'IND',
  NULL, -- Applies to all states
  'GST 18%',
  'percentage',
  18.0000,
  false,
  true,
  true,
  true
),
(
  (SELECT id FROM public.tax_categories WHERE category_name = 'GST' LIMIT 1),
  'IND',
  NULL,
  'GST 12%',
  'percentage',
  12.0000,
  false,
  false,
  true,
  false
),
(
  (SELECT id FROM public.tax_categories WHERE category_name = 'GST' LIMIT 1),
  'IND',
  NULL,
  'GST 5%',
  'percentage',
  5.0000,
  false,
  false,
  true,
  false
);

-- Insert common shipping methods
INSERT INTO public.shipping_methods (
  method_name,
  method_code,
  description,
  carrier_name,
  is_express,
  is_tracked,
  min_delivery_days,
  max_delivery_days
) VALUES 
('Standard Shipping', 'standard', 'Regular delivery within 5-7 business days', 'India Post', false, true, 5, 7),
('Express Shipping', 'express', 'Fast delivery within 2-3 business days', 'BlueDart', true, true, 2, 3),
('Overnight Delivery', 'overnight', 'Next business day delivery', 'FedEx', true, true, 1, 1),
('Economy Shipping', 'economy', 'Budget-friendly shipping within 7-10 days', 'Delhivery', false, true, 7, 10),
('Premium Express', 'premium', 'Same day or next day premium delivery', 'Swiggy Genie', true, true, 0, 1),
('Self Pickup', 'pickup', 'Customer picks up from shop location', null, false, false, 0, 0);

-- ===================================
-- COMMENTS FOR DOCUMENTATION
-- ===================================

COMMENT ON TABLE public.tax_categories IS 'Categories of taxes (GST, VAT, Sales Tax, etc.)';
COMMENT ON TABLE public.taxes IS 'Regional tax rates and configurations';
COMMENT ON TABLE public.tax_tiers IS 'Tiered tax rates for complex tax structures';
COMMENT ON TABLE public.listing_delivery_profiles IS 'Delivery profiles for each listing with shipping options';
COMMENT ON TABLE public.shipping_methods IS 'Available shipping methods and carriers';
COMMENT ON TABLE public.listing_return_policy IS 'Return and exchange policies for listings';

COMMENT ON COLUMN public.taxes.tax_rate IS 'Tax rate as percentage (for percentage type) or fixed amount (for fixed type)';
COMMENT ON COLUMN public.taxes.postal_code_pattern IS 'Pattern for matching postal codes (e.g., "110%" for Delhi)';
COMMENT ON COLUMN public.listing_delivery_profiles.shipping_methods IS 'JSON array of available shipping methods with rates';
COMMENT ON COLUMN public.listing_return_policy.final_sale_items IS 'Array of item categories that are final sale (no returns)';
