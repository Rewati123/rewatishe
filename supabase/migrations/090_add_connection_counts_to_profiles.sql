-- Add connection count columns to profiles table
-- Migration: 090_add_connection_counts_to_profiles.sql

-- Add follower and following count columns if they don't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'follower_count') THEN
    ALTER TABLE public.profiles ADD COLUMN follower_count INTEGER DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'following_count') THEN
    ALTER TABLE public.profiles ADD COLUMN following_count INTEGER DEFAULT 0;
  END IF;
END $$;

-- Create indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_profiles_follower_count ON public.profiles(follower_count);
CREATE INDEX IF NOT EXISTS idx_profiles_following_count ON public.profiles(following_count);

-- Add comments
COMMENT ON COLUMN public.profiles.follower_count IS 'Number of users following this profile';
COMMENT ON COLUMN public.profiles.following_count IS 'Number of users this profile is following';