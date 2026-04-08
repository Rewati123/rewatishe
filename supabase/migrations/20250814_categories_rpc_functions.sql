-- Additional RPC functions for categories system
-- Support functions for category assignment and management

-- ===================================
-- CATEGORY ASSIGNMENT RPC FUNCTION
-- ===================================

-- Function to assign categories to listing with transaction safety
CREATE OR REPLACE FUNCTION public.assign_categories_to_listing(
  p_listing_id UUID,
  p_categories JSONB,
  p_user_id UUID
)
RETURNS JSONB AS $$
DECLARE
  category_item JSONB;
  assignment_count INTEGER := 0;
  primary_count INTEGER := 0;
BEGIN
  -- Validate input
  IF p_listing_id IS NULL OR p_categories IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Missing required parameters'
    );
  END IF;

  -- Check listing ownership
  IF NOT EXISTS (
    SELECT 1 FROM public.listings l
    JOIN public.shops s ON l.shop_id = s.id
    WHERE l.id = p_listing_id AND s.user_id = p_user_id
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Listing not found or access denied'
    );
  END IF;

  -- Begin transaction logic
  BEGIN
    -- Remove existing assignments
    DELETE FROM public.category_assignments 
    WHERE listing_id = p_listing_id;

    -- Insert new assignments
    FOR category_item IN SELECT * FROM jsonb_array_elements(p_categories)
    LOOP
      -- Validate category exists and is active
      IF NOT EXISTS (
        SELECT 1 FROM public.categories 
        WHERE category_id = (category_item->>'category_id') 
        AND status = 'A'
      ) THEN
        RETURN jsonb_build_object(
          'success', false,
          'error', 'Invalid category: ' || (category_item->>'category_id')
        );
      END IF;

      -- Count primary assignments
      IF (category_item->>'is_primary')::boolean = true THEN
        primary_count := primary_count + 1;
      END IF;

      -- Insert assignment
      INSERT INTO public.category_assignments (
        category_id,
        listing_id,
        is_primary,
        assigned_by
      ) VALUES (
        category_item->>'category_id',
        p_listing_id,
        COALESCE((category_item->>'is_primary')::boolean, false),
        p_user_id
      );

      assignment_count := assignment_count + 1;
    END LOOP;

    -- Validate only one primary category
    IF primary_count > 1 THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'Only one category can be marked as primary'
      );
    END IF;

    -- If no primary was set, make first one primary
    IF primary_count = 0 AND assignment_count > 0 THEN
      UPDATE public.category_assignments 
      SET is_primary = true 
      WHERE listing_id = p_listing_id 
      ORDER BY created_at 
      LIMIT 1;
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'assignments_created', assignment_count,
      'has_primary', primary_count > 0 OR assignment_count > 0
    );

  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Assignment failed: ' || SQLERRM
    );
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- CATEGORY STATISTICS FUNCTION
-- ===================================

-- Function to get category statistics for admin dashboard
CREATE OR REPLACE FUNCTION public.get_category_statistics()
RETURNS TABLE(
  total_categories BIGINT,
  active_categories BIGINT,
  root_categories BIGINT,
  categories_with_products BIGINT,
  avg_products_per_category NUMERIC,
  max_hierarchy_depth INTEGER,
  total_assignments BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    COUNT(*) as total_categories,
    COUNT(*) FILTER (WHERE status = 'A') as active_categories,
    COUNT(*) FILTER (WHERE parent_id IS NULL AND status = 'A') as root_categories,
    COUNT(*) FILTER (WHERE product_count > 0 AND status = 'A') as categories_with_products,
    AVG(product_count) FILTER (WHERE status = 'A') as avg_products_per_category,
    COALESCE(MAX(level), 0) as max_hierarchy_depth,
    (SELECT COUNT(*) FROM public.category_assignments) as total_assignments
  FROM public.categories;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- CATEGORY SEARCH WITH RANKING
-- ===================================

-- Function for advanced category search with ranking
CREATE OR REPLACE FUNCTION public.search_categories_ranked(
  p_search_term TEXT,
  p_limit INTEGER DEFAULT 20,
  p_offset INTEGER DEFAULT 0,
  p_lang_code TEXT DEFAULT 'en'
)
RETURNS TABLE(
  category_id TEXT,
  category TEXT,
  description TEXT,
  seo_name TEXT,
  level INTEGER,
  product_count INTEGER,
  rank_score REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.category_id,
    c.category,
    c.description,
    c.seo_name,
    c.level,
    c.product_count,
    (
      ts_rank_cd(
        to_tsvector('english', c.category || ' ' || COALESCE(c.description, '')), 
        plainto_tsquery('english', p_search_term)
      ) +
      CASE 
        WHEN c.category ILIKE '%' || p_search_term || '%' THEN 0.5
        ELSE 0
      END +
      CASE 
        WHEN c.seo_name ILIKE '%' || p_search_term || '%' THEN 0.3
        ELSE 0
      END
    ) as rank_score
  FROM public.categories c
  WHERE c.status = 'A'
    AND c.lang_code = p_lang_code
    AND (
      to_tsvector('english', c.category || ' ' || COALESCE(c.description, '')) @@ plainto_tsquery('english', p_search_term)
      OR c.category ILIKE '%' || p_search_term || '%'
      OR c.description ILIKE '%' || p_search_term || '%'
      OR c.seo_name ILIKE '%' || p_search_term || '%'
    )
  ORDER BY rank_score DESC, c.product_count DESC, c.category
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- CATEGORY TREE WITH PRODUCT COUNTS
-- ===================================

-- Function to get category tree with product counts for navigation
CREATE OR REPLACE FUNCTION public.get_category_tree_with_counts(
  p_root_id TEXT DEFAULT NULL,
  p_max_depth INTEGER DEFAULT 3,
  p_lang_code TEXT DEFAULT 'en'
)
RETURNS TABLE(
  category_id TEXT,
  category TEXT,
  parent_id TEXT,
  level INTEGER,
  position INTEGER,
  product_count INTEGER,
  direct_product_count INTEGER,
  seo_name TEXT,
  main_pair JSONB,
  has_children BOOLEAN,
  path TEXT
) AS $$
BEGIN
  RETURN QUERY
  WITH RECURSIVE category_tree AS (
    -- Base case: start with root categories or specified parent
    SELECT 
      c.category_id,
      c.category,
      c.parent_id,
      c.level,
      c.position,
      c.product_count,
      -- Direct product count (not including children)
      (
        SELECT COUNT(*)::INTEGER 
        FROM public.category_assignments ca
        JOIN public.listings l ON ca.listing_id = l.id
        WHERE ca.category_id = c.category_id AND l.is_active = true
      ) as direct_product_count,
      c.seo_name,
      c.main_pair,
      EXISTS(
        SELECT 1 FROM public.categories child 
        WHERE child.parent_id = c.category_id AND child.status = 'A'
      ) as has_children,
      c.category_id::TEXT as path
    FROM public.categories c
    WHERE c.status = 'A'
      AND c.lang_code = p_lang_code
      AND (
        (p_root_id IS NULL AND c.parent_id IS NULL) OR
        c.parent_id = p_root_id
      )
    
    UNION ALL
    
    -- Recursive case: get children
    SELECT 
      c.category_id,
      c.category,
      c.parent_id,
      c.level,
      c.position,
      c.product_count,
      (
        SELECT COUNT(*)::INTEGER 
        FROM public.category_assignments ca
        JOIN public.listings l ON ca.listing_id = l.id
        WHERE ca.category_id = c.category_id AND l.is_active = true
      ) as direct_product_count,
      c.seo_name,
      c.main_pair,
      EXISTS(
        SELECT 1 FROM public.categories child 
        WHERE child.parent_id = c.category_id AND child.status = 'A'
      ) as has_children,
      ct.path || '/' || c.category_id as path
    FROM public.categories c
    JOIN category_tree ct ON c.parent_id = ct.category_id
    WHERE c.status = 'A'
      AND c.lang_code = p_lang_code
      AND ct.level < p_max_depth
  )
  SELECT * FROM category_tree
  ORDER BY level, position, category;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- CATEGORY MIGRATION HELPER
-- ===================================

-- Function to help migrate categories from other systems (like CS-Cart)
CREATE OR REPLACE FUNCTION public.migrate_category_from_cscart(
  p_cscart_id INTEGER,
  p_category_name TEXT,
  p_description TEXT DEFAULT NULL,
  p_parent_cscart_id INTEGER DEFAULT NULL,
  p_position INTEGER DEFAULT 0,
  p_status CHAR DEFAULT 'A',
  p_seo_name TEXT DEFAULT NULL
)
RETURNS TEXT AS $$
DECLARE
  v_parent_id TEXT := NULL;
  v_new_category_id TEXT;
BEGIN
  -- Find parent category if specified
  IF p_parent_cscart_id IS NOT NULL THEN
    SELECT category_id INTO v_parent_id
    FROM public.categories
    WHERE (category_meta->>'cscart_id')::integer = p_parent_cscart_id;
  END IF;

  -- Generate new category ID
  v_new_category_id := 'CAT_' || gen_random_uuid()::text;

  -- Insert category
  INSERT INTO public.categories (
    category_id,
    category,
    description,
    parent_id,
    position,
    status,
    seo_name,
    category_meta,
    timestamp
  ) VALUES (
    v_new_category_id,
    p_category_name,
    p_description,
    v_parent_id,
    p_position,
    p_status::category_status_enum,
    COALESCE(p_seo_name, public.generate_category_seo_name(p_category_name)),
    jsonb_build_object('cscart_id', p_cscart_id),
    extract(epoch from now())
  );

  RETURN v_new_category_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- CATEGORY VALIDATION FUNCTIONS
-- ===================================

-- Function to validate category move operation
CREATE OR REPLACE FUNCTION public.validate_category_move(
  p_category_id TEXT,
  p_new_parent_id TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_current_path TEXT;
  v_target_path TEXT;
BEGIN
  -- Check if category exists
  IF NOT EXISTS (SELECT 1 FROM public.categories WHERE category_id = p_category_id) THEN
    RETURN jsonb_build_object(
      'valid', false,
      'reason', 'Category does not exist'
    );
  END IF;

  -- Check if moving to root (always valid)
  IF p_new_parent_id IS NULL THEN
    RETURN jsonb_build_object('valid', true);
  END IF;

  -- Check if new parent exists
  IF NOT EXISTS (SELECT 1 FROM public.categories WHERE category_id = p_new_parent_id) THEN
    RETURN jsonb_build_object(
      'valid', false,
      'reason', 'Target parent does not exist'
    );
  END IF;

  -- Check for circular reference
  SELECT id_path INTO v_current_path
  FROM public.categories
  WHERE category_id = p_category_id;

  SELECT id_path INTO v_target_path
  FROM public.categories
  WHERE category_id = p_new_parent_id;

  -- If target path starts with current path, it's a descendant
  IF v_target_path LIKE v_current_path || '%' THEN
    RETURN jsonb_build_object(
      'valid', false,
      'reason', 'Cannot move category to its own descendant'
    );
  END IF;

  -- Check hierarchy depth (max 10 levels)
  IF (SELECT level FROM public.categories WHERE category_id = p_new_parent_id) >= 9 THEN
    RETURN jsonb_build_object(
      'valid', false,
      'reason', 'Maximum hierarchy depth exceeded'
    );
  END IF;

  RETURN jsonb_build_object('valid', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ===================================
-- GRANT PERMISSIONS
-- ===================================

-- Grant execute permissions on new functions
GRANT EXECUTE ON FUNCTION public.assign_categories_to_listing TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_category_statistics TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_categories_ranked TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_category_tree_with_counts TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.migrate_category_from_cscart TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_category_move TO authenticated;
