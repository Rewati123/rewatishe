-- ===================================
-- IMMEDIATE FIX FOR SHOPS RLS POLICIES
-- ===================================
-- Run this script in your Supabase SQL Editor to fix the shops visibility issue

-- Check current RLS status
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled,
  hasrls
FROM pg_tables 
LEFT JOIN pg_class ON pg_class.relname = pg_tables.tablename
WHERE tablename = 'shops';

-- Check existing policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies 
WHERE tablename = 'shops';

-- Enable RLS on shops table
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;

-- Drop existing restrictive policies if any
DROP POLICY IF EXISTS "Users can view own shops" ON public.shops;
DROP POLICY IF EXISTS "Public can view verified shops" ON public.shops;
DROP POLICY IF EXISTS "Users can manage own shops" ON public.shops;
DROP POLICY IF EXISTS "Admins can manage all shops" ON public.shops;

-- Create permissive policy for public to view all active shops
CREATE POLICY "public_view_all_active_shops" ON public.shops
  FOR SELECT USING (is_active = true);

-- Create policy for shop owners to manage their shops
CREATE POLICY "owners_manage_own_shops" ON public.shops
  FOR ALL USING (user_id = auth.uid());

-- Create policy for authenticated users to create shops
CREATE POLICY "authenticated_users_create_shops" ON public.shops
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL 
    AND user_id = auth.uid()
  );

-- Create policy for admins to manage all shops
CREATE POLICY "admins_manage_all_shops" ON public.shops
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'A'
    )
  );

-- Verify the fix by checking how many shops are visible
SELECT 
  'Total shops' as metric,
  COUNT(*) as count
FROM public.shops;

SELECT 
  'Active shops' as metric,
  COUNT(*) as count
FROM public.shops
WHERE is_active = true;

SELECT 
  'Verified shops' as metric,
  COUNT(*) as count
FROM public.shops
WHERE is_active = true AND verified = true;

-- List all active shops to verify visibility
SELECT 
  id,
  shop_name,
  is_active,
  verified,
  created_at
FROM public.shops
WHERE is_active = true
ORDER BY created_at DESC;

-- Success message
SELECT '✅ RLS policies have been fixed! All active shops should now be visible.' as status;
