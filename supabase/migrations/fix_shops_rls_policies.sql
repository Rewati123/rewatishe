-- ===================================
-- FIX SHOPS TABLE RLS POLICIES
-- ===================================
-- 
-- This migration fixes the missing RLS policies for the shops table
-- which was causing only specific shops to be visible.
--
-- PROBLEM: The shops table has no RLS policies, causing access issues
-- SOLUTION: Create comprehensive RLS policies for proper access control
--

-- Enable RLS on shops table (if not already enabled)
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;

-- Drop any existing conflicting policies first
DROP POLICY IF EXISTS "Users can view own shops" ON public.shops;
DROP POLICY IF EXISTS "Public can view verified shops" ON public.shops;
DROP POLICY IF EXISTS "Users can manage own shops" ON public.shops;
DROP POLICY IF EXISTS "Admins can manage all shops" ON public.shops;

-- ===================================
-- COMPREHENSIVE SHOPS RLS POLICIES
-- ===================================

-- Policy 1: Public can view all active and verified shops
-- This allows anyone to browse shops for listings and products
CREATE POLICY "public_view_active_verified_shops" ON public.shops
  FOR SELECT USING (
    is_active = true 
    AND verified = true
  );

-- Policy 2: Public can view all active shops (even unverified)
-- This allows browsing of all active shops
CREATE POLICY "public_view_all_active_shops" ON public.shops
  FOR SELECT USING (
    is_active = true
  );

-- Policy 3: Shop owners can manage their own shops
-- Allows shop owners to view, update, and manage their shops
CREATE POLICY "owners_manage_own_shops" ON public.shops
  FOR ALL USING (
    user_id = auth.uid()
  );

-- Policy 4: Shop owners can create new shops
-- Allows authenticated users to create shops
CREATE POLICY "authenticated_users_create_shops" ON public.shops
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL 
    AND user_id = auth.uid()
  );

-- Policy 5: Admins can manage all shops
-- Allows administrators to manage any shop
CREATE POLICY "admins_manage_all_shops" ON public.shops
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'A'
    )
  );

-- Policy 6: Vendors can view other shops for marketplace features
-- Allows vendors to view other shops for comparison, collaboration, etc.
CREATE POLICY "vendors_view_shops" ON public.shops
  FOR SELECT USING (
    is_active = true
    OR user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role IN ('V', 'A')
    )
  );

-- ===================================
-- ADDITIONAL HELPER FUNCTIONS
-- ===================================

-- Function to check if user can access shop
CREATE OR REPLACE FUNCTION public.can_access_shop(shop_uuid UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  shop_record RECORD;
  user_role CHAR(1);
BEGIN
  -- Get shop information
  SELECT * INTO shop_record 
  FROM public.shops 
  WHERE id = shop_uuid;
  
  -- Shop doesn't exist
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- Public access for active shops
  IF shop_record.is_active = true THEN
    RETURN TRUE;
  END IF;
  
  -- Owner access
  IF shop_record.user_id = auth.uid() THEN
    RETURN TRUE;
  END IF;
  
  -- Admin access
  SELECT role INTO user_role 
  FROM public.profiles 
  WHERE id = auth.uid();
  
  IF user_role = 'A' THEN
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$;

-- Function to get user's shops
CREATE OR REPLACE FUNCTION public.get_user_shops(user_uuid UUID DEFAULT auth.uid())
RETURNS TABLE (
  id UUID,
  shop_name VARCHAR(200),
  is_active BOOLEAN,
  verified BOOLEAN,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.shop_name,
    s.is_active,
    s.verified,
    s.created_at
  FROM public.shops s
  WHERE s.user_id = user_uuid
  ORDER BY s.created_at DESC;
END;
$$;

-- Function to get public shops with filters
CREATE OR REPLACE FUNCTION public.get_public_shops(
  limit_count INTEGER DEFAULT 20,
  offset_count INTEGER DEFAULT 0,
  verified_only BOOLEAN DEFAULT FALSE,
  search_term TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  shop_name VARCHAR(200),
  shop_description TEXT,
  logo_url TEXT,
  verified BOOLEAN,
  shop_categories JSONB,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.shop_name,
    s.shop_description,
    s.logo_url,
    s.verified,
    s.shop_categories,
    s.created_at
  FROM public.shops s
  WHERE s.is_active = true
    AND (NOT verified_only OR s.verified = true)
    AND (search_term IS NULL OR 
         s.shop_name ILIKE '%' || search_term || '%' OR 
         s.shop_description ILIKE '%' || search_term || '%')
  ORDER BY s.verified DESC, s.created_at DESC
  LIMIT limit_count
  OFFSET offset_count;
END;
$$;

-- ===================================
-- VERIFICATION AND TESTING
-- ===================================

-- Verify RLS is enabled
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_class 
    WHERE relname = 'shops' AND relrowsecurity = true
  ) THEN
    RAISE EXCEPTION 'RLS is not enabled on shops table!';
  END IF;
  
  RAISE NOTICE 'RLS is properly enabled on shops table';
END;
$$;

-- ===================================
-- GRANTS AND PERMISSIONS
-- ===================================

-- Grant permissions on helper functions
GRANT EXECUTE ON FUNCTION public.can_access_shop(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_shops(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_shops(INTEGER, INTEGER, BOOLEAN, TEXT) TO authenticated;

-- Grant basic permissions on shops table
GRANT SELECT, INSERT, UPDATE ON public.shops TO authenticated;
GRANT DELETE ON public.shops TO authenticated; -- Allow soft delete

-- ===================================
-- COMMENTS AND DOCUMENTATION
-- ===================================

COMMENT ON POLICY "public_view_all_active_shops" ON public.shops IS 
'Allows public to view all active shops for marketplace browsing';

COMMENT ON POLICY "owners_manage_own_shops" ON public.shops IS 
'Allows shop owners full access to their own shops';

COMMENT ON POLICY "admins_manage_all_shops" ON public.shops IS 
'Allows administrators to manage any shop in the system';

COMMENT ON FUNCTION public.can_access_shop(UUID) IS 
'Helper function to check if current user can access a specific shop';

COMMENT ON FUNCTION public.get_user_shops(UUID) IS 
'Returns all shops owned by a specific user';

COMMENT ON FUNCTION public.get_public_shops(INTEGER, INTEGER, BOOLEAN, TEXT) IS 
'Returns public shops with pagination and filtering options';

-- ===================================
-- SUCCESS MESSAGE
-- ===================================

DO $$
BEGIN
  RAISE NOTICE '✅ SHOPS RLS POLICIES SUCCESSFULLY FIXED!';
  RAISE NOTICE '';
  RAISE NOTICE 'What was fixed:';
  RAISE NOTICE '1. Enabled RLS on shops table';
  RAISE NOTICE '2. Created comprehensive access policies';
  RAISE NOTICE '3. Added public viewing for active shops';
  RAISE NOTICE '4. Added owner management policies';
  RAISE NOTICE '5. Added admin override policies';
  RAISE NOTICE '6. Created helper functions for shop access';
  RAISE NOTICE '';
  RAISE NOTICE 'All shops should now be visible according to their active status!';
END;
$$;
