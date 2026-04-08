-- Create views and additional functions for the marketplace schema

-- ===================================
-- VIEWS FOR MARKETPLACE
-- ===================================

-- View for active listings with shop information
CREATE VIEW public.active_listings_view AS
SELECT 
  l.id,
  l.title,
  l.description,
  l.listing_type,
  l.price,
  l.quantity,
  l.is_featured,
  l.slug,
  l.tags,
  l.created_at,
  l.published_at,
  
  -- Shop information
  s.id as shop_id,
  s.shop_name,
  s.shop_description,
  s.logo_url,
  s.verified as shop_verified,
  s.shop_currency,
  
  -- Primary image
  (
    SELECT li.image_url 
    FROM public.listing_images li 
    WHERE li.listing_id = l.id AND li.is_primary = true 
    LIMIT 1
  ) as primary_image_url,
  
  -- Image count
  (
    SELECT COUNT(*) 
    FROM public.listing_images li 
    WHERE li.listing_id = l.id
  ) as image_count,
  
  -- Variation count
  (
    SELECT COUNT(*) 
    FROM public.listing_variations lv 
    WHERE lv.listing_id = l.id AND lv.is_available = true
  ) as variation_count,
  
  -- Digital file information (for digital products)
  l.digital_file_type,
  l.digital_file_size,
  l.download_limit,
  
  -- Physical product information
  l.stock,
  l.sku,
  l.weight,
  l.dimensions,
  l.shipping_required,
  
  -- Service information
  l.is_online,
  l.booking_duration_minutes,
  l.max_attendees,
  l.requires_approval
  
FROM public.listings l
JOIN public.shops s ON l.shop_id = s.id
WHERE l.is_active = true 
  AND l.listing_status = 'active'
  AND s.is_active = true 
  AND s.verified = true;

-- View for featured listings
CREATE VIEW public.featured_listings_view AS
SELECT *
FROM public.active_listings_view
WHERE is_featured = true
ORDER BY created_at DESC;

-- View for listings by type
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

-- View for listing details with all related information
CREATE VIEW public.listing_details_view AS
SELECT 
  l.*,
    -- Shop information
  s.shop_name,
  s.shop_description,
  s.logo_url,
  s.verified as shop_verified,
  s.shop_currency,
  s.shop_hours,
  s.social_links,
  
  -- Images
  (
    SELECT json_agg(
      json_build_object(
        'id', li.id,
        'image_url', li.image_url,
        'alt_text', li.alt_text,
        'is_primary', li.is_primary,
        'display_order', li.display_order
      ) ORDER BY li.display_order, li.created_at
    )
    FROM public.listing_images li 
    WHERE li.listing_id = l.id
  ) as images,
  
  -- Variations
  (
    SELECT json_agg(
      json_build_object(
        'id', lv.id,
        'variation_name', lv.variation_name,
        'variation_value', lv.variation_value,
        'price_adjustment', lv.price_adjustment,
        'stock', lv.stock,
        'sku', lv.sku,
        'is_available', lv.is_available
      ) ORDER BY lv.display_order, lv.variation_name, lv.variation_value
    )
    FROM public.listing_variations lv 
    WHERE lv.listing_id = l.id
  ) as variations,
  
  -- Attributes
  (
    SELECT json_agg(
      json_build_object(
        'id', la.id,
        'attribute_name', la.attribute_name,
        'attribute_value', la.attribute_value,
        'attribute_type', la.attribute_type,
        'is_filterable', la.is_filterable
      ) ORDER BY la.display_order, la.attribute_name
    )
    FROM public.listing_attributes la 
    WHERE la.listing_id = l.id
  ) as attributes,
  
  -- Materials
  (
    SELECT json_agg(
      json_build_object(
        'id', lm.id,
        'material_name', lm.material_name,
        'percentage', lm.percentage,
        'is_primary', lm.is_primary,
        'is_sustainable', lm.is_sustainable,
        'certification', lm.certification
      ) ORDER BY lm.is_primary DESC, lm.percentage DESC NULLS LAST
    )
    FROM public.listing_materials lm 
    WHERE lm.listing_id = l.id
  ) as materials,
  
  -- Sections
  (
    SELECT json_agg(
      json_build_object(
        'id', ss.id,
        'section_name', ss.section_name,
        'description', ss.description,
        'slug', ss.slug
      )
    )
    FROM public.shop_sections ss 
    JOIN public.listing_sections ls ON ss.id = ls.section_id
    WHERE ls.listing_id = l.id AND ss.is_active = true
  ) as sections

FROM public.listings l
JOIN public.shops s ON l.shop_id = s.id;

-- View for shop listings summary
CREATE VIEW public.shop_listings_summary AS
SELECT 
  s.id as shop_id,
  s.shop_name,
  s.verified,
  s.is_active,
  
  -- Listing counts by type
  COUNT(l.id) FILTER (WHERE l.listing_type = 'physical' AND l.is_active = true) as physical_count,
  COUNT(l.id) FILTER (WHERE l.listing_type = 'digital' AND l.is_active = true) as digital_count,
  COUNT(l.id) FILTER (WHERE l.listing_type = 'service' AND l.is_active = true) as service_count,
  COUNT(l.id) FILTER (WHERE l.is_active = true) as total_active_listings,
  COUNT(l.id) FILTER (WHERE l.is_featured = true AND l.is_active = true) as featured_count,
  
  -- Price ranges
  MIN(l.price) FILTER (WHERE l.is_active = true) as min_price,
  MAX(l.price) FILTER (WHERE l.is_active = true) as max_price,
  AVG(l.price) FILTER (WHERE l.is_active = true) as avg_price,
  
  -- Latest listing
  MAX(l.created_at) FILTER (WHERE l.is_active = true) as latest_listing_date

FROM public.shops s
LEFT JOIN public.listings l ON s.id = l.shop_id
GROUP BY s.id, s.shop_name, s.verified, s.is_active;

-- View for marketplace statistics (admin use)
CREATE VIEW public.marketplace_statistics AS
SELECT 
  -- Overall counts
  COUNT(*) FILTER (WHERE l.is_active = true) as total_active_listings,
  COUNT(*) FILTER (WHERE l.is_featured = true AND l.is_active = true) as total_featured_listings,
  COUNT(DISTINCT l.shop_id) FILTER (WHERE l.is_active = true) as shops_with_listings,
  
  -- By type
  COUNT(*) FILTER (WHERE l.listing_type = 'physical' AND l.is_active = true) as physical_listings,
  COUNT(*) FILTER (WHERE l.listing_type = 'digital' AND l.is_active = true) as digital_listings,
  COUNT(*) FILTER (WHERE l.listing_type = 'service' AND l.is_active = true) as service_listings,
  
  -- Price statistics
  AVG(l.price) FILTER (WHERE l.is_active = true) as avg_price,
  MIN(l.price) FILTER (WHERE l.is_active = true) as min_price,
  MAX(l.price) FILTER (WHERE l.is_active = true) as max_price,
  
  -- Recent activity
  COUNT(*) FILTER (WHERE l.created_at >= CURRENT_DATE - INTERVAL '7 days' AND l.is_active = true) as new_listings_this_week,
  COUNT(*) FILTER (WHERE l.created_at >= CURRENT_DATE - INTERVAL '30 days' AND l.is_active = true) as new_listings_this_month,
  
  -- Stock information
  SUM(l.stock) FILTER (WHERE l.listing_type = 'physical' AND l.is_active = true) as total_physical_stock,
  COUNT(*) FILTER (WHERE l.listing_type = 'physical' AND l.stock > 0 AND l.is_active = true) as in_stock_physical_listings,
  COUNT(*) FILTER (WHERE l.listing_type = 'physical' AND l.stock = 0 AND l.is_active = true) as out_of_stock_physical_listings

FROM public.listings l;

-- ===================================
-- UTILITY FUNCTIONS
-- ===================================

-- Function to get listings by shop with filters
CREATE OR REPLACE FUNCTION public.get_shop_listings(
  p_shop_id UUID,
  p_listing_type public.listing_type_enum DEFAULT NULL,
  p_is_active BOOLEAN DEFAULT true,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0,
  p_search_term TEXT DEFAULT NULL,
  p_min_price NUMERIC DEFAULT NULL,
  p_max_price NUMERIC DEFAULT NULL,
  p_listing_status public.listing_status_enum DEFAULT NULL,
  p_similarity_threshold FLOAT DEFAULT 0.3
)
RETURNS TABLE(
  id UUID,
  title TEXT,
  description TEXT,
  listing_type public.listing_type_enum,
  price NUMERIC,
  quantity INTEGER,
  is_featured BOOLEAN,
  is_active BOOLEAN,
  listing_status public.listing_status_enum,
  slug TEXT,
  primary_image_url TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  similarity_score FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    l.id,
    l.title,
    l.description,
    l.listing_type,
    l.price,
    l.quantity,
    l.is_featured,
    l.is_active,
    l.listing_status,
    l.slug,
    (
      SELECT li.image_url 
      FROM public.listing_images li 
      WHERE li.listing_id = l.id AND li.is_primary = true 
      LIMIT 1
    ) as primary_image_url,
    l.created_at,
    l.updated_at,
    CASE 
      WHEN p_search_term IS NOT NULL THEN 
        GREATEST(
          similarity(l.title, p_search_term),
          similarity(l.sku, p_search_term),
          ts_rank_cd(l.search_vector, plainto_tsquery('english', p_search_term))
        )
      ELSE 1.0
    END as similarity_score
  FROM public.listings l
  WHERE l.shop_id = p_shop_id
    AND (p_listing_type IS NULL OR l.listing_type = p_listing_type)
    AND (p_is_active IS NULL OR l.is_active = p_is_active)
    AND (p_min_price IS NULL OR l.price >= p_min_price)
    AND (p_max_price IS NULL OR l.price <= p_max_price)
    AND (p_listing_status IS NULL OR l.listing_status = p_listing_status)
    AND (
      p_search_term IS NULL OR 
      (
        similarity(l.title, p_search_term) > p_similarity_threshold OR
        similarity(l.sku, p_search_term) > p_similarity_threshold OR
        l.search_vector @@ plainto_tsquery('english', p_search_term)
      )
    )
  ORDER BY 
    CASE WHEN p_search_term IS NOT NULL THEN similarity_score ELSE 1.0 END DESC,
    l.is_featured DESC, 
    l.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to search listings
CREATE OR REPLACE FUNCTION public.search_listings(
  p_search_term TEXT DEFAULT NULL,
  p_listing_type public.listing_type_enum DEFAULT NULL,
  p_shop_id UUID DEFAULT NULL,
  p_min_price NUMERIC DEFAULT NULL,
  p_max_price NUMERIC DEFAULT NULL,
  p_tags TEXT[] DEFAULT NULL,
  p_is_featured BOOLEAN DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE(
  id UUID,
  title TEXT,
  description TEXT,
  listing_type public.listing_type_enum,  price NUMERIC,
  shop_name TEXT,
  shop_verified BOOLEAN,
  primary_image_url TEXT,
  is_featured BOOLEAN,
  slug TEXT,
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
    s.verified,
    (
      SELECT li.image_url 
      FROM public.listing_images li 
      WHERE li.listing_id = l.id AND li.is_primary = true 
      LIMIT 1
    ) as primary_image_url,
    l.is_featured,
    l.slug,
    l.created_at
  FROM public.listings l
  JOIN public.shops s ON l.shop_id = s.id
  WHERE l.is_active = true 
    AND l.listing_status = 'active'
    AND s.is_active = true 
    AND s.verified = true    AND (p_search_term IS NULL OR (
      l.title ILIKE '%' || p_search_term || '%' OR 
      l.description ILIKE '%' || p_search_term || '%' OR
      s.shop_name ILIKE '%' || p_search_term || '%'
    ))
    AND (p_listing_type IS NULL OR l.listing_type = p_listing_type)
    AND (p_shop_id IS NULL OR l.shop_id = p_shop_id)
    AND (p_min_price IS NULL OR l.price >= p_min_price)
    AND (p_max_price IS NULL OR l.price <= p_max_price)
    AND (p_tags IS NULL OR l.tags && p_tags) -- Array overlap operator
    AND (p_is_featured IS NULL OR l.is_featured = p_is_featured)
  ORDER BY 
    l.is_featured DESC,
    CASE 
      WHEN p_search_term IS NOT NULL THEN 
        ts_rank(
          to_tsvector('english', l.title || ' ' || COALESCE(l.description, '') || ' ' || s.shop_name),
          plainto_tsquery('english', p_search_term)
        )
      ELSE 0
    END DESC,
    l.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get popular tags
CREATE OR REPLACE FUNCTION public.get_popular_tags(p_limit INTEGER DEFAULT 20)
RETURNS TABLE(
  tag_name TEXT,
  usage_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    lt.tag_name,
    COUNT(*) as usage_count  FROM public.listing_tags lt
  JOIN public.listings l ON lt.listing_id = l.id
  JOIN public.shops s ON l.shop_id = s.id
  WHERE l.is_active = true 
    AND l.listing_status = 'active'
    AND s.is_active = true 
    AND s.verified = true
  GROUP BY lt.tag_name
  ORDER BY usage_count DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get listing recommendations based on tags and category
CREATE OR REPLACE FUNCTION public.get_listing_recommendations(
  p_listing_id UUID,
  p_limit INTEGER DEFAULT 6
)
RETURNS TABLE(
  id UUID,
  title TEXT,  price NUMERIC,
  shop_name TEXT,
  primary_image_url TEXT,
  slug TEXT
) AS $$
DECLARE
  v_listing_type public.listing_type_enum;
  v_shop_id UUID;
  v_tags TEXT[];
BEGIN
  -- Get the source listing information
  SELECT l.listing_type, l.shop_id, l.tags
  INTO v_listing_type, v_shop_id, v_tags
  FROM public.listings l
  WHERE l.id = p_listing_id;
  
  RETURN QUERY
  SELECT 
    l.id,
    l.title,
    l.price,
    s.shop_name,
    (
      SELECT li.image_url 
      FROM public.listing_images li 
      WHERE li.listing_id = l.id AND li.is_primary = true 
      LIMIT 1
    ) as primary_image_url,
    l.slug  FROM public.listings l
  JOIN public.shops s ON l.shop_id = s.id
  WHERE l.is_active = true 
    AND l.listing_status = 'active'
    AND s.is_active = true 
    AND s.verified = true
    AND l.id != p_listing_id
    AND (
      l.listing_type = v_listing_type OR  -- Same type
      l.shop_id = v_shop_id OR    -- Same shop
      (v_tags IS NOT NULL AND l.tags && v_tags) -- Shared tags
    )
  ORDER BY 
    CASE WHEN l.shop_id = v_shop_id THEN 1 ELSE 0 END DESC, -- Same shop first
    CASE WHEN l.listing_type = v_listing_type THEN 1 ELSE 0 END DESC, -- Same type second
    array_length(l.tags & v_tags, 1) DESC NULLS LAST, -- Most shared tags
    l.is_featured DESC,
    l.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get shop sections with listing counts
CREATE OR REPLACE FUNCTION public.get_shop_sections(p_shop_id UUID)
RETURNS TABLE(
  id UUID,
  section_name TEXT,
  description TEXT,
  slug TEXT,
  display_order INTEGER,
  listing_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    ss.id,
    ss.section_name::TEXT,
    ss.description,
    ss.slug,
    ss.display_order,
    COUNT(ls.listing_id) as listing_count
  FROM public.shop_sections ss
  LEFT JOIN public.listing_sections ls ON ss.id = ls.section_id
  LEFT JOIN public.listings l ON ls.listing_id = l.id AND l.is_active = true
  WHERE ss.shop_id = p_shop_id
    AND ss.is_active = true
  GROUP BY ss.id, ss.section_name, ss.description, ss.slug, ss.display_order
  ORDER BY ss.display_order, ss.section_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update listing stock (for physical products)
CREATE OR REPLACE FUNCTION public.update_listing_stock(
  p_listing_id UUID,
  p_quantity_change INTEGER, -- positive to add, negative to subtract
  p_variation_id UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
  v_current_stock INTEGER;
  v_new_stock INTEGER;
  v_listing_type public.listing_type_enum;
BEGIN
  -- Check if listing exists and is physical
  SELECT l.listing_type, l.stock INTO v_listing_type, v_current_stock
  FROM public.listings l
  WHERE l.id = p_listing_id;
  
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Listing not found'
    );
  END IF;
  
  IF v_listing_type != 'physical' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Stock updates only apply to physical products'
    );
  END IF;
  
  -- Handle variation stock if variation_id provided
  IF p_variation_id IS NOT NULL THEN
    SELECT stock INTO v_current_stock
    FROM public.listing_variations
    WHERE id = p_variation_id AND listing_id = p_listing_id;
    
    IF NOT FOUND THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Variation not found'
      );
    END IF;
    
    v_new_stock := v_current_stock + p_quantity_change;
    
    IF v_new_stock < 0 THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Insufficient stock'
      );
    END IF;
    
    UPDATE public.listing_variations
    SET stock = v_new_stock, updated_at = now()
    WHERE id = p_variation_id;
    
  ELSE
    -- Update main listing stock
    v_new_stock := v_current_stock + p_quantity_change;
    
    IF v_new_stock < 0 THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Insufficient stock'
      );
    END IF;
    
    UPDATE public.listings
    SET stock = v_new_stock, updated_at = now()
    WHERE id = p_listing_id;
  END IF;
  
  RETURN jsonb_build_object(
    'success', true,
    'previous_stock', v_current_stock,
    'new_stock', v_new_stock,
    'change', p_quantity_change
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- GRANT PERMISSIONS ON VIEWS AND FUNCTIONS
-- ===================================

-- Grant view permissions
GRANT SELECT ON public.active_listings_view TO authenticated, anon;
GRANT SELECT ON public.featured_listings_view TO authenticated, anon;
GRANT SELECT ON public.physical_listings_view TO authenticated, anon;
GRANT SELECT ON public.digital_listings_view TO authenticated, anon;
GRANT SELECT ON public.service_listings_view TO authenticated, anon;
GRANT SELECT ON public.listing_details_view TO authenticated, anon;
GRANT SELECT ON public.shop_listings_summary TO authenticated, anon;

-- Admin-only views
GRANT SELECT ON public.marketplace_statistics TO authenticated;

-- Grant function permissions
GRANT EXECUTE ON FUNCTION public.get_shop_listings TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.search_listings TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_popular_tags TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_listing_recommendations TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_shop_sections TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.update_listing_stock TO authenticated;

-- ===================================
-- FULL-TEXT SEARCH INDEXES
-- ===================================

-- Add full-text search indexes for better search performance
CREATE INDEX idx_listings_search_vector ON public.listings 
USING GIN (to_tsvector('english', title || ' ' || COALESCE(description, '')));

-- Add composite index for search with filters
CREATE INDEX idx_listings_search_filters ON public.listings (listing_type, price, is_active, listing_status, is_featured);

-- Add index for tag-based filtering
CREATE INDEX idx_listings_tags_gin ON public.listings USING GIN (tags);
