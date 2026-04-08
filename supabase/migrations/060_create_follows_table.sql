-- Migration: 060_create_follows_table.sql
-- Description: Create follows table for shop following functionality
-- Dependencies: 002_create_profiles_table.sql, 008_create_shops_table.sql

-- Create follows table
CREATE TABLE public.follows (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  follower_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  following_id UUID REFERENCES public.shops(id) ON DELETE CASCADE NOT NULL,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive')) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  -- Ensure unique follow relationship
  CONSTRAINT unique_follow UNIQUE (follower_id, following_id)
);

-- Create indexes for better performance
CREATE INDEX idx_follows_follower_id ON public.follows(follower_id);
CREATE INDEX idx_follows_following_id ON public.follows(following_id);
CREATE INDEX idx_follows_status ON public.follows(status);
CREATE INDEX idx_follows_created_at ON public.follows(created_at);
CREATE INDEX idx_follows_follower_status ON public.follows(follower_id, status);
CREATE INDEX idx_follows_following_status ON public.follows(following_id, status);

-- Enable Row Level Security (RLS)
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for follows table
-- Users can view their own follows
CREATE POLICY "Users can view own follows" ON public.follows
  FOR SELECT USING (auth.uid() = follower_id);

-- Users can insert their own follows
CREATE POLICY "Users can create follows" ON public.follows
  FOR INSERT WITH CHECK (auth.uid() = follower_id);

-- Users can delete their own follows
CREATE POLICY "Users can delete own follows" ON public.follows
  FOR DELETE USING (auth.uid() = follower_id);

-- Shop owners can view who follows their shops
CREATE POLICY "Shop owners can view shop followers" ON public.follows
  FOR SELECT USING (
    following_id IN (
      SELECT id FROM public.shops WHERE user_id = auth.uid()
    )
  );

-- Admins can view all follows
CREATE POLICY "Admin can view all follows" ON public.follows
  FOR SELECT USING (
    public.get_profile_role(auth.uid()) = 'A'
  );

-- Grant permissions
GRANT ALL ON public.follows TO authenticated;

-- Create trigger for updated_at
CREATE TRIGGER trigger_follows_updated_at
  BEFORE UPDATE ON public.follows
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Add comments for documentation
COMMENT ON TABLE public.follows IS 'User follows shops functionality';
COMMENT ON COLUMN public.follows.status IS 'Follow status: active, inactive';