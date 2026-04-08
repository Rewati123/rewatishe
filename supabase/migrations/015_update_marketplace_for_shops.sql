-- Update marketplace schema to use shops instead of businesses
-- This migration replaces business references with shop references

-- ===================================
-- DROP EXISTING CONSTRAINTS AND INDEXES
-- ===================================

-- Drop foreign key constraints first
ALTER TABLE public.listings DROP CONSTRAINT IF EXISTS listings_business_id_fkey;
ALTER TABLE public.delivery_profiles DROP CONSTRAINT IF EXISTS delivery_profiles_business_id_fkey;
ALTER TABLE public.return_policies DROP CONSTRAINT IF EXISTS return_policies_business_id_fkey;
ALTER TABLE public.shop_sections DROP CONSTRAINT IF EXISTS shop_sections_business_id_fkey;

-- Drop existing indexes
DROP INDEX IF EXISTS idx_listings_business_id;
DROP INDEX IF EXISTS idx_listings_business_type;
DROP INDEX IF EXISTS idx_listings_business_active;
DROP INDEX IF EXISTS idx_delivery_profiles_business_id;
DROP INDEX IF EXISTS idx_delivery_profiles_default;
DROP INDEX IF EXISTS idx_return_policies_business_id;
DROP INDEX IF EXISTS idx_shop_sections_business_id;

-- ===================================
-- ALTER COLUMN NAMES AND TYPES
-- ===================================

-- Update listings table
ALTER TABLE public.listings 
  RENAME COLUMN business_id TO shop_id;

ALTER TABLE public.listings 
  ADD CONSTRAINT listings_shop_id_fkey 
  FOREIGN KEY (shop_id) REFERENCES public.shops(id) ON DELETE CASCADE;

-- Update delivery_profiles table
ALTER TABLE public.delivery_profiles 
  RENAME COLUMN business_id TO shop_id;

ALTER TABLE public.delivery_profiles 
  ADD CONSTRAINT delivery_profiles_shop_id_fkey 
  FOREIGN KEY (shop_id) REFERENCES public.shops(id) ON DELETE CASCADE;

-- Update return_policies table
ALTER TABLE public.return_policies 
  RENAME COLUMN business_id TO shop_id;

ALTER TABLE public.return_policies 
  ADD CONSTRAINT return_policies_shop_id_fkey 
  FOREIGN KEY (shop_id) REFERENCES public.shops(id) ON DELETE CASCADE;

-- Update shop_sections table
ALTER TABLE public.shop_sections 
  RENAME COLUMN business_id TO shop_id;

ALTER TABLE public.shop_sections 
  ADD CONSTRAINT shop_sections_shop_id_fkey 
  FOREIGN KEY (shop_id) REFERENCES public.shops(id) ON DELETE CASCADE;

-- Update unique constraints
ALTER TABLE public.shop_sections 
  DROP CONSTRAINT IF EXISTS unique_section_per_business;

ALTER TABLE public.shop_sections 
  ADD CONSTRAINT unique_section_per_shop UNIQUE (shop_id, section_name);

-- ===================================
-- RECREATE INDEXES WITH NEW COLUMN NAMES
-- ===================================

-- Listings indexes
CREATE INDEX idx_listings_shop_id ON public.listings(shop_id);
CREATE INDEX idx_listings_shop_type ON public.listings(shop_id, listing_type);
CREATE INDEX idx_listings_shop_active ON public.listings(shop_id, is_active) WHERE is_active = true;

-- Delivery profiles indexes
CREATE INDEX idx_delivery_profiles_shop_id ON public.delivery_profiles(shop_id);
CREATE INDEX idx_delivery_profiles_shop_default ON public.delivery_profiles(shop_id, is_default) WHERE is_default = true;

-- Return policies indexes
CREATE INDEX idx_return_policies_shop_id ON public.return_policies(shop_id);

-- Shop sections indexes
CREATE INDEX idx_shop_sections_shop_id ON public.shop_sections(shop_id);

-- ===================================
-- UPDATE VIEWS TO USE SHOPS
-- ===================================

-- Drop existing views
DROP VIEW IF EXISTS public.active_listings_view CASCADE;
DROP VIEW IF EXISTS public.featured_listings_view CASCADE;
DROP VIEW IF EXISTS public.physical_listings_view CASCADE;
DROP VIEW IF EXISTS public.digital_listings_view CASCADE;
DROP VIEW IF EXISTS public.service_listings_view CASCADE;
DROP VIEW IF EXISTS public.listing_details_view CASCADE;
DROP VIEW IF EXISTS public.business_listings_summary CASCADE;
DROP VIEW IF EXISTS public.marketplace_statistics CASCADE;

-- Recreate active listings view with shop information
CREATE VIEW public.active_listings_view AS
SELECT 
  l.id,
  l.shop_id,
  l.title,
  l.description,
  l.listing_type,
  l.price,
  l.quantity,
  l.is_featured,
  l.is_active,
  l.listing_status,
  l.slug,
  l.meta_title,
  l.meta_description,
  l.tags,
  l.digital_file_url,
  l.digital_file_size,
  l.digital_file_type,
  l.download_limit,
  l.stock,
  l.sku,
  l.weight,
  l.dimensions,
  l.shipping_required,
  l.is_online,
  l.booking_duration_minutes,
  l.location_id,
  l.meeting_url,
  l.max_attendees,
  l.requires_approval,
  l.listing_metadata,
  l.created_at,
  l.updated_at,
  l.published_at,
  
  -- Shop information
  s.id as shop_id,
  s.shop_name,
  s.shop_description,
  s.logo_url as shop_logo_url,
  s.verified as shop_verified,
  s.shop_currency,
  s.shop_hours,
  s.social_links as shop_social_links
  
FROM public.listings l
JOIN public.shops s ON l.shop_id = s.id
WHERE l.is_active = true 
  AND l.listing_status = 'active'
  AND s.verified = true
  AND s.is_active = true;

-- Recreate featured listings view
CREATE VIEW public.featured_listings_view AS
SELECT *
FROM public.active_listings_view
WHERE is_featured = true
ORDER BY created_at DESC;

-- Recreate listings by type views
CREATE VIEW public.physical_listings_view AS
SELECT *
FROM public.active_listings_view
WHERE listing_type = 'physical'
ORDER BY created_at DESC;

CREATE VIEW public.digital_listings_view AS
SELECT *
FROM public.active_listings_view
WHERE listing_type = 'digital'
ORDER BY created_at DESC;

CREATE VIEW public.service_listings_view AS
SELECT *
FROM public.active_listings_view
WHERE listing_type = 'service'
ORDER BY created_at DESC;

-- Recreate listing details view with shop information
CREATE VIEW public.listing_details_view AS
SELECT 
  l.*,
  s.shop_name,
  s.shop_description,
  s.logo_url as shop_logo_url,
  s.website_url as shop_website_url,
  s.shop_phone_number,
  s.shop_email,
  s.shop_currency,
  s.shop_hours,
  s.social_links as shop_social_links,
  s.verified as shop_verified,
  
  -- Listing images
  COALESCE(
    (SELECT json_agg(
      json_build_object(
        'id', li.id,
        'image_url', li.image_url,
        'alt_text', li.alt_text,
        'display_order', li.display_order,
        'is_primary', li.is_primary
      ) ORDER BY li.display_order, li.created_at
    ) FROM public.listing_images li WHERE li.listing_id = l.id),
    '[]'::json
  ) as images,
  
  -- Listing variations
  COALESCE(
    (SELECT json_agg(
      json_build_object(
        'id', lv.id,
        'variation_name', lv.variation_name,
        'variation_value', lv.variation_value,
        'price_adjustment', lv.price_adjustment,
        'stock', lv.stock,
        'sku', lv.sku,
        'is_available', lv.is_available
      ) ORDER BY lv.display_order, lv.created_at
    ) FROM public.listing_variations lv WHERE lv.listing_id = l.id),
    '[]'::json
  ) as variations,
  
  -- Shop sections
  COALESCE(
    (SELECT json_agg(
      json_build_object(
        'id', ss.id,
        'section_name', ss.section_name,
        'slug', ss.slug
      ) ORDER BY ss.display_order, ss.section_name
    ) FROM public.shop_sections ss 
     JOIN public.listing_sections ls ON ss.id = ls.section_id 
     WHERE ls.listing_id = l.id),
    '[]'::json
  ) as sections

FROM public.listings l
JOIN public.shops s ON l.shop_id = s.id;

-- Recreate shop listings summary view
CREATE VIEW public.shop_listings_summary AS
SELECT 
  s.id as shop_id,
  s.shop_name,
  s.verified as shop_verified,
  s.is_active as shop_active,
  
  -- Listing counts
  COUNT(l.id) as total_listings,
  COUNT(l.id) FILTER (WHERE l.is_active = true) as active_listings,
  COUNT(l.id) FILTER (WHERE l.listing_status = 'active') as published_listings,
  COUNT(l.id) FILTER (WHERE l.listing_type = 'physical') as physical_listings,
  COUNT(l.id) FILTER (WHERE l.listing_type = 'digital') as digital_listings,
  COUNT(l.id) FILTER (WHERE l.listing_type = 'service') as service_listings,
  COUNT(l.id) FILTER (WHERE l.is_featured = true) as featured_listings,
  
  -- Pricing info
  MIN(l.price) FILTER (WHERE l.is_active = true) as min_price,
  MAX(l.price) FILTER (WHERE l.is_active = true) as max_price,
  AVG(l.price) FILTER (WHERE l.is_active = true) as avg_price,
  
  -- Timestamps
  MIN(l.created_at) as first_listing_date,
  MAX(l.created_at) FILTER (WHERE l.is_active = true) as latest_listing_date

FROM public.shops s
LEFT JOIN public.listings l ON s.id = l.shop_id
GROUP BY s.id, s.shop_name, s.verified, s.is_active;

-- Recreate marketplace statistics view
CREATE VIEW public.marketplace_statistics AS
SELECT 
  -- Overall counts
  COUNT(*) as total_listings,
  COUNT(*) FILTER (WHERE l.is_active = true) as active_listings,
  COUNT(*) FILTER (WHERE l.listing_status = 'active') as published_listings,
  COUNT(*) FILTER (WHERE l.listing_type = 'physical') as physical_listings,
  COUNT(*) FILTER (WHERE l.listing_type = 'digital') as digital_listings,
  COUNT(*) FILTER (WHERE l.listing_type = 'service') as service_listings,
  COUNT(*) FILTER (WHERE l.is_featured = true) as featured_listings,
  
  -- Shop counts
  COUNT(DISTINCT l.shop_id) as shops_with_listings,
  COUNT(DISTINCT l.shop_id) FILTER (WHERE s.verified = true) as verified_shops_with_listings,
  
  -- Inventory
  SUM(l.stock) FILTER (WHERE l.listing_type = 'physical' AND l.is_active = true) as total_physical_stock,
  COUNT(*) FILTER (WHERE l.listing_type = 'physical' AND l.stock = 0 AND l.is_active = true) as out_of_stock_physical_listings,
  
  -- Pricing
  AVG(l.price) FILTER (WHERE l.is_active = true) as avg_listing_price,
  MIN(l.price) FILTER (WHERE l.is_active = true) as min_listing_price,
  MAX(l.price) FILTER (WHERE l.is_active = true) as max_listing_price

FROM public.listings l
LEFT JOIN public.shops s ON l.shop_id = s.id;

-- ===================================
-- UPDATE FUNCTIONS TO USE SHOPS
-- ===================================

-- Function to get listings by shop with filters
CREATE OR REPLACE FUNCTION public.get_shop_listings(
  p_shop_id UUID,
  p_listing_type public.listing_type_enum DEFAULT NULL,
  p_status public.listing_status_enum DEFAULT NULL,
  p_is_active BOOLEAN DEFAULT NULL,
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE(
  id UUID,
  title TEXT,
  description TEXT,
  listing_type public.listing_type_enum,
  price NUMERIC,
  is_active BOOLEAN,
  listing_status public.listing_status_enum,
  slug TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    l.id,
    l.title,
    l.description,
    l.listing_type,
    l.price,
    l.is_active,
    l.listing_status,
    l.slug,
    l.created_at,
    l.updated_at
  FROM public.listings l
  WHERE l.shop_id = p_shop_id
    AND (p_listing_type IS NULL OR l.listing_type = p_listing_type)
    AND (p_status IS NULL OR l.listing_status = p_status)
    AND (p_is_active IS NULL OR l.is_active = p_is_active)
  ORDER BY l.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to search listings (updated for shops)
CREATE OR REPLACE FUNCTION public.search_listings(
  p_search_term TEXT DEFAULT NULL,
  p_listing_type public.listing_type_enum DEFAULT NULL,
  p_shop_verified BOOLEAN DEFAULT true,
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE(
  id UUID,
  title TEXT,
  description TEXT,
  listing_type public.listing_type_enum,
  price NUMERIC,
  shop_name TEXT,
  shop_verified BOOLEAN,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    l.id,
    l.title,
    l.description,
    l.listing_type,
    l.price,
    s.shop_name,
    s.verified as shop_verified,
    l.created_at
  FROM public.listings l
  JOIN public.shops s ON l.shop_id = s.id
  WHERE l.is_active = true
    AND l.listing_status = 'active'
    AND s.is_active = true
    AND (p_shop_verified IS NULL OR s.verified = p_shop_verified)
    AND (p_listing_type IS NULL OR l.listing_type = p_listing_type)
    AND (
      p_search_term IS NULL OR 
      l.title ILIKE '%' || p_search_term || '%' OR
      l.description ILIKE '%' || p_search_term || '%' OR
      s.shop_name ILIKE '%' || p_search_term || '%'
    )
  ORDER BY l.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get shop sections with listing counts (updated)
CREATE OR REPLACE FUNCTION public.get_shop_sections_with_counts(p_shop_id UUID)
RETURNS TABLE(
  id UUID,
  section_name TEXT,
  slug TEXT,
  description TEXT,
  display_order INTEGER,
  listing_count BIGINT,
  active_listing_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ss.id,
    ss.section_name,
    ss.slug,
    ss.description,
    ss.display_order,
    COUNT(ls.listing_id) as listing_count,
    COUNT(ls.listing_id) FILTER (
      WHERE EXISTS (
        SELECT 1 FROM public.listings l 
        WHERE l.id = ls.listing_id 
        AND l.is_active = true 
        AND l.listing_status = 'active'
      )
    ) as active_listing_count
  FROM public.shop_sections ss
  LEFT JOIN public.listing_sections ls ON ss.id = ls.section_id
  WHERE ss.shop_id = p_shop_id
  GROUP BY ss.id, ss.section_name, ss.slug, ss.description, ss.display_order
  ORDER BY ss.display_order, ss.section_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- GRANT PERMISSIONS
-- ===================================

-- Grant view permissions
GRANT SELECT ON public.active_listings_view TO authenticated, anon;
GRANT SELECT ON public.featured_listings_view TO authenticated, anon;
GRANT SELECT ON public.physical_listings_view TO authenticated, anon;
GRANT SELECT ON public.digital_listings_view TO authenticated, anon;
GRANT SELECT ON public.service_listings_view TO authenticated, anon;
GRANT SELECT ON public.listing_details_view TO authenticated, anon;
GRANT SELECT ON public.shop_listings_summary TO authenticated, anon;
GRANT SELECT ON public.marketplace_statistics TO authenticated;

-- Grant function permissions
GRANT EXECUTE ON FUNCTION public.get_shop_listings(UUID, public.listing_type_enum, public.listing_status_enum, BOOLEAN, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_listings(TEXT, public.listing_type_enum, BOOLEAN, INTEGER, INTEGER) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_shop_sections_with_counts(UUID) TO authenticated, anon;
