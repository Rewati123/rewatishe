-- Migration: 063_fix_follows_table.sql
-- Description: Fix follows table to properly handle user-to-user following (not shop-specific)
-- This allows users to follow shop owners directly

-- Drop existing foreign key constraint that references shops
ALTER TABLE public.follows DROP CONSTRAINT IF EXISTS follows_following_id_fkey;

-- Add new foreign key constraint that references profiles (users)
ALTER TABLE public.follows ADD CONSTRAINT follows_following_id_fkey 
  FOREIGN KEY (following_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

-- Drop existing RLS policies
DROP POLICY IF EXISTS "Users can view own follows" ON public.follows;
DROP POLICY IF EXISTS "Users can create follows" ON public.follows;
DROP POLICY IF EXISTS "Users can delete own follows" ON public.follows;
DROP POLICY IF EXISTS "Shop owners can view shop followers" ON public.follows;
DROP POLICY IF EXISTS "Admin can view all follows" ON public.follows;

-- Create new RLS policies for user-to-user following
-- Users can view their own follows (who they follow)
CREATE POLICY "Users can view own follows" ON public.follows
  FOR SELECT USING (auth.uid() = follower_id);

-- Users can view who follows them
CREATE POLICY "Users can view own followers" ON public.follows
  FOR SELECT USING (auth.uid() = following_id);

-- Users can create follows (follow other users)
CREATE POLICY "Users can create follows" ON public.follows
  FOR INSERT WITH CHECK (
    auth.uid() = follower_id AND 
    follower_id != following_id -- Prevent self-following
  );

-- Users can delete their own follows (unfollow)
CREATE POLICY "Users can delete own follows" ON public.follows
  FOR DELETE USING (auth.uid() = follower_id);

-- Admins can view all follows
CREATE POLICY "Admin can view all follows" ON public.follows
  FOR SELECT USING (
    public.get_profile_role(auth.uid()) = 'A'
  );

-- Update table comment
COMMENT ON TABLE public.follows IS 'User follows other users (including shop owners) functionality';
COMMENT ON COLUMN public.follows.following_id IS 'ID of the user being followed (references profiles.id)';