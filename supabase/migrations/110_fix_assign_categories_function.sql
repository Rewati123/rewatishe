-- Fix assign_categories_to_listing function
-- Issue: Invalid SQL syntax (UPDATE ... ORDER BY LIMIT not supported)
-- Fix: Use subquery with ctid for proper row selection

-- Drop and recreate the function with fixed syntax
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
  v_is_admin BOOLEAN := false;
BEGIN
  -- Validate input
  IF p_listing_id IS NULL OR p_categories IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Missing required parameters'
    );
  END IF;

  -- Check if user is admin
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = p_user_id AND role = 'A'
  ) INTO v_is_admin;

  -- Check listing ownership (unless admin)
  IF NOT v_is_admin AND NOT EXISTS (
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

    -- If no primary was set, make first one primary (FIXED: use subquery instead of ORDER BY LIMIT)
    IF primary_count = 0 AND assignment_count > 0 THEN
      UPDATE public.category_assignments 
      SET is_primary = true 
      WHERE listing_id = p_listing_id 
      AND ctid = (
        SELECT ctid FROM public.category_assignments 
        WHERE listing_id = p_listing_id 
        ORDER BY created_at 
        LIMIT 1
      );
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

-- Ensure proper permissions
GRANT EXECUTE ON FUNCTION public.assign_categories_to_listing(UUID, JSONB, UUID) TO authenticated;

-- ===================================
-- VERIFY/UPDATE RLS POLICIES
-- ===================================

-- Drop existing policies if they need updating
DROP POLICY IF EXISTS "Public can view category assignments" ON public.category_assignments;
DROP POLICY IF EXISTS "Users can manage own listing assignments" ON public.category_assignments;
DROP POLICY IF EXISTS "Admin can manage all assignments" ON public.category_assignments;
DROP POLICY IF EXISTS "Vendors can manage own listing assignments" ON public.category_assignments;

-- Ensure RLS is enabled
ALTER TABLE public.category_assignments ENABLE ROW LEVEL SECURITY;

-- Policy 1: Public can view category assignments for active listings
CREATE POLICY "Public can view category assignments" ON public.category_assignments
  FOR SELECT USING (
    -- Allow viewing assignments for active categories and active listings
    EXISTS (
      SELECT 1 FROM public.categories c WHERE c.category_id = category_assignments.category_id AND c.status = 'A'
    )
    AND EXISTS (
      SELECT 1 FROM public.listings l 
      WHERE l.id = category_assignments.listing_id AND l.is_active = true
    )
  );

-- Policy 2: Vendors can manage assignments for their own listings
CREATE POLICY "Vendors can manage own listing assignments" ON public.category_assignments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE l.id = category_assignments.listing_id 
      AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.listings l 
      JOIN public.shops s ON l.shop_id = s.id 
      WHERE l.id = category_assignments.listing_id 
      AND s.user_id = auth.uid()
    )
  );

-- Policy 3: Admin can manage all assignments
CREATE POLICY "Admin can manage all assignments" ON public.category_assignments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role = 'A'
    )
  );

-- Grant table permissions
GRANT SELECT ON public.category_assignments TO anon;
GRANT ALL ON public.category_assignments TO authenticated;
