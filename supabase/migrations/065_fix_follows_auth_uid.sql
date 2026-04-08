-- Migration: 065_fix_follows_auth_uid.sql
-- Description: Fix follows RLS policies to work with auth.uid() properly

-- Drop existing policies
DROP POLICY IF EXISTS "Users can view own follows" ON public.follows;
DROP POLICY IF EXISTS "Users can view own followers" ON public.follows;
DROP POLICY IF EXISTS "Users can create follows" ON public.follows;
DROP POLICY IF EXISTS "Users can delete own follows" ON public.follows;

-- Create policies that work with auth.uid()
CREATE POLICY "Users can view own follows" ON public.follows
  FOR SELECT USING (
    auth.uid() = follower_id OR auth.uid() = following_id
  );

CREATE POLICY "Users can create follows" ON public.follows
  FOR INSERT WITH CHECK (
    auth.uid() = follower_id AND 
    follower_id != following_id AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid()) AND
    EXISTS (SELECT 1 FROM public.profiles WHERE id = following_id)
  );

CREATE POLICY "Users can delete own follows" ON public.follows
  FOR DELETE USING (auth.uid() = follower_id);