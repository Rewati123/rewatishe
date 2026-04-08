-- Migration: 107_create_bogo_rules_table.sql
-- Description: Create BOGO (Buy One Get One) rules table linked to discount_profiles
-- Dependencies: 020_create_orders_and_commerce_schema.sql (discount_profiles table)

-- ===================================
-- BOGO RULES TABLE
-- ===================================

CREATE TABLE IF NOT EXISTS public.bogo_rules (
  id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  discount_profile_id UUID     NOT NULL REFERENCES public.discount_profiles(id) ON DELETE CASCADE,

  -- Buy side configuration
  buy_listing_ids UUID[]       NOT NULL DEFAULT '{}',
  buy_quantity    INTEGER      NOT NULL DEFAULT 1 CHECK (buy_quantity > 0),

  -- Get side configuration
  get_listing_ids UUID[]       NOT NULL DEFAULT '{}',
  get_quantity    INTEGER      NOT NULL DEFAULT 1 CHECK (get_quantity > 0),

  -- Get discount configuration
  get_discount_type VARCHAR(20) NOT NULL DEFAULT 'free'
    CHECK (get_discount_type IN ('free', 'percentage')),
  get_discount_value NUMERIC(10,2) NOT NULL DEFAULT 100
    CHECK (get_discount_value > 0 AND get_discount_value <= 100),

  -- Timestamps
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),

  -- One BOGO rule per discount profile
  CONSTRAINT unique_bogo_rule_per_discount UNIQUE (discount_profile_id),
  -- Ensure 'free' means 100%
  CONSTRAINT valid_free_discount CHECK (
    get_discount_type != 'free' OR get_discount_value = 100
  )
);

-- ===================================
-- INDEXES
-- ===================================

CREATE INDEX IF NOT EXISTS idx_bogo_rules_discount_profile_id
  ON public.bogo_rules(discount_profile_id);
CREATE INDEX IF NOT EXISTS idx_bogo_rules_buy_listings
  ON public.bogo_rules USING GIN (buy_listing_ids);
CREATE INDEX IF NOT EXISTS idx_bogo_rules_get_listings
  ON public.bogo_rules USING GIN (get_listing_ids);

-- ===================================
-- ROW LEVEL SECURITY
-- ===================================

ALTER TABLE public.bogo_rules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Shop owners can manage their bogo rules"
  ON public.bogo_rules
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.discount_profiles dp
      JOIN public.shops s ON dp.shop_id = s.id
      WHERE dp.id = bogo_rules.discount_profile_id
        AND s.owner_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all bogo rules"
  ON public.bogo_rules
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'super_admin')
    )
  );

-- Buyers (any authenticated user) need to read BOGO rules at checkout to
-- check cart eligibility. Without this, the bogo_rules join silently returns
-- [] due to RLS and the discount is skipped entirely.
CREATE POLICY "Authenticated users can read bogo rules for active discounts"
  ON public.bogo_rules
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.discount_profiles dp
      WHERE dp.id = bogo_rules.discount_profile_id
        AND dp.is_active = true
    )
  );

-- ===================================
-- PERMISSIONS
-- ===================================

GRANT ALL ON public.bogo_rules TO authenticated;

-- Anonymous users need SELECT so BOGO badges and discount lookups work
-- for non-logged-in shoppers browsing the store.
GRANT SELECT ON public.bogo_rules TO anon;

-- ===================================
-- COMMENTS
-- ===================================

COMMENT ON TABLE public.bogo_rules IS 'BOGO (Buy One Get One) rules linked to discount profiles';
COMMENT ON COLUMN public.bogo_rules.buy_listing_ids IS 'Product(s) the customer must purchase to trigger the offer';
COMMENT ON COLUMN public.bogo_rules.buy_quantity IS 'How many of the buy product(s) must be purchased';
COMMENT ON COLUMN public.bogo_rules.get_listing_ids IS 'Product(s) the customer receives free or at a discount';
COMMENT ON COLUMN public.bogo_rules.get_quantity IS 'How many of the get product(s) the customer receives';
COMMENT ON COLUMN public.bogo_rules.get_discount_type IS 'free = 100% off, percentage = partial discount on get item';
COMMENT ON COLUMN public.bogo_rules.get_discount_value IS 'Discount percentage on get item. Always 100 when get_discount_type is free';
