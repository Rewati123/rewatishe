-- Fix connections and profile_views tables permanently
-- Migration: 085_fix_connections_and_profile_views.sql

-- Ensure connections table exists with correct schema
CREATE TABLE IF NOT EXISTS public.connections (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  receiver_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  
  CONSTRAINT no_self_connection CHECK (sender_id != receiver_id)
);

-- Handle profile_views table
DO $$ 
BEGIN
  -- Check if table exists and create/alter as needed
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'profile_views') THEN
    CREATE TABLE public.profile_views (
      id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
      viewer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
      viewed_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
      viewed_at TIMESTAMPTZ DEFAULT now() NOT NULL
    );
  ELSE
    -- Add missing columns if they don't exist
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profile_views' AND column_name = 'viewed_user_id') THEN
      ALTER TABLE public.profile_views ADD COLUMN viewed_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profile_views' AND column_name = 'viewer_id') THEN
      ALTER TABLE public.profile_views ADD COLUMN viewer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profile_views' AND column_name = 'viewed_at') THEN
      ALTER TABLE public.profile_views ADD COLUMN viewed_at TIMESTAMPTZ DEFAULT now();
    END IF;
  END IF;
END $$;

-- Create unique index to prevent duplicate connections
CREATE UNIQUE INDEX IF NOT EXISTS idx_connections_unique_pair 
ON public.connections (sender_id, receiver_id);

-- Create other indexes
CREATE INDEX IF NOT EXISTS idx_connections_sender_id ON public.connections(sender_id);
CREATE INDEX IF NOT EXISTS idx_connections_receiver_id ON public.connections(receiver_id);
CREATE INDEX IF NOT EXISTS idx_connections_status ON public.connections(status);

-- Create profile_views indexes safely
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profile_views' AND column_name = 'viewer_id') THEN
    CREATE INDEX IF NOT EXISTS idx_profile_views_viewer_id ON public.profile_views(viewer_id);
  END IF;
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profile_views' AND column_name = 'viewed_user_id') THEN
    CREATE INDEX IF NOT EXISTS idx_profile_views_viewed_user_id ON public.profile_views(viewed_user_id);
  END IF;
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profile_views' AND column_name = 'viewed_at') THEN
    CREATE INDEX IF NOT EXISTS idx_profile_views_viewed_at ON public.profile_views(viewed_at);
  END IF;
END $$;

-- Enable RLS
ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_views ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own connections" ON public.connections;
DROP POLICY IF EXISTS "Users can send connection requests" ON public.connections;
DROP POLICY IF EXISTS "Users can update received connections" ON public.connections;
DROP POLICY IF EXISTS "Users can delete own connections" ON public.connections;

DROP POLICY IF EXISTS "Users can view profile views" ON public.profile_views;
DROP POLICY IF EXISTS "Users can insert profile views" ON public.profile_views;

-- Create simple RLS policies for connections
CREATE POLICY "connections_select" ON public.connections
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "connections_insert" ON public.connections
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "connections_update" ON public.connections
  FOR UPDATE USING (auth.uid() = receiver_id);

CREATE POLICY "connections_delete" ON public.connections
  FOR DELETE USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Create simple RLS policies for profile_views
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'profile_views' AND column_name = 'viewed_user_id') THEN
    CREATE POLICY "profile_views_select" ON public.profile_views
      FOR SELECT USING (auth.uid() = viewed_user_id);
  END IF;
  
  CREATE POLICY "profile_views_insert" ON public.profile_views
    FOR INSERT WITH CHECK (true);
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Grant permissions
GRANT ALL ON public.connections TO authenticated;
GRANT ALL ON public.profile_views TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Simple connection status function
CREATE OR REPLACE FUNCTION public.get_connection_status(user1_id UUID, user2_id UUID)
RETURNS TABLE(
  connection_id UUID,
  status VARCHAR(20),
  sender_id UUID,
  receiver_id UUID,
  created_at TIMESTAMPTZ
) 
LANGUAGE sql
SECURITY DEFINER
AS $$
  SELECT 
    c.id as connection_id,
    c.status,
    c.sender_id,
    c.receiver_id,
    c.created_at
  FROM public.connections c
  WHERE (c.sender_id = user1_id AND c.receiver_id = user2_id)
     OR (c.sender_id = user2_id AND c.receiver_id = user1_id)
  LIMIT 1;
$$;