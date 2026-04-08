-- ============================================================
-- Migration 100: Public read RLS policy for posts table
-- Allows anyone (including unauthenticated / anon users) to
-- read posts where visibility = 'public' AND is_deleted = false
-- ============================================================

-- Enable RLS on posts (safe to run even if already enabled)
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;

-- Drop any existing SELECT policies on posts to avoid conflicts
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'posts'
      AND cmd = 'SELECT'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.posts', pol.policyname);
  END LOOP;
END
$$;

-- Single unified SELECT policy:
-- • Anonymous visitors  → can read public, non-deleted posts
-- • Authenticated users → can read public posts AND their own posts (any visibility)
CREATE POLICY "posts_select_policy"
  ON public.posts
  FOR SELECT
  USING (
    is_deleted = false
    AND (
      visibility = 'public'
      OR (auth.uid() IS NOT NULL AND auth.uid() = user_id)
    )
  );
