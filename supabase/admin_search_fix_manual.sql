-- ===================================
-- COMPREHENSIVE FIX FOR ADMIN SEARCH
-- ===================================
-- This migration completely fixes the admin_search_listings function
-- to properly bypass RLS and return all listings

-- Step 1: Diagnostics
DO $$
DECLARE
  listing_count INTEGER;
  shop_count INTEGER;
  current_user TEXT;
BEGIN
  SELECT COUNT(*) INTO listing_count FROM public.listings;
  SELECT COUNT(*) INTO shop_count FROM public.shops;
  SELECT COALESCE(current_user::TEXT, 'none') INTO current_user;

  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '  ADMIN SEARCH DIAGNOSTICS';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Current database user: %', current_user;
  RAISE NOTICE 'Total listings in database: %', listing_count;
  RAISE NOTICE 'Total shops in database: %', shop_count;
  RAISE NOTICE '';
END;
$$;

-- Step 2: Drop all existing versions of the function
DROP FUNCTION IF EXISTS public.admin_search_listings_secure(TEXT, public.listing_type_enum, UUID, NUMERIC, NUMERIC, TEXT[], BOOLEAN, TEXT, INTEGER, INTEGER);
DROP FUNCTION IF EXISTS public.admin_search_listings(TEXT, public.listing_type_enum, UUID, NUMERIC, NUMERIC, TEXT[], BOOLEAN, TEXT, INTEGER, INTEGER);

-- Step 3: Create the function with proper RLS bypass
CREATE OR REPLACE FUNCTION public.admin_search_listings(
  p_search_term TEXT DEFAULT NULL,
  p_listing_type public.listing_type_enum DEFAULT NULL,
  p_shop_id UUID DEFAULT NULL,
  p_min_price NUMERIC DEFAULT NULL,
  p_max_price NUMERIC DEFAULT NULL,
  p_tags TEXT[] DEFAULT NULL,
  p_is_featured BOOLEAN DEFAULT NULL,
  p_status TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE(
  id UUID,
  title TEXT,
  description TEXT,
  listing_type public.listing_type_enum,
  price NUMERIC,
  stock INTEGER,
  sku TEXT,
  shop_id UUID,
  shop_name VARCHAR(200),
  shop_verified BOOLEAN,
  shop_currency VARCHAR(3),
  primary_image_url TEXT,
  is_featured BOOLEAN,
  is_active BOOLEAN,
  listing_status public.listing_status_enum,
  slug TEXT,
  category TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
AS $function$
BEGIN
  -- CRITICAL: This function uses SECURITY DEFINER to run with elevated privileges
  -- This completely bypasses RLS policies, allowing admins to see all listings

  RETURN QUERY
  SELECT
    l.id,
    l.title,
    l.description,
    l.listing_type,
    l.price,
    l.stock,
    l.sku,
    l.shop_id,
    s.shop_name,
    s.verified AS shop_verified,
    s.shop_currency,
    (
      SELECT li.image_url
      FROM public.listing_images li
      WHERE li.listing_id = l.id AND li.is_primary = true
      LIMIT 1
    ) AS primary_image_url,
    l.is_featured,
    l.is_active,
    l.listing_status,
    l.slug,
    l.category,
    l.created_at,
    l.updated_at
  FROM public.listings l
  INNER JOIN public.shops s ON l.shop_id = s.id
  WHERE
    -- Apply filters (all are optional)
    (p_search_term IS NULL OR (
      l.title ILIKE '%' || p_search_term || '%' OR
      l.description ILIKE '%' || p_search_term || '%' OR
      s.shop_name ILIKE '%' || p_search_term || '%' OR
      l.sku ILIKE '%' || p_search_term || '%'
    ))
    AND (p_listing_type IS NULL OR l.listing_type = p_listing_type)
    AND (p_shop_id IS NULL OR l.shop_id = p_shop_id)
    AND (p_min_price IS NULL OR l.price >= p_min_price)
    AND (p_max_price IS NULL OR l.price <= p_max_price)
    AND (
      p_tags IS NULL OR
      p_tags = ARRAY[]::TEXT[] OR
      (l.tags IS NOT NULL AND l.tags && p_tags)
    )
    AND (p_is_featured IS NULL OR l.is_featured = p_is_featured)
    AND (
      p_status IS NULL OR
      p_status = 'all' OR
      (p_status = 'active' AND l.is_active = true AND l.listing_status = 'active'::listing_status_enum) OR
      (p_status = 'inactive' AND l.is_active = false) OR
      (p_status = 'draft' AND l.listing_status = 'draft'::listing_status_enum) OR
      l.listing_status::TEXT = p_status
    )
  ORDER BY
    -- Relevance-based ordering when searching
    CASE WHEN p_search_term IS NOT NULL AND p_search_term != '' THEN
      CASE
        WHEN l.title ILIKE p_search_term THEN 3
        WHEN l.title ILIKE p_search_term || '%' THEN 2
        WHEN l.title ILIKE '%' || p_search_term || '%' THEN 1
        ELSE 0
      END
    ELSE 0
    END DESC,
    -- Always sort by most recently updated
    l.updated_at DESC NULLS LAST,
    l.created_at DESC NULLS LAST
  LIMIT COALESCE(p_limit, 50)
  OFFSET COALESCE(p_offset, 0);
END;
$function$
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public;

-- Step 4: Grant permissions
GRANT EXECUTE ON FUNCTION public.admin_search_listings TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_search_listings TO anon;

-- Step 5: Add helpful comment
COMMENT ON FUNCTION public.admin_search_listings IS
'Admin search function that bypasses RLS using SECURITY DEFINER. Returns all listings regardless of shop verification status. Should only be called from admin contexts.';

-- Step 6: Create helpful indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_listings_title_trgm ON public.listings USING gin (title gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_listings_shop_id ON public.listings(shop_id);
CREATE INDEX IF NOT EXISTS idx_listings_updated_at_desc ON public.listings(updated_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_listing_images_primary ON public.listing_images(listing_id, is_primary) WHERE is_primary = true;

-- Step 7: Test the function
DO $$
DECLARE
  test_count INTEGER;
  sample_record RECORD;
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '  TESTING admin_search_listings()';
  RAISE NOTICE '========================================';

  -- Test 1: Get all listings (no filters)
  SELECT COUNT(*) INTO test_count
  FROM public.admin_search_listings(
    NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 1000, 0
  );

  RAISE NOTICE 'Test 1 - No filters: % listings returned', test_count;

  IF test_count > 0 THEN
    -- Show first 3 as samples
    FOR sample_record IN
      SELECT title, shop_name, listing_status
      FROM public.admin_search_listings(NULL, NULL,NULL, NULL, NULL, NULL, NULL, NULL, 3, 0)
    LOOP
      RAISE NOTICE '  ✓ Sample: % (shop: %, status: %)',
        sample_record.title,
        sample_record.shop_name,
        sample_record.listing_status;
    END LOOP;
  ELSE
    RAISE WARNING '  ✗ Function returned 0 rows!';

    -- Debug: Check if data exists
    DECLARE
      direct_count INTEGER;
      join_count INTEGER;
    BEGIN
      SELECT COUNT(*) INTO direct_count FROM public.listings;
      SELECT COUNT(*) INTO join_count
      FROM public.listings l
      INNER JOIN public.shops s ON l.shop_id = s.id;

      RAISE NOTICE '  Debug: Direct listings count: %', direct_count;
      RAISE NOTICE '  Debug: Joined listings count: %', join_count;

      IF direct_count > 0 AND join_count = 0 THEN
        RAISE WARNING '  ✗ JOIN ISSUE: Listings exist but join with shops returns 0!';
        RAISE WARNING '  Check if listing.shop_id references exist in shops table';
      ELSIF direct_count = 0 THEN
        RAISE WARNING '  ✗ NO DATA: listings table is empty';
      END IF;
    END;
  END IF;

  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '  MIGRATION COMPLETE';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
END;
$$;
